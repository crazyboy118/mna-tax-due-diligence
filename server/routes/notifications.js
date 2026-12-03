const router = require('express').Router();
const Notification = require('../models/Notification');
const Deal = require('../models/Deal');
const { protect } = require('../middleware/auth');

router.use(protect);
const DAY = 86400000;

router.get('/', async (req, res, next) => {
  try {
    const stored = await Notification.find({ user: req.user._id }).sort('-createdAt').limit(30);
    const dealFilter = req.user.role === 'admin' ? {} : { $or: [{ createdBy: req.user._id }, { team: req.user._id }] };
    const deals = await Deal.find({
      ...dealFilter,
      status: { $ne: 'Completed' },
      deadline: { $lte: new Date(Date.now() + 7 * DAY) },
    }).select('name deadline').sort('deadline');

    // Deadline alerts are worked out fresh each time, so they disappear once the deal is done
    const alerts = deals.map((d) => {
      const diff = d.deadline - Date.now();
      const message = diff < 0
        ? `"${d.name}" is overdue by ${Math.ceil(-diff / DAY)} day(s)`
        : `"${d.name}" is due in ${Math.max(1, Math.ceil(diff / DAY))} day(s)`;
      return { _id: `deadline-${d._id}`, dynamic: true, type: 'deadline', message, link: `/deals/${d._id}`, createdAt: d.deadline };
    });

    res.json({ items: [...alerts, ...stored], unread: alerts.length + stored.filter((n) => !n.read).length });
  } catch (err) { next(err); }
});

router.put('/read-all', async (req, res, next) => {
  try {
    await Notification.updateMany({ user: req.user._id, read: false }, { read: true });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

router.put('/:id/read', async (req, res, next) => {
  try {
    await Notification.updateOne({ _id: req.params.id, user: req.user._id }, { read: true });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

module.exports = router;
