import express from "express";
import morgan from "morgan";
import { createProxyMiddleware } from "http-proxy-middleware";

const app = express();

app.use(morgan("combined"));

app.get("/api/status/healthz", (req, res) => {
    res.status(200).json({
        status: "healthy",
        version: "1.0.0"
    });
});

app.get("/api/status/readyz", (req, res) => {
    res.status(200).json({
        status: "ready",
        version: "1.0.0"
    });
});

const proxies = {};
const agentProxies = {};


// Preview Proxy
function getProxy(sandboxId) {

    const target = `http://sandbox-service-${sandboxId}:80`;

    if (!proxies[sandboxId]) {

        proxies[sandboxId] = createProxyMiddleware({
            target,
            changeOrigin: true,
            ws: true
        });

    }

    return proxies[sandboxId];
}


// Agent Proxy
function getAgentProxy(sandboxId) {

    const target = `http://sandbox-service-${sandboxId}:3000`;

    if (!agentProxies[sandboxId]) {

        agentProxies[sandboxId] = createProxyMiddleware({
            target,
            changeOrigin: true,
            ws: true
        });

    }

    return agentProxies[sandboxId];
}

export function handleUpgrade(req, socket, head) {
    const hostname = (req.headers.host || "")
        .split(":")[0];

    const [sandboxId, type] = hostname.split(".");

    if (!sandboxId || type !== "preview") {
        socket.destroy();
        return;
    }

    try {
        const proxy = getProxy(sandboxId);

        proxy.upgrade(req, socket, head);
    } catch (error) {
        console.error(
            "WebSocket proxy upgrade failed:",
            error.message
        );

        socket.destroy();
    }
}


// Dynamic routing
app.use((req, res, next) => {

    const host = req.headers.host || "";

    const hostname = host.split(":")[0];

    const parts = hostname.split(".");

    const sandboxId = parts[0];
    const type = parts[1];


    if (type === "agent") {

        return getAgentProxy(sandboxId)(req, res, next);

    }

    if (type === "preview") {

        return getProxy(sandboxId)(req, res, next);

    }

    return res.status(404).json({
        message: "Invalid sandbox host"
    });

});

export default app;