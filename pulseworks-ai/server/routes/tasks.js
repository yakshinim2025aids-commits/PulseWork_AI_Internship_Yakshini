import { Router } from "express";
import mongoose from "mongoose";
import Task from "../models/Task.js";
import { taskSchema, taskUpdateSchema } from "../../src/schemas/task.js";
import upload from "../middleware/upload.js";
import cloudinary from "../../src/config/cloudinary.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { indexAttachment } from "../services/documentQa.js";

const router = Router();

const serialize = ({ _id, ...task }) => ({
  ...task,
  id: _id.toString(),
});

const validId = (id) => mongoose.isValidObjectId(id);

// GET all tasks
// Any logged-in user can view their own tasks
router.get("/", protect, async (req, res) => {
  const tasks = await Task.find({
    createdBy: req.user.userId,
  })
    .sort({ createdAt: -1 })
    .limit(200)
    .lean();

  res.json({ data: tasks.map(serialize) });
});
// CREATE task
// Members and admins can create tasks
router.post(
  "/",
  protect,
  authorize("member", "admin"),
  async (req, res) => {
    const input = taskSchema.parse(req.body);

    const task = await Task.create({
  ...input,
  createdBy: req.user.userId,
});

const io = req.app.get("io");

io.to(`user:${req.user.userId}`).emit("task_created", {
  task: serialize(task),
  message: `Task "${task.title}" was created.`,
});

    res.status(201).json({
      data: serialize(task.toObject()),
    });
  }
);

// UPDATE task
// Members and admins can update tasks
router.patch(
  "/:id",
  protect,
  authorize("member", "admin"),
  async (req, res) => {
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
  }
);

// DELETE task
// ONLY admins can delete tasks
router.delete(
  "/:id",
  protect,
  authorize("admin"),
  async (req, res) => {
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
  }
);

// UPLOAD TASK ATTACHMENT
// Members and admins can upload attachments
router.post(
  "/:id/attachment",
  protect,
  authorize("member", "admin"),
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
      const task = await Task.findOne({
        _id: req.params.id,
        createdBy: req.user.userId,
      });

      if (!task) {
        return res.status(404).json({
          error: {
            message: "Task not found.",
          },
        });
      }

      // Check whether a file was uploaded
      if (!req.file) {
        return res.status(400).json({
          error: {
            message: "An attachment is required.",
          },
        });
      }

      // Upload the attachment to Cloudinary
      const result = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: "pulseworks/tasks",
            resource_type: req.file.mimetype.startsWith("image/")
              ? "image"
              : "raw",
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
      task.attachmentName = req.file.originalname;
      task.attachmentType = req.file.mimetype;

      if (!req.file.mimetype.startsWith("image/")) {
        const indexed = await indexAttachment({
          task,
          fileBuffer: req.file.buffer,
          fileName: req.file.originalname,
          mimeType: req.file.mimetype,
        });
        task.attachmentChunks = indexed.chunks;
      } else {
        task.attachmentChunks = [];
      }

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