const { db, err, body, need, handler } = require('../lib/core');
module.exports = handler(async (req, res) => {
  const u = need(req);
  const q = await db();
  if (req.method === 'GET') {
    const r = await q`select data, updated_at from travel_state where user_id = ${u.u}`;
    return res.json({ data: r[0] ? r[0].data : null, updated_at: r[0] ? r[0].updated_at : null });
  }
  if (req.method === 'PUT' || req.method === 'POST') {
    const d = body(req).data;
    if (!d || typeof d !== 'object') throw err(400, 'no data');
    await q`insert into travel_state (user_id, data, updated_at) values (${u.u}, ${JSON.stringify(d)}::jsonb, now())
            on conflict (user_id) do update set data = excluded.data, updated_at = now()`;
    return res.json({ ok: true });
  }
  throw err(405, 'method not allowed');
});
