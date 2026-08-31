import { Request, Response } from 'express';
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

const GROQ_CANDIDATE_MODELS = [
  'qwen/qwen3.8-27b',
  'openai/gpt-oss-120b',
  'qwen/qwen3.6-27b',
  'groq/compound'
];

function calibrateTripParameters(
  destination: string,
  requestedDays: number,
  requestedBudget: number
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

  const minTripFloor = 2500 * calibratedDays;
  const luxuryTripCeiling = 45000 * calibratedDays;

  if (calibratedBudget <= 0 || calibratedBudget < minTripFloor * 0.4) {
    calibratedBudget = minTripFloor;
    notes.push(`Budget calibrated to a realistic explorer tier for ${destination} (₹${calibratedBudget.toLocaleString('en-IN')}).`);
  } else if (calibratedBudget > luxuryTripCeiling * 8) {
    calibratedBudget = luxuryTripCeiling;
    notes.push(`Budget optimized to an ultra-luxury 5-star experience tier (₹${calibratedBudget.toLocaleString('en-IN')}).`);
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
- Target Budget: INR ₹${budget.toLocaleString('en-IN')}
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
    "estimatedCostINR": "₹${Math.round(budget).toLocaleString('en-IN')}",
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

const MAX_FREE_AI_CREDITS = 5;

export interface ClientIdentifiers {
  userId?: string;
  deviceFingerprint: string;
  ipAddress: string;
}

export function extractClientIdentifiers(req: Request): ClientIdentifiers {
  const userId = req.user?.id || ((req.body?.userId as string) || '').trim() || undefined;
  const rawFingerprint = (req.headers['x-device-fingerprint'] as string) || (req.body?.deviceFingerprint as string) || '';
  const deviceFingerprint = rawFingerprint.trim() || 'unknown_device';

  const forwarded = req.headers['x-forwarded-for'];
  const ipAddress = typeof forwarded === 'string'
    ? forwarded.split(',')[0].trim()
    : req.socket.remoteAddress || '127.0.0.1';

  return {
    userId,
    deviceFingerprint,
    ipAddress
  };
}

export async function calculateAIQuota(identifiers: ClientIdentifiers): Promise<{
  used: number;
  max: number;
  remaining: number;
  isLimitReached: boolean;
}> {
  const { userId, deviceFingerprint, ipAddress } = identifiers;
  const isLocalIp = ipAddress === '127.0.0.1' || ipAddress === 'localhost' || ipAddress.startsWith('192.168.') || ipAddress.startsWith('10.');

  let userCount = 0;
  let deviceCount = 0;
  let ipCount = 0;

  if (userId) {
    const userRecords = await prisma.aIUsageQuota.findMany({
      where: { userId }
    });
    userCount = userRecords.reduce((sum, r) => sum + r.count, 0);

    const aiLogCount = await prisma.aILog.count({
      where: { userId, success: true }
    });
    userCount = Math.max(userCount, aiLogCount);
  }

  if (deviceFingerprint && deviceFingerprint !== 'unknown_device') {
    const deviceRecords = await prisma.aIUsageQuota.findMany({
      where: { deviceFingerprint }
    });
    deviceCount = deviceRecords.reduce((sum, r) => sum + r.count, 0);
  }

  if (!isLocalIp && ipAddress) {
    const ipRecords = await prisma.aIUsageQuota.findMany({
      where: { ipAddress }
    });
    ipCount = ipRecords.reduce((sum, r) => sum + r.count, 0);
  }

  const effectiveUsage = Math.max(userCount, deviceCount, ipCount);
  const remaining = Math.max(0, MAX_FREE_AI_CREDITS - effectiveUsage);
  const isLimitReached = effectiveUsage >= MAX_FREE_AI_CREDITS;

  return {
    used: effectiveUsage,
    max: MAX_FREE_AI_CREDITS,
    remaining,
    isLimitReached
  };
}

export async function recordAIQuotaUsage(identifiers: ClientIdentifiers): Promise<void> {
  const { userId, deviceFingerprint, ipAddress } = identifiers;

  try {
    await prisma.aIUsageQuota.create({
      data: {
        userId: userId || null,
        deviceFingerprint,
        ipAddress,
        count: 1
      }
    });
  } catch (err) {
    console.warn('[AI Quota] Failed to record usage quota:', err);
  }
}

export async function getAICredits(req: Request, res: Response): Promise<void> {
  const identifiers = extractClientIdentifiers(req);
  const quota = await calculateAIQuota(identifiers);

  res.json({
    success: true,
    ...quota
  });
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
        })
      });

      if (resp.ok) {
        const data: any = await resp.json();
        const content = data?.choices?.[0]?.message?.content;
        if (content && content.trim()) {
          const clean = content.replace(/```json/gi, '').replace(/```/g, '').trim();
          const parsed = JSON.parse(clean);
          return parsed.blueprint || parsed.blueprints?.[0] || parsed;
        }
      }
    } catch (err) {
      console.warn(`[Backend Groq] Model ${model} failed, trying next...`, err);
    }
  }
  return null;
}

export async function generateAIBlueprints(req: Request, res: Response): Promise<void> {
  const startTime = Date.now();
  const identifiers = extractClientIdentifiers(req);
  const userId = identifiers.userId;

  try {
    const body = aiGenerateSchema.parse(req.body);

    const quota = await calculateAIQuota(identifiers);
    if (quota.isLimitReached) {
      res.status(429).json({
        success: false,
        error: 'Free AI credits expired. You have reached the limit of 5 free AI trip generations.',
        limitReached: true,
        used: quota.used,
        max: quota.max,
        remaining: 0
      });
      return;
    }

    const groqApiKey = env.GROQ_API_KEY || (req.headers['x-groq-api-key'] as string);

    if (!groqApiKey) {
      res.status(400).json({
        success: false,
        error: 'Groq API key is not configured on the server. Please provide it in server .env or settings.'
      });
      return;
    }

    const calibration = calibrateTripParameters(body.destination, body.daysCount, body.budget);

    const balancedPrompt = buildSingleBlueprintPrompt(
      body.destination,
      calibration.calibratedDays,
      body.partyType,
      body.vibes,
      Math.round(calibration.calibratedBudget * 0.95),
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
    await recordAIQuotaUsage(identifiers);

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
        remainingCredits: Math.max(0, quota.remaining - 1),
        usedCredits: quota.used + 1,
        maxCredits: MAX_FREE_AI_CREDITS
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
