const client = require('../config/googleAuth');
const User = require('../models/user.model');
const jwt = require('jsonwebtoken');
const EventRegistration = require('../models/eventsregistration.model');
const Event = require('../models/event.model');

exports.getGoogleAuthUrl = (req, res) => {
    console.log("[AuthController] Generating Google Signup URL...");
    const url = client.generateAuthUrl({
        redirect_uri: `${process.env.SERVER_URL}/auth/google/signup-callback`,
        scope: [
            'openid',
            'https://www.googleapis.com/auth/userinfo.profile',
            'https://www.googleapis.com/auth/userinfo.email'
        ],
    });
    res.redirect(url);
};

exports.getGoogleLoginUrl = (req, res) => {
    console.log("[AuthController] Generating Google Login URL...");
    const url = client.generateAuthUrl({
        redirect_uri: `${process.env.SERVER_URL}/auth/google/login-callback`,
        scope: [
            'openid',
            'https://www.googleapis.com/auth/userinfo.email'
        ],
    });
    res.redirect(url);
};

exports.googleSignUpCallback = async (req, res) => {
    console.log("[AuthController] Google Signup Callback hit.");
    const { code } = req.query;
    let result;

    try {
        const { tokens } = await client.getToken({
            code,
            redirect_uri: `${process.env.SERVER_URL}/auth/google/signup-callback`
        });

        const ticket = await client.verifyIdToken({
            idToken: tokens.id_token,
            audience: process.env.GOOGLE_CLIENT_ID
        });

        const payload = ticket.getPayload();
        const {sub, name, email} = payload;

        const isNitStudent = email.endsWith('@student.nitandhra.ac.in') || email.endsWith('@nitandhra.ac.in');
        
        // Check if user exists, otherwise create a new one
        result = await User.findOne({ email });
        
        if (result) {
            console.log("[AuthController] User already exists. Logging in...");
        } else {
            console.log("[AuthController] Creating new user:", email);
            result = await User.create({
                googleId: sub,
                displayName: name,
                email,
                role: isNitStudent ? 'Insider' : 'Outsider'
            });
        }

        
        const token = jwt.sign(
            { Id: result._id },
            process.env.JWT_SECRET
        );

        const cookieOptions = { 
            httpOnly: true, 
            secure: true, // Always true for cross-domain (requires HTTPS or localhost)
            sameSite: 'none' // Always none for cross-domain
        };
        console.log("[AuthController] Setting Cookie with options:", cookieOptions);

        // Set secure httpOnly cookie
        res.cookie('token', token, cookieOptions);

        const redirectPath = isNitStudent ? '/events' : '/register';
        res.redirect(`${process.env.CLIENT_URL || 'http://localhost:3000'}${redirectPath}?token=${token}`);
    } catch (error) {
        console.error("[AuthController] Signup Error:", error.message);
        res.redirect(`${process.env.CLIENT_URL || 'http://localhost:3000'}/login?error=auth_failed`);
    }
};

exports.getMe = async (req, res) => {
    try {
        const userId = req.user.Id; // Extracted from JWT via authMiddleware
        const user = await User.findById(userId);

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const response = {
            userId: user._id,
            role: user.role
        };

        // Check registrations for Insiders
        if (user.role === 'Insider') {
            const registrations = await EventRegistration.find({ userId: userId });
            response.registrations = registrations.map(reg => ({ eventId: reg.eventId, roleCode: reg.roleCode }));
        } else if (user.role === 'Outsider') {
            // Return list of interested events for Outsiders
            const interestedEvents = await Event.find({ IntrestedBy: userId }).select('_id');
            response.interestedEvents = interestedEvents.map(event => event._id);
        }

        res.status(200).json(response);
    } catch (error) {
        console.error("[AuthController] getMe Error:", error.message);
        res.status(500).json({ message: "Internal Server Error" });
    }
};

exports.googleLogInCallback = async (req, res) => {
    console.log("[AuthController] Google Login Callback hit.");
    const { code } = req.query;
    let result;

    try {
        const { tokens } = await client.getToken({
            code,
            redirect_uri: `${process.env.SERVER_URL}/auth/google/login-callback`
        });

        const ticket = await client.verifyIdToken({
            idToken: tokens.id_token,
            audience: process.env.GOOGLE_CLIENT_ID
        });

        const payload = ticket.getPayload();
        const { email} = payload;
        
        // Check if user exists, otherwise create a new one
        result = await User.findOne({ email });
        
        if (result) {
            console.log("[AuthController] User found:", email);
            const token = jwt.sign(
                { Id: result._id },
                process.env.JWT_SECRET
            );
            
            const cookieOptions = { 
                httpOnly: true, 
                secure: true, // Always true for cross-domain
                sameSite: 'none' // Always none for cross-domain
            };
            console.log("[AuthController] Setting Cookie with options:", cookieOptions);

            res.cookie('token', token, cookieOptions);

            const redirectPath =  '/events';
            return res.redirect(`${process.env.CLIENT_URL || 'http://localhost:3000'}${redirectPath}?token=${token}`);
        }

        else {
            console.log("[AuthController] User not found for login:", email);
            return res.redirect(`${process.env.CLIENT_URL || 'http://localhost:3000'}/signup?error=user_not_found`);
        }

    } catch (error) {
        console.error("[AuthController] Login Error:", error.message);
        res.redirect(`${process.env.CLIENT_URL || 'http://localhost:3000'}/login?error=auth_failed`);
    }
};