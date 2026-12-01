const { db, err, body, checkPw, tokenFor, handler } = require('../lib/core');
module.exports = handler(async (req, res) => {
  if (req.method !== 'POST') throw err(405, 'post only');
  const b = body(req);
  const email = String(b.email || '').trim().toLowerCase();
  const pw = String(b.password || '');
  if (!process.env.AUTH_SECRET) throw err(500, 'setup: AUTH_SECRET missing');
  const q = await db();
  const r = await q`select id, pw from travel_users where email = ${email}`;
  if (!r.length || !checkPw(pw, r[0].pw)) throw err(401, 'wrong email or password');
  res.json({ token: tokenFor(r[0].id, email), email });
});
