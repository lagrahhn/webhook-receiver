import http from "http";
import cors from "cors";
import express from "express";
import { handleWebhook } from "./controllers/webhook.controller.js";
import apiRoutes from "./routes/api.routes.js";
import { startAutoCloseJob } from "./services/autoClose.service.js";
import { initSocket } from "./services/socket.service.js";

const PORT = Number(process.env.PORT) || 3001;
const WEBHOOK_BASE_PATH = process.env.WEBHOOK_BASE_PATH || "/webhook";

const app = express();
const server = http.createServer(app);

app.set("trust proxy", true);
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(express.text({ type: ["text/*", "application/xml", "application/*+xml"], limit: "10mb" }));

// Request logger for API routes
app.use("/api", (req, _res, next) => {
  console.log(`[API] ${req.method} ${req.originalUrl}`);
  next();
});

// API routes
app.use("/api", apiRoutes);

// Health check
app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

// Webhook catch-all: /:uuid and /:uuid/*
const webhookRouter = express.Router();
webhookRouter.all("/:uuid", handleWebhook);
webhookRouter.all("/:uuid/*splat", handleWebhook);
app.use(WEBHOOK_BASE_PATH, webhookRouter);

initSocket(server);
startAutoCloseJob();

server.listen(PORT, () => {
  console.log(`Webhook receiver running on http://localhost:${PORT}`);
});
