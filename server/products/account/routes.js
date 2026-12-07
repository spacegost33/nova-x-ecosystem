import { assert, text, passwordMatches, passwordHash } from '../../core/util.js';
import { listRecords } from '../../core/records.js';
export default async function account(ctx) {
    const { db, user, path, method, body, send } = ctx;
    if (path === '/api/account/profile' && method === 'PATCH') {
        const name = text((await body()).name, 80);
        await db.query('UPDATE nx2_users SET name=? WHERE id=?', [name, user.id]);
        return send({ ok: true });
    }
    if (path === '/api/account/password' && method === 'POST') {
        const b = await body(), row = (await db.query('SELECT password FROM nx2_users WHERE id=?', [user.id])).rows[0];
        assert(typeof b.current === 'string' && b.current.length <= 128 && await passwordMatches(b.current, row.password), 'Current password incorrect', 403);
        assert(typeof b.password === 'string' && b.password.length >= 12 && b.password.length <= 128, 'New password must be 12–128 characters');
        await db.query('UPDATE nx2_users SET password=? WHERE id=?', [await passwordHash(b.password), user.id]);
        await db.query('DELETE FROM nx2_sessions WHERE owner=?', [user.id]);
        return send({ ok: true });
    }
    if (path === '/api/account/sessions' && method === 'GET')
        return send((await db.query('SELECT created,expires FROM nx2_sessions WHERE owner=? ORDER BY created DESC', [user.id])).rows);
    if (path === '/api/account/sessions/revoke' && method === 'POST') {
        await db.query('DELETE FROM nx2_sessions WHERE owner=?', [user.id]);
        return send({ ok: true });
    }
    if (path === '/api/account/export' && method === 'GET')
        return send({ profile: user, records: await listRecords(db, user.id), files: (await db.query('SELECT id,name,mime,size,created FROM nx2_files WHERE owner=?', [user.id])).rows, messages: (await db.query('SELECT * FROM nx2_messages WHERE sender=? OR recipient=?', [user.id, user.id])).rows, orders: (await db.query('SELECT * FROM nx2_orders WHERE buyer=? OR seller=?', [user.id, user.id])).rows });
    if (path === '/api/account/delete' && method === 'POST') {
        const b = await body(), row = (await db.query('SELECT password FROM nx2_users WHERE id=?', [user.id])).rows[0];
        assert(b.confirm === 'DELETE' && typeof b.password === 'string' && b.password.length <= 128 && await passwordMatches(b.password, row.password), 'Confirmation or password incorrect', 403);
        await db.query('DELETE FROM nx2_users WHERE id=?', [user.id]);
        return send({ ok: true });
    }
}
