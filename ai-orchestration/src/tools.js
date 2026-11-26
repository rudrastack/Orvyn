import axios from "axios";
import { tool } from "langchain";
import * as z from "zod";

// AI orchestration server's base URL.
// For local Windows development, localhost accesses the Ingress.
const AGENT_URL =
    process.env.AGENT_BASE_URL || "http://localhost";

const AGENT_DOMAIN =
    process.env.AGENT_DOMAIN || "agent.orvynai.dpdns.org";


// Get the correct sandbox host for the current agent invocation.
function getAgentRequestConfig(runtime) {
    const projectId = runtime?.context?.projectId;

    if (
        typeof projectId !== "string" ||
        !projectId.trim()
    ) {
        throw new Error(
            "projectId is missing from agent runtime context"
        );
    }

    // This routing setup assumes projectId contains the sandbox ID.
    // The router uses: <sandboxId>.agent.localhost
    if (!/^[a-zA-Z0-9-]+$/.test(projectId)) {
        throw new Error("Invalid projectId format");
    }

    const agentHost = `${projectId}.${AGENT_DOMAIN}`;

    return {
        headers: {
            Host: agentHost,
        },
        timeout: 30000,
    };
}


// 1. LIST FILES

export const listFiles = tool(

    async (_, runtime) => {

        const config = getAgentRequestConfig(runtime);
        runtime?.writer?.("Listing files in project directory...\n");


        const response = await axios.get(
            `${AGENT_URL}/list-files`,
            config
        );

        runtime?.writer?.("Files listed successfully." + "Files:" + response.data.files.join(",") + "\n");
        return JSON.stringify(response.data);
    },
    {
        name: "list-files",

        description: `
            Lists all files in the current sandbox workspace.

            Excludes node_modules, .git and dist.

            Always call this tool first when starting a task.
        `,

        schema: z.object({}),
    }
);


// 2. READ FILES

export const readFiles = tool(
    async ({ files }, runtime) => {
        const config = getAgentRequestConfig(runtime);

        runtime?.writer?.("Reading Files...")

        const response = await axios.get(
            `${AGENT_URL}/read-files`,
            {
                ...config,

                params: {
                    files: files.join(","),
                },
            }
        );

        runtime?.writer?.("Files read successfully.\n")
        return JSON.stringify(response.data);
    },
    {
        name: "read-files",

        description: `
            Reads the contents of specified files from the
            current sandbox workspace.

            Input example:
            {
                "files": [
                    "src/App.jsx",
                    "src/App.css"
                ]
            }

            File paths must be relative to the workspace.

            Read files before modifying them.
        `,

        schema: z.object({
            files: z
                .array(z.string().min(1))
                .min(1)
                .describe(
                    "File paths relative to the sandbox workspace."
                ),
        }),
    }
);


// 3. CREATE OR UPDATE FILES

export const updateFiles = tool(
    async ({ files }, runtime) => {
        const config = getAgentRequestConfig(runtime);

        runtime?.writer?.("Updating files...\n")

        const response = await axios.patch(
            `${AGENT_URL}/update-files`,
            {
                updates: files,
            },
            config
        );

        runtime?.writer?.("Files updated successfully.\n")
        return JSON.stringify(response.data);
    },
    {
        name: "update-files",

        description: `
            Creates or updates files in the current sandbox.

            IMPORTANT:
            Always provide an array of objects.
            Never provide an array of filenames as strings.

            Correct input:
            {
                "files": [
                    {
                        "file": "src/App.jsx",
                        "content": "Complete React component"
                    },
                    {
                        "file": "src/App.css",
                        "content": "Complete CSS"
                    }
                ]
            }

            Each object must contain:
            - file: Path relative to the workspace.
            - content: Complete contents of the file.

            Do not provide partial code diffs.

            Read existing files before modifying them.
            Batch related updates into one call when practical.
            Keep generated code concise enough to avoid malformed
            tool calls.

            Check the tool result before reporting success.
        `,

        schema: z.object({
            files: z
                .array(
                    z.object({
                        file: z
                            .string()
                            .min(1)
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
                .min(1)
                .describe(
                    "Files to create or update, each with file and content."
                ),
        }),
    }
);