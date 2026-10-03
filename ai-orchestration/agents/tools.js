    import axios from "axios";
import { tool } from "langchain";
import * as z from "zod";


export const listFiles = tool(
    async ({ }) => {
        const response = await axios.get("http://01a10334-cece-705a-9028-9b4346b01e96.agent.localhost/list-files");
        return response.data;
    },
    {
        name: "list-files",
        description: "Lists all files in the working directory and its subdirectories. Returns a JSON object with the file paths relative to the working directory. exclude directories like node_modules, .git,dist, etc.",
        schema: z.object({}),
    }
);

export const readFiles = tool(
    async ({ files }) => {
        const response = await axios.get("http://01a10334-cece-705a-9028-9b4346b01e96.agent.localhost/read-files?files=" + files.join(","));
        return response.data;
    },
    {
        name: "read-files",
        description: "Reads the contents of specified files and returns them as a JSON object.",
        schema: z.object({
            files: z.array(z.string()).describe("An array of file paths to read, relative to the working directory."),
        }),
    }
);

export const updateFiles = tool(
    async ({ files }) => {
        const response = await axios.patch("http://01a10334-cece-705a-9028-9b4346b01e96.agent.localhost/update-file", {
            updates: files
        });
        return JSON.stringify(response.data.results);
    },
    {
        name: "update-file",
        description: "Updates specified files with the provided content. Returns a JSON object indicating success or failure. The request body should be a JSON object with an 'updates' field, which is an array of objects containing 'file' and 'content' fields.",
        schema: z.object({
            files: z.array(z.object({
                file: z.string().describe("The path of the file to be created or updated."),
                content: z.string().describe("The content to write to the file."),
            })).describe("An array of objects, each containing a 'path' and 'content' field for the file to be created or updated."),
        }),
    }
);