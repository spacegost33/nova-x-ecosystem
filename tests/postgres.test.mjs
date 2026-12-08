import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { start } from '../server/index.js';
// Only use a dedicated disposable test database. Never use the production database here.
test('PostgreSQL adapter initializes schema and supports account/record HTTP round trip', {skip: !process.env.TEST_DATABASE_URL}, async () => {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
  process.env.NODE_ENV = 'test';
  process.env.REGISTRATION_ENABLED = 'true';
  delete process.env.ADMIN_EMAIL;
  delete process.env.ADMIN_BOOTSTRAP_PASSWORD;
  const app = await start(0);
  const origin = `http://localhost:${app.port}`;
  const email = randomUUID()+'@example.test';
  let user;
  try {
    const health = await (await fetch(origin+'/health')).json();
    assert.equal(health.database,'postgres');
    const r = await fetch(origin+'/api/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,name:'PG test',username:'pg'+randomUUID().replaceAll('-','').slice(0,20),phone:'+1'+String(Math.floor(1000000000+Math.random()*9000000000)),dob:'2000-01-01',gender:'Prefer not to say',password:'disposable-password-123',confirmPassword:'disposable-password-123'})});
    assert.equal(r.status,200);
    const cookie = r.headers.get('set-cookie').split(';')[0];
    user=(await r.json()).user;
    const c = await fetch(origin+'/api/records',{method:'POST',headers:{Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify({kind:'lo.tasks',data:{title:'PG test task',due:'2026-12-08',recurrence:'Daily'}})});
    assert.equal(c.status,201);
    const task=await c.json();
    const complete=await fetch(origin+'/api/records/'+task.id,{method:'PATCH',headers:{Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify({revision:task.revision,data:{...task,status:'Completed'}})});
    assert.equal(complete.status,200);
    const list=await (await fetch(origin+'/api/records',{headers:{Cookie:cookie}})).json();
    assert.equal(list.length,2);assert.equal(list.find(x=>x.id===task.id).status,'Completed');assert.equal(list.find(x=>x.id!==task.id).due,'2026-12-09');
  } finally {
    if(user) await app.db.query('DELETE FROM nx2_users WHERE id=?',[user.id]);
    await app.close();
  }
});
