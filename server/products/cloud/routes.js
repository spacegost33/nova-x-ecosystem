import { assert, text, uuid, now, findUser } from '../../core/util.js';
export default async function cloud(ctx) {
    const { db, user, path, method, body, send, res } = ctx;
    if (path === '/api/files' && method === 'GET')
        return send((await db.query(`SELECT f.id,f.name,f.mime,f.size,f.created,f.owner FROM nx2_files f WHERE f.owner=? OR EXISTS(SELECT 1 FROM nx2_shares s WHERE s.file_id=f.id AND s.recipient=?) ORDER BY f.created DESC`, [user.id, user.id])).rows.map(f => ({ ...f, owned: f.owner === user.id })));
    if (path === '/api/files' && method === 'POST') {
        const b = await body(), name = text(b.name, 180), data = text(b.data, 1500000), mime = text(b.mime || 'application/octet-stream', 100);
        assert(/^[a-zA-Z0-9+/]*={0,2}$/.test(data), 'Invalid base64');
        const bytes = Buffer.from(data, 'base64');
        assert(bytes.length > 0 && bytes.length <= 1048576, 'Maximum file size: 1 MiB');
        const quota = await db.query('SELECT COALESCE(SUM(size),0) AS n FROM nx2_files WHERE owner=?', [user.id]);
        assert(Number(quota.rows[0].n) + bytes.length <= 10 * 1048576, '10 MiB storage quota reached');
        const id = uuid();
        await db.query('INSERT INTO nx2_files(id,owner,name,mime,size,data,created) VALUES(?,?,?,?,?,?,?)', [id, user.id, name, mime, bytes.length, data, now()]);
        return send({ id }, 201);
    }
    const m = path.match(/^\/api\/files\/([\w-]+)(?:\/(share|revoke|shares))?$/);
    if (!m)
        return;
    const [_, id, op] = m;
    const f = (await db.query('SELECT * FROM nx2_files WHERE id=? AND (owner=? OR EXISTS(SELECT 1 FROM nx2_shares WHERE file_id=? AND recipient=?))', [id, user.id, id, user.id])).rows[0];
    assert(f, 'File not found', 404);
    if (!op && method === 'GET') {
        res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(f.name)}`, 'Cache-Control': 'no-store' });
        res.end(Buffer.from(f.data, 'base64'));
        return true;
    }
    assert(f.owner === user.id, 'Owner only', 403);
    if (op === 'share' && method === 'POST') {
        const u = await findUser(db, (await body()).email);
        assert(u.id !== user.id, 'Cannot share with yourself');
        await db.query('INSERT INTO nx2_shares(file_id,recipient) VALUES(?,?) ON CONFLICT DO NOTHING', [id, u.id]);
        return send({ ok: true });
    }
    if (op === 'shares' && method === 'GET')
        return send((await db.query('SELECT u.id,u.email FROM nx2_shares s JOIN nx2_users u ON u.id=s.recipient WHERE s.file_id=?', [id])).rows);
    if (op === 'revoke' && method === 'POST') {
        const u = await findUser(db, (await body()).email);
        await db.query('DELETE FROM nx2_shares WHERE file_id=? AND recipient=?', [id, u.id]);
        return send({ ok: true });
    }
    if (!op && method === 'PATCH') {
        await db.query('UPDATE nx2_files SET name=? WHERE id=? AND owner=?', [text((await body()).name, 180), id, user.id]);
        return send({ ok: true });
    }
    if (!op && method === 'DELETE') {
        await db.query('DELETE FROM nx2_files WHERE id=? AND owner=?', [id, user.id]);
        return send({ ok: true });
    }
}
