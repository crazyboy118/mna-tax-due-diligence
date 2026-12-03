const Notification = require('../models/Notification');

// Never lets a notification problem break the real request
exports.notify = async (userIds, { type, message, link }) => {
  try {
    const ids = [...new Set((userIds || []).map(String))];
    if (ids.length) await Notification.insertMany(ids.map((user) => ({ user, type, message, link })));
  } catch (e) { console.error('Notify failed:', e.message); }
};
