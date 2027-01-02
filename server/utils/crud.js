const express = require('express');
const { protect, authorize } = require('../middleware/auth');

// Generic CMS routes: public list (published only) plus admin create, read, update, delete
module.exports = function crudRouter(Model, fields, sort = 'order') {
  const router = express.Router();
  // only whitelisted fields are ever saved
  const pick = (body) =>
    Object.fromEntries(fields.filter((f) => body[f] !== undefined).map((f) => [f, body[f]]));

  router.get('/', async (req, res, next) => {
    try { res.json(await Model.find({ published: true }).sort(sort)); } catch (e) { next(e); }
  });
  router.get('/admin/all', protect, authorize('admin'), async (req, res, next) => {
    try { res.json(await Model.find().sort(sort)); } catch (e) { next(e); }
  });
  router.post('/', protect, authorize('admin'), async (req, res, next) => {
    try { res.status(201).json(await Model.create(pick(req.body))); } catch (e) { next(e); }
  });
  router.put('/:id', protect, authorize('admin'), async (req, res, next) => {
    try {
      const doc = await Model.findByIdAndUpdate(req.params.id, pick(req.body), { new: true, runValidators: true });
      if (!doc) return res.status(404).json({ message: 'Not found' });
      res.json(doc);
    } catch (e) { next(e); }
  });
  router.delete('/:id', protect, authorize('admin'), async (req, res, next) => {
    try {
      const doc = await Model.findByIdAndDelete(req.params.id);
      if (!doc) return res.status(404).json({ message: 'Not found' });
      res.json({ ok: true });
    } catch (e) { next(e); }
  });
  return router;
};
