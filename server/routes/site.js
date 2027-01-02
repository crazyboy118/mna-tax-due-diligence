const router = require('express').Router();
const { SiteSettings } = require('../models/Content');
const { protect, authorize } = require('../middleware/auth');

const FIELDS = ['companyName', 'tagline', 'about', 'email', 'phone', 'address', 'linkedin', 'twitter'];

router.get('/', async (req, res, next) => {
  try { res.json((await SiteSettings.findOne()) || {}); } catch (e) { next(e); }
});

router.put('/', protect, authorize('admin'), async (req, res, next) => {
  try {
    const data = Object.fromEntries(FIELDS.filter((f) => req.body[f] !== undefined).map((f) => [f, req.body[f]]));
    res.json(await SiteSettings.findOneAndUpdate({}, data, {
      new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true,
    }));
  } catch (e) { next(e); }
});

module.exports = router;
