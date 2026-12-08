export function wallTime(date=new Date(),zone='UTC'){
 try{const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:zone||'UTC',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(date).map(x=>[x.type,x.value]));return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}`;}catch{return date.toISOString().slice(0,19);}
}
export function quiet(time,pref={}){const a=pref.quietStart,b=pref.quietEnd,t=time.slice(11,16);return !!(a&&b&&a!==b&&(a<b?t>=a&&t<b:t>=a||t<b));}
export function reminderOccurrence(r,clock){
 if(r.done||!r.due)return '';const due=r.due.length===16?r.due+':00':r.due;if(due>clock)return '';
 const day=due.slice(0,10),current=clock.slice(0,10),time=due.slice(10);let d=day;
 const delta=Math.floor((Date.parse(current)-Date.parse(day))/86400000);
 if(r.repeat==='Daily'||r.repeat==='Weekly'){
 const step=r.repeat==='Weekly'?7:1;let n=Math.floor(delta/step)*step;d=new Date(Date.parse(day)+n*86400000).toISOString().slice(0,10);if(d+time>clock){n-=step;if(n<0)return '';d=new Date(Date.parse(day)+n*86400000).toISOString().slice(0,10);}
 }else if(r.repeat==='Monthly'){
 const [y,m,dd]=day.split('-').map(Number),[cy,cm]=current.split('-').map(Number);let n=(cy-y)*12+cm-m;const at=n=>{const t=new Date(Date.UTC(y,m-1+n,1)),last=new Date(Date.UTC(t.getUTCFullYear(),t.getUTCMonth()+1,0)).getUTCDate();t.setUTCDate(Math.min(dd,last));return t.toISOString().slice(0,10);};d=at(n);if(d+time>clock){if(n===0)return '';d=at(n-1);}
 }
 const value=d+time;return value>=due&&value<=clock?value:'';
}
export function dueAlert(r,date,zone,pref={}){const clock=wallTime(date,r.timezone||zone),occ=reminderOccurrence(r,clock);if(!occ||quiet(clock,pref)&&r.alertType!=='Alarm')return null;const age=Date.parse(clock+'Z')-Date.parse(occ+'Z');if(age<0||age>86400000)return null;return {tag:'nx-reminder-'+r.id+'-'+occ,occ,clock};}
