import "dotenv/config";

import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { createAgent } from "langchain";

import {
    listFiles,
    readFiles,
    updateFiles
} from "./tools.js";

const model = new ChatGoogleGenerativeAI({
    model: "gemini-3.8-flash",
    apiKey: process.env.GOOGLE_API_KEY,
    maxOutputTokens: 1000,
});

const agent = createAgent({
    model,
    tools: [
        listFiles,
        readFiles,
        updateFiles
    ],
});

const result = await agent.invoke({
    messages: [
        {
            role: "user",
            content: `Update src/App.jsx.
                    Change the main heading to:
                   "Welcome to Orvyn 
                   Do not modify any other files.`
        }
    ],
});

console.log(result);