
const jwt = require('jsonwebtoken');

const protect = (req, res, next) => {
    try {
        let token;

        // Check Authorization header first
        if (
            req.headers.authorization &&
            req.headers.authorization.startsWith('Bearer ')
        ) {
            token = req.headers.authorization.split(' ')[1];
        }

        // If no Bearer token, check cookie
        if (!token && req.cookies) {
            token = req.cookies.token;
        }

        // No token
        if (!token) {
            return res.status(401).json({
                success: false,
                msg: "Please login"
            });
        }

        // Verify token
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        req.user = decoded;
        next();

    } catch (error) {
        return res.status(401).json({
            success: false,
            msg: "Invalid token"
        });
    }
};

module.exports = { protect };
