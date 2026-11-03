import express from "express";
import morgan from "morgan";
import dotenv from "dotenv";
import { createService } from "./kubernetes/service.js";
import { createPod } from "./kubernetes/pod.js";
import { createSandboxKey } from "./config/redis.js";
import { v7 as uuid } from "uuid";

dotenv.config();

const app = express();

app.use(morgan("dev"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));


app.get("/api/sandbox/health", (req, res) => {
    res.status(200).json({ status: "healthy", version: "1.0.0" });
});

app.post("/api/sandbox/start", async (req, res) => {
    try {
        const sandboxId = uuid();

        await Promise.all([
            createPod(sandboxId),
            createService(sandboxId),
            createSandboxKey(sandboxId)
        ]);

        res.status(201).json({
            message: "sandbox environment created successfully",
            sandboxId,
            previewUrl: `http://${sandboxId}.preview.localhost`,
            agentUrl: `http://${sandboxId}.agent.localhost`
        });
    } catch (error) {
        console.error("Sandbox creation failed:", error);

        res.status(500).json({
            message: "Failed to create sandbox",
            error: error.message
        });
    }
});
export default app;
