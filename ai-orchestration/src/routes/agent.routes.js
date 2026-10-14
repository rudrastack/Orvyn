import { Router } from "express";
import agent from "../agents/code.agent.js";

const agentRouter = Router();

agentRouter.post("/invoke", async (req, res) => {
    const { message, projectId } = req.body ?? {};

    // 1. Validate before starting the streaming response
    if (
        typeof message !== "string" ||
        !message.trim() ||
        typeof projectId !== "string" ||
        !projectId.trim()
    ) {
        return res.status(400).json({
            success: false,
            error: "message and projectId are required",
        });
    }

    try {
        // 2. Configure Server-Sent Events (SSE)
        res.set({
            "Content-Type": "text/event-stream; charset=utf-8",
            "Cache-Control": "no-cache, no-transform",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        });

        // 3. Start the agent
        const stream = await agent.stream(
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
                streamMode: "custom",
            }
        );

        // 4. Forward progress messages to Postman
        for await (const chunk of stream) {
            console.log("[Agent progress]", chunk);

            res.write(
                `data: ${JSON.stringify(chunk)}\n\n`
            );
        }

        // 5. Send completion event
        res.write(
            `event: done\ndata: ${JSON.stringify({
                success: true,
                message: "Agent execution completed",
            })}\n\n`
        );

        // 6. End the streaming response
        return res.end();

    } catch (error) {
        console.error(
            "Error invoking agent:",
            error?.stack || error
        );

        // The client may have disconnected
        if (res.destroyed || res.writableEnded) {
            return;
        }

        const status =
            Number(error.status) === 429 ? 429 : 500;

        const errorData = {
            success: false,
            error: error.name || "AgentError",
            message:
                status === 429
                    ? "Gemini API quota exhausted. Check your API quota."
                    : error.message || "Agent execution failed.",
        };

        // If streaming has not started, return a normal JSON error
        if (!res.headersSent) {
            res.removeHeader("Content-Type");
            res.removeHeader("Cache-Control");
            res.removeHeader("Connection");
            res.removeHeader("X-Accel-Buffering");

            return res.status(status).json(errorData);
        }

        // Otherwise, send an error event through the existing stream
        try {
            res.write(
                `event: error\ndata: ${JSON.stringify({
                    ...errorData,
                    status,
                })}\n\n`
            );
        } catch (writeError) {
            console.error(
                "Failed to send streaming error:",
                writeError.message
            );
        }

        if (!res.writableEnded) {
            return res.end();
        }
    }
});

export default agentRouter; 