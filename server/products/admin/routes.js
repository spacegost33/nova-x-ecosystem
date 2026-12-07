import { isAdmin } from '../../core/auth.js';
import { assert } from '../../core/util.js';
export default async function admin(ctx) { const { db, user, path, method, send } = ctx; if (!path.startsWith('/api/admin/'))
    return; assert(await isAdmin(db, user), 'Administrator only', 403); if (path === '/api/admin/metrics' && method === 'GET') {
    const out = { database: db.dialect };
    for (const t of ['users', 'records', 'files', 'messages', 'rooms', 'listings', 'orders'])
        out[t] = Number((await db.query(`SELECT COUNT(*) AS n FROM nx2_${t}`)).rows[0].n);
    return send(out);
} }
