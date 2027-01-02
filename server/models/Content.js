const mongoose = require('mongoose');
const { Schema } = mongoose;
const opts = { timestamps: true };

const Faq = mongoose.model('Faq', new Schema({
  question: { type: String, required: true, trim: true, maxlength: 300 },
  answer: { type: String, required: true, trim: true, maxlength: 3000 },
  category: { type: String, trim: true, maxlength: 60, default: 'General' },
  order: { type: Number, default: 0 },
  published: { type: Boolean, default: true },
}, opts));

const Testimonial = mongoose.model('Testimonial', new Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  roleCompany: { type: String, trim: true, maxlength: 150, default: '' },
  quote: { type: String, required: true, trim: true, maxlength: 1500 },
  rating: { type: Number, min: 1, max: 5, default: 5 },
  imageUrl: { type: String, trim: true, maxlength: 500, default: '' },
  order: { type: Number, default: 0 },
  published: { type: Boolean, default: true },
}, opts));

const Client = mongoose.model('Client', new Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  type: { type: String, enum: ['Client', 'Partner'], default: 'Client' },
  logoUrl: { type: String, trim: true, maxlength: 500, default: '' },
  website: { type: String, trim: true, maxlength: 300, default: '' },
  order: { type: Number, default: 0 },
  published: { type: Boolean, default: true },
}, opts));

const SiteSettings = mongoose.model('SiteSettings', new Schema({
  companyName: { type: String, trim: true, maxlength: 120, default: 'Tax Diligence' },
  tagline: { type: String, trim: true, maxlength: 200, default: '' },
  about: { type: String, trim: true, maxlength: 2000, default: '' },
  email: { type: String, trim: true, maxlength: 120, default: '' },
  phone: { type: String, trim: true, maxlength: 40, default: '' },
  address: { type: String, trim: true, maxlength: 400, default: '' },
  linkedin: { type: String, trim: true, maxlength: 300, default: '' },
  twitter: { type: String, trim: true, maxlength: 300, default: '' },
}, opts));

const ContactMessage = mongoose.model('ContactMessage', new Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, trim: true, lowercase: true, maxlength: 120 },
  phone: { type: String, trim: true, maxlength: 40, default: '' },
  subject: { type: String, trim: true, maxlength: 150, default: '' },
  message: { type: String, required: true, trim: true, maxlength: 2000 },
  status: { type: String, enum: ['New', 'Read', 'Replied'], default: 'New' },
}, opts));

module.exports = { Faq, Testimonial, Client, SiteSettings, ContactMessage };
