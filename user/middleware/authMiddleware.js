const jwt = require("jsonwebtoken");
const userModel = require("../models/user.models");

module.exports.userAuth = async (req, res, next) => {
    try {
        let token = req.cookies?.token 
                    || req.headers?.authorization?.split(" ")[1]
                    || req.headers?.token;

        if (!token) {
            return res.status(401).json({ message: "Unauthorized: Token required" });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const user = await userModel.findById(decoded.id).select("-password");

        if (!user) {
            return res.status(401).json({ message: "Unauthorized: User not found" });
        }

        req.user = user;

        next();

    } catch (err) {
        console.log(err);
        res.status(401).json({ 
            message: "Invalid or expired token",
            error: err.message 
        });
    }
};
