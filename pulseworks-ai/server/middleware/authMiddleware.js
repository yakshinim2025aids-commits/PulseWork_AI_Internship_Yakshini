import jwt from "jsonwebtoken";
import User from "../models/User.js";

export const protect = async (req, res, next) => {
  const token = req.cookies?.token;

  if (!token || !process.env.JWT_SECRET) {
    return res.status(401).json({
      error: { message: "Please log in to continue." },
    });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({
      error: { message: "Your session is invalid or has expired." },
    });
  }

  if (typeof decoded === "string" || !decoded.userId) {
    return res.status(401).json({
      error: { message: "Your session is invalid or has expired." },
    });
  }

  const user = await User.findById(decoded.userId)
    .select("role active")
    .lean();

  if (!user || user.active === false) {
    return res.status(401).json({
      error: { message: "Your account is unavailable. Please log in again." },
    });
  }

  req.user = { userId: user._id.toString(), role: user.role };
  return next();
};

export const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        error: { message: "Please log in to continue." },
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: { message: "You do not have permission to perform this action." },
      });
    }

    return next();
  };
};