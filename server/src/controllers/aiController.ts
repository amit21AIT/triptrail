import { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';
import { env } from '../config/env.js';
import { AIQuotaExceeded, getAIQuota, releaseAIGeneration, reserveAIGeneration } from '../services/aiQuota.js';

const aiGenerateSchema = z.object({
  destination: z.string().min(1, 'Destination is required'),
  daysCount: z.number().int().min(1).max(30).default(4),
  partyType: z.string().default('solo'),
  vibes: z.array(z.string()).default([]),
  budget: z.number().positive().optional().default(75000),
  currency: z.string().min(3).max(20).default('INR'),
  specialInstructions: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  centerCoordinates: z.tuple([z.number(), z.number()]).optional()
});

const GROQ_CANDIDATE_MODELS = [
  'llama-3.3-70b-versatile',
  'openai/gpt-oss-120b',
  'llama-3.1-8b-instant',
  'qwen/qwen3.8-27b'
];

const CURRENCY_SYMBOLS: Record<string, string> = {
  INR: '₹',
  USD: '$',
  EUR: '€',
  GBP: '£',
  JPY: '¥',
  AUD: 'A$',
  CAD: 'C$',
  SGD: 'S$',
  AED: 'AED ',
  THB: '฿'
};

function normalizeCurrency(raw?: string): { code: string; symbol: string } {
  const clean = (raw || 'INR').trim().slice(0, 3).toUpperCase();
  const code = /^[A-Z]{3}$/.test(clean) ? clean : 'INR';
  return { code, symbol: CURRENCY_SYMBOLS[code] || `${code} ` };
}

function formatMoneyForPrompt(amount: number, currencyCode: string): string {
  const { code, symbol } = normalizeCurrency(currencyCode);
  const locale = code === 'INR' ? 'en-IN' : 'en-US';
  return `${symbol}${Math.round(amount).toLocaleString(locale)}`;
}

function calibrateTripParameters(
  destination: string,
  requestedDays: number,
  requestedBudget: number,
  currencyCode: string
): { calibratedDays: number; calibratedBudget: number; calibrationNote?: string } {
  let calibratedDays = requestedDays;
  let calibratedBudget = requestedBudget;
  const notes: string[] = [];

  if (calibratedDays <= 0) {
    calibratedDays = 3;
    notes.push('Trip duration set to 3 days (ideal explorer baseline).');
  } else if (calibratedDays > 14) {
    calibratedDays = 10;
    notes.push(`Trip duration optimized to a 10-day comprehensive circuit for ${destination} to cover prime highlights without fatigue.`);
  }

  const { code } = normalizeCurrency(currencyCode);
  let minDailyRate = 2500;
  let luxuryDailyRate = 45000;

  if (['USD', 'EUR', 'GBP', 'AUD', 'CAD', 'SGD'].includes(code)) {
    minDailyRate = 65;
    luxuryDailyRate = 1200;
  } else if (code === 'AED') {
    minDailyRate = 240;
    luxuryDailyRate = 4400;
  } else if (code === 'JPY') {
    minDailyRate = 8500;
    luxuryDailyRate = 150000;
  } else if (code === 'THB') {
    minDailyRate = 1600;
    luxuryDailyRate = 35000;
  }

  const minTripFloor = minDailyRate * calibratedDays;
  const luxuryTripCeiling = luxuryDailyRate * calibratedDays;

  if (calibratedBudget <= 0 || calibratedBudget < minTripFloor * 0.4) {
    calibratedBudget = minTripFloor;
    notes.push(`Budget calibrated to a realistic explorer tier for ${destination} (${formatMoneyForPrompt(calibratedBudget, code)}).`);
  } else if (calibratedBudget > luxuryTripCeiling * 8) {
    calibratedBudget = luxuryTripCeiling;
    notes.push(`Budget optimized to an ultra-luxury 5-star experience tier (${formatMoneyForPrompt(calibratedBudget, code)}).`);
  }

  return {
    calibratedDays,
    calibratedBudget,
    calibrationNote: notes.length > 0 ? notes.join(' ') : undefined
  };
}

function buildSingleBlueprintPrompt(
  destination: string,
  daysCount: number,
  partyType: string,
  vibes: string[],
  budget: number,
  currency: string,
  paceType: 'balanced' | 'fast',
  specialInstructions?: string,
  centerCoordinates?: [number, number]
): string {
  const isBalanced = paceType === 'balanced';
  const paceDirective = isBalanced
    ? `PACE: Balanced & Harmonious (2-3 top-tier attractions & authentic dining per day, comfortable exploration, no rushed transitions).`
    : `PACE: Fast-Paced & Action-Packed (3-4 must-see landmarks per day, early morning starts, viewpoints, vibrant evening markets).`;

  const coordHint = centerCoordinates
    ? `Destination Center: [${centerCoordinates[0]}, ${centerCoordinates[1]}]. For every activity, provide REAL GPS coordinates near this center.`
    : `Provide accurate decimal GPS coordinates [lat, lng] situated in ${destination}.`;

  return `You are a world-class luxury travel curator and master itinerary architect for TripTrail.
YOUR HIGHEST DIRECTIVE:
1. ONLY REAL PLACES: Every single place, landmark, temple, viewpoint, market, and cafe MUST be a real, verified, famous location in ${destination}.
2. STRICTLY NO GENERIC PLACEHOLDERS: Never use fabricated names like "Historic Museum", "Local Cafe", "City Park", "Local Market", "Nearby Temple". Always use official real-world names.
3. ROUTE OPTIMIZATION & ZERO BACKTRACKING:
   - For each day, cluster activities in the same neighborhood or district (within close travel proximity).
   - Sequence activities along a smooth, direct travel route (Morning -> Afternoon -> Evening) with minimal travel distance and zero zig-zagging back and forth across town.
   - For multi-region itineraries, structure days in a continuous geographical progression (e.g. North-to-South or West-to-East) without chaotic back-and-forth travel between distant cities.
4. ${paceDirective}
5. ${coordHint}

Generate a complete, non-repetitive ${daysCount}-day ${isBalanced ? 'Balanced' : 'Fast-Paced'} trip blueprint for:
- Destination: ${destination}
- Duration: EXACTLY ${daysCount} distinct days (Day 1 through Day ${daysCount})
- Travel Group: ${partyType}
- Target Budget: ${currency} ${budget.toLocaleString('en-IN')}
- Desired Vibes: ${vibes.join(', ') || 'General Discovery, Culture & Highlights'}
${specialInstructions ? `- Special User Requests: "${specialInstructions}"` : ''}

Output ONLY valid JSON matching this schema:
{
  "blueprint": {
    "id": "blueprint_${isBalanced ? 'balanced' : 'fast'}",
    "title": "${isBalanced ? `The ${destination} Signature Experience` : `The ${destination} High-Energy Sprint`}",
    "subtitle": "${isBalanced ? 'Curated iconic highlights & authentic local culture' : 'Action-packed must-see landmarks & vibrant evening spots'}",
    "style": "${isBalanced ? 'Balanced Trail' : 'Fast-Paced Explorer'}",
    "pace": "${isBalanced ? 'Balanced' : 'Active'}",
    "budget": ${Math.round(budget)},
    "estimatedCost": "${currency} ${Math.round(budget).toLocaleString('en-IN')}",
    "highlights": ["Highlight 1", "Highlight 2", "Highlight 3"],
    "keyLocations": ["Top Real Landmark 1", "Top Real Landmark 2", "Top Real Landmark 3"],
    "days": [
      {
        "dayNumber": 1,
        "title": "Day 1 Title",
        "theme": "Day Theme",
        "activities": [
          {
            "id": "act_1_1",
            "name": "Exact Real Place Name",
            "locationName": "Real Neighborhood in ${destination}",
            "category": "culture",
            "coordinates": [${centerCoordinates ? centerCoordinates[0] : 0.0}, ${centerCoordinates ? centerCoordinates[1] : 0.0}],
            "durationMinutes": 120,
            "timeOfDay": "morning",
            "notes": "Activities: What to do.\\nTips: Practical insider tip.",
            "costEstimate": "₹500"
          }
        ]
      }
    ]
  }
}`;
}

async function fetchGroqSingleBlueprint(
  groqApiKey: string,
  prompt: string
): Promise<any> {
  for (const model of GROQ_CANDIDATE_MODELS) {
    try {
      const resp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${groqApiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: 'You are a master luxury travel curator for TripTrail. Return ONLY strict valid JSON.' },
            { role: 'user', content: prompt }
          ],
          response_format: { type: 'json_object' },
          max_tokens: 4500,
          temperature: 0.5
        }),
        signal: AbortSignal.timeout(25000)
      });

      if (resp.ok) {
        const data: any = await resp.json();
        const content = data?.choices?.[0]?.message?.content;
        if (content && content.trim()) {
          const clean = content.replace(/```json/gi, '').replace(/```/g, '').trim();
          const parsed = JSON.parse(clean);
          const bp = parsed.blueprint || parsed.blueprints?.[0] || parsed;
          if (bp && Array.isArray(bp.days) && bp.days.length > 0) {
            return bp;
          }
        }
      }
    } catch (err) {
      console.warn(`[Backend Groq] Model ${model} failed, trying next...`, err);
    }
  }
  return null;
}

async function isEligibleUser(req: Request): Promise<boolean> {
  if (!req.user) return false;
  const user = await prisma.user.findUnique({ where: { id: req.user.id }, select: { email: true, isEmailVerified: true } });
  return !!user && user.isEmailVerified && user.email.toLowerCase() !== 'demo@roamcanvas.app';
}

export async function getAIBlueprintQuota(req: Request, res: Response): Promise<void> {
  try {
    if (!await isEligibleUser(req)) {
      res.status(403).json({ success: false, error: 'Sign in with a personal account to use AI trip generation.' });
      return;
    }
    res.json({ success: true, quota: await getAIQuota(req, res) });
  } catch {
    res.status(503).json({ success: false, error: 'AI quota is temporarily unavailable.' });
  }
}

export async function generateAIBlueprints(req: Request, res: Response): Promise<void> {
  const startTime = Date.now();
  const userId = req.user!.id;
  let quotaReserved = false;

  try {
    const body = aiGenerateSchema.parse(req.body);
    if (!await isEligibleUser(req)) {
      res.status(403).json({ success: false, error: 'Sign in with a personal account to use AI trip generation.' });
      return;
    }

    const groqApiKey = env.GROQ_API_KEY;

    if (!groqApiKey) {
      res.status(503).json({
        success: false,
        error: 'AI generation is not configured on the server.'
      });
      return;
    }

    const { code: cleanCurrency } = normalizeCurrency(body.currency);
    const quota = await reserveAIGeneration(req, res);
    quotaReserved = true;

    const calibration = calibrateTripParameters(body.destination, body.daysCount, body.budget, cleanCurrency);

    const balancedPrompt = buildSingleBlueprintPrompt(
      body.destination,
      calibration.calibratedDays,
      body.partyType,
      body.vibes,
      Math.round(calibration.calibratedBudget * 0.95),
      cleanCurrency,
      'balanced',
      body.specialInstructions,
      body.centerCoordinates
    );

    const fastPrompt = buildSingleBlueprintPrompt(
      body.destination,
      calibration.calibratedDays,
      body.partyType,
      body.vibes,
      Math.round(calibration.calibratedBudget * 1.05),
      cleanCurrency,
      'fast',
      body.specialInstructions,
      body.centerCoordinates
    );

    const [balancedBp, fastBp] = await Promise.all([
      fetchGroqSingleBlueprint(groqApiKey, balancedPrompt),
      fetchGroqSingleBlueprint(groqApiKey, fastPrompt)
    ]);

    const blueprints = [balancedBp, fastBp].filter(Boolean);

    if (blueprints.length === 0) {
      throw new Error('All Groq candidate models failed to generate content');
    }

    const durationMs = Date.now() - startTime;
    try {
      await prisma.aILog.create({
        data: {
          userId: userId || null,
          destination: body.destination,
          daysCount: calibration.calibratedDays,
          modelUsed: 'groq:parallel',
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
      calibrationNote: calibration.calibrationNote,
      meta: {
        modelUsed: 'groq:parallel',
        durationMs,
        quota
      }
    });
  } catch (error: any) {
    if (error instanceof AIQuotaExceeded) {
      res.status(429).json({ success: false, limitReached: true, error: error.message });
      return;
    }
    if (quotaReserved) {
      await releaseAIGeneration(req, res);
    }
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

    res.status(502).json({
      success: false,
      error: error?.message || 'Failed to generate AI trip blueprints'
    });
  }
}
