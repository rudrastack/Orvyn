import { Router } from "express";
import passport from "passport";
import User from "../models/user.model.js";
import {sendAuthNotification} from "../config/mq.js";

const router = Router();

router.get("/google", passport.authenticate ('google', { scope: ['email', 'profile'] }));

router.get('/google/callback', passport.authenticate('google', { failureRedirect: '/', session: false }), async (req, res) => {

    try{
        const {id, displayName, emails, photos} = req.user;
        let user = await User.findOne({googleId: id});

        await sendAuthNotification({
            userId: user._id ,
            action: 'google_login',
            email: emails[0].value,
            timestamp: new Date(),

        });

        if(!user){
            user = await User.create({
                googleId: id,
                email: emails[0].value,
                name: displayName,
                avatar: photos[0].value
            });
            await user.save();
        }
        const token = jwt.sign({id: user._id}, process.env.JWT_SECRET, {expiresIn: '1h'});

        res.cookie('token', token, {httpOnly: true});
        res.redirect('/');
    } catch (error) {
        console.log('Error during google authentication:',error);
        res.redirect('/');
    }
});

export default router;