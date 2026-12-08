import { assert, text, uuid, now } from './util.js';
import { createRecord } from './records.js';
const norm=x=>String(x||'').normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ');
export function regionOf(user){let country=norm(user.country);if(country==='in'||!country&&user.timezone==='Asia/Kolkata')country='india';if(country==='us'||country==='usa')country='united states';if(country==='uk')country='united kingdom';return {country,state:norm(user.state)};}
export function inScope(p,u){const r=regionOf(u);return p.scope==='Global'||p.country===r.country&&(p.scope==='National'||p.state===r.state);}
export function validDay(d){if(typeof d!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(d))return false;const a=new Date(d+'T00:00:00Z');return Number.isFinite(+a)&&a.toISOString().slice(0,10)===d;}
export function holidayDecision(yes,no){return yes+no>=5&&yes>no?'accepted':'personal';}
export async function finishHolidays(db,stamp=now()){
 const candidates=(await db.query("SELECT id FROM nx2_holiday_proposals WHERE status='pending' AND closes<=? ORDER BY closes LIMIT 100",[stamp])).rows;
 for(const {id} of candidates)await db.transaction(async tx=>{
  const p=(await tx.query('SELECT * FROM nx2_holiday_proposals WHERE id=?'+(tx.dialect==='postgres'?' FOR UPDATE':''),[id])).rows[0];if(!p||p.status!=='pending'||p.closes>stamp)return;
  const votes=(await tx.query('SELECT v.choice,u.country,u.state,u.timezone,u.email_verified,u.created FROM nx2_holiday_votes v JOIN nx2_users u ON u.id=v.owner WHERE v.proposal=?',[id])).rows.filter(v=>v.email_verified&&v.created<=p.created&&inScope(p,v));
  const status=holidayDecision(votes.filter(v=>v.choice==='yes').length,votes.filter(v=>v.choice==='no').length);
  // Personal fallback is stored as an ordinary editable calendar event, atomically with the decision.
  if(status==='personal'){
   const owners=(await tx.query('SELECT owner FROM nx2_holiday_sponsors WHERE proposal=?',[id])).rows;
   for(const {owner} of owners){const count=Number((await tx.query('SELECT COUNT(*) AS n FROM nx2_records WHERE owner=?',[owner])).rows[0].n);if(count<5000)await createRecord(tx,owner,'lo.events',{title:p.title,start:p.day+'T00:00',end:p.day+'T23:59',allDay:true,holiday:true,category:'Personal holiday',recurrence:'None'});}
  }
  await tx.query('UPDATE nx2_holiday_proposals SET status=? WHERE id=?',[status,id]);
 });
}
export default async function holidayRoutes(c){const {path,method,db,user,body,send}=c;if(!path.startsWith('/api/life/holidays'))return false;
 if(method==='GET'&&path==='/api/life/holidays'){
  await finishHolidays(db);const rows=(await db.query("SELECT id,title,day,scope,country,state,created,closes,status FROM nx2_holiday_proposals WHERE status IN ('accepted','pending') ORDER BY day LIMIT 2000")).rows.filter(p=>inScope(p,user));
  const own=new Set((await db.query('SELECT proposal FROM nx2_holiday_sponsors WHERE owner=?',[user.id])).rows.map(x=>x.proposal));const voted=new Set((await db.query('SELECT proposal FROM nx2_holiday_votes WHERE owner=?',[user.id])).rows.map(x=>x.proposal));
  const visible=p=>({id:p.id,title:p.title,day:p.day,scope:p.scope,country:p.country,state:p.state});
  return send({holidays:rows.filter(p=>p.status==='accepted').map(visible),pending:rows.filter(p=>p.status==='pending'&&own.has(p.id)).map(visible),prompts:user.emailVerified?rows.filter(p=>p.status==='pending'&&!own.has(p.id)&&!voted.has(p.id)&&user.created<=p.created).slice(0,20).map(visible):[]});
 }
 assert(user.emailVerified,'Verify your email to contribute public holidays',403);
 if(method==='POST'&&path==='/api/life/holidays'){
  const b=await body(),title=text(b.title,100),day=b.day,scope=b.scope,region=regionOf(user);assert(validDay(day),'Invalid date');assert(['Global','National','State'].includes(scope),'Invalid holiday scope');assert(scope==='Global'||region.country,'Set your country in Account first');assert(scope!=='State'||region.state,'Set your state in Account first');const today=now().slice(0,10);assert(day>=today&&day<=new Date(Date.now()+366*86400000).toISOString().slice(0,10),'Choose a holiday within the next year');
  const country=scope==='Global'?'':region.country,state=scope==='State'?region.state:'',key=norm(title),stamp=now();
  return send(await db.transaction(async tx=>{
   await tx.query('SELECT id FROM nx2_users WHERE id=?'+(tx.dialect==='postgres'?' FOR UPDATE':''),[user.id]);const n=Number((await tx.query('SELECT COUNT(*) AS n FROM nx2_holiday_sponsors WHERE owner=? AND created>=?',[user.id,today])).rows[0].n);assert(n<3,'Limit: 3 holiday submissions per day',429);
   let id=uuid();await tx.query('INSERT INTO nx2_holiday_proposals(id,title,title_key,day,scope,country,state,created,closes,status) VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT(day,scope,country,state,title_key) DO NOTHING',[id,title,key,day,scope,country,state,stamp,new Date(Date.now()+48*3600000).toISOString(),'pending']);const p=(await tx.query('SELECT * FROM nx2_holiday_proposals WHERE day=? AND scope=? AND country=? AND state=? AND title_key=?'+(tx.dialect==='postgres'?' FOR UPDATE':''),[day,scope,country,state,key])).rows[0];assert(p.status==='pending'&&p.closes>stamp,'This holiday was already reviewed. Use a personal holiday if needed.',409);
   // A previously voting account cannot switch to sponsoring; no self-votes.
   assert(!(await tx.query('SELECT proposal FROM nx2_holiday_votes WHERE proposal=? AND owner=?',[p.id,user.id])).rows.length,'You already responded to this proposal',409);
   await tx.query('INSERT INTO nx2_holiday_sponsors(proposal,owner,created) VALUES(?,?,?) ON CONFLICT DO NOTHING',[p.id,user.id,stamp]);return {ok:true};
  }),201);
 }
 if(method==='POST'&&path==='/api/life/holidays/vote'){
  const b=await body();assert(typeof b.id==='string'&&['yes','no'].includes(b.choice),'Invalid response');await db.transaction(async tx=>{
   const p=(await tx.query('SELECT * FROM nx2_holiday_proposals WHERE id=?'+(tx.dialect==='postgres'?' FOR UPDATE':''),[b.id])).rows[0];assert(p&&p.status==='pending'&&p.closes>now()&&inScope(p,user)&&user.created<=p.created,'Request unavailable',404);assert(!(await tx.query('SELECT owner FROM nx2_holiday_sponsors WHERE proposal=? AND owner=?',[p.id,user.id])).rows.length,'Cannot vote on your own submission',403);
   await tx.query('INSERT INTO nx2_holiday_votes(proposal,owner,choice) VALUES(?,?,?) ON CONFLICT DO NOTHING',[p.id,user.id,b.choice]);
  });return send({ok:true});
 }return false;
}
