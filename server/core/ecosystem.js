import {listRecords} from './records.js';
import {overviewModel} from '../../web/core/ecosystem-model.js';
import {wallTime} from '../../web/core/reminder-model.js';
// Only counts/aggregate metadata; never send message bodies, GPS coordinates,
// source code, file contents, peer identities or API credentials in this response.
export default async function ecosystemRoutes({path,method,user,db,send}){
 if(path!=='/api/ecosystem/overview'||method!=='GET')return false;
 const owner=user.id;
 const queries={files:'SELECT COUNT(*) AS n FROM nx2_files WHERE owner=?',bytes:'SELECT COALESCE(SUM(size),0) AS n FROM nx2_files WHERE owner=?',folders:'SELECT COUNT(*) AS n FROM nx2_folders WHERE owner=?',shares:'SELECT COUNT(*) AS n FROM nx2_shares WHERE recipient=?',sent:'SELECT COUNT(*) AS n FROM nx2_messages WHERE sender=? AND removed=0',received:'SELECT COUNT(*) AS n FROM nx2_messages WHERE recipient=? AND removed=0',groups:'SELECT COUNT(*) AS n FROM nx2_members WHERE member=?',rooms:'SELECT COUNT(*) AS n FROM nx2_rooms WHERE owner=? OR guest=?',listings:'SELECT COUNT(*) AS n FROM nx2_listings WHERE owner=?',orders:'SELECT COUNT(*) AS n FROM nx2_orders WHERE buyer=?',sales:'SELECT COUNT(*) AS n FROM nx2_orders WHERE seller=?'};
 const records=await listRecords(db,owner),extra={};
 await Promise.all(Object.entries(queries).map(async ([key,sql])=>{extra[key]=Number((await db.query(sql,key==='rooms'?[owner,owner]:[owner])).rows[0].n);}));
 let day;try{day=wallTime(new Date(),user.timezone||'UTC').slice(0,10);}catch{day=new Date().toISOString().slice(0,10);}
 return send({services:overviewModel(records,extra,day),generatedAt:new Date().toISOString(),recordLimit:5000,mobileReleased:false});
}
