const express = require('express');
const matchController = require('../controllers/match.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const { validate } = require('../middlewares/validate.middleware');
const { reportSchema } = require('../validators/interaction.validator');

const router = express.Router();

router.use(requireAuth);

router.get('/discover', matchController.getDiscoverFeed);
router.get('/search', matchController.searchProfiles);
router.get('/shortlist', matchController.getShortlist);
router.post('/shortlist/:id', matchController.toggleShortlist);
router.post('/skip/:id', matchController.skipProfile);
router.delete('/skip', matchController.resetSkipped);
router.post('/block/:id', matchController.blockProfile);
router.post('/report/:id', validate(reportSchema), matchController.reportProfile);
router.get('/:id', matchController.getProfileById);

module.exports = router;
