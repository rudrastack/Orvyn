import { Router } from "express";
import agent from "../agents/code.agent.js";

const agentRouter = Router();

agentRouter.post("/invoke", async (req, res) => {
    const { message, projectId } = req.body ?? {};

    // 1. Validate the request before starting the stream.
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

    // Keep this state local to the current request.
    let filesUpdated = false;

    try {
        // 2. Configure Server-Sent Events (SSE).
        res.set({
            "Content-Type": "text/event-stream; charset=utf-8",
            "Cache-Control": "no-cache, no-transform",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        });

        // 3. Start the AI agent.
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
                streamMode: ["custom", "updates"],
            }
        );

        // 4. Forward progress events to the client.
        for await (const [mode, chunk] of stream) {
            if (mode === "updates") {
                const diagnostic = JSON.stringify(
                    chunk,
                    (key, value) =>
                        typeof value === "string" && value.length > 300
                            ? `${value.slice(0, 300)}...[truncated ${value.length} chars]`
                            : value
                );

                console.log("[Agent trace]", diagnostic);
                continue;
            }

            console.log("[Agent progress]", chunk);

            // The update-files tool currently writes this message
            // after its PATCH request succeeds.
            const chunkText =
                typeof chunk === "string"
                    ? chunk
                    : JSON.stringify(chunk ?? "");

            if (
                chunkText
                    .toLowerCase()
                    .includes("files updated successfully.")
            ) {
                filesUpdated = true;
            }

            // Preserve the existing streaming format.
            res.write(
                `data: ${JSON.stringify(chunk)}\n\n`
            );
        }

        // 5. Report the actual outcome.
        // Completing the stream alone does not prove a file update.
        const completionEvent = filesUpdated
            ? {
                success: true,
                executionCompleted: true,
                filesUpdated: true,
                message: "File changes were applied successfully.",
            }
            : {
                success: false,
                executionCompleted: true,
                filesUpdated: false,
                error: "NO_FILE_UPDATE_CONFIRMED",
                message:
                    "Agent execution ended without confirming a file update.",
            };

        res.write(
            `event: done\ndata: ${JSON.stringify(
                completionEvent
            )}\n\n`
        );

        // 6. End the stream.
        return res.end();
    } catch (error) {
        console.error(
            "Error invoking agent:",
            error?.stack || error
        );

        // Do not write another response if the client disconnected.
        if (res.destroyed || res.writableEnded) {
            return;
        }

        const status =
            Number(error.status) === 429 ? 429 : (Number(error.status) === 503 ? 503 : 500);

        let userFriendlyMsg = error.message || "Agent execution failed.";
        const errStr = String(error.message || "");
        if (status === 503 || errStr.includes("503") || errStr.includes("high demand") || errStr.includes("Service Unavailable")) {
            userFriendlyMsg = "The AI service is temporarily experiencing high demand (503 Service Unavailable). Please retry in a moment.";
        } else if (status === 429 || errStr.includes("429") || errStr.includes("quota")) {
            userFriendlyMsg = "Gemini API quota exhausted or rate limit reached. Please wait a moment and try again.";
        } else if (errStr.includes("https://generativelanguage.googleapis.com")) {
            userFriendlyMsg = errStr.replace(/Error fetching from https?:\/\/[^\s:]+:\s*/i, "").trim();
        }

        const errorData = {
            success: false,
            filesUpdated: false,
            error: error.name || "AgentError",
            message: userFriendlyMsg,
        };

        // If the stream has not started, return a normal JSON error.
        if (!res.headersSent) {
            res.removeHeader("Content-Type");
            res.removeHeader("Cache-Control");
            res.removeHeader("Connection");
            res.removeHeader("X-Accel-Buffering");

            return res.status(status).json(errorData);
        }

        // If streaming has started, send an SSE error event.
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