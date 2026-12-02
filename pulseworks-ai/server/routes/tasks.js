import { Router } from "express";
import mongoose from "mongoose";
import Task from "../models/Task.js";
import { taskSchema, taskUpdateSchema } from "../../src/schemas/task.js";
import upload from "../middleware/upload.js";
import cloudinary from "../../src/config/cloudinary.js";

const router = Router();

const serialize = ({ _id, ...task }) => ({
  ...task,
  id: _id.toString(),
});

const validId = (id) => mongoose.isValidObjectId(id);

// GET all tasks
router.get("/", async (_req, res) => {
  const tasks = await Task.find()
    .sort({ createdAt: -1 })
    .limit(200)
    .lean();

  res.json({ data: tasks.map(serialize) });
});

// CREATE task
router.post("/", async (req, res) => {
  const input = taskSchema.parse(req.body);

  const task = await Task.create(input);

  res.status(201).json({
    data: serialize(task.toObject()),
  });
});

// UPDATE task
router.patch("/:id", async (req, res) => {
  if (!validId(req.params.id)) {
    return res.status(400).json({
      error: {
        message: "Invalid task id.",
      },
    });
  }

  const input = taskUpdateSchema.parse(req.body);

  const task = await Task.findByIdAndUpdate(
    req.params.id,
    input,
    {
      returnDocument: "after",
      runValidators: true,
      context: "query",
    }
  ).lean();

  if (!task) {
    return res.status(404).json({
      error: {
        message: "Task not found.",
      },
    });
  }

  res.json({
    data: serialize(task),
  });
});

// DELETE task
router.delete("/:id", async (req, res) => {
  if (!validId(req.params.id)) {
    return res.status(400).json({
      error: {
        message: "Invalid task id.",
      },
    });
  }

  const task = await Task.findByIdAndDelete(req.params.id).lean();

  if (!task) {
    return res.status(404).json({
      error: {
        message: "Task not found.",
      },
    });
  }

  res.json({
    data: {
      id: task._id.toString(),
    },
  });
});

// UPLOAD TASK ATTACHMENT
router.post(
  "/:id/attachment",
  upload.single("attachment"),
  async (req, res, next) => {
    try {
      // Check task ID
      if (!validId(req.params.id)) {
        return res.status(400).json({
          error: {
            message: "Invalid task id.",
          },
        });
      }

      // Check whether task exists
      const task = await Task.findById(req.params.id);

      if (!task) {
        return res.status(404).json({
          error: {
            message: "Task not found.",
          },
        });
      }

      // Check whether image was uploaded
      if (!req.file) {
        return res.status(400).json({
          error: {
            message: "Image attachment is required.",
          },
        });
      }

      // Upload image to Cloudinary
      const result = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: "pulseworks/tasks",
            resource_type: "image",
          },
          (error, result) => {
            if (error) {
              reject(error);
            } else {
              resolve(result);
            }
          }
        );

        stream.end(req.file.buffer);
      });

      // Save HTTPS Cloudinary URL in MongoDB
      task.attachmentUrl = result.secure_url;

      await task.save();

      res.status(200).json({
        message: "Task attachment uploaded successfully.",
        data: serialize(task.toObject()),
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;