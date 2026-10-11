import { Router } from "express";
import agent from "../agents/code.agent.js";

const agentRouter = Router();

agentRouter.post("/invoke", async (req, res) => {
    try {
        const { message } = req.body;
        const response = await agent.invoke({ messages: [message] });
        res.status(200).json({ response });
    } catch (error) {
        console.error("Error invoke agent request:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
});

export default agentRouter;