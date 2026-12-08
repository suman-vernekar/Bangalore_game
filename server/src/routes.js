const router = require('express').Router(); const bcrypt = require('bcryptjs'); const jwt = require('jsonwebtoken');
const crypto = require('crypto'); const fs = require('fs'); const path = require('path'); const multer = require('multer');
const { body, validationResult } = require('express-validator');
const { User, Place, Suggestion } = require('./models'); const S = require('./security');
const check = (req, res) => { const e = validationResult(req); if (!e.isEmpty()) { res.status(400).json({ error: e.array()[0].msg }); return false; } return true; };
const DUMMY = bcrypt.hashSync('dummy-password', 12);

// ---- Auth ----
const authLimit = S.limiter(15 * 60e3, 10, 'Too many attempts. Try again in 15 minutes.');
router.post('/auth/register', authLimit,
  body('username').isString().trim().matches(/^[A-Za-z0-9_]{3,20}$/).withMessage('Username: 3-20 letters, numbers or _'),
  body('password').isString().isLength({ min: 8, max: 64 }).matches(/[A-Za-z]/).matches(/\d/).withMessage('Password: 8+ characters with a letter and a number'),
  async (req, res, next) => { try {
    if (!check(req, res)) return;
    if (await User.exists({ username: req.body.username })) return res.status(409).json({ error: 'Username taken' });
    const u = await User.create({ username: req.body.username, password: await bcrypt.hash(req.body.password, 12) });
    res.cookie(S.COOKIE, S.signToken(u.id), S.cookieOpts()).status(201).json({ user: { username: u.username, score: u.score } });
  } catch (e) { next(e); } });
router.post('/auth/login', authLimit, body('username').isString().trim().isLength({ max: 20 }), body('password').isString().isLength({ max: 64 }),
  async (req, res, next) => { try {
    if (!check(req, res)) return;
    const u = await User.findOne({ username: req.body.username }).select('+password');
    const ok = await bcrypt.compare(req.body.password, u ? u.password : DUMMY); // no user enumeration
    if (!u || !ok) return res.status(401).json({ error: 'Wrong username or password' });
    res.cookie(S.COOKIE, S.signToken(u.id), S.cookieOpts()).json({ user: { username: u.username, score: u.score } });
  } catch (e) { next(e); } });
router.post('/auth/logout', (req, res) => res.clearCookie(S.COOKIE, { ...S.cookieOpts(), maxAge: undefined }).json({ ok: true }));
router.get('/auth/me', S.requireAuth, (req, res) => res.json({ user: { username: req.user.username, score: req.user.score } }));

// ---- Game (answers are checked on the server only) ----
const used = new Map(); setInterval(() => { const n = Date.now(); for (const [k, v] of used) if (v < n) used.delete(k); }, 60e3).unref();
const gameLimit = S.limiter(60e3, 40, 'Slow down, explorer!');
router.get('/game/question', gameLimit, S.requireAuth, async (req, res, next) => { try {
  const all = await Place.find().lean(); const picks = all.sort(() => Math.random() - 0.5).slice(0, 4); const ans = picks[0]; // small collection: shuffle in JS
  const options = picks.map((p) => ({ id: p._id, name: p.name })).sort(() => Math.random() - 0.5);
  const qt = jwt.sign({ pid: ans._id, uid: req.user.id, jti: crypto.randomUUID() }, process.env.JWT_SECRET, { expiresIn: '60s' });
  res.json({ clue: ans.clue, area: ans.area, options, qt });
} catch (e) { next(e); } });
router.post('/game/answer', gameLimit, S.requireAuth, body('qt').isString(), body('choice').isString().isLength({ max: 40 }), async (req, res, next) => { try {
  if (!check(req, res)) return;
  let q; try { q = jwt.verify(req.body.qt, process.env.JWT_SECRET); } catch { return res.status(400).json({ error: 'Question expired' }); }
  if (q.uid !== req.user.id || used.has(q.jti)) return res.status(400).json({ error: 'Invalid question' });
  used.set(q.jti, Date.now() + 120e3);
  const place = await Place.findById(q.pid); const correct = String(place._id) === req.body.choice;
  if (correct) await User.updateOne({ _id: req.user._id }, { $inc: { score: 10 } });
  res.json({ correct, answer: place.name, tip: place.tip, score: req.user.score + (correct ? 10 : 0) });
} catch (e) { next(e); } });
router.get('/leaderboard', async (req, res, next) => { try {
  res.json(await User.find({ score: { $gt: 0 } }).sort({ score: -1 }).limit(10).select('username score -_id').lean());
} catch (e) { next(e); } });

// ---- Upload: suggest a place with a photo (multer) ----
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024, files: 1, fields: 5 },
  fileFilter: (req, f, cb) => ['image/jpeg', 'image/png', 'image/webp'].includes(f.mimetype) ? cb(null, true) : cb(new Error('Only JPG, PNG or WEBP image')) });
const sniff = (b) => b.slice(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])) ? '.jpg' : b.slice(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47])) ? '.png'
  : (b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP') ? '.webp' : null; // real type via magic bytes
router.post('/suggest', S.limiter(60 * 60e3, 5, 'Upload limit reached (5 per hour)'), S.requireAuth, upload.single('image'),
  body('name').isString().trim().isLength({ min: 3, max: 60 }).escape(), body('area').isString().trim().isLength({ min: 2, max: 40 }).escape(),
  body('note').optional().isString().trim().isLength({ max: 300 }).escape(), async (req, res, next) => { try {
    if (!check(req, res)) return; if (!req.file) return res.status(400).json({ error: 'Photo required' });
    const ext = sniff(req.file.buffer); if (!ext) return res.status(400).json({ error: 'File is not a valid image' });
    const file = crypto.randomBytes(16).toString('hex') + ext; // random name: no traversal / overwrite
    await fs.promises.writeFile(path.join(__dirname, '..', 'uploads', file), req.file.buffer, { flag: 'wx' });
    await Suggestion.create({ user: req.user._id, name: req.body.name, area: req.body.area, note: req.body.note, image: file });
    res.status(201).json({ ok: true });
} catch (e) { next(e); } });
module.exports = router;
