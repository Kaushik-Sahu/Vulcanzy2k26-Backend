const client = require('../config/googleAuth');
const User = require('../models/user.model');
const Visitor = require('../models/visitor.model');
const jwt = require('jsonwebtoken');

exports.getGoogleAuthUrl = (req, res) => {
    const url = client.generateAuthUrl({
        access_type: 'offline',
        scope: [
            'openid',
            'https://www.googleapis.com/auth/userinfo.profile',
            'https://www.googleapis.com/auth/userinfo.email'
        ],
    });
    res.redirect(url);
};

exports.googleSignUpCallback = async (req, res) => {
    const { code } = req.query;
    let result;

    try {
        const { tokens } = await client.getToken(code);

        const ticket = await client.verifyIdToken({
            idToken: tokens.id_token,
            audience: process.env.GOOGLE_CLIENT_ID
        });

        const payload = ticket.getPayload();
        const { sub, name, email} = payload;

        const isNitStudent = email.endsWith('@student.nitandhra.ac.in');
        
        // Check if user exists, otherwise create a new one
        result = await User.findOne({ email });
        
        if (result) {
            return res.status(500).json({
                message: "User already exists"
            });
        }

        result = await User.create({
            googleId: sub,
            displayName: name,
            email,
            role: isNitStudent ? 'Insider' : 'Outsider'
        });

        let message;
        let status;

        if (isNitStudent) {
            message = "nit ap student";
            status = 200;
        } else {
            message = "visitor student";
            status = 201;
            
            // Note: Visitor.create will fail if required fields (fullName, mobile, etc.) 
            // are missing. Usually, you create this record after the user fills the form.
            try {
                const existingVisitor = await Visitor.findOne({ user: result._id });
                if (!existingVisitor) {
                    // await Visitor.create({ user: result._id }); 
                }
            } catch (vErr) {
                console.error("Visitor stub creation skipped:", vErr.message);
            }
        }
        
        const token = jwt.sign(
            { Id: result._id },
            process.env.JWT_SECRET
        );

        // Set secure httpOnly cookie
        res.cookie('token', token, { 
            httpOnly: true, 
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict'
        });

        res.status(status).json({
            message,
            user: { name: result.displayName, email: result.email }
        });
    } catch (error) {
        res.status(500).json({ error: "Authentication failed", details: error.message });
    }
};

exports.googleLogInCallback = async (req, res) => {
    const { code } = req.query;
    let result;

    try {
        const { tokens } = await client.getToken(code);

        const ticket = await client.verifyIdToken({
            idToken: tokens.id_token,
            audience: process.env.GOOGLE_CLIENT_ID
        });

        const payload = ticket.getPayload();
        const { sub, name, email} = payload;
        
        // Check if user exists, otherwise create a new one
        result = await User.findOne({ email });
        
        if (result) {
            const token = jwt.sign(
                { Id: result._id },
                process.env.JWT_SECRET
            );
            
            res.cookie('token', token, { 
                httpOnly: true, 
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'strict'
            });

            return res.status(200).json({
                message: "Login successful",
                user: { name: result.displayName, email: result.email }
            });
        }

        else {
            res.status(500).json({
                message: "User does not exist"
            })
        }

    } catch (error) {
        res.status(500).json({ error: "Authentication failed", details: error.message });
    }
};