import { Router } from "express";
import passport from "passport";
import jwt from "jsonwebtoken";

import { sendAuthNotification } from "../config/mq.js";

const router = Router();

// Start Google OAuth
router.get(
    "/google",
    passport.authenticate("google", {
        scope: ["profile", "email"],
    })
);

// Google OAuth callback
router.get(
    "/google/callback",
    passport.authenticate("google", {
        failureRedirect: "/",
        session: false,
    }),
    async (req, res) => {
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
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: "lax",
                maxAge: 60 * 60 * 1000,
            });

            // Send notification without blocking login
            sendAuthNotification({
                userId: user._id.toString(),
                action: "google_login",
                email: user.email,
                timestamp: new Date(),
            }).catch((error) => {
                console.error(
                    "Auth notification failed:",
                    error.message
                );
            });

            // Redirect to frontend
            return res.redirect("/");

        } catch (error) {
            console.error(
                "Error during Google authentication:",
                error
            );

            return res.redirect("/");
        }
    }
);

export default router;