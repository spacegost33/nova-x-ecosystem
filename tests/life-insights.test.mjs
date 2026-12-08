import {test} from 'node:test';
import assert from 'node:assert/strict';
import {lifeReport,reportCsv,achievementStats} from '../web/core/life-insights.js';
const today='2026-12-08',data={
 'lo.tasks':[{id:'t',title:'Task',status:'Completed',due:'2026-12-07',completed:'2026-12-07',goal:'g'},{id:'late',status:'Planned',due:'2026-12-07'}],
 'lo.habits':[{id:'h',title:'Read',starts:'2026-12-07',frequency:'Daily',target:2}],
 'lo.habitlogs':[{habit:'h',date:'2026-12-07',value:1},{habit:'h',date:'2026-12-07',value:1}],
 'lo.goals':[{id:'g',title:'Project',status:'Active',progressMode:'Tasks'}],
 'lo.focus':[{date:today,mode:'Focus',minutes:50},{date:today,mode:'Break',minutes:5}],
 'lo.plans':[{date:today,done:true},{date:today,done:false}],
 'lo.journal':[{date:today,body:'private text',energy:4},{date:today,body:'private text two',energy:2}],
};const get=k=>data[k]||[];
test('life analytics aggregates actual date range, excludes break minutes, computes ratios and exports no private journal text',()=>{const r=lifeReport(get,'2026-12-07',today,today);assert.equal(r.totals.tasks,1);assert.equal(r.totals.focus,50);assert.equal(r.totals.sessions,1);assert.equal(r.habitRate,50);assert.equal(r.planRate,50);assert.equal(r.onTimeRate,50);assert.equal(r.averageEnergy,3);assert.equal(r.overdue,1);assert.equal(r.activeGoals[0].progress,100);assert.ok(!reportCsv(r).includes('private text'));assert.equal(reportCsv(r).split('\r\n').length,3);const empty=lifeReport(()=>[],today,today,today);assert.equal(empty.habitRate,null);assert.equal(empty.averageEnergy,null);assert.throws(()=>lifeReport(get,'2026-02-30',today,today));assert.throws(()=>lifeReport(get,today,'2026-12-09',today));assert.throws(()=>lifeReport(get,'2024-01-01',today,today));});
test('achievements use unique daily habit totals, exclude breaks and duplicate journal dates, and recalculate from saved records',()=>{const a=achievementStats(get,today);assert.equal(a.points,45);assert.equal(a.level,1);assert.equal(a.parts[1].count,1);assert.equal(a.badges.find(b=>b.id==='journal').value,1);assert.equal(a.badges.find(b=>b.id==='first-task').unlocked,true);assert.equal(a.badges.find(b=>b.id==='focus').unlocked,false);const advanced=achievementStats(k=>k==='lo.goals'?[{status:'Completed'}]:k==='lo.focus'?[{mode:'Focus',minutes:400,date:today}]:get(k),today);assert.ok(advanced.level>=2);assert.equal(advanced.badges.find(b=>b.id==='focus').unlocked,true);});
