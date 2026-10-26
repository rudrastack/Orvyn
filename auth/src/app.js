import express from 'express';
import morgan from 'morgan';
import cookies from 'cookie-parser';
import "dotenv/config";
import jwt from 'jsonwebtoken';
import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import User from './models/user.model.js';

import authRoutes from './routes/auth.routes.js';

const app = express();

app.use(morgan('dev'));
app.use(express.json());
app.use(cookies());
app.use(passport.initialize());


passport.use(
    new GoogleStrategy(
        {
            clientID: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
            callbackURL:
                process.env.GOOGLE_CALLBACK_URL ||
                'http://localhost:5173/api/auth/google/callback',
        },
        async (accessToken, refreshToken, profile, done) => {
            try {
                const email = profile.emails?.[0]?.value?.toLowerCase();

                if (!email) {
                    return done(
                        new Error('Google account did not provide an email')
                    );
                }

                // Check whether this user already exists.
                let user = await User.findOne({
                    $or: [
                        { googleId: profile.id },
                        { email: email },
                    ],
                });

                // Create a new user if one does not exist.
                if (!user) {
                    user = await User.create({
                        googleId: profile.id,
                        name: profile.displayName,
                        email: email,
                        picture: profile.photos?.[0]?.value || '',
                    });

                    console.log('New Google user saved:', user.email);
                } else {
                    console.log('Existing Google user found:', user.email);
                }

                // Pass the MongoDB user document to Passport.
                return done(null, user);
            } catch (error) {
                console.error('Google authentication error:', error);
                return done(error);
            }
        }
    )
);

app.get("/_status/healthz", (req, res) => {
    res.status(200).json({
        status: "ok",
    });
});

app.get("/_status/readyz", (req, res) => {
    res.status(200).json({
        status: "ready",
    });
});

app.use('/api/auth', authRoutes);


export default app;