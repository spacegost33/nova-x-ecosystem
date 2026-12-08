import {test} from 'node:test';
import assert from 'node:assert/strict';
import {agendaFor,occurrence,holidayName,habitStats,importEvents,exportEvents,monthShift,weekStart} from '../web/core/life-planning-model.js';
import {scheduled,goalProgress,streak} from '../web/core/domain.js';
test('Chronos month-end recurrence, multiday, and regional holiday reference',()=>{
 const e={id:'e',title:'Review',start:'2026-01-31T10:00',end:'2026-01-31T11:00',recurrence:'Monthly'};
 assert.equal(occurrence(e,'2026-02-28').start,'2026-02-28T10:00');assert.equal(occurrence(e,'2026-03-30'),null);assert.equal(occurrence(e,'2026-03-31').start,'2026-03-31T10:00');
 assert.ok(occurrence({...e,start:'2026-01-01T09:00',end:'2026-01-03T11:00',recurrence:'Weekly'},'2026-01-09'));
 assert.equal(holidayName('2026-12-25','India fixed'),'Christmas');assert.equal(holidayName('2026-11-08','Bengaluru 2026'),'Diwali');assert.equal(holidayName('2027-11-08','Bengaluru 2026'),'');assert.equal(holidayName('2026-12-25','None'),'');assert.equal(monthShift('2026-01-31',1),'2026-02-28');assert.equal(weekStart('2026-12-08'),'2026-12-07');
});
test('Chronos agenda combines saved product records and personal holidays',()=>{
 const day='2026-12-08',records={'lo.events':[{title:'Holiday',start:day+'T00:00',end:day+'T23:59',holiday:true,allDay:true}],'lo.tasks':[{title:'Task',due:day}],'lo.goals':[{title:'Goal',due:day}],'nl.subjects':[{title:'Exam',exam:day}],'nh.training':[{title:'Run',date:day}],'nm.schedule':[{title:'Meet',start:day+'T14:00'}],'lo.plans':[{title:'Plan',date:day,start:'09:00'}],'lo.habits':[{title:'Habit',frequency:'Daily',starts:day}],'lo.reminders':[{title:'Reminder',due:day+'T08:00'},{title:'Dismissed',due:day+'T08:00',done:true}]};
 const rows=agendaFor(k=>records[k]||[],day);assert.equal(rows.length,9);assert.ok(rows[0].holiday);assert.equal(rows.find(r=>r.kind==='Meeting').time,'14:00');assert.ok(!rows.some(r=>r.title==='Dismissed'));
});
test('ICS local/all-day round trip and unsupported timezone/recurrence rejected',()=>{
 const e={id:'e',title:'Review, exam',description:'Line 1\nLine 2',start:'2026-12-25T00:00',end:'2026-12-25T23:59',allDay:true,recurrence:'Weekly'};
 const [r]=importEvents(exportEvents([e]));for(const k of ['title','description','start','end','allDay','recurrence'])assert.equal(r[k],e[k]);
 assert.throws(()=>importEvents(exportEvents([e]).replace('FREQ=WEEKLY','FREQ=WEEKLY;COUNT=2')));assert.throws(()=>importEvents(exportEvents([e]).replace('DTSTART;VALUE=DATE:20261225','DTSTART;TZID=Asia/Kolkata:20261225T000000')));
});
test('Custom habits respect start and selected days; longest streak and goal progress modes',()=>{
 const h={id:'h',goal:'g',frequency:'Custom',days:'Mon, Wed, Fri',starts:'2026-12-01',target:2},logs=['2026-12-02','2026-12-04','2026-12-07'].map(date=>({habit:'h',date,value:2}));
 assert.equal(scheduled(h,'2026-11-30'),false);assert.equal(scheduled(h,'2026-12-08'),false);assert.equal(streak(h,logs,'2026-12-08'),3);assert.equal(habitStats(h,logs,'2026-12-08').longest,3);
 const g={id:'g',current:2,target:8,status:'Active',milestones:'- [x] One\n- [ ] Two'},ts=[{goal:'g',status:'Completed'},{goal:'g',status:'Planned'}];assert.equal(goalProgress({...g,progressMode:'Manual'},ts),25);assert.equal(goalProgress({...g,progressMode:'Tasks'},ts),50);assert.equal(goalProgress({...g,progressMode:'Milestones'},ts),50);assert.equal(goalProgress({...g,progressMode:'Habits'},ts,[h],logs,'2026-12-08'),100);
});
