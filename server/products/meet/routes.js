import { findPeer } from '../../core/identity.js';
import { assert, text, uuid, now } from '../../core/util.js';
import { notBlocked } from '../connect/routes.js';
const projection='SELECT r.*,a.name AS host_name,b.name AS guest_name FROM nx2_rooms r JOIN nx2_users a ON a.id=r.owner JOIN nx2_users b ON b.id=r.guest';
const openTime=r=>!r.scheduled_at||Date.parse(r.scheduled_at)<=Date.now()+10*60000;
const active=r=>['Open','Invited'].includes(r.status);
function signal(b,host){
    assert(b&&['offer','answer','candidate'].includes(b.type),'Invalid signal');
    if(b.type==='candidate'){
        const x=b.candidate;assert(x&&typeof x==='object'&&typeof x.candidate==='string'&&x.candidate.length<=4096,'Invalid ICE candidate');
        return {type:b.type,candidate:x};
    }
    assert((host&&b.type==='offer')||(!host&&b.type==='answer'),'Invalid signaling role',403);
    assert(b.description?.type===b.type&&typeof b.description.sdp==='string'&&b.description.sdp.length<=58000,'Invalid session description');
    return {type:b.type,description:{type:b.type,sdp:b.description.sdp}};
}
export default async function meet(ctx){
    const {db,user,path,method,body,send}=ctx;
    if(path==='/api/meet/rooms'&&method==='GET')return send((await db.query(projection+' WHERE r.owner=? OR r.guest=? ORDER BY r.created DESC LIMIT 100',[user.id,user.id])).rows);
    if(path==='/api/meet/rooms'&&method==='POST'){
        const b=await body(),guest=await findPeer(db,user.id,b.identifier??b.email);
        assert(guest.id!==user.id,'Invite a different user');
        const title=text(b.title,120),agenda=text(b.agenda??'',2000,false),mode=b.mode??'Video';
        assert(['Video','Audio'].includes(mode),'Invalid call mode');
        let scheduled=null;
        if(b.scheduled_at){assert(typeof b.scheduled_at==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(b.scheduled_at),'Use an ISO UTC meeting time');const d=new Date(b.scheduled_at);assert(Number.isFinite(+d)&&d.toISOString()===b.scheduled_at&&+d>Date.now()&&+d<Date.now()+366*86400000,'Choose a future meeting within one year');scheduled=d.toISOString();}
        const id=uuid();await db.transaction(async tx=>{await tx.query('UPDATE nx2_users SET name=name WHERE id=?',[user.id]);await notBlocked(tx,user.id,guest.id);const n=(await tx.query("SELECT COUNT(*) AS n FROM nx2_rooms WHERE owner=? AND status IN ('Open','Invited')",[user.id])).rows[0];assert(Number(n.n)<30,'Close older meetings before creating another',409);await tx.query('INSERT INTO nx2_rooms(id,owner,guest,title,created,status,mode,scheduled_at,agenda) VALUES(?,?,?,?,?,?,?,?,?)',[id,user.id,guest.id,title,now(),'Invited',mode,scheduled,agenda]);});return send({id},201);
    }
    if(path==='/api/meet/ice'&&method==='GET'){
        const iceServers=[{urls:'stun:stun.l.google.com:19302'}];
        if(process.env.TURN_URL&&process.env.TURN_USERNAME&&process.env.TURN_CREDENTIAL)iceServers.push({urls:process.env.TURN_URL,username:process.env.TURN_USERNAME,credential:process.env.TURN_CREDENTIAL});
        return send({iceServers});
    }
    const m=path.match(/^\/api\/meet\/rooms\/([\w-]+)(?:\/(signals|close|respond|join))?$/);if(!m)return;
    const [,id,op]=m;
    if(!op&&method==='GET'){const r=(await db.query(projection+' WHERE r.id=? AND (r.owner=? OR r.guest=?)',[id,user.id,user.id])).rows[0];assert(r,'Meeting not found',404);return send(r);}
    if(op==='signals'&&method==='GET'){
        const r=(await db.query('SELECT * FROM nx2_rooms WHERE id=? AND (owner=? OR guest=?)',[id,user.id,user.id])).rows[0];assert(r,'Meeting not found',404);await notBlocked(db,r.owner,r.guest);assert(r.status==='Open'&&openTime(r),'Meeting not ready or closed',409);assert(r.owner===user.id?r.host_joined:r.guest_joined,'Join the meeting first',409);
        return send((await db.query('SELECT id,body,created FROM nx2_signals WHERE room=? AND sender<>? ORDER BY created,id LIMIT 500',[id,user.id])).rows.map(x=>({...x,body:JSON.parse(x.body)})));
    }
    if(method!=='POST'||!op)return;
    const b=await body();
    const result=await db.transaction(async tx=>{
        // Serialize room state changes, signal quotas and joins on both databases.
        const lock=await tx.query('UPDATE nx2_rooms SET status=status WHERE id=? AND (owner=? OR guest=?)',[id,user.id,user.id]);assert(lock.count,'Meeting not found',404);
        const r=(await tx.query('SELECT * FROM nx2_rooms WHERE id=?',[id])).rows[0],host=r.owner===user.id;
        if(op==='close'){if(active(r)){await tx.query('UPDATE nx2_rooms SET status=?,closed_at=? WHERE id=?',['Closed',now(),id]);await tx.query('DELETE FROM nx2_signals WHERE room=?',[id]);}return {ok:true};}
        await notBlocked(tx,r.owner,r.guest);
        if(op==='respond'){assert(!host,'Only the invited participant can respond',403);assert(r.status==='Invited','Invitation already resolved',409);assert(typeof b.accept==='boolean','Choose accept or decline');const at=now();await tx.query('UPDATE nx2_rooms SET status=?,accepted_at=?,closed_at=? WHERE id=?',[b.accept?'Open':'Declined',b.accept?at:null,b.accept?null:at,id]);return {ok:true};}
        assert(r.status==='Open'&&openTime(r),'Meeting not ready or closed',409);
        const col=host?'host_joined':'guest_joined';
        if(op==='join'){assert(!r[col],'This single-use call was already joined; close it and create a new room',409);await tx.query('UPDATE nx2_rooms SET '+col+'=? WHERE id=?',[now(),id]);return {ok:true};}
        assert(r[col],'Join the meeting first',409);
        const payload=JSON.stringify(signal(b,host));assert(payload.length<=60000,'Signal too large');
        const n=(await tx.query('SELECT COUNT(*) AS n FROM nx2_signals WHERE room=?',[id])).rows[0];assert(Number(n.n)<500,'Signaling quota reached; start another meeting',409);
        await tx.query('INSERT INTO nx2_signals(id,room,sender,body,created) VALUES(?,?,?,?,?)',[uuid(),id,user.id,payload,now()]);return {ok:true};
    });return send(result);
}
