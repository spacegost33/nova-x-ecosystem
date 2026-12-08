import {scheduled,habitValue,dayAdd} from './domain.js';
import {occurrence,holidayName,weekday} from './life-planning-model.js';
export const toMin=t=>typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t)?Number(t.slice(0,2))*60+Number(t.slice(3,5)):NaN;
export const fmt=m=>`${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`;
export const overlaps=(a,b)=>a.start<b.end&&a.end>b.start;
export function scheduleFor(get,day){const blocks=[];const add=(title,start,end,kind,record)=>{if(Number.isFinite(start)&&Number.isFinite(end)&&end>start)blocks.push({title,start,end,kind,record});};
 for(const r of get('lo.events')){const o=occurrence(r,day);if(o&&!r.allDay&&!r.holiday)add(r.title,o.start.slice(0,10)<day?0:toMin(o.start.slice(11,16)),o.end.slice(0,10)>day?1440:toMin(o.end.slice(11,16)), 'Event',r);}
 for(const r of get('nm.schedule'))if(r.start?.slice(0,10)===day){const s=toMin(r.start.slice(11,16));add(r.title,s,Math.min(s+30,1440),'Meeting (30m assumed)',r);}
 for(const r of get('lo.plans'))if(r.date===day){const s=toMin(r.start);add(r.title,s,Math.min(s+r.minutes,1440),'Plan',r);}
 return blocks.sort((a,b)=>a.start-b.start||a.end-b.end);
}
export function suggestions(get,day,start,end,{includeHabits=true,includeTraining=true,includeRoutines=true}={}){if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start)throw Error('Choose valid work hours');const busy=scheduleFor(get,day),proposed=[],unplaced=[];const linked=key=>new Set(get('lo.plans').filter(r=>r.date===day).map(r=>r[key]).filter(Boolean));const plannedTasks=linked('task'),plannedHabits=linked('habit'),plannedTraining=linked('training'),plannedRoutines=linked('routine');
 function place(item,duration,fixed){duration=Math.max(1,Math.ceil(duration));let cursor=fixed??start;while(cursor+duration<=end&&cursor>=start){const hit=busy.find(b=>overlaps({start:cursor,end:cursor+duration},b));if(!hit){proposed.push({...item,date:day,start:fmt(cursor),minutes:duration,done:false});busy.push({start:cursor,end:cursor+duration});return;}if(fixed!==undefined)break;cursor=hit.end;}unplaced.push(item.title);}
 if(includeRoutines)for(const r of get('lo.routines')){if(plannedRoutines.has(r.id))continue;const w=['sun','mon','tue','wed','thu','fri','sat'][weekday(day)];if(!r.days||r.days.split(',').some(d=>d.trim().toLowerCase()===w))place({title:r.title,routine:r.id},r.minutes,toMin(r.start));}
 const tasks=get('lo.tasks').filter(t=>t.status!=='Completed'&&(!t.start||t.start<=day)&&!plannedTasks.has(t.id)&&(!t.dependency||get('lo.tasks').some(x=>x.id===t.dependency&&x.status==='Completed'))).sort((a,b)=>['Urgent','High','Medium','Low'].indexOf(a.priority)-['Urgent','High','Medium','Low'].indexOf(b.priority)||(a.due||'9999').localeCompare(b.due||'9999'));
 for(const t of tasks)place({title:t.title,task:t.id},t.estimate||25);
 if(includeHabits)for(const h of get('lo.habits'))if(scheduled(h,day)&&!plannedHabits.has(h.id)&&habitValue(get('lo.habitlogs'),h,day)<h.target)place({title:h.title,habit:h.id},15);
 if(includeTraining)for(const t of get('nh.training'))if(t.date===day&&!t.done&&!plannedTraining.has(t.id))place({title:t.title,training:t.id},t.minutes||30);
 return {proposed:proposed.sort((a,b)=>a.start.localeCompare(b.start)),unplaced};}
export function isHoliday(get,day,community,mode){return weekday(day)===0||!!holidayName(day,mode)||get('lo.events').some(e=>e.holiday&&occurrence(e,day))||!!community?.holidays?.some(p=>p.day===day)||!!community?.pending?.some(p=>p.day===day);}
export function focusElapsed(state,now=Date.now()){if(!state)return 0;const elapsed=Math.max(0,state.accumulated+(state.started?now-state.started:0));return Math.min(state.mode==='Stopwatch'?86400000:state.limit,elapsed);}
export function focusFinished(state,now=Date.now()){return !!state&&focusElapsed(state,now)>=(state.mode==='Stopwatch'?86400000:state.limit);}
