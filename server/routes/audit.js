const router = require('express').Router();
const AuditLog = require('../models/AuditLog');
const { protect, authorize, dealAccess } = require('../middleware/auth');

// Activity for one deal (any member of the deal)
router.get('/deal/:dealId', protect, dealAccess, async (req, res, next) => {
  try { res.json(await AuditLog.find({ deal: req.deal._id }).sort('-createdAt').limit(200)); } catch (err) { next(err); }
});

// Everything (admin only)
router.get('/', protect, authorize('admin'), async (req, res, next) => {
  try { res.json(await AuditLog.find().sort('-createdAt').limit(300)); } catch (err) { next(err); }
});

module.exports = router;