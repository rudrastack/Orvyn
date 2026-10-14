import express from "express";
import morgan from "morgan";
import { createProxyMiddleware } from "http-proxy-middleware";

const app = express();

app.use(morgan("combined"));

/* =========================================
   HEALTH CHECKS
========================================= */

app.get("/api/status/healthz", (req, res) => {
    res.status(200).json({
        status: "healthy",
        version: "1.0.0",
    });
});

app.get("/api/status/readyz", (req, res) => {
    res.status(200).json({
        status: "ready",
        version: "1.0.0",
    });
});

/* =========================================
   DYNAMIC PROXY CACHES
========================================= */

const proxies = new Map();
const agentProxies = new Map();

/* =========================================
   PREVIEW HTTP PROXY
========================================= */

function getProxy(sandboxId) {
    if (!proxies.has(sandboxId)) {
        const target = `http://sandbox-service-${sandboxId}:80`;

        const proxy = createProxyMiddleware({
            target,
            changeOrigin: true,
            ws: true,
            on: {
                error(error, req, res) {
                    console.error(
                        `[Preview Proxy] ${sandboxId}:`,
                        error.message
                    );

                    if (res && !res.headersSent) {
                        res.status(502).json({
                            success: false,
                            error: "Preview proxy failed",
                        });
                    }
                },
            },
        });

        proxies.set(sandboxId, proxy);
    }

    return proxies.get(sandboxId);
}

/* =========================================
   AGENT HTTP PROXY
========================================= */

function getAgentProxy(sandboxId) {
    if (!agentProxies.has(sandboxId)) {
        const target = `http://sandbox-service-${sandboxId}:3000`;

        const proxy = createProxyMiddleware({
            target,
            changeOrigin: true,
            ws: true,
            on: {
                error(error, req, res) {
                    console.error(
                        `[Agent Proxy] ${sandboxId}:`,
                        error.message
                    );

                    if (res && !res.headersSent) {
                        res.status(502).json({
                            success: false,
                            error: "Agent proxy failed",
                        });
                    }
                },
            },
        });

        agentProxies.set(sandboxId, proxy);
    }

    return agentProxies.get(sandboxId);
}

/* =========================================
   SHARED HOSTNAME PARSER
========================================= */

function getSandboxRoute(hostHeader) {
    const hostname = (hostHeader || "")
        .split(":")[0]
        .toLowerCase();

    const match = hostname.match(
        /^([a-z0-9-]+)\.(preview|agent)\.localhost$/
    );

    if (!match) {
        return null;
    }

    return {
        sandboxId: match[1],
        type: match[2],
    };
}

/* =========================================
   WEBSOCKET UPGRADE HANDLER
   Supports preview AND agent hostnames.
========================================= */

export function handleUpgrade(req, socket, head) {
    const route = getSandboxRoute(req.headers.host);

    if (!route) {
        console.warn(
            "[WebSocket] Invalid hostname:",
            req.headers.host
        );

        socket.destroy();
        return;
    }

    const { sandboxId, type } = route;

    const proxy =
        type === "preview"
            ? getProxy(sandboxId)
            : getAgentProxy(sandboxId);

    console.log(
        `[WebSocket] ${type} connection for sandbox ${sandboxId}`
    );

    try {
        proxy.upgrade(req, socket, head);
    } catch (error) {
        console.error(
            "[WebSocket] Upgrade failed:",
            error.message
        );

        socket.destroy();
    }
}

/* =========================================
   DYNAMIC HTTP ROUTING
========================================= */

app.use((req, res, next) => {
    const route = getSandboxRoute(req.headers.host);

    if (!route) {
        return res.status(404).json({
            success: false,
            message: "Invalid sandbox hostname",
        });
    }

    const { sandboxId, type } = route;

    if (type === "agent") {
        return getAgentProxy(sandboxId)(req, res, next);
    }

    if (type === "preview") {
        return getProxy(sandboxId)(req, res, next);
    }

    return res.status(404).json({
        success: false,
        message: "Invalid sandbox route",
    });
});

export default app;