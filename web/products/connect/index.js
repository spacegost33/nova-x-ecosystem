import { el, box, row, card, grid, btn, h2, muted, metric, metrics, input, textarea, page, notice, empty, toast, simpleForm } from '../../core/ui.js';
function chat(c) { const peer = input('Recipient account email', 'email'), message = textarea('Message'), stage = el('div', { class: 'chatbox' }), status = muted('Choose an existing NOVA-X account.'); let current = '', busy = false, closed = false; async function refresh() { if (!current || busy || closed)
    return; busy = true; try {
    const data = await c.api('/api/connect/messages?email=' + encodeURIComponent(current));
    if (closed)
        return;
    stage.replaceChildren(...(data.length ? data.map(m => el('div', { class: 'bubble' + (m.sender === c.user.id ? ' mine' : '') }, m.body, el('div', {}, muted(new Date(m.created).toLocaleString() + (m.sender === c.user.id && m.read_at ? ' · read' : ''))))) : [empty('No messages yet')]));
    stage.scrollTop = stage.scrollHeight;
    status.textContent = 'Connected to ' + current;
}
catch (e) {
    status.textContent = e.message;
}
finally {
    busy = false;
} } const interval = setInterval(refresh, 4000); c.cleanup(() => { closed = true; clearInterval(interval); }); return page('Private Chat', 'Account-to-account messages with polling and read receipts. Not end-to-end encrypted.', card(peer.node, row(btn('Open conversation', async () => { current = peer.input.value.trim(); await refresh(); }, 'primary'), btn('Block user', async () => { await c.api('/api/connect/block', 'POST', { email: peer.input.value }); current = ''; stage.replaceChildren(empty('Blocked')); toast('User blocked'); }), btn('Unblock', async () => { await c.api('/api/connect/block', 'POST', { email: peer.input.value, unblock: true }); toast('Unblocked'); })), status, stage, simpleForm([message], async () => { if (!current)
    throw Error('Open a conversation first'); await c.api('/api/connect/messages', 'POST', { email: current, message: message.input.value }); message.input.value = ''; await refresh(); }, 'Send message'))); }
function groups(c) { const title = input('Community name'), desc = textarea('Description'), list = box(), stage = box(); let current = null, closed = false; async function load() { const g = await c.api('/api/connect/groups'); if (closed)
    return; list.replaceChildren(...g.map(x => card(h2(x.title), muted(x.description), row(btn(x.joined ? 'Open' : 'Join', async () => { if (!x.joined)
    await c.api('/api/connect/groups/' + x.id + '/join', 'POST', {}); current = x; await posts(); await load(); }, 'primary'), x.joined ? btn('Leave', async () => { await c.api('/api/connect/groups/' + x.id + '/leave', 'POST', {}); current = null; stage.replaceChildren(); await load(); }) : null)))); } async function posts() { if (!current || closed)
    return; const x = current, m = await c.api('/api/connect/groups/' + x.id + '/posts'); if (closed)
    return; const message = textarea('Community message'); stage.replaceChildren(card(h2(x.title), el('div', { class: 'chatbox' }, ...m.map(p => el('div', { class: 'bubble' }, el('strong', {}, p.name), el('p', {}, p.body)))), simpleForm([message], async () => { await c.api('/api/connect/groups/' + x.id + '/posts', 'POST', { message: message.input.value }); await posts(); }, 'Post'), btn('Refresh discussion', posts))); } c.cleanup(() => closed = true); load().catch(e => toast(e.message, true)); return page('Communities', 'Create, join and post in shared interest groups.', card(h2('Create a community'), simpleForm([title, desc], async () => { await c.api('/api/connect/groups', 'POST', { title: title.input.value, description: desc.input.value }); title.input.value = desc.input.value = ''; await load(); }, 'Create community')), list, stage); }
function hub(c) { const stage = box(); c.api('/api/connect/messages').then(rows => { const peers = new Map(); for (const r of rows) {
    const peer = r.sender === c.user.id ? r.recipient_email : r.sender_email;
    if (!peers.has(peer))
        peers.set(peer, r);
} stage.replaceChildren(card(h2('Recent conversations'), ...(peers.size ? [...peers].map(([peer, r]) => row(el('strong', {}, peer), muted(r.body.slice(0, 80)))) : [empty('No conversations yet')]))); }).catch(e => stage.replaceChildren(notice(e.message))); return page('Connect Hub', 'Communicate and collaborate across the ecosystem.', grid(card(h2('Private chat'), btn('Open chat', () => c.go('connect', 'chat'), 'primary')), card(h2('Communities'), btn('Discover groups', () => c.go('connect', 'groups'))), card(h2('Video meeting'), btn('Open Meet', () => c.go('meet', 'hub')))), stage); }
export default { id: 'connect', code: 'CN', name: 'NOVA Connect', color: '#6366f1', description: 'People and communities', sections: [['hub', 'Connect Hub', hub], ['chat', 'Private Chat', chat], ['groups', 'Communities', groups]] };
