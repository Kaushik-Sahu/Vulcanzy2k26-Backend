const { rateLimit } = require('express-rate-limit');

const limiter = rateLimit({
	windowMs: 15 * 60 * 1000, // 15 minutes
	limit: 100, // Limit each IP/User to 100 requests per window
	standardHeaders: 'draft-7',
	legacyHeaders: false,
    keyGenerator: (req) => {
        // Rate limit based on the token if present (Body, Headers, or Cookie)
        const token = (req.body && req.body.token) || 
                      (req.headers.authorization && req.headers.authorization.split(" ")[1]) || 
                      (req.cookies && req.cookies.token);

        if (token) {
            return token;
        }
        // Fallback to IP address if no token is present
        return req.ip;
    },
    handler: (req, res, next, options) => {
        res.status(options.statusCode).json({
            message: "Too many requests, please try again later."
        });
    }
});

module.exports = limiter;