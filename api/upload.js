const crypto = require('crypto');
const { err, body, need, blobToken, handler } = require('../lib/core');
module.exports = handler(async (req, res) => {
  if (req.method !== 'POST') throw err(405, 'post only');
  const u = need(req);
  const b = body(req);
  const token = blobToken();
  if (!token) throw err(500, 'setup: BLOB_READ_WRITE_TOKEN missing');
  const { put, del } = await import('@vercel/blob');
  if (b.action === 'delete') {
    if (typeof b.url === 'string' && b.url.includes(`/travel/${u.u}/`)) await del(b.url, { token }).catch(() => {});
    return res.json({ ok: true });
  }
  const m = /^data:(image\/[\w+.-]+);base64,(.+)$/.exec(b.data || '');
  if (!m) throw err(400, 'not an image');
  const buf = Buffer.from(m[2], 'base64');
  if (buf.length > 4e6) throw err(413, 'image too big');
  const ext = m[1].split('/')[1].replace('jpeg', 'jpg').replace(/[^a-z0-9]/g, '');
  const r = await put(`travel/${u.u}/photos/${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`, buf,
    { access: 'public', token, contentType: m[1], addRandomSuffix: false });
  res.json({ url: r.url });
});
