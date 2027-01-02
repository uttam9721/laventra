import express from 'express';
import * as locationController from '../controllers/location.controller.js';
import { writeActionLimiter } from '../middlewares/rateLimit.middleware.js';

const router = express.Router();

router.get('/locations/available', locationController.getAvailableLocations);
router.get('/locations/states', locationController.getActiveStates);
router.get('/locations/cities/:stateCode', locationController.getCitiesByState);
router.post('/locations/validate', locationController.validateLocation);
router.post('/waitlist', writeActionLimiter, locationController.joinWaitlist);

export default router;