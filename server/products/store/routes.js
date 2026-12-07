import { assert, text, number, uuid, now } from '../../core/util.js';
export default async function store(ctx) {
    const { db, user, path, method, body, send } = ctx;
    if (path === '/api/store/listings' && method === 'GET')
        return send((await db.query('SELECT l.id,l.owner,l.title,l.description,l.kind,l.price,l.active,l.created,u.name AS seller FROM nx2_listings l JOIN nx2_users u ON u.id=l.owner WHERE l.active=1 OR l.owner=? ORDER BY l.created DESC LIMIT 500', [user.id])).rows);
    if (path === '/api/store/listings' && method === 'POST') {
        const b = await body();
        assert(['Digital', 'Dropshipping'].includes(b.kind), 'Invalid product type');
        const p = number(b.price, 0, 10000000);
        assert(Number.isInteger(Math.round(p * 100)), 'Invalid price');
        let file = null;
        if (b.kind === 'Digital') {
            assert(typeof b.file === 'string', 'Select a digital file');
            file = (await db.query('SELECT id FROM nx2_files WHERE id=? AND owner=?', [b.file, user.id])).rows[0]?.id;
            assert(file, 'Upload a file in NOVA Cloud first');
        }
        ;
        const id = uuid();
        await db.query('INSERT INTO nx2_listings(id,owner,title,description,kind,price,file_id,active,created) VALUES(?,?,?,?,?,?,?,?,?)', [id, user.id, text(b.title, 160), text(b.description, 3000), b.kind, Math.round(p * 100), file, 1, now()]);
        return send({ id }, 201);
    }
    const listing = path.match(/^\/api\/store\/listings\/([\w-]+)$/);
    if (listing && method === 'PATCH') {
        const r = await db.query('UPDATE nx2_listings SET active=? WHERE id=? AND owner=?', [(await body()).active === true ? 1 : 0, listing[1], user.id]);
        assert(r.count, 'Listing not found', 404);
        return send({ ok: true });
    }
    if (path === '/api/store/orders' && method === 'GET')
        return send((await db.query('SELECT * FROM nx2_orders WHERE buyer=? OR seller=? ORDER BY created DESC LIMIT 500', [user.id, user.id])).rows);
    if (path === '/api/store/orders' && method === 'POST') {
        const b = await body();
        const l = (await db.query('SELECT * FROM nx2_listings WHERE id=? AND active=1', [text(b.listing, 100)])).rows[0];
        assert(l, 'Listing unavailable', 404);
        assert(l.owner !== user.id, 'Cannot order your own listing');
        assert(l.kind === 'Digital' && l.price === 0 && l.file_id, 'Paid and physical checkout disabled pending payment and fulfillment integrations', 409);
        const prior = (await db.query('SELECT id FROM nx2_orders WHERE listing=? AND buyer=?', [l.id, user.id])).rows[0];
        if (prior)
            return send(prior);
        const id = uuid();
        await db.query('INSERT INTO nx2_orders(id,buyer,seller,listing,title,price,status,tracking,created) VALUES(?,?,?,?,?,?,?,?,?)', [id, user.id, l.owner, l.id, l.title, l.price, 'Free download', '', now()]);
        await db.query('INSERT INTO nx2_shares(file_id,recipient) VALUES(?,?) ON CONFLICT DO NOTHING', [l.file_id, user.id]);
        return send({ id }, 201);
    }
}
