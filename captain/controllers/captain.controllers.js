const captainModel = require("../models/captain.models");
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const {subscribeToQueue} = require("../service/rabbit")

let pendingRequests = []; 

module.exports.register = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ message: 'All fields are required' });
        }

        const existingCaptain = await  captainModel.findOne({ email });
        if (existingCaptain) {
            return res.status(409).json({ message: 'Captain already exists' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const newCaptain = await  captainModel.create({
            name,
            email,
            password: hashedPassword
        });

        const token = jwt.sign(
            { id: newCaptain._id, email: newCaptain.email },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );

        // cookie
        res.cookie("token", token, {
            httpOnly: true,
            secure: false,
            sameSite: "lax",
            maxAge: 7 * 24 * 60 * 60 * 1000
        });

        // remove password before sending
        const captainResponse = newCaptain.toObject();
        delete captainResponse.password;

        // 👉 EXACT screenshot style output
        res.status(201).json({
            token: token,
            newcaptain: captainResponse
        });

    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Server error", error: err.message });
    }
};




module.exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: "Email and password required" });
        }

        const captain = await  captainModel.findOne({ email });
        if (!captain) {
            return res.status(404).json({ message: "Captain not found" });
        }

        const isMatch = await bcrypt.compare(password, captain.password);
        if (!isMatch) {
            return res.status(401).json({ message: "Invalid credentials" });
        }

        const token = jwt.sign(
            { id: captain._id, email: captain.email },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        // remove password
        const captainResponse = captain.toObject();
        delete captainResponse.password;

        // cookie
        res.cookie("token", token, {
            httpOnly: true,
            secure: false,
            sameSite: "lax",
            maxAge: 7 * 24 * 60 * 60 * 1000
        });

        // 👉 EXACT same structure as register response
        res.status(200).json({
            token: token,
            captain: captainResponse
        });

    } catch (err) {
        console.log(err);
        res.status(500).json({ 
            message: "Server error", 
            error: err.message 
        });
    }
};


module.exports.logout = async (req, res) => {
    try {
        res.cookie("token", "", {
            httpOnly: true,
            expires: new Date(0)
        });

        res.status(200).json({
            message: "Captain logged out successfully"
        });

    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Server error", error: err.message });
    }
};

module.exports.profile = async (req, res) => {
    try {
        const captain = req.user;

        const captainResponse = captain.toObject();
        delete captainResponse.password;

        res.status(200).json({
            captain: captainResponse
        });

    } catch (err) {
        console.log(err);
        res.status(500).json({
            message: "Server error",
            error: err.message
        });
    }
};


module.exports.toggleAvailability = async (req, res) => {
    try {
       
        const captain = req.user; 

        captain.isAvailable = !captain.isAvailable;

        await captain.save();

        const captainResponse = captain.toObject();
        delete captainResponse.password;

        res.status(200).json({
            message: "Availability updated successfully",
            isAvailable: captain.isAvailable,
            captain: captainResponse
        });

    } catch (err) {
        console.log(err);
        res.status(500).json({
            message: "Server error",
            error: err.message
        });
    }
};


subscribeToQueue("new-ride", (data)=> {
    console.log(data)
})

module.exports.waitForNewRide = async (req, res) => {

    console.log("Captain is waiting for new ride...");

    req.setTimeout(30000, () => {
        console.log("Timeout: No ride received");
        res.status(204).end();
    });

    pendingRequests.push(res);

    console.log("Pending requests count:", pendingRequests.length);
};

subscribeToQueue("new-ride", (data) => {
    console.log("NEW RIDE RECEIVED FROM RABBITMQ:", data);
    
    const rideData = JSON.parse(data);

    console.log("Sending ride to", pendingRequests.length, "captains");

    pendingRequests.forEach(res => {
        res.json(rideData);
    });

    pendingRequests.length = 0;
});
