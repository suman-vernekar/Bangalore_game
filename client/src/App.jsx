import { useEffect, useState } from 'react';
// React escapes all text (XSS-safe). The JWT lives in an httpOnly cookie, so JS never touches it.
const api = async (url, opts = {}) => {
  const r = await fetch('/api' + url, { credentials: 'include', ...opts, headers: { 'X-Requested-With': 'bm-game', ...(opts.json ? { 'Content-Type': 'application/json' } : {}) }, body: opts.json ? JSON.stringify(opts.json) : opts.body });
  const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || 'Request failed'); return d;
};

function Auth({ onAuth }) {
  const [mode, setMode] = useState('login'); const [f, setF] = useState({ username: '', password: '' }); const [err, setErr] = useState('');
  const go = async (e) => { e.preventDefault(); setErr(''); try { onAuth((await api('/auth/' + mode, { method: 'POST', json: f })).user); } catch (x) { setErr(x.message); } };
  return (<form className="panel" onSubmit={go}>
    <h2>{mode === 'login' ? 'Log in to play' : 'Create your explorer name'}</h2>
    <input placeholder="Username" value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} autoComplete="username" required />
    <input type="password" placeholder="Password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required />
    {err && <p className="err" role="alert">{err}</p>}
    <button className="primary">{mode === 'login' ? 'Log in' : 'Sign up'}</button>
    <button type="button" className="link" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>{mode === 'login' ? 'New here? Sign up' : 'Have an account? Log in'}</button>
  </form>);
}

function Game({ user, setUser }) {
  const [q, setQ] = useState(null); const [res, setRes] = useState(null); const [err, setErr] = useState('');
  const next = async () => { setRes(null); setErr(''); try { setQ(await api('/game/question')); } catch (x) { setErr(x.message); } };
  useEffect(() => { next(); }, []);
  const pick = async (id) => { try { const r = await api('/game/answer', { method: 'POST', json: { qt: q.qt, choice: id } }); setRes({ ...r, id }); setUser({ ...user, score: r.score }); } catch (x) { setErr(x.message); } };
  if (!q) return <p className="panel">{err || 'Loading a clue…'}</p>;
  return (<section>
    <p className="clue">{q.clue}</p><p className="area">Hint: it’s in {q.area}</p>
    <div className="opts">{q.options.map((o) => (
      <button key={o.id} disabled={!!res} onClick={() => pick(o.id)}
        className={res ? (o.name === res.answer ? 'right' : o.id === res.id ? 'wrong' : '') : ''}>{o.name}</button>))}</div>
    {err && <p className="err" role="alert">{err}</p>}
    {res && <div className="panel"><b>{res.correct ? '+10 points!' : `It was ${res.answer}.`}</b><p>Visitor tip: {res.tip}</p><button className="primary" onClick={next}>Next clue</button></div>}
  </section>);
}

function Board() {
  const [rows, setRows] = useState([]); useEffect(() => { api('/leaderboard').then(setRows).catch(() => {}); }, []);
  return (<ol className="panel board">{rows.length ? rows.map((r) => <li key={r.username}><span>{r.username}</span><b>{r.score}</b></li>) : <li>No scores yet. Be the first.</li>}</ol>);
}

function Suggest() {
  const [msg, setMsg] = useState(''); const [ok, setOk] = useState(false);
  const submit = async (e) => { e.preventDefault(); const form = e.target; const fd = new FormData(form); setMsg('');
    if (fd.get('image').size > 2 * 1024 * 1024) return setMsg('Image must be under 2 MB');
    try { await api('/suggest', { method: 'POST', body: fd }); setOk(true); setMsg('Thanks! We’ll review your place.'); form.reset(); } catch (x) { setOk(false); setMsg(x.message); } };
  return (<form className="panel" onSubmit={submit}><h2>Suggest a place</h2>
    <input name="name" placeholder="Place name" minLength="3" maxLength="60" required /><input name="area" placeholder="Area (e.g. Indiranagar)" minLength="2" maxLength="40" required />
    <textarea name="note" placeholder="Why should people visit?" maxLength="300" /><input name="image" type="file" accept="image/jpeg,image/png,image/webp" required />
    {msg && <p className={ok ? 'ok' : 'err'} role="alert">{msg}</p>}<button className="primary">Send suggestion</button></form>);
}

export default function App() {
  const [user, setUser] = useState(null); const [ready, setReady] = useState(false); const [tab, setTab] = useState('play');
  useEffect(() => { api('/auth/me').then((d) => setUser(d.user)).catch(() => {}).finally(() => setReady(true)); }, []);
  const logout = async () => { await api('/auth/logout', { method: 'POST' }); setUser(null); };
  if (!ready) return null;
  return (<main>
    <header><h1>Namma Bengaluru Trail</h1>
      {user && <nav>{['play', 'board', 'suggest'].map((t) => <button key={t} aria-current={tab === t} onClick={() => setTab(t)}>{{ play: 'Play', board: 'Leaderboard', suggest: 'Suggest' }[t]}</button>)}
        <span className="me">{user.username} · {user.score} pts</span><button onClick={logout}>Log out</button></nav>}</header>
    {!user ? (<><p className="clue">Which Bengaluru place am I? Read the clue, pick the spot, learn where to go next.</p><Auth onAuth={setUser} /></>)
      : tab === 'play' ? <Game user={user} setUser={setUser} /> : tab === 'board' ? <Board /> : <Suggest />}
  </main>);
}
