require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const connectDB = require('./config/db');
const { notFound, errorHandler } = require('./middleware/error');
const crudRouter = require('./utils/crud');
const { Faq, Testimonial, Client } = require('./models/Content');

connectDB();
const app = express();
app.set('trust proxy', 1);

const allowedOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((s) => s.trim().replace(/\/$/, ''))
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, cb) => {
      // Origin header na ho (health check, curl) ya list me ho to allow
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      return cb(null, false);
    },
    credentials: true,
  })
);
app.use(express.json());
app.use(morgan('dev'));

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/deals', require('./routes/deals'));
app.use('/api/dashboard', require('./routes/dashboard')); 
app.use('/api/onboarding', require('./routes/onboarding'));
app.use('/api/audit', require('./routes/audit'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/faqs', crudRouter(Faq, ['question', 'answer', 'category', 'order', 'published']));
app.use('/api/testimonials', crudRouter(Testimonial, ['name', 'roleCompany', 'quote', 'rating', 'imageUrl', 'order', 'published']));
app.use('/api/clients', crudRouter(Client, ['name', 'type', 'logoUrl', 'website', 'order', 'published']));
app.use('/api/site', require('./routes/site'));
app.use('/api/contact', require('./routes/contact'));
app.use('/api/admin-stats', require('./routes/adminStats'));
app.use('/api/feedback', require('./routes/feedback'));
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
});
