const router = require('express').Router();
const User = require('../models/User');
const Deal = require('../models/Deal');
const OnboardingRequest = require('../models/OnboardingRequest');
const Feedback = require('../models/Feedback');
const { protect, authorize } = require('../middleware/auth');

router.use(protect, authorize('admin'));

const DAY = 86400000;
const istDay = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(d); // YYYY-MM-DD

async function perDay(Model, days) {
  const rows = await Model.aggregate([
    { $match: { createdAt: { $gte: new Date(Date.now() - days * DAY) } } },
    { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'Asia/Kolkata' } }, n: { $sum: 1 } } },
  ]);
  const byDay = Object.fromEntries(rows.map((r) => [r._id, r.n]));
  return Array.from({ length: days }, (_, i) => {
    const date = istDay(new Date(Date.now() - (days - 1 - i) * DAY));
    return { date, count: byDay[date] || 0 };
  });
}

router.get('/', async (req, res, next) => {
  try {
    const days = 14;
    const [users, deals, requests, feedbackCount, ratingAgg, signups, requestsDaily, feedbackDaily, recentFeedback] =
      await Promise.all([
        User.countDocuments(),
        Deal.countDocuments(),
        OnboardingRequest.countDocuments(),
        Feedback.countDocuments(),
        Feedback.aggregate([{ $group: { _id: null, avg: { $avg: '$rating' } } }]),
        perDay(User, days),
        perDay(OnboardingRequest, days),
        perDay(Feedback, days),
        Feedback.find().populate('user', 'name role').sort('-createdAt').limit(10),
      ]);
    res.json({
      totals: {
        users, deals, requests, feedback: feedbackCount,
        avgRating: ratingAgg[0] ? Number(ratingAgg[0].avg.toFixed(1)) : null,
      },
      daily: signups.map((s, i) => ({
        date: s.date, users: s.count, requests: requestsDaily[i].count, feedback: feedbackDaily[i].count,
      })),
      recentFeedback,
    });
  } catch (err) { next(err); }
});

module.exports = router;
