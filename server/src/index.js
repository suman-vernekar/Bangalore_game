require('dotenv').config();
const express = require('express'), helmet = require('helmet'), cors = require('cors'), cookieParser = require('cookie-parser');
const mongoose = require('mongoose'), mongoSanitize = require('express-mongo-sanitize'), hpp = require('hpp'), path = require('path'), multer = require('multer');
const S = require('./security');
const { JWT_SECRET, MONGO_URI, CLIENT_ORIGIN, PORT = 5000 } = process.env;
if (!JWT_SECRET || JWT_SECRET.length < 32 || !MONGO_URI || !CLIENT_ORIGIN) throw new Error('Set JWT_SECRET (32+ chars), MONGO_URI, CLIENT_ORIGIN in .env');
const app = express(); app.disable('x-powered-by'); app.set('trust proxy', 1);
app.use(helmet());                                                  // secure headers
app.use(cors({ origin: CLIENT_ORIGIN, credentials: true, methods: ['GET', 'POST'], allowedHeaders: ['Content-Type', 'X-Requested-With'] })); // strict whitelist
app.use(S.limiter(15 * 60e3, 300, 'Too many requests'));            // global rate limit
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());
app.use(mongoSanitize());                                           // NoSQL injection
app.use(hpp());                                                     // parameter pollution
app.use('/api', S.csrf, require('./routes'));
app.use('/uploads', (req, res, next) => { res.set({ 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'", 'Cross-Origin-Resource-Policy': 'cross-origin' }); next(); },
  express.static(path.join(__dirname, '..', 'uploads'), { dotfiles: 'deny', index: false }));
app.use((req, res) => res.status(404).json({ error: 'Not found' }));
app.use((err, req, res, next) => {                                  // never leak stack traces
  if (err instanceof multer.MulterError || /image/i.test(err.message || '')) return res.status(400).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'Image must be under 2 MB' : 'Invalid upload' });
  console.error(err); res.status(500).json({ error: 'Something went wrong' });
});
mongoose.connect(MONGO_URI).then(() => app.listen(PORT, () => console.log('API on', PORT))).catch((e) => { console.error(e.message); process.exit(1); });
