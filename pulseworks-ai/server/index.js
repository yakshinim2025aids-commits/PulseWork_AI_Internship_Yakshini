import "dotenv/config";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import mongoose from "mongoose";
import { ZodError } from "zod";
import tasksRouter from "./routes/tasks.js";
import usersRouter from "./routes/users.js";

const app = express();
const port = Number(process.env.PORT) || 4000;
const allowedOrigins = new Set(
  (process.env.FRONTEND_ORIGINS || "http://localhost:5173,http://127.0.0.1:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean)
);

app.disable("x-powered-by");
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    return callback(new Error("Origin is not allowed by CORS."));
  },
  methods: ["GET", "POST", "PATCH", "DELETE"],
  allowedHeaders: ["Content-Type", "Accept"],
  credentials: false,
  maxAge: 600,
}));
app.use(express.json({ limit: "16kb", strict: true }));

app.get("/api/health", (_req, res) => {
  res.json({
    data: {
      status: "ok",
      database: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
    },
  });
});
app.use("/api/tasks", tasksRouter);
app.use("/api/users", usersRouter);
app.use((_req, res) => {
  res.status(404).json({ error: { message: "API route not found." } });
});

app.use((error, _req, res, _next) => {
  if (error instanceof ZodError) {
    return res.status(400).json({
      error: { message: "Request validation failed.", details: error.issues.map(({ path, message }) => ({ field: path.join("."), message })) },
    });
  }
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ error: { message: "Request body must be valid JSON." } });
  }
  if (error.type === "entity.too.large") {
    return res.status(413).json({ error: { message: "Request body exceeds the 16 KB limit." } });
  }
  if (error.message === "Origin is not allowed by CORS.") {
    return res.status(403).json({ error: { message: error.message } });
  }
  if (error.code === 11000) {
    return res.status(409).json({ error: { message: "A user with that email already exists." } });
  }
  if (error.name === "ValidationError" || error.name === "CastError") {
    return res.status(400).json({ error: { message: "The submitted data is invalid." } });
  }

  console.error("API request failed:", error);
  return res.status(500).json({ error: { message: "An unexpected server error occurred." } });
});

const start = async () => {
  const mongoUri = process.env.MONGODB_URI ||
    (process.env.NODE_ENV === "production" ? "" : "mongodb://127.0.0.1:27017/pulseworks");
  if (!mongoUri) {
    throw new Error("MONGODB_URI is required to start the PulseWorks API.");
  }
  await mongoose.connect(mongoUri);
  app.listen(port, () => {
    console.log(`PulseWorks API listening on http://localhost:${port}`);
  });
};

start().catch((error) => {
  console.error("Unable to start PulseWorks API:", error.message);
  process.exitCode = 1;
});
