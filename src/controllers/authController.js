const client = require('../config/googleAuth');
const User = require('../models/user.model');
const jwt = require('jsonwebtoken');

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

        const isNitStudent = email.endsWith('@student.nitandhra.ac.in');
        
        // Check if user exists, otherwise create a new one
        result = await User.findOne({ email });
        
        if (result) {
            console.log("[AuthController] User already exists. Logging in...");
            return res.redirect(`${process.env.CLIENT_URL || 'http://localhost:3000'}/login?error=user_exists`);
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
            secure: process.env.NODE_ENV === 'production',
            sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax'
        };
        console.log("[AuthController] Setting Cookie with options:", cookieOptions);

        // Set secure httpOnly cookie
        res.cookie('token', token, cookieOptions);

        const redirectPath = isNitStudent ? '/events' : '/register';
        res.redirect(`${process.env.CLIENT_URL || 'http://localhost:3000'}${redirectPath}`);
    } catch (error) {
        console.error("[AuthController] Signup Error:", error.message);
        res.redirect(`${process.env.CLIENT_URL || 'http://localhost:3000'}/login?error=auth_failed`);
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
                secure: process.env.NODE_ENV === 'production',
                sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax'
            };
            console.log("[AuthController] Setting Cookie with options:", cookieOptions);

            res.cookie('token', token, cookieOptions);

            const redirectPath =  '/events';
            return res.redirect(`${process.env.CLIENT_URL || 'http://localhost:3000'}${redirectPath}`);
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