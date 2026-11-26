import express from "express";
import morgan from "morgan";
import { createProxyMiddleware } from "http-proxy-middleware";
import { refreshTTL } from "./config/redis.js";

const app = express();

app.use(morgan("combined"));

function handleProxyError(type, sandboxId, error, res) {
    console.error(
        `[${type} Proxy] ${sandboxId}:`,
        error?.message || error
    );

    if (!res) {
        return;
    }

    // A proxy error callback may receive a raw Node.js
    // ServerResponse rather than an Express Response.
    if (
        typeof res.writeHead === "function" &&
        typeof res.end === "function"
    ) {
        if (res.destroyed || res.writableEnded) {
            return;
        }

        // Never attempt to send a second response.
        if (res.headersSent) {
            res.destroy?.();
            return;
        }

        const body = JSON.stringify({
            success: false,
            error: `${type} proxy failed`,
        });

        try {
            res.writeHead(502, {
                "Content-Type": "application/json; charset=utf-8",
                "Content-Length": Buffer.byteLength(body),
                "Connection": "close",
            });

            res.end(body);
        } catch (writeError) {
            console.error(
                `[${type} Proxy] Failed to send error response:`,
                writeError.message
            );

            res.destroy?.();
        }

        return;
    }

    // If the response is socket-like, close it safely.
    if (typeof res.destroy === "function") {
        res.destroy();
    }
}

/* HEALTH CHECKS */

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

/* 
   DYNAMIC PROXY CACHES
 */

const proxies = new Map();
const agentProxies = new Map();

/* 
   PREVIEW HTTP PROXY
 */

function getProxy(sandboxId) {
    if (!proxies.has(sandboxId)) {
        const target = `http://sandbox-service-${sandboxId}:80`;

        const proxy = createProxyMiddleware({
            target,
            changeOrigin: false,

            on: {
                error(error, req, res) {
                    handleProxyError(
                        "Preview",
                        sandboxId,
                        error,
                        res
                    );
                },
            },
        });

        proxies.set(sandboxId, proxy);
    }

    return proxies.get(sandboxId);
}

/* 
   AGENT HTTP PROXY
 */

function getAgentProxy(sandboxId) {
    if (!agentProxies.has(sandboxId)) {
        const target = `http://sandbox-service-${sandboxId}:3000`;

        const proxy = createProxyMiddleware({
            target,
            changeOrigin: true,

            on: {
                error(error, req, res) {
                    handleProxyError(
                        "Agent",
                        sandboxId,
                        error,
                        res
                    );
                },
            },
        });

        agentProxies.set(sandboxId, proxy);
    }

    return agentProxies.get(sandboxId);
}

/* 
   SANDBOX ID VALIDATION
 */

function isValidSandboxId(sandboxId) {
    return (
        typeof sandboxId === "string" &&
        /^[a-zA-Z0-9-]{1,100}$/.test(sandboxId)
    );
}

/* 
   HOSTNAME ROUTING
 */
const BASE_DOMAIN = (process.env.BASE_DOMAIN || "orvynai.dpdns.org")
    .toLowerCase()
    .replace(/\./g, "\\.");

const HOST_REGEX = new RegExp(
    `^([a-z0-9-]+)\\.(preview|agent)\\.(?:${BASE_DOMAIN}|localhost)$`
);

function getSandboxRoute(hostHeader) {
    const hostname = (hostHeader || "")
        .split(":")[0]
        .toLowerCase();

    const match = hostname.match(HOST_REGEX);

    if (!match) {
        return null;
    }

    return {
        sandboxId: match[1],
        type: match[2],
    };
}
/* 
   WEBSOCKET UPGRADE HANDLER

   Supports:
   1. <sandboxId>.preview.localhost
   2. <sandboxId>.agent.localhost
   3. localhost/socket.io/?sandboxId=<id>
 */

export async function handleUpgrade(req, socket, head) {
    const requestUrl = new URL(
        req.url || "/",
        "http://localhost"
    );

    const isSocketIoPath =
        requestUrl.pathname === "/socket.io" ||
        requestUrl.pathname.startsWith("/socket.io/");

    let proxy;

    if (isSocketIoPath) {
        // Stable localhost endpoint for frontend Socket.IO clients.
        const sandboxId = requestUrl.searchParams.get("sandboxId");

        if (!isValidSandboxId(sandboxId)) {
            console.warn(
                "[WebSocket] Missing or invalid sandboxId"
            );

            socket.destroy();
            return;
        }

        console.log(
            `[WebSocket] Socket.IO connection for sandbox ${sandboxId}`
        );

        try {
            await refreshTTL(sandboxId);
        } catch (error) {
            console.error(
                `[WebSocket TTL] ${sandboxId}:`,
                error.message
            );
        }

        proxy = getAgentProxy(sandboxId);

    } else {
        // Preserve existing hostname-based routing.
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

        console.log(
            `[WebSocket] ${type} connection for sandbox ${sandboxId}`
        );

        proxy =
            type === "preview"
                ? getProxy(sandboxId)
                : getAgentProxy(sandboxId);
    }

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

/* 
   DYNAMIC HTTP ROUTING
 */

app.use(async (req, res, next) => {
    const isSocketIoPath =
        req.path === "/socket.io" ||
        req.path.startsWith("/socket.io/");

    // Socket.IO polling is NOT user activity.
    if (isSocketIoPath) {
        const sandboxId = req.query.sandboxId;

        if (!isValidSandboxId(sandboxId)) {
            return res.status(400).json({
                success: false,
                error: "A valid sandboxId query parameter is required",
            });
        }

        // Do not refresh TTL for polling/heartbeat requests.
        return getAgentProxy(sandboxId)(req, res, next);
    }

    const route = getSandboxRoute(req.headers.host);

    if (!route) {
        return res.status(404).json({
            success: false,
            message: "Invalid sandbox hostname",
        });
    }

    const { sandboxId, type } = route;

    // Refresh TTL only for actual Agent HTTP requests.
    if (type === "agent") {
        try {
            await refreshTTL(sandboxId);
        } catch (error) {
            console.error("[Redis TTL]", error.message);
        }

        return getAgentProxy(sandboxId)(req, res, next);
    }
    
    // Refresh TTL only for actual Preview HTTP requests.
    if (type === "preview") {

        // Refresh TTL when the user opens or reloads Preview.
        if (isPreviewNavigation(req)) {
            try {
                await refreshTTL(sandboxId);
                console.log(`[Sandbox Activity] Preview refreshed: ${sandboxId}`);
            } catch (error) {
                console.error(`[Preview TTL] ${sandboxId}:`, error.message);
            }
        }

        return getProxy(sandboxId)(req, res, next);
    }
    return res.status(404).json({
        success: false,
        message: "Invalid sandbox route",
    });
});

// Preview navigation requests must not refresh TTL.
function isPreviewNavigation(req) {
    const accept = req.headers.accept || "";

    return (
        req.method === "GET" &&
        req.headers["sec-fetch-mode"] === "navigate" &&
        accept.includes("text/html")
    );
}

export default app;