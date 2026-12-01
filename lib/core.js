const crypto = require('crypto');

function err(code, message) { const e = new Error(message); e.code = code; return e; }

let _sql = null, _ready = null;
async function db() {
  if (!process.env.DATABASE_URL) throw err(500, 'setup: DATABASE_URL missing — connect the neon database');
  if (!_sql) { const { neon } = await import('@neondatabase/serverless'); _sql = neon(process.env.DATABASE_URL); }
  const q = _sql;
  if (!_ready) {
    _ready = (async () => {
      await q`create table if not exists travel_users (id serial primary key, email text unique not null, pw text not null, created_at timestamptz default now())`;
      await q`create table if not exists travel_state (user_id int primary key, data jsonb not null default '{}'::jsonb, updated_at timestamptz default now())`;
    })().catch(e => { _ready = null; throw e; });
  }
  await _ready;
  return q;
}

function blobToken() {
  if (process.env.BLOB_READ_WRITE_TOKEN) return process.env.BLOB_READ_WRITE_TOKEN;
  const k = Object.keys(process.env).find(k => k.endsWith('READ_WRITE_TOKEN') && process.env[k]);
  return k ? process.env[k] : null;
}

function sign(payload) {
  const s = process.env.AUTH_SECRET;
  if (!s) throw err(500, 'setup: AUTH_SECRET missing');
  const b = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const h = crypto.createHmac('sha256', s).update(b).digest('base64url');
  return b + '.' + h;
}
function verify(t) {
  const s = process.env.AUTH_SECRET;
  if (!t || !s) return null;
  const [b, h] = t.split('.');
  if (!b || !h) return null;
  const x = crypto.createHmac('sha256', s).update(b).digest('base64url');
  if (x.length !== h.length || !crypto.timingSafeEqual(Buffer.from(x), Buffer.from(h))) return null;
  try { const p = JSON.parse(Buffer.from(b, 'base64url').toString()); return p.x > Date.now() ? p : null; } catch (e) { return null; }
}
function tokenFor(id, email) { return sign({ u: id, e: email, x: Date.now() + 1000 * 60 * 60 * 24 * 180 }); }

function hashPw(pw) {
  const salt = crypto.randomBytes(16).toString('hex');
  return `s1:${salt}:${crypto.scryptSync(pw, salt, 64).toString('hex')}`;
}
function checkPw(pw, stored) {
  const [, salt, h] = String(stored).split(':');
  if (!salt || !h) return false;
  const x = crypto.scryptSync(pw, salt, 64);
  const y = Buffer.from(h, 'hex');
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

function body(req) {
  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = {}; } }
  return b || {};
}
function need(req) {
  const t = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const p = verify(t);
  if (!p) throw err(401, 'signed out');
  return p;
}
function handler(fn) {
  return async (req, res) => {
    try { await fn(req, res); }
    catch (e) { res.status(e.code && e.code < 600 ? e.code : 500).json({ error: e.message || 'server error' }); }
  };
}

module.exports = { err, db, blobToken, tokenFor, hashPw, checkPw, body, need, handler };
