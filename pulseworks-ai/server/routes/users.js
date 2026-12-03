import { Router } from "express";
import { z } from "zod";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = Router();
router.use(protect, authorize("admin"));

const userFields = {
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  role: z.enum(["member", "admin"]),
  active: z.boolean(),
};

const createUserSchema = z.object({
  name: userFields.name,
  email: userFields.email,
  password: z.string().min(8).max(128),
  role: userFields.role.optional(),
  active: userFields.active.optional(),
}).strict();
const updateUserSchema = z.object(userFields).partial().strict().refine(
  (value) => Object.keys(value).length > 0,
  "Provide at least one user field to update."
);
const serialize = ({ _id, password, ...user }) => ({ ...user, id: _id.toString() });
const validId = (id) => mongoose.isValidObjectId(id);

router.get("/", async (_req, res) => {
  const users = await User.find().sort({ createdAt: -1 }).limit(200).lean();
  res.json({ data: users.map(serialize) });
});


router.get("/:id", async (req, res) => {
  if (!validId(req.params.id)) {
    return res.status(400).json({
      error: {
        message: "Invalid user id."
      }
    });
  }

  const user = await User.findById(req.params.id).lean();

  if (!user) {
    return res.status(404).json({
      error: {
        message: "User not found."
      }
    });
  }

  res.json({
    data: serialize(user)
  });
});

router.post("/", async (req, res) => {
  const input = createUserSchema.parse(req.body);
  const user = await User.create({
    ...input,
    password: await bcrypt.hash(input.password, 12),
  });
  res.status(201).json({ data: serialize(user.toObject()) });
});

router.patch("/:id", async (req, res) => {
  if (!validId(req.params.id)) {
    return res.status(400).json({ error: { message: "Invalid user id." } });
  }
  const input = updateUserSchema.parse(req.body);
  const user = await User.findByIdAndUpdate(req.params.id, input, {
    returnDocument: "after",
    runValidators: true,
    context: "query",
  }).lean();
  if (!user) return res.status(404).json({ error: { message: "User not found." } });
  res.json({ data: serialize(user) });
});

router.delete("/:id", async (req, res) => {
  if (!validId(req.params.id)) {
    return res.status(400).json({ error: { message: "Invalid user id." } });
  }
  const user = await User.findByIdAndDelete(req.params.id).lean();
  if (!user) return res.status(404).json({ error: { message: "User not found." } });
  res.json({ data: { id: user._id.toString() } });
});

export default router;
