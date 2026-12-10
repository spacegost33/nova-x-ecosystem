import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start } from '../server/index.js';
let app, base, A, B, C, goal, task, file, listing, room, key;
process.env.SQLITE_PATH = ':memory:';
delete process.env.DATABASE_URL;
process.env.NODE_ENV = 'test';
process.env.REGISTRATION_ENABLED = 'true';
delete process.env.ADMIN_EMAIL;
async function req(path, method = 'GET', data, cookie, extra = {}) { const r = await fetch(base + path, { method, headers: { ...(cookie ? { Cookie: cookie } : {}), ...(data !== undefined ? { 'Content-Type': 'application/json' } : {}), ...extra }, body: data === undefined ? undefined : JSON.stringify(data) }); const b = (r.headers.get('content-type') || '').includes('application/json') ? await r.json() : await r.text(); return { status: r.status, body: b, cookie: r.headers.get('set-cookie')?.split(';')[0] }; }
async function create(kind, data, cookie = A) { const r = await req('/api/records', 'POST', { kind, data }, cookie); assert.equal(r.status, 201, JSON.stringify(r.body)); return r.body; }
before(async () => { app = await start(0); base = 'http://localhost:' + app.port; });
after(async () => await app.close());
test('register accounts and persist authenticated cookie', async () => { for (const [name, address] of [['Alice', 'alice@example.test'], ['Bob', 'bob@example.test'], ['Cara', 'cara@example.test']]) {
    const r = await req('/api/register', 'POST', { name, email: address, username:name.toLowerCase(),phone:'+91900000000'+['Alice','Bob','Cara'].indexOf(name),dob:'2000-01-01',gender:'Prefer not to say',password:'long-password-123',confirmPassword:'long-password-123',timezone:'Asia/Kolkata' });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.ok(r.cookie);
    assert.equal((await req('/api/account/profile','PATCH',{visibility:'Public'},r.cookie)).status,200);
    if (name === 'Alice')
        A = r.cookie;
    if (name === 'Bob')
        B = r.cookie;
    if (name === 'Cara')
        C = r.cookie;
} assert.equal((await req('/api/session', 'GET', undefined, A)).body.user.name, 'Alice'); assert.equal((await req('/api/records')).status, 401); assert.equal((await req('/api/login', 'POST', { email: 'alice@example.test', password: 'wrong-password-123' })).status, 401); });

test('Connect 1: retry-safe sends, replies, sender-only edits and participant reactions',async()=>{
 const b=(await req('/api/session','GET',undefined,B)).body.user,c=(await req('/api/session','GET',undefined,C)).body.user;
 const payload={identifier:c.novaId,message:'Connect private message',clientId:'retry-connect-00000001'};
 const r=await Promise.all([req('/api/connect/messages','POST',payload,B),req('/api/connect/messages','POST',payload,B)]);assert.deepEqual(r.map(x=>x.status).sort(),[200,201]);const id=r[0].body.id;assert.equal(r[1].body.id,id);
 assert.equal((await req('/api/connect/messages','POST',{...payload,message:'Changed retry'},B)).status,409);
 let list=(await req('/api/connect/conversations','GET',undefined,C)).body;assert.ok(list.some(x=>x.peer===b.novaId&&x.unread>=1));
 const reply=await req('/api/connect/messages','POST',{identifier:b.novaId,message:'A reply',replyTo:id},C);assert.equal(reply.status,201);
 assert.equal((await req('/api/connect/messages/'+id,'PATCH',{message:'Not my message'},C)).status,403);
 assert.equal((await req('/api/connect/messages/'+id,'PATCH',{message:'Edited private message'},B)).status,200);
 assert.equal((await req('/api/connect/messages/'+id+'/reaction','POST',{reaction:'👍'},C)).status,200);
 assert.equal((await req('/api/connect/messages/'+id+'/reaction','POST',{reaction:'invalid'},B)).status,400);
 const search=await req('/api/connect/messages?peer='+c.novaId+'&q=Edited','GET',undefined,B);assert.equal(search.body.length,1);assert.equal(search.body[0].id,id);assert.ok(search.body[0].edited);assert.deepEqual(search.body[0].reactions,[{reaction:'👍',mine:false}]);
 const result=await req('/api/connect/messages?peer='+b.novaId,'GET',undefined,C);assert.ok(result.body.some(x=>x.id===reply.body.id&&x.reply_to===id));
 assert.equal((await req('/api/connect/messages/'+id,'DELETE',undefined,C)).status,403);assert.equal((await req('/api/connect/messages/'+id,'DELETE',undefined,B)).status,200);
 const deleted=(await req('/api/connect/messages?peer='+c.novaId,'GET',undefined,B)).body.find(x=>x.id===id);assert.equal(deleted.body,'');assert.equal(deleted.removed,1);assert.equal(deleted.reactions.length,0);
 assert.equal((await req('/api/connect/messages/'+id,'PATCH',{message:'Restore'},B)).status,409);
});
test('Connect 1: cross-conversation references, private preferences and blocking',async()=>{
 const c=(await req('/api/session','GET',undefined,C)).body.user,b=(await req('/api/session','GET',undefined,B)).body.user;
 const login=await req('/api/login','POST',{identifier:'alice',password:'long-password-123'});assert.equal(login.status,200);const a=login.cookie;
 const id=(await req('/api/connect/messages','POST',{identifier:c.novaId,message:'Not Alice’s conversation'},B)).body.id;
 assert.equal((await req('/api/connect/messages/'+id+'/reaction','POST',{reaction:'👍'},a)).status,404);
 assert.equal((await req('/api/connect/messages','POST',{identifier:c.novaId,message:'Unauthorized reply',replyTo:id},a)).status,404);
 assert.equal((await req('/api/connect/preferences','POST',{identifier:c.novaId,pinned:true,archived:true},B)).status,200);
 assert.ok((await req('/api/connect/conversations','GET',undefined,B)).body.some(x=>x.peer===c.novaId&&x.archived&&x.pinned));
 assert.ok((await req('/api/connect/conversations','GET',undefined,C)).body.some(x=>x.peer===b.novaId&&!x.archived&&!x.pinned));
 assert.equal((await req('/api/connect/block','POST',{identifier:c.novaId},B)).status,200);
 assert.ok((await req('/api/connect/block','GET',undefined,B)).body.some(x=>x.identifier===c.novaId));
 assert.ok(!(await req('/api/connect/conversations','GET',undefined,C)).body.some(x=>x.peer===b.novaId));
 assert.equal((await req('/api/connect/messages','POST',{identifier:b.novaId,message:'Blocked'},C)).status,404);
 assert.equal((await req('/api/connect/block','POST',{identifier:c.novaId,unblock:true},B)).status,200);
 assert.ok((await req('/api/connect/conversations','GET',undefined,B)).body.some(x=>x.peer===c.novaId));
 const exported=(await req('/api/account/export','GET',undefined,B)).body;assert.ok(exported.chatPreferences.some(x=>x.peer===c.id&&x.pinned));
});
test('Connect 1: channels restrict posting and moderation to permitted members',async()=>{
 const channel=await req('/api/connect/groups','POST',{title:'Announcements',kind:'Channel'},B);assert.equal(channel.status,201);const p='/api/connect/groups/'+channel.body.id;
 assert.equal((await req(p+'/posts','GET',undefined,C)).status,403);assert.equal((await req(p+'/join','POST',{},C)).status,200);
 assert.equal((await req(p+'/posts','POST',{message:'Unauthorized announcement'},C)).status,403);
 assert.equal((await req(p+'/posts','POST',{message:'Official announcement'},B)).status,200);
 const posts=(await req(p+'/posts','GET',undefined,C)).body;assert.equal(posts.length,1);
 assert.equal((await req(p+'/posts/'+posts[0].id,'DELETE',undefined,C)).status,403);
 assert.equal((await req(p+'/posts/'+posts[0].id,'DELETE',undefined,B)).status,200);
 assert.equal((await req(p+'/leave','POST',{},B)).status,409);assert.equal((await req(p+'/leave','POST',{},C)).status,200);assert.equal((await req(p+'/posts','GET',undefined,C)).status,403);
});
