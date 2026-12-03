import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import User from "../models/User.js";

const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  password: z.string().min(8).max(128),
}).strict();

const loginSchema = z.object({
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  password: z.string().min(1).max(128),
}).strict();

const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  path: "/",
});

const setAuthCookie = (res, user) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET must be configured before authentication can be used.");
  }

  const token = jwt.sign(
    { userId: user._id.toString() },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "1d" }
  );

  res.cookie("token", token, cookieOptions());
};

const publicUser = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  role: user.role,
});

export const register = async (req, res, next) => {
  try {
    const { name, email, password } = registerSchema.parse(req.body);
    const existingUser = await User.findOne({ email }).select("_id");

    if (existingUser) {
      return res.status(409).json({
        error: { message: "An account with that email already exists." },
      });
    }

    const user = await User.create({
      name,
      email,
      password: await bcrypt.hash(password, 12),
      role: "member",
    });

    setAuthCookie(res, user);
    return res.status(201).json({
      data: {
        message: "Registration successful.",
        user: publicUser(user),
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        error: { message: "An account with that email already exists." },
      });
    }
    return next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = loginSchema.parse(req.body);
    const user = await User.findOne({ email, active: { $ne: false } })
      .select("+password");

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({
        error: { message: "Invalid email or password." },
      });
    }

    setAuthCookie(res, user);
    return res.json({
      data: {
        message: "Login successful.",
        user: publicUser(user),
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const logout = (_req, res) => {
  res.clearCookie("token", cookieOptions());
  return res.json({
    data: { message: "Logout successful." },
  });
};

export const getMe = async (req, res) => {
  const user = await User.findById(req.user.userId)
    .select("name email role")
    .lean();

  if (!user) {
    return res.status(404).json({
      error: { message: "User not found." },
    });
  }

  return res.json({
    data: {
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
      },
    },
  });
};
