import { findPeer } from '../../core/identity.js';
import { assert, text, uuid, now } from '../../core/util.js';
import { notBlocked } from '../connect/routes.js';
export default async function meet(ctx) {
    const { db, user, path, method, body, send } = ctx;
    if (path === '/api/meet/rooms' && method === 'GET')
        return send((await db.query('SELECT r.*,a.name AS host_name,b.name AS guest_name FROM nx2_rooms r JOIN nx2_users a ON a.id=r.owner JOIN nx2_users b ON b.id=r.guest WHERE r.owner=? OR r.guest=? ORDER BY r.created DESC LIMIT 100', [user.id, user.id])).rows);
    if (path === '/api/meet/rooms' && method === 'POST') {
        const b = await body(), guest = await findPeer(db,user.id,b.identifier??b.email);
        assert(guest.id !== user.id, 'Invite a different user');
        await notBlocked(db, user.id, guest.id);
        const id = uuid();
        await db.query('INSERT INTO nx2_rooms(id,owner,guest,title,created,status) VALUES(?,?,?,?,?,?)', [id, user.id, guest.id, text(b.title, 120), now(), 'Open']);
        return send({ id }, 201);
    }
    if (path === '/api/meet/ice' && method === 'GET') {
        const iceServers = [{ urls: 'stun:stun.l.google.com:19302' }];
        if (process.env.TURN_URL && process.env.TURN_USERNAME && process.env.TURN_CREDENTIAL)
            iceServers.push({ urls: process.env.TURN_URL, username: process.env.TURN_USERNAME, credential: process.env.TURN_CREDENTIAL });
        return send({ iceServers });
    }
    const m = path.match(/^\/api\/meet\/rooms\/([\w-]+)\/(signals|close)$/);
    if (!m)
        return;
    const [, id, op] = m;
    const room = (await db.query('SELECT * FROM nx2_rooms WHERE id=? AND (owner=? OR guest=?)', [id, user.id, user.id])).rows[0];
    assert(room, 'Meeting not found', 404);
    await notBlocked(db, room.owner, room.guest);
    if (op === 'close' && method === 'POST') {
        await db.query('UPDATE nx2_rooms SET status=? WHERE id=?', ['Closed', id]);
        await db.query('DELETE FROM nx2_signals WHERE room=?', [id]);
        return send({ ok: true });
    }
    assert(room.status === 'Open', 'Meeting closed', 409);
    if (op === 'signals' && method === 'GET')
        return send((await db.query('SELECT id,body,created FROM nx2_signals WHERE room=? AND sender<>? ORDER BY created,id LIMIT 500', [id, user.id])).rows.map(x => ({ ...x, body: JSON.parse(x.body) })));
    if (op === 'signals' && method === 'POST') {
        const b = await body();
        assert(['offer', 'answer', 'candidate'].includes(b.type), 'Invalid signal');
        const payload = JSON.stringify(b);
        assert(payload.length <= 60000, 'Signal too large');
        const n = await db.query('SELECT COUNT(*) AS n FROM nx2_signals WHERE room=?', [id]);
        assert(Number(n.rows[0].n) < 500, 'Signaling quota reached; start another meeting', 409);
        await db.query('INSERT INTO nx2_signals(id,room,sender,body,created) VALUES(?,?,?,?,?)', [uuid(), id, user.id, payload, now()]);
        return send({ ok: true });
    }
}
