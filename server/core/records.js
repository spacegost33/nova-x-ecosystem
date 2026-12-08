import { normalizeQuestion,normalizeRoadmap } from '../../web/core/academic-model.js';
import { normalizeCourse } from '../../web/core/learn-model.js';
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
import { assert, uuid, now, parseRow, digest } from './util.js';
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
    if (kind === 'lo.events') {
        for(const value of [data.start,data.end]){const d=new Date(value.slice(0,10)+'T00:00:00Z');assert(Number.isFinite(+d)&&d.toISOString().slice(0,10)===value.slice(0,10)&&/^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(value.slice(11)),'Invalid event date or time');}
        if(data.allDay){data.start=data.start.slice(0,10)+'T00:00';data.end=data.end.slice(0,10)+'T23:59';}
        assert(data.end > data.start, 'End must be after start');
    }
    if(kind==='lo.habits'&&data.starts){const d=new Date(data.starts+'T00:00:00Z');assert(Number.isFinite(+d)&&d.toISOString().slice(0,10)===data.starts,'Invalid habit start date');}
    if(kind==='lo.habits'&&data.frequency==='Custom'){
        const days=data.days.split(',').map(x=>x.trim().toLowerCase());assert(days.length&&days.every(x=>['mon','tue','wed','thu','fri','sat','sun'].includes(x)),'Use comma-separated days: Mon,Tue,Wed,Thu,Fri,Sat,Sun');
    }
    if (kind === 'nh.questlogs') {
        const q = (await db.query('SELECT id FROM nx2_records WHERE id=? AND owner=? AND kind=? AND deleted=0', [data.quest, owner, 'nh.quests'])).rows[0];
        assert(q, 'Invalid quest');
        const logs = (await db.query('SELECT id,data FROM nx2_records WHERE owner=? AND kind=? AND deleted=0', [owner, kind])).rows;
        assert(!logs.some(r => r.id !== id && JSON.parse(r.data).quest === data.quest && JSON.parse(r.data).date === data.date), 'Quest day already recorded', 409);
    }
    if (['lo.focus','lo.journal','lo.plans'].includes(kind)) {
        const date=new Date(data.date+'T00:00:00Z');assert(Number.isFinite(+date)&&date.toISOString().slice(0,10)===data.date,'Invalid calendar date');
    }
    if (kind === 'lo.plans'||kind==='lo.routines'){
        assert(/^([01]\d|2[0-3]):[0-5]\d$/.test(data.start), 'Use HH:MM');
        const [h,m]=data.start.split(':').map(Number);assert(h*60+m+data.minutes<=1440,'Block must end by midnight');
        if(kind==='lo.routines'&&data.days)assert(data.days.split(',').every(d=>['mon','tue','wed','thu','fri','sat','sun'].includes(d.trim().toLowerCase())),'Use comma-separated weekdays');
    }
    if(kind==='lo.reminders'){
        const d=new Date(data.due.slice(0,10)+'T00:00:00Z');assert(Number.isFinite(+d)&&d.toISOString().slice(0,10)===data.due.slice(0,10)&&/^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(data.due.slice(11)),'Invalid reminder date or time');
        if(data.timezone){try{new Intl.DateTimeFormat('en',{timeZone:data.timezone});}catch{assert(false,'Invalid time zone');}}
    }
    if (kind === 'nf.transactions' && data.type === 'Transfer')
        assert(data.destination && data.destination !== data.account, 'Transfer requires a different destination account');
    if (kind === 'nf.transactions' && data.type !== 'Transfer')
        data.destination = '';
    if (kind === 'nl.courses') { try {normalizeCourse(data);}catch(e){assert(false,e.message);} assert(data.completed <= data.total, 'Completed lessons exceed total'); }
    if (['nl.questions','nl.roadmaps'].includes(kind)){try{if(kind==='nl.questions')normalizeQuestion(data);else normalizeRoadmap(data);}catch(e){assert(false,e.message);}}
    if (kind.startsWith('nl.')) for(const [k,f] of Object.entries(schema.fields)) if(f.type==='date'&&data[k]){const d=new Date(data[k]+'T00:00:00Z');assert(Number.isFinite(+d)&&d.toISOString().slice(0,10)===data[k],'Invalid academic date');}
    if (kind === 'nl.results')
        assert(data.correct <= data.total, 'Correct answers exceed total');
    if (kind === 'lo.tasks') {
        for(const date of [data.start,data.due,data.completed])if(date){const parsed=new Date(date+'T00:00:00Z');assert(Number.isFinite(+parsed)&&parsed.toISOString().slice(0,10)===date,'Invalid task date');}
        assert(!data.start||!data.due||data.start<=data.due,'Start date must not be after deadline');
        if (data.status === 'Completed' && !data.completed)
            data.completed = now().slice(0, 10);
        if (data.status !== 'Completed')
            data.completed = '';
    }
    return data;
}
// Repeat dates are calendar dates, independent of server timezone.
function repeatDate(day,repeat){const d=new Date(day+'T00:00:00Z');if(repeat==='Monthly'){const n=d.getUTCDate();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+1);const last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();d.setUTCDate(Math.min(n,last));}else d.setUTCDate(d.getUTCDate()+(repeat==='Weekly'?7:1));return d.toISOString().slice(0,10);}
function repeatId(id){const h=digest('nova-task-repeat-v1:'+id).slice(0,32);return [h.slice(0,8),h.slice(8,12),h.slice(12,16),h.slice(16,20),h.slice(20)].join('-');}
async function patchTask(db,owner,id,b){
    return db.transaction(async tx=>{
        const row=(await tx.query('SELECT * FROM nx2_records WHERE id=? AND owner=? AND kind=?'+(tx.dialect==='postgres'?' FOR UPDATE':''),[id,owner,'lo.tasks'])).rows[0];
        assert(row,'Record not found',404);assert(b.revision===row.revision,'Record changed on another device. Refresh.',409);
        const old=JSON.parse(row.data),data=b.data?await checked(tx,owner,'lo.tasks',b.data,id):old;
        const deleted=b.deleted===undefined?row.deleted:b.deleted===true?1:0;
        const completed=!deleted&&!row.deleted&&old.status!=='Completed'&&data.status==='Completed';
        if(completed&&data.dependency){const dep=(await tx.query('SELECT data,deleted FROM nx2_records WHERE id=? AND owner=? AND kind=?',[data.dependency,owner,'lo.tasks'])).rows[0];assert(dep&&!dep.deleted&&JSON.parse(dep.data).status==='Completed','Complete the linked prerequisite first',409);}
        if(old.status==='Completed'&&data.status==='Completed')data.completed=old.completed||data.completed;
        const stamp=now(),result=await tx.query('UPDATE nx2_records SET data=?,updated=?,revision=revision+1,deleted=? WHERE id=? AND owner=? AND revision=?',[JSON.stringify(data),stamp,deleted,id,owner,row.revision]);assert(result.count===1,'Record changed on another device',409);
        if(completed&&data.recurrence!=='None'){
            const nextId=repeatId(id),existing=(await tx.query('SELECT id FROM nx2_records WHERE id=?',[nextId])).rows[0];
            if(!existing){
                const count=await tx.query('SELECT COUNT(*) AS n FROM nx2_records WHERE owner=?',[owner]);assert(Number(count.rows[0].n)<5000,'Record quota reached; recurring task not completed',409);
                const due=repeatDate(data.due||data.completed||stamp.slice(0,10),data.recurrence);
                // Keep checklist text; reset checkmarks for the new occurrence.
                const checklist=String(data.checklist||'').replace(/^(\s*(?:[-*]\s+)?\[)[xX](\])/gm,'$1 $2');
                const next=await checked(tx,owner,'lo.tasks',{...data,status:'Planned',due,start:'',completed:'',checklist},nextId);
                await tx.query('INSERT INTO nx2_records(id,owner,kind,data,created,updated,revision,deleted) VALUES(?,?,?,?,?,?,0,0)',[nextId,owner,'lo.tasks',JSON.stringify(next),stamp,stamp]);
            }
        }
    });
}
export async function createRecord(db, owner, kind, input) { const id = uuid(), data = await checked(db, owner, kind, input, id), stamp = now(); if(kind==='lo.tasks'&&data.status==='Completed'&&data.dependency){const dep=(await db.query('SELECT data FROM nx2_records WHERE id=? AND owner=? AND kind=? AND deleted=0',[data.dependency,owner,'lo.tasks'])).rows[0];assert(dep&&JSON.parse(dep.data).status==='Completed','Complete the linked prerequisite first',409);} const count = await db.query('SELECT COUNT(*) AS n FROM nx2_records WHERE owner=?', [owner]); assert(Number(count.rows[0].n) < 5000, 'Record quota reached', 409); await db.query('INSERT INTO nx2_records(id,owner,kind,data,created,updated,revision,deleted) VALUES(?,?,?,?,?,?,0,0)', [id, owner, kind, JSON.stringify(data), stamp, stamp]); return { id, kind, ...data, created: stamp, updated: stamp, revision: 0, deleted: false }; }
// Set the daily total atomically. Existing multi-entry logs are consolidated only when the user explicitly changes that day.
async function habitCheckin(db,owner,b){
    assert(typeof b.habit==='string'&&typeof b.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(b.date),'Invalid habit or date');
    const date=new Date(b.date+'T00:00:00Z');assert(Number.isFinite(+date)&&date.toISOString().slice(0,10)===b.date,'Invalid date');
    assert(typeof b.value==='number'&&Number.isFinite(b.value)&&b.value>=0&&b.value<=100000,'Invalid amount');
    return db.transaction(async tx=>{
        const h=(await tx.query('SELECT * FROM nx2_records WHERE id=? AND owner=? AND kind=? AND deleted=0'+(tx.dialect==='postgres'?' FOR UPDATE':''),[b.habit,owner,'lo.habits'])).rows[0];assert(h,'Habit not found',404);
        const habit=JSON.parse(h.data),start=habit.starts||h.created.slice(0,10),w=date.getUTCDay();const tz=(await tx.query('SELECT timezone FROM nx2_users WHERE id=?',[owner])).rows[0]?.timezone||'UTC';let localToday;try{const parts=new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());localToday=['year','month','day'].map(k=>parts.find(p=>p.type===k).value).join('-');}catch{localToday=now().slice(0,10);}
        assert(b.date>=start&&b.date<=localToday&&!habit.paused&&!habit.archived,'Choose a scheduled day no later than today');
        assert(habit.frequency==='Daily'||habit.frequency==='Weekdays'&&w!==0&&w!==6||habit.frequency==='Weekly'&&new Date(start+'T00:00:00Z').getUTCDay()===w||habit.frequency==='Custom'&&String(habit.days||'').split(',').map(x=>x.trim().toLowerCase()).includes(['sun','mon','tue','wed','thu','fri','sat'][w]),'Habit not scheduled for this day');
        const rows=(await tx.query('SELECT * FROM nx2_records WHERE owner=? AND kind=? AND deleted=0',[owner,'lo.habitlogs'])).rows.filter(r=>{const d=JSON.parse(r.data);return d.habit===h.id&&d.date===b.date;});
        const data=await checked(tx,owner,'lo.habitlogs',{title:habit.title,habit:h.id,date:b.date,value:b.value},rows[0]?.id||'');const stamp=now();
        if(rows.length){await tx.query('UPDATE nx2_records SET data=?,updated=?,revision=revision+1 WHERE id=? AND owner=?',[JSON.stringify(data),stamp,rows[0].id,owner]);for(const r of rows.slice(1))await tx.query('UPDATE nx2_records SET deleted=1,updated=?,revision=revision+1 WHERE id=? AND owner=?',[stamp,r.id,owner]);}
        else {const count=await tx.query('SELECT COUNT(*) AS n FROM nx2_records WHERE owner=?',[owner]);assert(Number(count.rows[0].n)<5000,'Record quota reached',409);await tx.query('INSERT INTO nx2_records(id,owner,kind,data,created,updated,revision,deleted) VALUES(?,?,?,?,?,?,0,0)',[uuid(),owner,'lo.habitlogs',JSON.stringify(data),stamp,stamp]);}
        return {ok:true};
    });
}
// A timer session can be safely retried after network failure or from another tab.
async function saveFocusSession(db,owner,b){
    assert(typeof b.sessionId==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(b.sessionId),'Invalid focus session ID');
    const hash=digest('nova-focus-v1:'+owner+':'+b.sessionId.toLowerCase()).slice(0,32),id=[hash.slice(0,8),hash.slice(8,12),hash.slice(12,16),hash.slice(16,20),hash.slice(20)].join('-');
    return db.transaction(async tx=>{
        const user=(await tx.query('SELECT id FROM nx2_users WHERE id=?'+(tx.dialect==='postgres'?' FOR UPDATE':''),[owner])).rows[0];assert(user,'Account not found',404);
        const existing=(await tx.query('SELECT * FROM nx2_records WHERE id=? AND owner=? AND kind=?',[id,owner,'lo.focus'])).rows[0];if(existing){assert(!existing.deleted,'This session was moved to trash',409);return parseRow(existing);}
        const data=await checked(tx,owner,'lo.focus',b.data,id),stamp=now();
        const count=await tx.query('SELECT COUNT(*) AS n FROM nx2_records WHERE owner=?',[owner]);assert(Number(count.rows[0].n)<5000,'Record quota reached',409);
        await tx.query('INSERT INTO nx2_records(id,owner,kind,data,created,updated,revision,deleted) VALUES(?,?,?,?,?,?,0,0)',[id,owner,'lo.focus',JSON.stringify(data),stamp,stamp]);
        return {id,kind:'lo.focus',...data,created:stamp,updated:stamp,revision:0,deleted:false};
    });
}
export async function recordsRoutes(ctx) {
    const { db, user, path, method, body, send } = ctx;
    if(path==='/api/life/focus-session'&&method==='POST')return send(await saveFocusSession(db,user.id,await body()));
    if(path==='/api/life/habit-checkin'&&method==='POST')return send(await habitCheckin(db,user.id,await body()));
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
        if(row.kind==='lo.tasks'){await patchTask(db,user.id,id,b);return send({ok:true});}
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
