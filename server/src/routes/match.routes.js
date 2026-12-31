const express = require('express');
const matchController = require('../controllers/match.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const { requireTier } = require('../services/subscription.service');
const { validate } = require('../middlewares/validate.middleware');
const { reportSchema } = require('../validators/interaction.validator');

const router = express.Router();

router.use(requireAuth);

router.get('/discover', matchController.getDiscoverFeed);
router.get('/search', matchController.searchProfiles);
router.get('/nearby', matchController.getNearbyUsers);
router.get('/mutual', matchController.getMutualMatches);
router.get('/shortlist', matchController.getShortlist);
router.get('/who-liked-me', requireTier('gold', 'See Who Likes You'), matchController.getWhoLikedMe);
router.post('/shortlist/:id', matchController.toggleShortlist);
router.post('/skip/:id', matchController.skipProfile);
router.delete('/skip', requireTier('basic', 'Unlimited Rewind'), matchController.resetSkipped);
router.get('/blocked', matchController.getBlockedProfiles);
router.get('/reported', matchController.getReportedProfiles);
router.get('/photo-requests', matchController.getPhotoRequests);
router.post('/block/:id', matchController.blockProfile);
router.delete('/block/:id', matchController.unblockProfile);
router.post('/report/:id', validate(reportSchema), matchController.reportProfile);
router.post('/:id/photo-request', matchController.requestPhotoAccess);
router.patch('/photo-request', matchController.respondPhotoAccess);
router.get('/:id', matchController.getProfileById);

module.exports = router;
