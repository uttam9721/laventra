const express = require('express');
const boostController = require('../controllers/boost.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const { writeActionLimiter } = require('../middlewares/rateLimit.middleware');

const router = express.Router();

router.use(requireAuth);

router.post('/activate', writeActionLimiter, boostController.activateBoost);
router.get('/status', boostController.getBoostStatus);
router.get('/usage', boostController.getBoostUsage);
router.get('/history', boostController.getBoostHistory);

module.exports = router;
