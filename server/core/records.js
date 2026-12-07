import ai from '../products/ai/schema.js';
import life from '../products/life/schema.js';
import learn from '../products/learn/schema.js';
import finance from '../products/finance/schema.js';
import health from '../products/health/schema.js';
import store from '../products/store/schema.js';
import dev from '../products/developer/schema.js';
import pay from '../products/pay/schema.js';
import account from '../products/account/schema.js';
import meet from '../products/meet/schema.js';
import { validate } from './schema.js';
import { assert, uuid, now, parseRow } from './util.js';
export const schemas = { ...life, ...learn, ...finance, ...health, ...store, ...dev, ...pay, ...account, ...meet, ...ai };
export async function listRecords(db, owner) { return (await db.query('SELECT * FROM nx2_records WHERE owner=? ORDER BY updated DESC LIMIT 5000', [owner])).rows.map(parseRow); }
async function checked(db, owner, kind, input, id) {
    const schema = schemas[kind];
    assert(typeof kind === 'string' && Object.hasOwn(schemas, kind), 'Unknown collection', 404);
    const data = validate(schema, input);
    for (const [k, f] of Object.entries(schema.fields)) {
        if (f.type === 'ref' && data[k]) {
            const q = f.ref === 'cloud.files' ? await db.query('SELECT id FROM nx2_files WHERE id=? AND owner=?', [data[k], owner]) : await db.query('SELECT id FROM nx2_records WHERE id=? AND owner=? AND kind=? AND deleted=0', [data[k], owner, f.ref]);
            assert(q.rows.length, `Invalid linked ${f.label}`);
        }
    }
    if (kind === 'lo.tasks' && data.dependency) {
        let cursor = data.dependency;
        const visited = new Set([id]);
        while (cursor) {
            assert(!visited.has(cursor), 'Circular task dependency');
            visited.add(cursor);
            const rr = await db.query('SELECT data FROM nx2_records WHERE id=? AND owner=? AND kind=?', [cursor, owner, kind]);
            cursor = rr.rows[0] ? JSON.parse(rr.rows[0].data).dependency : '';
        }
    }
    if (kind === 'lo.events')
        assert(data.end > data.start, 'End must be after start');
    if (kind === 'nh.questlogs') {
        const q = (await db.query('SELECT id FROM nx2_records WHERE id=? AND owner=? AND kind=? AND deleted=0', [data.quest, owner, 'nh.quests'])).rows[0];
        assert(q, 'Invalid quest');
        const logs = (await db.query('SELECT id,data FROM nx2_records WHERE owner=? AND kind=? AND deleted=0', [owner, kind])).rows;
        assert(!logs.some(r => r.id !== id && JSON.parse(r.data).quest === data.quest && JSON.parse(r.data).date === data.date), 'Quest day already recorded', 409);
    }
    if (kind === 'lo.plans')
        assert(/^([01]\d|2[0-3]):[0-5]\d$/.test(data.start), 'Use HH:MM');
    if (kind === 'nf.transactions' && data.type === 'Transfer')
        assert(data.destination && data.destination !== data.account, 'Transfer requires a different destination account');
    if (kind === 'nf.transactions' && data.type !== 'Transfer')
        data.destination = '';
    if (kind === 'nl.courses')
        assert(data.completed <= data.total, 'Completed lessons exceed total');
    if (kind === 'nl.results')
        assert(data.correct <= data.total, 'Correct answers exceed total');
    if (kind === 'lo.tasks') {
        if (data.status === 'Completed' && !data.completed)
            data.completed = now().slice(0, 10);
        if (data.status !== 'Completed')
            data.completed = '';
    }
    return data;
}
export async function createRecord(db, owner, kind, input) { const id = uuid(), data = await checked(db, owner, kind, input, id), stamp = now(); const count = await db.query('SELECT COUNT(*) AS n FROM nx2_records WHERE owner=?', [owner]); assert(Number(count.rows[0].n) < 5000, 'Record quota reached', 409); await db.query('INSERT INTO nx2_records(id,owner,kind,data,created,updated,revision,deleted) VALUES(?,?,?,?,?,?,0,0)', [id, owner, kind, JSON.stringify(data), stamp, stamp]); return { id, kind, ...data, created: stamp, updated: stamp, revision: 0, deleted: false }; }
export async function recordsRoutes(ctx) {
    const { db, user, path, method, body, send } = ctx;
    if (path === '/api/schemas' && method === 'GET')
        return send(schemas);
    if (path === '/api/records' && method === 'GET')
        return send(await listRecords(db, user.id));
    if (path === '/api/records' && method === 'POST') {
        const b = await body();
        return send(await createRecord(db, user.id, b.kind, b.data), 201);
    }
    const history = path.match(/^\/api\/records\/([a-f0-9-]+)\/history$/);
    if (history && method === 'GET') {
        return send((await db.query('SELECT id,body,created FROM nx2_note_versions WHERE record_id=? AND owner=? ORDER BY created DESC LIMIT 20', [history[1], user.id])).rows);
    }
    const match = path.match(/^\/api\/records\/([a-f0-9-]+)$/);
    if (!match)
        return;
    const id = match[1], row = (await db.query('SELECT * FROM nx2_records WHERE id=? AND owner=?', [id, user.id])).rows[0];
    assert(row, 'Record not found', 404);
    if (method === 'PATCH') {
        const b = await body();
        assert(b.revision === row.revision, 'Record changed on another device. Refresh.', 409);
        const data = b.data ? await checked(db, user.id, row.kind, b.data, id) : JSON.parse(row.data);
        const deleted = b.deleted === undefined ? row.deleted : b.deleted === true ? 1 : 0;
        const result = await db.query('UPDATE nx2_records SET data=?,updated=?,revision=revision+1,deleted=? WHERE id=? AND owner=? AND revision=?', [JSON.stringify(data), now(), deleted, id, user.id, row.revision]);
        assert(result.count === 1, 'Record changed on another device', 409);
        if (row.kind === 'lo.notes' && b.data && JSON.parse(row.data).body !== data.body) {
            await db.query('INSERT INTO nx2_note_versions(id,record_id,owner,body,created) VALUES(?,?,?,?,?)', [uuid(), id, user.id, JSON.parse(row.data).body, now()]);
            const versions = await db.query('SELECT id FROM nx2_note_versions WHERE record_id=? ORDER BY created DESC LIMIT 100', [id]);
            for (const old of versions.rows.slice(20))
                await db.query('DELETE FROM nx2_note_versions WHERE id=?', [old.id]);
        }
        return send({ ok: true });
    }
    if (method === 'DELETE') {
        assert(row.deleted === 1, 'Move record to trash first', 409);
        await db.query('DELETE FROM nx2_records WHERE id=? AND owner=?', [id, user.id]);
        return send({ ok: true });
    }
}
