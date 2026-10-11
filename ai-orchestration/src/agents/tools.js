import axios from "axios";
import { tool } from "langchain";
import * as z from "zod";

const AGENT_URL =
    "http://sandbox-service-01a10d60-a853-74eb-9f89-7240aad52ab6:3000";

export const listFiles = tool(
    async () => {
        const response = await axios.get(
            `${AGENT_URL}/list-files`
        );

        return response.data;
    },
    {
        name: "list-files",
        description:
            "Lists all files in the working directory and its subdirectories. Excludes node_modules, .git and dist.",
        schema: z.object({}),
    }
);

export const readFiles = tool(
    async ({ files }) => {
        const response = await axios.get(
            `${AGENT_URL}/read-files?files=${files.join(",")}`
        );

        return response.data;
    },
    {
        name: "read-files",
        description:
            "Reads the contents of specified files and returns them as a JSON object.",
        schema: z.object({
            files: z
                .array(z.string())
                .describe(
                    "An array of file paths to read, relative to the working directory."
                ),
        }),
    }
);

export const updateFiles = tool(
    async ({ files }) => {
        const response = await axios.patch(
            `${AGENT_URL}/update-files`,
            {
                updates: files,
            }
        );

        return JSON.stringify(response.data.results);
    },
    {
        name: "update-files",
        description:
            "Updates specified files with the provided content.",
        schema: z.object({
            files: z.array(
                z.object({
                    file: z.string(),
                    content: z.string(),
                })
            ),
        }),
    }
);

// const SANDBOX_ID =
//     "01a10334-cece-705a-9028-9b4346b01e96";

// const AGENT_HOST =
//     `${SANDBOX_ID}.agent.localhost`;

//     export const listFiles = tool(
//     async () => {
//         const response = await axios.get(
//             "http://localhost/list-files",
//             {
//                 headers: {
//                     Host: AGENT_HOST
//                 }
//             }
//         );

//         return response.data;
//     },
//     {
//         name: "list-files",
//         description:
//             "Lists all files in the working directory and its subdirectories.",
//         schema: z.object({}),
//     }
// );