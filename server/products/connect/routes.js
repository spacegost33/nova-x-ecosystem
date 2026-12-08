import { findPeer } from '../../core/identity.js';
import { assert, text, uuid, now } from '../../core/util.js';
export async function notBlocked(db, a, b) { const q = await db.query('SELECT owner FROM nx2_blocks WHERE (owner=? AND blocked=?) OR (owner=? AND blocked=?)', [a, b, b, a]); assert(!q.rows.length, 'Interaction unavailable', 403); }
export default async function connect(ctx) {
    const { db, user, path, method, body, send, url } = ctx;
    if (path === '/api/connect/messages' && method === 'GET') {
        const address = url.searchParams.get('peer') || url.searchParams.get('email');
        if (address) {
            const peer = await findPeer(db,user.id,address);
            await notBlocked(db, user.id, peer.id);
            await db.query('UPDATE nx2_messages SET read_at=? WHERE sender=? AND recipient=? AND read_at IS NULL', [now(), peer.id, user.id]);
            return send((await db.query('SELECT id,sender,recipient,body,created,read_at FROM nx2_messages WHERE (sender=? AND recipient=?) OR (sender=? AND recipient=?) ORDER BY created DESC LIMIT 200', [user.id, peer.id, peer.id, user.id])).rows.reverse());
        }
        return send((await db.query("SELECT m.id,m.body,m.created,m.read_at,m.sender,m.recipient,('NX-' || UPPER(a.id)) AS sender_id,('NX-' || UPPER(b.id)) AS recipient_id,a.name AS sender_name,b.name AS recipient_name FROM nx2_messages m JOIN nx2_users a ON a.id=m.sender JOIN nx2_users b ON b.id=m.recipient WHERE m.sender=? OR m.recipient=? ORDER BY m.created DESC LIMIT 100", [user.id, user.id])).rows);
    }
    if (path === '/api/connect/messages' && method === 'POST') {
        const b = await body(), u = await findPeer(db,user.id,b.identifier??b.email);
        assert(u.id !== user.id, 'Choose another user');
        await notBlocked(db, user.id, u.id);
        const id = uuid();
        await db.query('INSERT INTO nx2_messages(id,sender,recipient,body,created) VALUES(?,?,?,?,?)', [id, user.id, u.id, text(b.message, 5000), now()]);
        return send({ id }, 201);
    }
    if (path === '/api/connect/block' && method === 'POST') {
        const b = await body(), peer = await findPeer(db,user.id,b.identifier??b.email,true);
        if (b.unblock)
            await db.query('DELETE FROM nx2_blocks WHERE owner=? AND blocked=?', [user.id, peer.id]);
        else
            await db.query('INSERT INTO nx2_blocks(owner,blocked) VALUES(?,?) ON CONFLICT DO NOTHING', [user.id, peer.id]);
        return send({ ok: true });
    }
    if (path === '/api/connect/groups' && method === 'GET')
        return send((await db.query('SELECT g.*,CASE WHEN EXISTS(SELECT 1 FROM nx2_members m WHERE m.group_id=g.id AND m.member=?) THEN 1 ELSE 0 END AS joined FROM nx2_groups g ORDER BY created DESC LIMIT 200', [user.id])).rows);
    if (path === '/api/connect/groups' && method === 'POST') {
        const b = await body(), id = uuid();
        await db.query('INSERT INTO nx2_groups(id,owner,title,description,created) VALUES(?,?,?,?,?)', [id, user.id, text(b.title, 120), text(b.description || '', 1000, false), now()]);
        await db.query('INSERT INTO nx2_members(group_id,member) VALUES(?,?)', [id, user.id]);
        return send({ id }, 201);
    }
    const m = path.match(/^\/api\/connect\/groups\/([\w-]+)\/(join|posts|leave)$/);
    if (!m)
        return;
    const [, id, op] = m;
    const group = (await db.query('SELECT id FROM nx2_groups WHERE id=?', [id])).rows[0];
    assert(group, 'Group not found', 404);
    if (op === 'join' && method === 'POST') {
        await db.query('INSERT INTO nx2_members(group_id,member) VALUES(?,?) ON CONFLICT DO NOTHING', [id, user.id]);
        return send({ ok: true });
    }
    if (op === 'leave' && method === 'POST') {
        await db.query('DELETE FROM nx2_members WHERE group_id=? AND member=?', [id, user.id]);
        return send({ ok: true });
    }
    assert((await db.query('SELECT member FROM nx2_members WHERE group_id=? AND member=?', [id, user.id])).rows.length, 'Join community first', 403);
    if (op === 'posts' && method === 'GET')
        return send((await db.query('SELECT p.*,u.name FROM nx2_posts p JOIN nx2_users u ON u.id=p.author WHERE p.group_id=? ORDER BY created DESC LIMIT 200', [id])).rows.reverse());
    if (op === 'posts' && method === 'POST') {
        await db.query('INSERT INTO nx2_posts(id,group_id,author,body,created) VALUES(?,?,?,?,?)', [uuid(), id, user.id, text((await body()).message, 5000), now()]);
        return send({ ok: true });
    }
}
