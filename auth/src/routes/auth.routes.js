import { Router } from "express";
import passport from "passport";
import jwt from "jsonwebtoken";
import User from "../models/user.model.js";
import { sendAuthNotification } from "../config/mq.js";

const router = Router();

function getFrontendBaseUrl(req) {
    if (process.env.FRONTEND_URL) {
        return process.env.FRONTEND_URL.replace(/\/+$/, "");
    }
    const host = req.get("host") || "";
    if (host.startsWith("localhost") || host.startsWith("127.0.0.1")) {
        return `${req.protocol}://${host}`;
    }
    return "http://www.orvynai.dpdns.org";
}

function getCookieOptions(req) {
    const isHttps =
        req.secure ||
        req.headers["x-forwarded-proto"] === "https" ||
        process.env.COOKIE_SECURE === "true";

    const options = {
        httpOnly: true,
        sameSite: "lax",
        secure: Boolean(isHttps),
        path: "/",
    };

    if (process.env.COOKIE_DOMAIN) {
        options.domain = process.env.COOKIE_DOMAIN;
    }

    return options;
}

// Start Google OAuth
router.get(
    "/google",
    passport.authenticate("google", {
        scope: ["profile", "email"],
        prompt: "select_account",
    })
);

// Google OAuth callback
router.get(
    "/google/callback",
    passport.authenticate("google", {
        failureRedirect: "/login?error=oauth_failed",
        session: false,
    }),
    async (req, res) => {
        const frontendUrl = getFrontendBaseUrl(req);

        try {
            // req.user is already a MongoDB user document.
            const user = req.user;

            if (!user || !user.email || !user.googleId) {
                throw new Error("Invalid authenticated user");
            }

            console.log(
                "Google authentication successful:",
                user.email
            );

            // Generate JWT
            const token = jwt.sign(
                { id: user._id },
                process.env.JWT_SECRET,
                { expiresIn: "1h" }
            );

            // Set authentication cookie
            res.cookie("token", token, {
                ...getCookieOptions(req),
                maxAge: 60 * 60 * 1000,
            });

            // Send notification without blocking login
            sendAuthNotification({
                userId: user._id.toString(),
                action: "google_login",
                email: user.email,
                name: user.name,
                timestamp: new Date(),
            }).catch((error) => {
                console.error(
                    "Auth notification failed:",
                    error.message
                );
            });

            // Redirect to authenticated workspace
            return res.redirect(`${frontendUrl}/workspace`);

        } catch (error) {
            console.error(
                "Error during Google authentication:",
                error
            );

            return res.redirect(`${frontendUrl}/login?error=oauth_failed`);
        }
    }
);

// Validate HTTP-only JWT cookie and return safe user profile
router.get("/me", async (req, res) => {
    try {
        const token =
            req.cookies?.token ||
            req.headers.authorization?.split(" ")[1];

        if (!token) {
            return res.status(401).json({
                authenticated: false,
                message: "Authentication required",
            });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id).select(
            "_id name email avatar createdAt"
        );

        if (!user) {
            return res.status(401).json({
                authenticated: false,
                message: "User account not found",
            });
        }

        return res.status(200).json({
            authenticated: true,
            user: {
                id: user._id.toString(),
                name: user.name,
                email: user.email,
                avatar: user.avatar || "",
            },
        });
    } catch (error) {
        return res.status(401).json({
            authenticated: false,
            message: "Invalid or expired session",
        });
    }
});

// Clear authentication cookie
router.post("/logout", (req, res) => {
    res.clearCookie("token", getCookieOptions(req));
    return res.status(200).json({
        message: "Logged out successfully",
    });
});

export default router;