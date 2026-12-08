export function dayAdd(day, delta) { const d = new Date(day + 'T12:00:00'); d.setDate(d.getDate() + delta); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
export function nextDate(day, repeat) { if (repeat === 'Daily')
    return dayAdd(day, 1); if (repeat === 'Weekly')
    return dayAdd(day, 7); if (repeat === 'Monthly') {
    const d = new Date(day + 'T12:00:00'), n = d.getDate();
    d.setDate(1);
    d.setMonth(d.getMonth() + 1);
    d.setDate(Math.min(n, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
    return dayAdd(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, 0);
} return day; }
export const scheduled = (h, day) => { const start=h.starts||h.created?.slice(0,10)||'';if(h.paused||h.archived||(start&&day<start))return false;const w=new Date(day+'T12:00:00').getDay();return h.frequency==='Daily'||h.frequency==='Weekdays'&&![0,6].includes(w)||h.frequency==='Weekly'&&w===new Date((start||day)+'T12:00:00').getDay()||h.frequency==='Custom'&&String(h.days||'').split(',').map(x=>x.trim().toLowerCase()).includes(['sun','mon','tue','wed','thu','fri','sat'][w]); };
export const habitValue = (logs, h, day) => logs.filter(x => x.habit === h.id && x.date === day).reduce((s, x) => s + x.value, 0);
export function streak(h, logs, day) { let count = 0; for (let i = 0; i < 366; i++) {
    const d = dayAdd(day, -i);
    if (!scheduled(h, d))
        continue;
    if (habitValue(logs, h, d) >= h.target)
        count++;
    else if (i !== 0)
        break;
} return count; }
export function goalProgress(g,tasks,habits=[],logs=[],day=new Date().toISOString().slice(0,10)) {const linked=tasks.filter(x=>x.goal===g.id);const mode=g.progressMode||'Auto';if(g.status==='Completed')return 100;if(mode==='Tasks'||mode==='Auto'&&linked.length)return linked.length?Math.round(linked.filter(x=>x.status==='Completed').length/linked.length*100):0;if(mode==='Milestones'){const items=String(g.milestones||'').split(/\r?\n/).filter(x=>x.trim());return items.length?Math.round(items.filter(x=>/^(?:[-*]\s+)?\[x\]/i.test(x.trim())).length/items.length*100):0;}if(mode==='Habits'){const hs=habits.filter(h=>h.goal===g.id);let total=0,done=0;for(let i=0;i<28;i++){const d=dayAdd(day,-i);for(const h of hs)if(scheduled(h,d)){total++;if(habitValue(logs,h,d)>=h.target)done++;}}return total?Math.round(done/total*100):0;}return Math.min(100,Math.max(0,Math.round((g.current||0)/(g.target||1)*100)));}
export function xp(tasks, logs, habits, goals, focus) { const done = tasks.filter(x => x.status === 'Completed').length; const unique = new Set(); for (const h of habits)
    for (const log of logs.filter(x => x.habit === h.id))
        if (habitValue(logs, h, log.date) >= h.target)
            unique.add(h.id + ':' + log.date); return done * 10 + unique.size * 5 + goals.filter(x => x.status === 'Completed').length * 50 + Math.floor(focus.filter(x => x.mode !== 'Break').reduce((s, x) => s + x.minutes, 0) / 25) * 15; }
export function rankQuestions(questions, papers) { const counts = new Map(); for (const p of papers)
    for (const line of new Set(p.questions.split('\n').map(x => x.trim().toLowerCase().replace(/[^\p{L}\p{N} ]/gu, '').replace(/\s+/g, ' ')).filter(Boolean)))
        counts.set(p.subject + ':' + line, (counts.get(p.subject + ':' + line) || 0) + 1); return questions.map(q => { const key = q.subject + ':' + q.title.trim().toLowerCase().replace(/[^\p{L}\p{N} ]/gu, '').replace(/\s+/g, ' '); const occurrences = Math.max(q.occurrences, counts.get(key) || 0); return { ...q, occurrences, score: occurrences * 3 + q.marks * .5 }; }).sort((a, b) => b.score - a.score); }
export function accountBalance(a, tx) { return Math.round((a.opening + tx.reduce((s, t) => s + (t.account === a.id ? (t.type === 'Income' ? t.amount : -t.amount) : 0) + (t.type === 'Transfer' && t.destination === a.id ? t.amount : 0), 0)) * 100) / 100; }
export function haversine(a, b) { const rad = x => x * Math.PI / 180, dlat = rad(b.lat - a.lat), dlon = rad(b.lon - a.lon), x = Math.sin(dlat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dlon / 2) ** 2; return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1, x))); }
export function angle(a, b, c) { const u = [a.x - b.x, a.y - b.y], v = [c.x - b.x, c.y - b.y], den = Math.hypot(...u) * Math.hypot(...v); if (!den)
    return NaN; return Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / den))) * 180 / Math.PI; }
export function questTarget(q, logs, day) { let target = q.target; for (const x of logs.filter(x => x.quest === q.id && x.date < day && x.date >= q.start).sort((a, b) => a.date.localeCompare(b.date))) {
    if (x.actual >= x.target && x.recovered)
        target = Math.min(100000, target + Math.min(q.increment, Math.max(0.1, target * .1)));
} return Math.round(target * 10) / 10; }
