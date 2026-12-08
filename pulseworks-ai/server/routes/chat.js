import { Router } from "express";
import mongoose from "mongoose";
import DirectMessage from "../models/DirectMessage.js";
import User from "../models/User.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();

router.use(protect);

router.get("/contacts", async (req, res) => {
  const currentUserId = new mongoose.Types.ObjectId(req.user.userId);
  const recentMessages = await DirectMessage.aggregate([
    {
      $match: {
        $or: [
          { sender: currentUserId },
          { recipient: currentUserId },
        ],
      },
    },
    { $sort: { createdAt: -1, _id: -1 } },
    {
      $group: {
        _id: {
          $cond: [
            { $eq: ["$sender", currentUserId] },
            "$recipient",
            "$sender",
          ],
        },
        lastMessage: { $first: "$content" },
        lastMessageAt: { $first: "$createdAt" },
      },
    },
  ]);
  const recentByUser = new Map(
    recentMessages.map((message) => [message._id.toString(), message])
  );
  const users = await User.find({
    _id: { $ne: req.user.userId },
    active: { $ne: false },
  })
    .select("name role")
    .sort({ name: 1 })
    .limit(200)
    .lean();

  const contacts = users.map((user) => {
    const recentMessage = recentByUser.get(user._id.toString());

    return {
      id: user._id.toString(),
      name: user.name,
      role: user.role,
      lastMessage: recentMessage?.lastMessage || "",
      lastMessageAt: recentMessage?.lastMessageAt || null,
    };
  });

  contacts.sort((first, second) => {
    const firstTime = first.lastMessageAt
      ? new Date(first.lastMessageAt).getTime()
      : 0;
    const secondTime = second.lastMessageAt
      ? new Date(second.lastMessageAt).getTime()
      : 0;

    return secondTime - firstTime || first.name.localeCompare(second.name);
  });

  res.json({ data: contacts });
});

router.get("/:userId/messages", async (req, res) => {
  const { userId } = req.params;
  const contactId = userId.toLowerCase();

  if (!mongoose.isValidObjectId(userId) || contactId === req.user.userId) {
    return res.status(400).json({
      error: { message: "Choose a valid teammate." },
    });
  }

  const contact = await User.findOne({
    _id: contactId,
    active: { $ne: false },
  })
    .select("_id")
    .lean();

  if (!contact) {
    return res.status(404).json({
      error: { message: "Teammate not found." },
    });
  }

  const messages = await DirectMessage.find({
    $or: [
      { sender: req.user.userId, recipient: contactId },
      { sender: contactId, recipient: req.user.userId },
    ],
  })
    .sort({ createdAt: -1, _id: -1 })
    .limit(100)
    .lean();

  res.json({
    data: messages.reverse().map((message) => ({
      id: message._id.toString(),
      senderId: message.sender.toString(),
      recipientId: message.recipient.toString(),
      content: message.content,
      createdAt: message.createdAt,
    })),
  });
});

export default router;
