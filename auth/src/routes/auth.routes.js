import { Router } from "express";
import passport from "passport";
import jwt from "jsonwebtoken";
import User from "../models/user.model.js";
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
            const profile = req.user;

            const googleId = profile.id;
            const email = profile.emails?.[0]?.value?.toLowerCase();

            if (!email) {
                throw new Error("Google account email not found");
            }

            // Find existing user
            let user = await User.findOne({ googleId });

            // Check whether email already exists
            if (!user) {
                user = await User.findOne({ email });
            }

            // Create new user
            if (!user) {
                user = await User.create({
                    googleId,
                    email,
                    name: profile.displayName,
                    avatar: profile.photos?.[0]?.value || "",
                });

                console.log("New user created:", user.email);
            } else {
                // Link Google ID if an existing email account is found
                if (!user.googleId) {
                    user.googleId = googleId;
                    await user.save();
                }

                console.log("Existing user logged in:", user.email);
            }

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

            console.log("Google authentication successful:", user.email);

            res.redirect("/");

        } catch (error) {
            console.error(
                "Error during Google authentication:",
                error
            );

            res.redirect("/");
        }
    }
);

export default router;