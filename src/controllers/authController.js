const client = require('../config/googleAuth');
const jwt = require('jsonwebtoken');

exports.getGoogleAuthUrl = (req, res) => {
    const url = client.generateAuthUrl({
        access_type: 'offline',
        scope: [
            'https://www.googleapis.com/auth/userinfo.profile',
            'https://www.googleapis.com/auth/userinfo.email'
        ],
    });
    res.redirect(url);
};

exports.googleCallback = async (req, res) => {
    const { code } = req.query;

    try {
        const { tokens } = await client.getToken(code);

        const ticket = await client.verifyIdToken({
            idToken: tokens.id_token,
            audience: process.env.GOOGLE_CLIENT_ID
        });

        const payload = ticket.getPayload();
        const { sub, name, email, picture } = payload;

        // update db here and perform other stuff that requires user details

        const token = jwt.sign(
            { userId: sub, email },
            process.env.JWT_SECRET,
            { expiresIn: '1h' }
        );

        // Redirect to frontend with token or set in cookie
        res.json({
            message: "Login successful",
            token,
            user: { name, email, picture }
        });
    } catch (error) {
        res.status(500).json({ error: "Authentication failed", details: error.message });
    }
};