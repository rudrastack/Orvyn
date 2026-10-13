import { Router } from "express";
import agent from "../agents/code.agent.js";

const agentRouter = Router();

agentRouter.post("/invoke", async (req, res) => {
    try {
        const { message, projectId } = req.body;

        if (
            typeof message !== "string" ||
            !message.trim() ||
            typeof projectId !== "string" ||
            !projectId.trim()
        ) {
            return res.status(400).json({
                error: "message and projectId are required",
            });
        }

        const response = await agent.invoke(
            {
                messages: [
                    {
                        role: "user",
                        content: message,
                    },
                ],
            },
            {
                context: {
                    projectId,
                },
            }
        );

        return res.status(200).json({ response });
    } catch (error) {
        console.error("Error invoking agent:", error);

        return res.status(500).json({
            error: "Internal Server Error",
        });
    }
});

export default agentRouter;