import { Server } from "socket.io";
import express from "express";
import morgan from "morgan";
import path from "path";
import cors from "cors"
import http from "http"
import fs from "fs";
import * as pty from "node-pty";




// Use '/workspace' on Linux/Docker, or a local './workspace' folder on Windows
const WORKING_DIR = process.platform === "win32" 
    ? path.join(process.cwd(), "workspace") 
    : "/workspace";

// Create the workspace folder automatically if it doesn't exist
if (!fs.existsSync(WORKING_DIR)) {
    fs.mkdirSync(WORKING_DIR, { recursive: true });
}

// const WORKING_DIR = "/workspace";
const app = express();
const httpServer = http.createServer(app)

app.use(morgan("dev"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors({
    methods: [ "GET", "POST", "PATCH", "DELETE" ],
    origin: "*",
}));

const io = new Server(httpServer, {
    path: "/socket.io/",
    cors: {
        origin: "*",
        methods: ["GET", "POST", "PATCH"]
    }
});


app.get("/", (req, res) => {    
    res.status(200).json({
        message: "hello from sandbox agent",
        status: "healthy",
    });
});

const shell = process.platform === 'win32' ? 'powershell.exe' : 'bash';
// Spawn the pty process
const ptyProcess = pty.spawn(shell, [], {
    name: 'xterm-color',
    cols: 80,
    rows: 30,
    cwd: WORKING_DIR,
    env: process.env    
})

ptyProcess.onData((data) => {
    io.emit("terminal-output", data)
});

ptyProcess.onExit(({exitCode, signal }) => {
    console.log(`Process exited with code ${exitCode} and signal ${signal}`);
});

io.on("connection", (socket) => {
    console.log("Socket.IO client connected:", socket.id);

    socket.emit("connected", {
        success: true,
        message: "Orvyn sandbox agent connected",
    });

    socket.on("terminal-input", (data) => {
        ptyProcess.write(data);
    });

    socket.on("disconnect", (reason) => {
        console.log(
            "Socket.IO client disconnected:",
            socket.id,
            reason
        );
    });
});


/**
 * @route GET /list-files
 * @description Lists all files in the working directory and its subdirectories. Returns a JSON object with the file paths relative to the working directory. exclude directories like node_modules, .git,dist, etc.
 * - eg. {
 *     "files": [
 *         "file1.txt",
 *         "src/file2.txt",
 *         "src/subdir/file3.txt"
 *     ]
 * }
 */
app.get("/list-files", async (req, res) => {
    const listFiles = async (dir, basedir) => {
        const files = [];

        const entries = await fs.promises.readdir(dir, { withFileTypes: true });

        for (const entry of entries) {
            const fullPath = path.join(dir, entry.name);
            const relativePath = path.relative(basedir, fullPath);

            if (entry.isDirectory() && ['node_modules', '.git', 'dist'].includes(entry.name)) {
                continue;
            }
            if (entry.isDirectory()) {
                files.push(...await listFiles(fullPath, basedir));
            } else {
                files.push(relativePath);
            }
        }
        return files;
    };

    try {
        const files = await listFiles(WORKING_DIR, WORKING_DIR);
        res.status(200).json({
            message: "files listed successfully",
            files
        });
    } catch (err) {
        res.status(500).json({
            message: "Failed to list files",
            error: err.message
        });
    }

});


/**
 * @route GET /read-files
 * @description Reads the content of specified files in the working directory.
 *  The request should include a query parameter "files" with a comma-separated list of 
 * file paths (relative to the working directory). Returns a JSON object with
 *  the file paths and their corresponding content or error messages if any file cannot be read,
 * e.g. http://localhost:3000/read-files?files=file1.txt,src/file2.txt
 * 
 */
app.get("/read-files", async (req, res) => {
    const files = req.query.files

    if (!files) {
        return res.status(400).json({
            message: 'no files specified in the query parameter.',
            status: 'error'
        });
    }
    const fileList = files.split(',');
    const results = await Promise.all(fileList.map(async (fileObj) => {
        const filePath = path.join(WORKING_DIR, fileObj);
        try {
            const content = await fs.promises.readFile(filePath, 'utf-8');
            return { [filePath.replace(WORKING_DIR, '')]: content };
        } catch (err) {
            return { [filePath.replace(WORKING_DIR, '')]: { error: err.message } };
        }
    }));
    res.status(200).json({
        message: "files content",
        files: results
    });
});

/**
 * @route PATCH /update-files
 * @description updates the content of a file in the specified in the req body. 
 * the request body should contain a property "updates" with  a JSON Array of objects, each object should have a "file" property 
 * specifying the file path (relative to the working directory) and a "content" property specifying the new content of the file.
    */
app.patch("/update-files", async (req, res) => {
    const updates = req.body.updates;

    if (!updates || !Array.isArray(updates)) {
        return res.status(400).json({
            message: 'Invalid request body. Expected a JSON array of updates.',
            status: 'error'
        });
    }
    const results = await Promise.all(updates.map(async (update) => {
        const { file, content } = update;
        const filePath = path.join(WORKING_DIR, file);

        try {
            await fs.promises.mkdir(path.dirname(filePath), { recursive: true });
            await fs.promises.writeFile(filePath, content, 'utf-8');
            return { [filePath]: "File updated successfully" };
        } catch (err) {
            return { [filePath]: { error: `Failed to update file: ${err.message}` } };
        }
    }));
    res.status(200).json({
        message: "files update results",
        results
    });
});

/**
 * @route POST /create-file
 * @description creates a new file in the working directory with the specified content. 
 * the request body should contain a "file" property specifying the file path (relative to the working directory) and a "content" property specifying the content of the new file.
 */
app.post("/create-files", async (req, res) => {
    const files = req.body.files;

    if (!files || !Array.isArray(files)) {
        return res.status(400).json({
            message: 'Invalid request body. Expected a JSON array of files to create.',
            status: 'error'
        });
    }

    const results = await Promise.all(files.map(async (fileObj) => {
        const { file, content } = fileObj;
        const filePath = path.join(WORKING_DIR, file);

        try {
            await fs.promises.mkdir(path.dirname(filePath), { recursive: true });
            await fs.promises.writeFile(filePath, content, 'utf-8');
            return { [filePath]: "File created successfully" };
        } catch (err) {
            return { [filePath]: { error: `Failed to create file: ${err.message}` } };
        }

    }));
    return res.status(200).json({
        message: "files creation results",
        results
    });
})


export { httpServer, io };
export default app;