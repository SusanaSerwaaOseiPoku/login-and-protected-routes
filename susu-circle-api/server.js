import "dotenv/config";
import { fileURLToPath } from "node:url";
import cors from "cors";
import express from "express";
import connectDB from "./config/db.js";
import { errorHandler, notFound } from "./middleware/errors.js";
import logger from "./middleware/logger.js";
import authRouter from "./routes/auth.js";
import contributionsRouter from "./routes/contributions.js";
import groupsRouter from "./routes/groups.js";
import membersRouter from "./routes/members.js";

const PORT = Number(process.env.PORT) || 3001;

export function createApp() {
  const app = express();

  app.use(logger);
  app.use(cors());
  app.use(express.json());

  app.use("/auth", authRouter);
  app.use("/groups", groupsRouter);
  app.use("/members", membersRouter);
  app.use("/contributions", contributionsRouter);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

export async function startServer() {
  await connectDB();
  const app = createApp();
  return app.listen(PORT, () => {
    console.log(`Susu Circle API listening at http://localhost:${PORT}`);
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  startServer().catch((error) => {
    console.error("Failed to start Susu Circle API:", error.message);
    process.exit(1);
  });
}
