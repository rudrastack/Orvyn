import express from "express";
import morgan from "morgan";
import dotenv from "dotenv";
import sandboxRoutes from "./routes/sandbox.routes.js";
import cookieParser from "cookie-parser";


dotenv.config();

const app = express();
app.use(cookieParser());

app.use(morgan("dev"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));


app.get("/api/sandbox/health", (req, res) => {
    res.status(200).json({ status: "healthy", version: "1.0.0" });
});

app.use("/api/sandbox", sandboxRoutes);

export default app;
