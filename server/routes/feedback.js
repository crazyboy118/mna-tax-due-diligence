const router = require('express').Router();
const Feedback = require('../models/Feedback');
const { protect, authorize } = require('../middleware/auth');

const CATEGORIES = ['General', 'Bug', 'Feature request', 'Other'];

router.use(protect);

// Any signed-in user can send feedback
router.post('/', async (req, res, next) => {
  try {
    const rating = Number(req.body.rating);
    if (!(rating >= 1 && rating <= 5)) return res.status(400).json({ message: 'Please choose a rating from 1 to 5' });
    await Feedback.create({
      user: req.user._id,
      rating,
      category: CATEGORIES.includes(req.body.category) ? req.body.category : 'General',
      message: String(req.body.message || '').slice(0, 1000),
      page: String(req.body.page || '').slice(0, 200),
    });
    res.status(201).json({ ok: true });
  } catch (err) { next(err); }
});

// Admin only: read feedback
router.get('/', authorize('admin'), async (req, res, next) => {
  try {
    res.json(await Feedback.find().populate('user', 'name email role').sort('-createdAt').limit(200));
  } catch (err) { next(err); }
});

module.exports = router;