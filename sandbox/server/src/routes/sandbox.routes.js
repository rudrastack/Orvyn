import { Router } from 'express';
import { createService } from "../kubernetes/service.js";
import { createPod } from "../kubernetes/pod.js";
import { createSandboxKey } from "../config/redis.js";
import { v7 as uuid } from "uuid";
import { authMiddleware } from '../middlewares/auth.middleware.js';
import Project from '../models/project.model.js';

const router = Router();
const BASE_DOMAIN = process.env.BASE_DOMAIN || "orvynai.dpdns.org";

router.post("/project", authMiddleware, async (req, res) => {
    const { title } = req.body;
    console.log("Creating project for user:", req.user.id, "with title:", title);
    const newProject = new Project({
        user: req.user.id,
        title
    });

    await newProject.save();

    res.status(201).json({
        message: "Project created successfully",
        project: newProject
        
    });
});


router.post("/start", authMiddleware, async (req, res) => {
    try {
        const { projectId } = req.body;

        if (!projectId) {
            return res.status(400).json({
                message: "Project ID is required"
            });
        }

        const project = await Project.findOne({
            _id: projectId,
            user: req.user.id
        });

        if (!project) {
            return res.status(404).json({
                message: "Project not found"
            });
        }

        const sandboxId = uuid();

        await Promise.all([
            createPod(sandboxId, projectId),
            createService(sandboxId),
            createSandboxKey(sandboxId)
        ]);

        return res.status(201).json({
            message: "Sandbox environment created successfully",
            sandboxId,
            projectId: project._id,
            previewUrl: `http://${sandboxId}.preview.${BASE_DOMAIN}`,
            agentUrl: `http://${sandboxId}.agent.${BASE_DOMAIN}`
        });

    } catch (error) {
        console.error("Sandbox creation failed:", error);

        return res.status(500).json({
            message: "Failed to create sandbox",
            error: error.message
        });
    }
});


router.get("/projects", authMiddleware, async (req, res) => {
    const projects = await Project.find({ user: req.user.id });
    
    return res.status(200).json({
        message: "Projects retrieved successfully",
        projects
    });
});

export default router;