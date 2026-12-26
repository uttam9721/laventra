const express = require('express');
const adminController = require('../controllers/admin.controller');
const { requireAdmin } = require('../middlewares/adminAuth.middleware');

const router = express.Router();

router.post('/login', adminController.adminLogin);

router.use(requireAdmin);

router.get('/dashboard', adminController.getDashboard);
router.get('/users', adminController.listUsers);
router.post('/users', adminController.createUser);
router.get('/users/:id', adminController.getUserById);
router.patch('/users/:id', adminController.updateUserById);

router.get('/verifications', adminController.getVerifications);
router.post('/verifications/:id/decision', adminController.decideVerification);

router.get('/reports', adminController.getReports);
router.patch('/reports/:id', adminController.updateReport);

router.get('/matches', adminController.getMatches);
router.get('/payments', adminController.getPayments);

router.get('/config', adminController.getConfig);
router.post('/plans', adminController.savePlanConfig);
router.delete('/plans/:id', adminController.deletePlanConfig);
router.post('/coupons', adminController.saveCouponConfig);
router.delete('/coupons/:code', adminController.deleteCouponConfig);
router.post('/content', adminController.saveContentConfig);
router.post('/roles', adminController.inviteAdminRole);
router.patch('/settings', adminController.updateSettingsConfig);

module.exports = router;
