const jwt = require('jsonwebtoken');

const authMiddleware = (req, res, next) => {
    const token = req.cookies.token;

    if (!token) {
        return res.status(401).json({ message: "unauthorized access" });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        // Extract the Id from the JWT and add it to the request body
        req.body.userId = decoded.Id;
        
        next();
    } catch (error) {
        console.error(error);
        return res.status(401).json({ message: "unauthorized access" });
    }
};

module.exports = authMiddleware;