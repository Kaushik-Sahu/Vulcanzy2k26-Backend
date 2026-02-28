const jwt = require('jsonwebtoken');

const authMiddleware = (req, res, next) => {
    // Check Body (primary), Headers (Bearer), Query, or Cookies (legacy)
    const token = (req.body && req.body.token) || 
                  (req.headers.authorization && req.headers.authorization.split(" ")[1]) || 
                  req.query.token ||
                  req.cookies.token;

    console.log(`[AuthMiddleware] Checking token for path: ${req.path}`);

    if (!token) {
        console.log("[AuthMiddleware] No token found in body, headers, or cookies.");
        return res.status(401).json({ message: "unauthorized access" });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        console.log("[AuthMiddleware] Token verified successfully for User ID:", decoded.Id);
        
        // Populate req.user so controllers can use it (e.g., req.user.Id)
        req.user = decoded;
        
        next();
    } catch (error) {
        console.error("[AuthMiddleware] Token verification failed:", error.message);
        return res.status(401).json({ message: "unauthorized access" });
    }
};

module.exports = authMiddleware;