import { initializeSocket } from "./socket.js";
import { createServer } from "http";
import "dotenv/config";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import mongoose from "mongoose";
import { ZodError } from "zod";
import cookieParser from "cookie-parser";

import aiRoutes from "./routes/ai.js";
import tasksRouter from "./routes/tasks.js";
import usersRouter from "./routes/users.js";
import authRoutes from "./routes/authRoutes.js";
import chatRouter from "./routes/chat.js";

const app = express();
export { app };

const server = createServer(app);
const port = Number(process.env.PORT) || 4000;
const io = initializeSocket(server);

app.set("io", io);

/* =========================================================
   BASIC SERVER CONFIGURATION
========================================================= */

app.disable("x-powered-by");
app.set("trust proxy", 1);

app.use((req, res, next) => {
  const forwardedProto = req.headers["x-forwarded-proto"];

  if (
    process.env.NODE_ENV === "production" &&
    forwardedProto &&
    forwardedProto !== "https"
  ) {
    return res.redirect(308, `https://${req.get("host")}${req.originalUrl}`);
  }

  next();
});

/* =========================================================
   REQUEST LOGGER
========================================================= */

app.use((req, _res, next) => {
  console.log(`REQUEST: ${req.method} ${req.url}`);
  next();
});

/* =========================================================
   SECURITY
========================================================= */

app.use(helmet());

/* =========================================================
   CORS
========================================================= */

const allowedOrigins = new Set(
  (
    process.env.FRONTEND_ORIGINS ||
    "http://localhost:5173,http://127.0.0.1:5173"
  )
    .split(",")
    .map((origin) => origin.trim().replace(/\/$/, ""))
    .filter(Boolean)
);

const isLocalDevelopmentOrigin = (origin) =>
  process.env.NODE_ENV !== "production" &&
  /^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/.test(origin);

app.use(
  cors({
    origin(origin, callback) {
      if (
        !origin ||
        allowedOrigins.has(origin.replace(/\/$/, "")) ||
        isLocalDevelopmentOrigin(origin)
      ) {
        return callback(null, true);
      }

      return callback(new Error("Origin is not allowed by CORS."));
    },
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Accept", "Authorization"],
    credentials: true,
    maxAge: 600,
  })
);

/* =========================================================
   BODY PARSING
========================================================= */

app.use(express.json({ limit: "16kb", strict: true }));

/* =========================================================
   COOKIE PARSER
========================================================= */

app.use(cookieParser());

/* =========================================================
   AUTH ROUTES
========================================================= */

console.log("AUTH ROUTES LOADED");

app.use("/api/auth", authRoutes);

/* =========================================================
   HEALTH CHECK
========================================================= */

app.get("/api/health", (_req, res) => {
  const databaseConnected = mongoose.connection.readyState === 1;

  res.json({
    data: {
      status: databaseConnected ? "ok" : "degraded",
      database: databaseConnected ? "connected" : "disconnected",
    },
  });
});

/* =========================================================
   TASK ROUTES
========================================================= */

app.use("/api/tasks", tasksRouter);

/* =========================================================
   USER ROUTES
========================================================= */

app.use("/api/users", usersRouter);

/* =========================================================
   DIRECT CHAT ROUTES
========================================================= */

app.use("/api/chat", chatRouter);

/* =========================================================
   AI TASK SUMMARIZER ROUTES
========================================================= */

app.use("/api/ai", aiRoutes);

/* =========================================================
   404 HANDLER
========================================================= */

app.use((_req, res) => {
  res.status(404).json({
    error: {
      message: "API route not found.",
    },
  });
});

/* =========================================================
   GLOBAL ERROR HANDLER
========================================================= */

app.use((error, _req, res, _next) => {
  console.error("API request failed:", error);

  /* Zod validation errors */
  if (error instanceof ZodError) {
    return res.status(400).json({
      error: {
        message: "Request validation failed.",
        details: error.issues.map(({ path, message }) => ({
          field: path.join("."),
          message,
        })),
      },
    });
  }

  /* Invalid JSON */
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({
      error: {
        message: "Request body must be valid JSON.",
      },
    });
  }

  /* JSON body too large */
  if (error.type === "entity.too.large") {
    return res.status(413).json({
      error: {
        message: "Request body exceeds the 16 KB limit.",
      },
    });
  }

  /* Multer: file larger than 5 MB */
  if (error.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({
      error: {
        message: "Image size must not exceed 5 MB.",
      },
    });
  }

  /* Multer: invalid file type */
  if (error.message === "Only image files are allowed") {
    return res.status(400).json({
      error: {
        message: "Only image files are allowed.",
      },
    });
  }

  /* CORS error */
  if (error.message === "Origin is not allowed by CORS.") {
    return res.status(403).json({
      error: {
        message: error.message,
      },
    });
  }

  const mongoConnectionErrors = new Set([
    "MongooseServerSelectionError",
    "MongoServerSelectionError",
    "MongoNetworkError",
    "MongoNotConnectedError",
  ]);

  if (
    mongoConnectionErrors.has(error.name) ||
    (error.name === "MongooseError" &&
      /buffering timed out/i.test(error.message))
  ) {
    return res.status(503).json({
      error: {
        message:
          "The database is unavailable. Check MongoDB Atlas connectivity and its Network Access IP allowlist.",
      },
    });
  }

  /* Duplicate MongoDB key */
  if (error.code === 11000) {
    return res.status(409).json({
      error: {
        message: "A user with that email already exists.",
      },
    });
  }

  /* MongoDB validation/cast errors */
  if (
    error.name === "ValidationError" ||
    error.name === "CastError"
  ) {
    return res.status(400).json({
      error: {
        message: "The submitted data is invalid.",
      },
    });
  }

  /* Unknown errors */
  return res.status(500).json({
    error: {
      message: "An unexpected server error occurred.",
    },
  });
});

/* =========================================================
   START SERVER
========================================================= */

const start = async () => {
  const mongoUri =
    process.env.MONGODB_URI ||
    (process.env.NODE_ENV === "production"
      ? ""
      : "mongodb://127.0.0.1:27017/pulseworks");

  if (!mongoUri) {
    throw new Error(
      "MONGODB_URI is required to start the PulseWorks API."
    );
  }

  try {
    await mongoose.connect(mongoUri);

    console.log("MongoDB connected successfully.");

    server.listen(port, () => {
      console.log(
  `PulseWorks API listening on port ${port}`
);
    });
  } catch (error) {
    console.error(
      "Unable to start PulseWorks API:",
      error.message
    );

    process.exitCode = 1;
  }
};

/* =========================================================
   START ONLY OUTSIDE JEST TEST ENVIRONMENT
========================================================= */

if (process.env.NODE_ENV !== "test") {
  start();
}