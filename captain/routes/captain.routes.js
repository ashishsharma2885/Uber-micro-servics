const express = require('express')
const router = express.Router()
const userController = require("../controllers/captain.controllers")
const authMiddleware = require("../middleware/captainMiddleware")
const captainController = require("../controllers/captain.controllers"); 

router.post('/register', userController.register)
router.post('/login', userController.login)
router.get('/logout', userController.logout)
router.get('/profile', authMiddleware.captainAuth, userController.profile)
router.patch('/toggle-availabiltiy', authMiddleware.captainAuth, userController.toggleAvailability)
router.get('/new-ride', 
    authMiddleware.captainAuth, 
    captainController.waitForNewRide
);


module.exports = router