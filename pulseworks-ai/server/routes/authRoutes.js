import { Router } from "express";

import {
  register,
  login,
  logout,
  getMe,
} from "../controllers/authController.js";

import {
  protect,
  authorize,
} from "../middleware/authMiddleware.js";

const router = Router();

router.post("/register", register);

router.post("/login", login);

router.post("/logout", logout);

router.get("/me", protect, getMe);

router.get(
  "/admin-test",
  protect,
  authorize("admin"),
  (req, res) => {
    res.json({
      msg: "Welcome Admin! You have access to this route.",
      user: req.user,
    });
  }
);

export default router;