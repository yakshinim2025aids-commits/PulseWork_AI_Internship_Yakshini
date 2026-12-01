import { Router } from "express";
import mongoose from "mongoose";
import Task from "../models/Task.js";
import { taskSchema, taskUpdateSchema } from "../../src/schemas/task.js";

const router = Router();

const serialize = ({ _id, ...task }) => ({ ...task, id: _id.toString() });
const validId = (id) => mongoose.isValidObjectId(id);

router.get("/", async (_req, res) => {
  const tasks = await Task.find().sort({ createdAt: -1 }).limit(200).lean();
  res.json({ data: tasks.map(serialize) });
});

router.post("/", async (req, res) => {
  const input = taskSchema.parse(req.body);
  const task = await Task.create(input);
  res.status(201).json({ data: serialize(task.toObject()) });
});

router.patch("/:id", async (req, res) => {
  if (!validId(req.params.id)) {
    return res.status(400).json({ error: { message: "Invalid task id." } });
  }
  const input = taskUpdateSchema.parse(req.body);
  const task = await Task.findByIdAndUpdate(req.params.id, input, {
    new: true,
    runValidators: true,
    context: "query",
  }).lean();
  if (!task) return res.status(404).json({ error: { message: "Task not found." } });
  res.json({ data: serialize(task) });
});

router.delete("/:id", async (req, res) => {
  if (!validId(req.params.id)) {
    return res.status(400).json({ error: { message: "Invalid task id." } });
  }
  const task = await Task.findByIdAndDelete(req.params.id).lean();
  if (!task) return res.status(404).json({ error: { message: "Task not found." } });
  res.json({ data: { id: task._id.toString() } });
});

export default router;
