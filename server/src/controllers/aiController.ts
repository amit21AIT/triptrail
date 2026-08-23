import { Request, Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import { prisma } from '../db.js';
import { env } from '../config/env.js';

const aiGenerateSchema = z.object({
  destination: z.string().min(1, 'Destination is required'),
  daysCount: z.number().int().min(1).max(30).default(4),
  partyType: z.string().default('solo'),
  vibes: z.array(z.string()).default([]),
  budget: z.number().positive().optional().default(75000),
  specialInstructions: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  centerCoordinates: z.tuple([z.number(), z.number()]).optional()
});

const CANDIDATE_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-2.5-flash-lite',
  'gemini-3.7-flash',
  'gemini-3.6-flash',
  'gemini-3.5-flash',
  'gemini-2.5-flash',
  'gemini-3-flash-preview',
  'gemini-2.5-pro',
  'gemini-3.1-pro-preview'
];

function buildSystemPrompt(destination: string, daysCount: number, partyType: string, vibes: string[], budget: number, specialInstructions?: string, centerCoordinates?: [number, number]): string {
  const coordHint = centerCoordinates
    ? `Destination Center: [${centerCoordinates[0]}, ${centerCoordinates[1]}]. For every activity, provide REAL coordinates near this center.`
    : `Provide accurate decimal GPS coordinates [lat, lng] for all landmarks.`;

  return `You are a world-class travel curator and logistics master for TripTrail.
Create EXACTLY 3 distinct, complete trip blueprints for:
- Destination: ${destination}
- Duration: EXACTLY ${daysCount} distinct days (Day 1 to Day ${daysCount})
- Travel Group: ${partyType}
- Target Budget: INR ₹${budget.toLocaleString('en-IN')}
- Desired Vibes: ${vibes.join(', ') || 'General Discovery & Heritage'}
${specialInstructions ? `- Special User Requests: "${specialInstructions}"` : ''}
${coordHint}

CRITICAL RULES:
1. Return EXACTLY 3 blueprints with diverse themes:
   - Blueprint 1: "The Signature Iconic Explorer" (Balanced must-see highlights)
   - Blueprint 2: "Immersive & Authentic Culture" (Hidden gems, heritage & local flavors)
   - Blueprint 3: "Scenic & Leisure Escape" (Relaxed pace, viewpoints & culinary delights)
2. NO REPEATED DAYS: Generate consecutive Day 1 through Day ${daysCount}. Every day must have unique activities.
3. 3-4 activities per day (Morning, Afternoon, Evening, Night).
4. For every activity provide REAL lat/lng coordinates near ${destination}.
5. Return PURE JSON matching the schema below without markdown fences:

{
  "blueprints": [
    {
      "id": "blueprint_1",
      "title": "Title",
      "subtitle": "Subtitle",
      "style": "Balanced & Curated",
      "pace": "Moderate",
      "budget": ${budget},
      "estimatedCostINR": "₹${budget.toLocaleString('en-IN')}",
      "highlights": ["Highlight 1", "Highlight 2", "Highlight 3"],
      "keyLocations": ["Place 1", "Place 2", "Place 3"],
      "days": [
        {
          "dayNumber": 1,
          "title": "Day 1 Title",
          "theme": "Day Theme",
          "activities": [
            {
              "id": "act_1_1",
              "name": "Activity Name",
              "locationName": "Location / Neighborhood",
              "category": "sightseeing",
              "coordinates": [0.0, 0.0],
              "durationMinutes": 90,
              "timeOfDay": "morning",
              "notes": "Insider tip",
              "costEstimate": "₹500"
            }
          ]
        }
      ]
    }
  ]
}`;
}

export async function generateAIBlueprints(req: Request, res: Response): Promise<void> {
  const startTime = Date.now();
  const userId = req.user?.id;

  try {
    const body = aiGenerateSchema.parse(req.body);
    const apiKey = env.GEMINI_API_KEY || (req.headers['x-gemini-api-key'] as string);

    if (!apiKey) {
      res.status(400).json({
        success: false,
        error: 'Gemini API key is not configured on the server. Please provide it in server .env or settings.'
      });
      return;
    }

    const ai = new GoogleGenAI({ apiKey });
    const prompt = buildSystemPrompt(
      body.destination,
      body.daysCount,
      body.partyType,
      body.vibes,
      body.budget,
      body.specialInstructions,
      body.centerCoordinates
    );

    let rawText = '';
    let usedModel = '';
    let lastError: any = null;

    for (const modelName of CANDIDATE_MODELS) {
      try {
        const config: any = {
          responseMimeType: 'application/json',
          temperature: 0.7
        };

        if (modelName.includes('3.7')) {
          config.thinkingConfig = { thinkingBudget: 1024 };
        }

        const response = await ai.models.generateContent({
          model: modelName,
          contents: prompt,
          config
        });

        if (response && response.text) {
          rawText = response.text;
          usedModel = modelName;
          break;
        }
      } catch (err: any) {
        lastError = err;
        console.warn(`[AI Cascade] Model ${modelName} failed, trying next... Error:`, err?.message || err);
      }
    }

    if (!rawText) {
      throw lastError || new Error('All Gemini candidate models failed to generate content');
    }

    // Parse structured JSON
    const cleanJson = rawText.replace(/```json/gi, '').replace(/```/g, '').trim();
    const parsed = JSON.parse(cleanJson);
    const blueprints = parsed.blueprints || (Array.isArray(parsed) ? parsed : [parsed]);

    const durationMs = Date.now() - startTime;

    // Log AI telemetry in database
    try {
      await prisma.aILog.create({
        data: {
          userId: userId || null,
          destination: body.destination,
          daysCount: body.daysCount,
          modelUsed: usedModel,
          durationMs,
          success: true
        }
      });
    } catch {
      // Non-blocking log
    }

    res.json({
      success: true,
      blueprints,
      meta: {
        modelUsed: usedModel,
        durationMs
      }
    });
  } catch (error: any) {
    const durationMs = Date.now() - startTime;
    try {
      await prisma.aILog.create({
        data: {
          userId: userId || null,
          destination: req.body?.destination || 'Unknown',
          daysCount: req.body?.daysCount || 4,
          modelUsed: 'failed',
          durationMs,
          success: false,
          error: error?.message || String(error)
        }
      });
    } catch {
      // Non-blocking log
    }

    res.status(500).json({
      success: false,
      error: error?.message || 'Failed to generate AI trip blueprints'
    });
  }
}
