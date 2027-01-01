const express = require('express');
const locationController = require('../controllers/location.controller');
const { writeActionLimiter } = require('../middlewares/rateLimit.middleware');

const router = express.Router();

router.get('/locations/available', locationController.getAvailableLocations);
router.get('/locations/states', locationController.getActiveStates);
router.get('/locations/cities/:stateCode', locationController.getCitiesByState);
router.post('/locations/validate', locationController.validateLocation);
router.post('/waitlist', writeActionLimiter, locationController.joinWaitlist);

module.exports = router;
