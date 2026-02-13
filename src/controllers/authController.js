const client = require('../config/googleAuth');
const User = require('../models/user.model');
const Visitor = require('../models/Visitor');
const jwt = require('jsonwebtoken');

exports.getGoogleAuthUrl = (req, res) => {
    const url = client.generateAuthUrl({
        access_type: 'offline',
        scope: [
            'https://www.googleapis.com/auth/userinfo.email'
        ],
    });
    res.redirect(url);
};

exports.googleCallback = async (req, res) => {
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
            const token = jwt.sign(
            { Id: result._id },
            process.env.JWT_SECRET
        );

        // Set secure httpOnly cookie
        return res.cookie('token', token, { 
            httpOnly: true, 
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict'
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
            // Create visitor reference if it doesn't exist
            const existingVisitor = await Visitor.findOne({ user: result._id });
            if (!existingVisitor) {
                await Visitor.create({ user: result._id });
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