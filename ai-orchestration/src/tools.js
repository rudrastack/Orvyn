import axios from "axios";
import { tool } from "langchain";
import * as z from "zod";

// Active Kubernetes sandbox ID
const SANDBOX_ID =
    process.env.SANDBOX_ID ||
    "01a12c26-5ffa-7434-a14a-ca1c44e812c9";

// The router identifies the sandbox using the Host header.
const AGENT_HOST = `${SANDBOX_ID}.agent.localhost`;

// The AI orchestration server is running locally on Windows.
// Access the Kubernetes Ingress through localhost.
const AGENT_URL = "http://localhost";

// Shared request configuration for all agent API calls.
const agentRequestConfig = {
    headers: {
        Host: AGENT_HOST,
    },
};

// 1. LIST FILES
export const listFiles = tool(
    async () => {
        const response = await axios.get(
            `${AGENT_URL}/list-files`,
            agentRequestConfig
        );

        return JSON.stringify(response.data);
    },
    {
        name: "list-files",

        description: `
            Lists all files in the sandbox workspace.
            Excludes node_modules, .git and dist.
            Always call this tool first when starting a task.
        `,

        schema: z.object({}),
    }
);

// 2. READ FILES
export const readFiles = tool(
    async ({ files }) => {
        const response = await axios.get(
            `${AGENT_URL}/read-files`,
            {
                ...agentRequestConfig,

                params: {
                    files: files.join(","),
                },
            }
        );

        return JSON.stringify(response.data);
    },
    {
        name: "read-files",

        description: `
            Reads the contents of specified files in the sandbox.

            Provide an array of file paths relative to the workspace.

            Example:
            {
                "files": [
                    "src/App.jsx",
                    "src/App.css"
                ]
            }

            Read existing files before modifying them.
        `,

        schema: z.object({
            files: z
                .array(z.string())
                .describe(
                    "File paths relative to the sandbox workspace."
                ),
        }),
    }
);

// 3. CREATE OR UPDATE FILES
export const updateFiles = tool(
    async ({ files }) => {
        const response = await axios.patch(
            `${AGENT_URL}/update-files`,
            {
                updates: files,
            },
            agentRequestConfig
        );

        return JSON.stringify(response.data);
    },
    {
        name: "update-files",

        description: `
            Creates or updates files in the sandbox workspace.

            IMPORTANT:
            The files argument must be an array of objects.
            Never provide an array of filenames as strings.

            Correct format:

            {
                "files": [
                    {
                        "file": "src/App.jsx",
                        "content": "Complete file content"
                    },
                    {
                        "file": "src/App.css",
                        "content": "Complete CSS content"
                    }
                ]
            }

            Every object must contain:
            - file: File path relative to the workspace.
            - content: Complete contents of that file.

            Do not provide partial code diffs.

            Read existing files before modifying them.
            Batch related updates into one call when practical.
            Keep generated code concise enough to avoid malformed
            tool calls.
        `,

        schema: z.object({
            files: z
                .array(
                    z.object({
                        file: z
                            .string()
                            .describe(
                                "File path relative to the workspace, e.g. src/App.jsx"
                            ),

                        content: z
                            .string()
                            .describe(
                                "Complete contents of the file."
                            ),
                    })
                )
                .describe(
                    "Files to create or update, each containing file and content."
                ),
        }),
    }
);  