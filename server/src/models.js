const m = require('mongoose');
const User = m.model('User', new m.Schema({
  username: { type: String, required: true, unique: true, minlength: 3, maxlength: 20 },
  password: { type: String, required: true, select: false },
  score: { type: Number, default: 0 },
}, { timestamps: true }));
const Place = m.model('Place', new m.Schema({ name: String, area: String, clue: String, tip: String }));
const Suggestion = m.model('Suggestion', new m.Schema({
  user: { type: m.Schema.Types.ObjectId, ref: 'User' },
  name: { type: String, maxlength: 60 }, area: { type: String, maxlength: 40 },
  note: { type: String, maxlength: 300 }, image: String,
  status: { type: String, enum: ['pending', 'approved'], default: 'pending' },
}, { timestamps: true }));
module.exports = { User, Place, Suggestion };
