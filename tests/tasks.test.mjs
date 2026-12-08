import {test} from 'node:test';
import assert from 'node:assert/strict';
import {checklistItems,checklistText,taskMatches,taskOrder} from '../web/core/task-model.js';
test('task checklist reads legacy text and round-trips completed items',()=>{
 const raw='Read chapter\n- [x] Review notes\n- [ ] Solve questions';const parsed=checklistItems(raw);
 assert.deepEqual(parsed,[{title:'Read chapter',done:false},{title:'Review notes',done:true},{title:'Solve questions',done:false}]);
 assert.deepEqual(checklistItems(checklistText(parsed)),parsed);
});
test('task views distinguish scheduled, overdue, completed and unscheduled records',()=>{
 const day='2026-12-08',open={status:'Planned',due:day,priority:'High'},done={...open,status:'Completed'},late={...open,due:'2026-12-07'},none={...open,due:'',start:''};
 assert.equal(taskMatches(done,'Today',day),false);assert.equal(taskMatches(open,'Today',day),true);assert.equal(taskMatches(late,'Overdue',day),true);assert.equal(taskMatches(none,'Unscheduled',day),true);assert.equal(taskMatches(done,'Completed',day),true);assert.ok(taskOrder(late,open)<0);assert.ok(taskOrder(done,open)>0);
});
