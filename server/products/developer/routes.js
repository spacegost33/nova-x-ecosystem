import { assert, text, uuid, now, secret, digest } from '../../core/util.js';
import { listRecords } from '../../core/records.js';
export async function externalApi(ctx) { if (ctx.path !== '/api/v1/tasks' || ctx.method !== 'GET')
    return; const token = (ctx.req.headers.authorization || '').replace(/^Bearer /, ''); const key = (await ctx.db.query('SELECT owner FROM nx2_keys WHERE digest=?', [digest(token)])).rows[0]; assert(key, 'Invalid API key', 401); return ctx.send((await listRecords(ctx.db, key.owner)).filter(x => x.kind === 'lo.tasks' && !x.deleted).map(({ id, title, status, priority, due }) => ({ id, title, status, priority, due }))); }
export default async function developer(ctx) {
    const { db, user, path, method, body, send } = ctx;
    if (path === '/api/developer/keys' && method === 'GET')
        return send((await db.query('SELECT id,label,created FROM nx2_keys WHERE owner=? ORDER BY created DESC', [user.id])).rows);
    if (path === '/api/developer/keys' && method === 'POST') {
        const label = text((await body()).label, 100), token = 'nx_' + secret(), id = uuid();
        await db.query('INSERT INTO nx2_keys(id,owner,digest,label,created) VALUES(?,?,?,?,?)', [id, user.id, digest(token), label, now()]);
        return send({ id, token }, 201);
    }
    const m = path.match(/^\/api\/developer\/keys\/([\w-]+)$/);
    if (m && method === 'DELETE') {
        await db.query('DELETE FROM nx2_keys WHERE id=? AND owner=?', [m[1], user.id]);
        return send({ ok: true });
    }
}
