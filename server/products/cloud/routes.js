import { assert, text, uuid, now, findUser } from '../../core/util.js';
export default async function cloud(ctx) {
    const { db, user, path, method, body, send, res } = ctx;
    async function folder(id, q=db) { if(id===undefined||id===null||id==='') return ''; assert(typeof id==='string','Invalid folder'); const r=(await q.query('SELECT id FROM nx2_folders WHERE id=? AND owner=?',[id,user.id])).rows[0]; assert(r,'Folder not found',404); return r.id; }
    if(path==='/api/cloud/folders'&&method==='GET')return send((await db.query('SELECT * FROM nx2_folders WHERE owner=? ORDER BY name',[user.id])).rows);
    if(path==='/api/cloud/folders'&&method==='POST'){
        const b=await body(), name=text(b.name,180), id=uuid();
        await db.transaction(async q=>{await q.query('UPDATE nx2_users SET name=name WHERE id=?',[user.id]);const parent=await folder(b.parent,q);const count=(await q.query('SELECT COUNT(*) AS n FROM nx2_folders WHERE owner=?',[user.id])).rows[0];assert(Number(count.n)<500,'Folder limit reached');await q.query('INSERT INTO nx2_folders(id,owner,parent,name,created) VALUES(?,?,?,?,?)',[id,user.id,parent,name,now()]);});return send({id},201);
    }
    const fm=path.match(/^\/api\/cloud\/folders\/([\w-]+)$/);
    if(fm&&['PATCH','DELETE'].includes(method)){
        const b=method==='PATCH'?await body():{};await db.transaction(async q=>{await q.query('UPDATE nx2_users SET name=name WHERE id=?',[user.id]);await folder(fm[1],q);if(method==='PATCH')await q.query('UPDATE nx2_folders SET name=? WHERE id=? AND owner=?',[text(b.name,180),fm[1],user.id]);else {const children=(await q.query('SELECT id FROM nx2_folders WHERE parent=? AND owner=? UNION SELECT id FROM nx2_files WHERE folder=? AND owner=?',[fm[1],user.id,fm[1],user.id])).rows;assert(!children.length,'Folder must be empty',409);await q.query('DELETE FROM nx2_folders WHERE id=? AND owner=?',[fm[1],user.id]);}});return send({ok:true});
    }
    if (path === '/api/files' && method === 'GET')
        return send((await db.query(`SELECT f.id,f.name,f.mime,f.size,f.created,f.owner,f.folder,f.starred,f.archived FROM nx2_files f WHERE f.owner=? OR EXISTS(SELECT 1 FROM nx2_shares s WHERE s.file_id=f.id AND s.recipient=?) ORDER BY f.created DESC`, [user.id, user.id])).rows.map(f => ({ ...f, folder:f.owner===user.id?f.folder:'',starred:f.owner===user.id?f.starred:0,archived:f.owner===user.id?f.archived:0, owned: f.owner === user.id })));
    if (path === '/api/files' && method === 'POST') {
        const b = await body(), name = text(b.name, 180), data = text(b.data, 1500000), mime = text(b.mime || 'application/octet-stream', 100);
        assert(/^[a-zA-Z0-9+/]*={0,2}$/.test(data), 'Invalid base64');
        const bytes = Buffer.from(data, 'base64');
        assert(bytes.length > 0 && bytes.length <= 1048576, 'Maximum file size: 1 MiB');
        const id=uuid();await db.transaction(async q=>{await q.query('UPDATE nx2_users SET name=name WHERE id=?',[user.id]);const parent=await folder(b.folder,q);const quota=await q.query('SELECT COALESCE(SUM(size),0) AS n FROM nx2_files WHERE owner=?',[user.id]);assert(Number(quota.rows[0].n)+bytes.length<=10*1048576,'10 MiB storage quota reached');await q.query('INSERT INTO nx2_files(id,owner,name,mime,size,data,created,folder) VALUES(?,?,?,?,?,?,?,?)',[id,user.id,name,mime,bytes.length,data,now(),parent]);});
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
        const b=await body();await db.transaction(async q=>{await q.query('UPDATE nx2_users SET name=name WHERE id=?',[user.id]);const current=(await q.query('SELECT * FROM nx2_files WHERE id=? AND owner=?',[id,user.id])).rows[0];assert(current,'File not found',404);const parent=b.folder===undefined?current.folder:await folder(b.folder,q);for(const k of ['starred','archived'])if(b[k]!==undefined)assert(typeof b[k]==='boolean','Invalid file flag');await q.query('UPDATE nx2_files SET name=?,folder=?,starred=?,archived=? WHERE id=? AND owner=?',[b.name===undefined?current.name:text(b.name,180),parent,b.starred===undefined?current.starred:Number(b.starred),b.archived===undefined?current.archived:Number(b.archived),id,user.id]);});
        return send({ ok: true });
    }
    if (!op && method === 'DELETE') {
        await db.query('DELETE FROM nx2_files WHERE id=? AND owner=?', [id, user.id]);
        return send({ ok: true });
    }
}
