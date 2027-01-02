const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const { ContactMessage } = require('../models/Content');
const { protect, authorize } = require('../middleware/auth');

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, max: 5, standardHeaders: true, legacyHeaders: false,
  message: { message: 'Too many messages. Please try again in a few minutes.' },
});

// Public contact form
router.post('/', limiter, async (req, res, next) => {
  try {
    const { name, email, phone, subject, message, website } = req.body;
    if (website) return res.status(201).json({ ok: true }); // honeypot
    if (!name || !email || !message) return res.status(400).json({ message: 'Name, email and message are required' });
    if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ message: 'Enter a valid email address' });
    await ContactMessage.create({ name, email, phone, subject, message });
    res.status(201).json({ ok: true });
  } catch (e) { next(e); }
});

// Admin inbox
router.get('/', protect, authorize('admin'), async (req, res, next) => {
  try { res.json(await ContactMessage.find().sort('-createdAt').limit(200)); } catch (e) { next(e); }
});
router.put('/:id', protect, authorize('admin'), async (req, res, next) => {
  try {
    const doc = await ContactMessage.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true, runValidators: true });
    if (!doc) return res.status(404).json({ message: 'Not found' });
    res.json(doc);
  } catch (e) { next(e); }
});

module.exports = router;
