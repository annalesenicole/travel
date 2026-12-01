const { db, err, body, hashPw, tokenFor, handler } = require('../lib/core');
module.exports = handler(async (req, res) => {
  if (req.method !== 'POST') throw err(405, 'post only');
  const b = body(req);
  const email = String(b.email || '').trim().toLowerCase();
  const pw = String(b.password || '');
  if (!/^\S+@\S+\.\S+$/.test(email)) throw err(400, 'enter a valid email');
  if (pw.length < 6) throw err(400, 'password needs 6+ characters');
  if (!process.env.AUTH_SECRET) throw err(500, 'setup: AUTH_SECRET missing');
  const q = await db();
  const ex = await q`select id from travel_users where email = ${email}`;
  if (ex.length) throw err(409, 'that email already has an account');
  const r = await q`insert into travel_users (email, pw) values (${email}, ${hashPw(pw)}) returning id`;
  res.json({ token: tokenFor(r[0].id, email), email });
});
