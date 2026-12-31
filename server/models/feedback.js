const mongoose = require('mongoose');

const feedbackSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    rating: { type: Number, min: 1, max: 5, required: true },
    category: { type: String, enum: ['General', 'Bug', 'Feature request', 'Other'], default: 'General' },
    message: { type: String, trim: true, maxlength: 1000, default: '' },
    page: { type: String, maxlength: 200, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Feedback', feedbackSchema);