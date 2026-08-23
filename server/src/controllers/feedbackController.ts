import { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';

const feedbackSchema = z.object({
  email: z.string().email().optional(),
  category: z.string().default('general'),
  rating: z.number().int().min(1).max(5).default(5),
  comments: z.string().min(1, 'Comments are required')
});

export async function submitFeedback(req: Request, res: Response): Promise<void> {
  const userId = req.user?.id;
  const body = feedbackSchema.parse(req.body);

  const feedback = await prisma.feedback.create({
    data: {
      userId: userId || null,
      email: body.email,
      category: body.category,
      rating: body.rating,
      comments: body.comments
    }
  });

  res.status(201).json({
    success: true,
    feedback
  });
}
