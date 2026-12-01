const mongoose = require('mongoose');

const schema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    userName: String,
    userRole: String,
    action: { type: String, enum: ['created', 'updated', 'deleted', 'uploaded'] },
    entity: String,
    entityName: String,
    deal: { type: mongoose.Schema.Types.ObjectId, index: true },
    dealName: String,
    summary: String,
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

module.exports = mongoose.model('AuditLog', schema);