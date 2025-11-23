const jwt = require("jsonwebtoken");
const captainModel = require("../models/captain.models");

module.exports.captainAuth = async (req, res, next) => {
    try {
        let token =
            req.cookies?.token ||
            req.headers?.authorization?.split(" ")[1] ||
            req.headers?.token;

        if (!token) {
            return res.status(401).json({ message: "Unauthorized: Token required" });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const captain = await captainModel.findById(decoded.id).select("-password");

        if (!captain) {
            return res.status(401).json({ message: "Unauthorized: Captain not found" });
        }

        req.user = captain;

        next();

    } catch (err) {
        console.log(err);
        res.status(401).json({
            message: "Invalid or expired token",
            error: err.message
        });
    }
};
