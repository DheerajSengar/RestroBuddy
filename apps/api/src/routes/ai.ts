import { Router } from 'express';
import { z } from 'zod';
import { getConfig } from '../config.js';
import { getDb } from '../db/client.js';
import { getAiWaiterRecommendation } from '../services/aiWaiter.js';

const router = Router();

const querySchema = z.object({
  query: z.string().min(2).max(300),
});

router.post('/recommend', async (req, res) => {
  const parsed = querySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide a question or preference (at least 2 characters).' });
    return;
  }

  const db = getDb();
  const { openAiApiKey } = getConfig();
  const result = await getAiWaiterRecommendation(db, parsed.data.query, openAiApiKey);
  res.json(result);
});

export default router;
