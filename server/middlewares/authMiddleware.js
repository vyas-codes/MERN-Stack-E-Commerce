const jwt = require('jsonwebtoken');

const protect = async (req, res, next) => {
    try {
        let authHeader = req.headers.authorization;
        //console.log("🚀 Incoming request intercepted by protect middleware");

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                message: 'No token found'
            });
        }

        const token = authHeader.split(' ')[1];
        
        // This throws an error if the token or JWT_SECRET is invalid
        const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
        
        req.user = decoded;
        return next(); // Explicitly return next to clear the Promise state safely
        
    } catch (err) {
        console.error("❌ Token Verification Error:", err.message);
        return res.status(401).json({
            message: 'Invalid token or session expired'
        });
    }
};

module.exports = protect;