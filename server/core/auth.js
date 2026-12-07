import { assert, email, text, passwordHash, passwordMatches, secret, digest, uuid, now } from './util.js';
const ttl = 7 * 86400 * 1000;
export async function isAdmin(db, user) { return !!user && !!(await db.query('SELECT owner FROM nx2_admins WHERE owner=?', [user.id])).rows.length; }
export async function bootstrapAdmin(db) { const address = process.env.ADMIN_EMAIL, pass = process.env.ADMIN_BOOTSTRAP_PASSWORD; if (!address || !pass)
    return; const normalized = email(address); assert(pass.length >= 12 && pass.length <= 128, 'ADMIN_BOOTSTRAP_PASSWORD must be 12–128 characters'); let row = (await db.query('SELECT * FROM nx2_users WHERE email=?', [normalized])).rows[0]; if (!row) {
    row = { id: uuid() };
    await db.query('INSERT INTO nx2_users(id,email,password,name,created) VALUES(?,?,?,?,?)', [row.id, normalized, await passwordHash(pass), 'NOVA Administrator', now()]);
}
else {
    assert(await passwordMatches(pass, row.password), 'Admin bootstrap password does not match existing account', 403);
} await db.query('INSERT INTO nx2_admins(owner) VALUES(?) ON CONFLICT DO NOTHING', [row.id]); }
const registrationOpen = () => process.env.REGISTRATION_ENABLED === 'true' || (process.env.NODE_ENV !== 'production' && process.env.REGISTRATION_ENABLED !== 'false');
function cookie(req) { return (req.headers.cookie || '').split(';').map(s => s.trim()).find(s => s.startsWith('nova_session='))?.slice(13) || ''; }
function setCookie(res, t, age) { res.setHeader('Set-Cookie', `nova_session=${t}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${age}${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`); }
export async function getUser(db, req) { const t = cookie(req); if (!t)
    return null; const r = await db.query('SELECT u.id,u.email,u.name,u.created FROM nx2_sessions s JOIN nx2_users u ON u.id=s.owner WHERE s.token=? AND s.expires>?', [digest(t), now()]); return r.rows[0] || null; }
export async function authRoutes(ctx) {
    const { db, req, res, path, method, body, user, send } = ctx;
    if (method === 'GET' && path === '/api/session') {
        return send({ user, registration: registrationOpen(), admin: await isAdmin(db, user) });
    }
    if (method === 'POST' && ['/api/register', '/api/login'].includes(path)) {
        const b = await body();
        const address = email(b.email);
        const p = b.password;
        assert(typeof p === 'string' && p.length >= 12 && p.length <= 128, 'Password must contain 12–128 characters');
        let u;
        if (path.endsWith('register')) {
            assert(registrationOpen(), 'Registration is closed', 403);
            u = { id: uuid(), email: address, name: text(b.name, 80), created: now() };
            try {
                await db.query('INSERT INTO nx2_users(id,email,password,name,created) VALUES(?,?,?,?,?)', [u.id, address, await passwordHash(p), u.name, u.created]);
            }
            catch (e) {
                if (e.code === '23505' || String(e.message).includes('UNIQUE'))
                    assert(false, 'Email already registered', 409);
                throw e;
            }
        }
        else {
            const r = await db.query('SELECT * FROM nx2_users WHERE email=?', [address]);
            const row = r.rows[0];
            const valid = await passwordMatches(p, row?.password || '0'.repeat(32) + ':' + '0'.repeat(128));
            assert(row && valid, 'Invalid email or password', 401);
            u = { id: row.id, email: row.email, name: row.name, created: row.created };
        }
        const t = secret();
        await db.query('DELETE FROM nx2_sessions WHERE expires<?', [now()]);
        if (cookie(req))
            await db.query('DELETE FROM nx2_sessions WHERE token=?', [digest(cookie(req))]);
        await db.query('INSERT INTO nx2_sessions(token,owner,expires,created) VALUES(?,?,?,?)', [digest(t), u.id, new Date(Date.now() + ttl).toISOString(), now()]);
        setCookie(res, t, ttl / 1000);
        return send({ user: u });
    }
    if (method === 'POST' && path === '/api/logout') {
        if (cookie(req))
            await db.query('DELETE FROM nx2_sessions WHERE token=?', [digest(cookie(req))]);
        setCookie(res, '', 0);
        return send({ ok: true });
    }
}
