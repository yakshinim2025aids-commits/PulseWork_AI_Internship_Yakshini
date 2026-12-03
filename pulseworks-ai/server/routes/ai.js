import { Router } from "express";
import { z } from "zod";
import { summarizeTask } from "../services/aiTaskSummarizer.js";
import aiRateLimiter from "../middleware/aiRateLimiter.js";

const router = Router();

const summarizeSchema = z
  .object({
    title: z.string().trim().min(1).max(200),
    description: z.string().trim().max(5000).optional().default(""),
  })
  .strict();

router.post(
  "/summarize-task",
  aiRateLimiter,
  async (req, res, next) => {
    try {
      const { title, description } = summarizeSchema.parse(req.body);

      const summary = await summarizeTask({
        title,
        description,
      });

      return res.json({
        data: {
          summary,
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;