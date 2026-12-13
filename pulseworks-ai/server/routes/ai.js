import { Router } from "express";
import { z } from "zod";
import { summarizeTask } from "../services/aiTaskSummarizer.js";
import aiRateLimiter from "../middleware/aiRateLimiter.js";
import mongoose from "mongoose";
import Task from "../models/Task.js";
import { askAttachmentQuestion } from "../services/documentQa.js";
import { protect } from "../middleware/authMiddleware.js";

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

const askSchema = z.object({ question: z.string().trim().min(2).max(2000) }).strict();

router.post(
  "/tasks/:id/ask",
  protect,
  aiRateLimiter,
  async (req, res, next) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ error: { message: "Invalid task id." } });
      }
      const { question } = askSchema.parse(req.body);
      const task = await Task.findOne({
        _id: req.params.id,
        createdBy: req.user.userId,
      });
      if (!task) {
        return res.status(404).json({ error: { message: "Task not found." } });
      }
      const answer = await askAttachmentQuestion(task, question);
      return res.json({
        data: {
          answer,
          attachmentName: task.attachmentName,
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;