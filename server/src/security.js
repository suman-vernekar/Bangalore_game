const jwt = require('jsonwebtoken'); const rateLimit = require('express-rate-limit'); const { User } = require('./models');
const COOKIE = 'bg_token';
const cookieOpts = () => ({ httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', maxAge: 2 * 3600e3, path: '/' });
const signToken = (id) => jwt.sign({ sub: id }, process.env.JWT_SECRET, { algorithm: 'HS256', expiresIn: '2h' });
// CSRF defence: SameSite=Strict cookie + required custom header (blocked cross-site by CORS preflight)
const csrf = (req, res, next) => (['GET', 'HEAD', 'OPTIONS'].includes(req.method) || req.get('X-Requested-With') === 'bm-game')
  ? next() : res.status(403).json({ error: 'Blocked request' });
const requireAuth = async (req, res, next) => {
  try {
    const t = req.cookies[COOKIE]; if (!t) return res.status(401).json({ error: 'Please log in' });
    const { sub } = jwt.verify(t, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    const user = await User.findById(sub); if (!user) return res.status(401).json({ error: 'Please log in' });
    req.user = user; next();
  } catch { res.status(401).json({ error: 'Session expired' }); }
};
const limiter = (windowMs, limit, error) => rateLimit({ windowMs, limit, standardHeaders: true, legacyHeaders: false, message: { error } });
module.exports = { COOKIE, cookieOpts, signToken, csrf, requireAuth, limiter };
