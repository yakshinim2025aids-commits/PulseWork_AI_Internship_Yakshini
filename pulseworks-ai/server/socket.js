import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { z } from "zod";
import DirectMessage from "./models/DirectMessage.js";
import User from "./models/User.js";

const directMessageSchema = z.object({
  recipientId: z.string().regex(/^[a-f\d]{24}$/i),
  content: z.string().trim().min(1).max(1000),
}).strict();

const parseCookies = (cookieHeader = "") => {
  return Object.fromEntries(
    cookieHeader
      .split(";")
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => {
        const index = part.indexOf("=");

        if (index === -1) {
          return [part, ""];
        }

        const name = part.slice(0, index).trim();
        const value = part.slice(index + 1).trim();

        return [name, decodeURIComponent(value)];
      })
  );
};

export const initializeSocket = (server) => {
  const allowedOrigins = new Set(
    (
      process.env.FRONTEND_ORIGINS ||
      "http://localhost:5173,http://127.0.0.1:5173"
    )
      .split(",")
      .map((origin) => origin.trim())
      .filter(Boolean)
  );

  const isLocalDevelopmentOrigin = (origin) =>
    process.env.NODE_ENV !== "production" &&
    /^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/.test(origin);

  const io = new Server(server, {
    cors: {
      origin(origin, callback) {
        if (
          !origin ||
          allowedOrigins.has(origin) ||
          isLocalDevelopmentOrigin(origin)
        ) {
          return callback(null, true);
        }

        return callback(
          new Error("Origin is not allowed by Socket.IO CORS.")
        );
      },
      credentials: true,
    },
  });

  // Authenticate every Socket.IO connection
  // using the JWT stored in the HttpOnly cookie.
  io.use(async (socket, next) => {
    try {
      const cookieHeader = socket.handshake.headers.cookie || "";

      const cookies = parseCookies(cookieHeader);
      const token = cookies.token;

      if (!token) {
        console.error("Socket authentication failed: no token.");
        return next(new Error("Authentication required."));
      }

      if (!process.env.JWT_SECRET) {
        console.error(
          "Socket authentication failed: JWT_SECRET is missing."
        );
        return next(new Error("Authentication configuration error."));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      if (
        !decoded ||
        typeof decoded === "string" ||
        !decoded.userId
      ) {
        console.error(
          "Socket authentication failed: invalid token."
        );
        return next(new Error("Invalid authentication token."));
      }

      if (!mongoose.isValidObjectId(decoded.userId)) {
        return next(new Error("Invalid authentication token."));
      }

      const user = await User.findById(decoded.userId)
        .select("active")
        .lean();

      if (!user || user.active === false) {
        return next(new Error("Your account is unavailable."));
      }

      socket.userId = user._id.toString();

      return next();
    } catch (error) {
      console.error(
        "Socket authentication error:",
        error.message
      );

      return next(new Error("Authentication failed."));
    }
  });

  io.on("connection", (socket) => {
    console.log(
      "Authenticated socket connected:",
      socket.id
    );

    console.log("User ID:", socket.userId);

    // Create a private room for this user.
    socket.join(`user:${socket.userId}`);

    socket.on("direct_message:send", async (input, acknowledge) => {
      const respond =
        typeof acknowledge === "function" ? acknowledge : () => {};
      const parsed = directMessageSchema.safeParse(input);

      if (!parsed.success) {
        respond({ error: "Enter a message of up to 1000 characters." });
        return;
      }

      const recipientId = parsed.data.recipientId.toLowerCase();
      const { content } = parsed.data;

      if (
        recipientId === socket.userId ||
        !mongoose.isValidObjectId(recipientId)
      ) {
        respond({ error: "Choose a valid teammate to message." });
        return;
      }

      try {
        const recipient = await User.findOne({
          _id: recipientId,
          active: { $ne: false },
        })
          .select("_id")
          .lean();

        if (!recipient) {
          respond({ error: "This teammate is unavailable." });
          return;
        }

        const saved = await DirectMessage.create({
          sender: socket.userId,
          recipient: recipientId,
          content,
        });
        const message = {
          id: saved._id.toString(),
          senderId: socket.userId,
          recipientId,
          content: saved.content,
          createdAt: saved.createdAt,
        };

        io.to(`user:${recipientId}`).emit("direct_message:new", message);
        io.to(`user:${socket.userId}`).emit("direct_message:new", message);
        respond({ data: message });
      } catch (error) {
        console.error("Unable to save direct message:", error);
        respond({ error: "Your message could not be sent. Please try again." });
      }
    });

    socket.on("disconnect", (reason) => {
      console.log(
        "Socket disconnected:",
        socket.id,
        "Reason:",
        reason
      );
    });
  });

  return io;
};