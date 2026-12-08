// Keep the existing text checklist format compatible with Alpha.1 and Alpha.2.
export function checklistItems(value='') {
    return String(value).split(/\r?\n/).map(line=>line.trim()).filter(Boolean).map(line=>{
        const m=line.match(/^(?:[-*]\s+)?\[([ xX])\]\s*(.*)$/);
        return m?{done:m[1].toLowerCase()==='x',title:m[2]}:{done:false,title:line};
    }).filter(item=>item.title.trim());
}
export const checklistText=items=>items.map(x=>`- [${x.done?'x':' '}] ${x.title}`).join('\n');
export const isDone=t=>t.status==='Completed';
export function taskMatches(t,view,day){
    if(view==='All')return true;
    if(view==='Completed')return isDone(t);
    if(isDone(t))return false;
    if(view==='Today')return t.due===day||t.start===day;
    if(view==='Overdue')return !!t.due&&t.due<day;
    if(view==='Upcoming')return (t.due||t.start||'')>day;
    if(view==='Unscheduled')return !t.due&&!t.start;
    return true;
}
export function taskOrder(a,b){
    const rank={Urgent:0,High:1,Medium:2,Low:3};
    return Number(isDone(a))-Number(isDone(b))||(a.due||'9999').localeCompare(b.due||'9999')||(rank[a.priority]??4)-(rank[b.priority]??4)||(b.updated||'').localeCompare(a.updated||'');
}
