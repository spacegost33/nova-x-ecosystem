import { el, box, row, card, grid, btn, h2, muted, select, textarea, page, notice, empty, toast, metric, metrics, download, input } from '../../core/ui.js';
function chat(c) { const providers = select('AI provider', [{ label: 'Loading providers…', value: '' }]), message = textarea('Message'), consent = el('input', { type: 'checkbox' }), stage = el('div', { class: 'chatbox' }), status = muted('Select a configured external provider.'), history = box(), search=input('Search conversations','search'); let messages = [], record = null, busy = false; function paint() { stage.replaceChildren(...(messages.length ? messages.map(m => el('div', { class: 'bubble' + (m.role === 'user' ? ' mine' : '') }, m.content)) : [empty('Start a new conversation')])); stage.scrollTop = stage.scrollHeight; history.replaceChildren(...c.get('ai.chats').filter(x=>x.title.toLowerCase().includes(search.input.value.toLowerCase())).map(x => row(btn(x.title, () => { if (busy)
    return; try {
    messages = JSON.parse(x.messages);
    record = x;
    providers.input.value = x.provider;
    paint();
}
catch {
    toast('Invalid chat history', true);
} }, 'small'), btn('Trash', async () => { if (busy)
    throw Error('Wait for current response'); await c.trash(x); if (record?.id === x.id) {
    messages = [];
    record = null;
} await c.refresh(); }, 'small danger')))); } c.api('/api/ai/providers').then(list => { providers.input.replaceChildren(...list.map(p => el('option', { value: p.id, disabled: !p.available }, p.id + ' · ' + (p.available ? p.model : 'not configured')))); providers.input.value = list.find(p => p.available)?.id || ''; status.textContent = list.some(p => p.available) ? 'Ready to connect' : 'No provider configured. Add an API key and model on Render.'; }).catch(e => status.textContent = e.message); search.input.oninput=paint; paint(); return page('NOVA AI', 'Provider-independent assistant. External models only; no autonomous access to other products.', el('div',{class:'studio-layout ai-layout'},card(h2('Conversations'),search.node,history),card(providers.node, status, el('label', { class: 'check-field' }, consent, muted('I agree to send this conversation to the selected external AI provider.')), stage, message.node, row(btn('Send', async () => { if (busy)
    return; if (!consent.checked || !providers.input.value || !message.input.value.trim())
    throw Error('Choose a provider, consent and enter a message'); busy = true; const provider = providers.input.value, content = message.input.value; messages.push({ role: 'user', content }); message.input.value = ''; paint(); status.textContent = 'Requesting response…'; try {
    const r = await c.api('/api/ai/chat', 'POST', { provider, consent: true, messages: messages.slice(-20) });
    messages.push({ role: 'assistant', content: r.reply });
    const data = { title: messages[0].content.slice(0, 100), provider, messages: JSON.stringify(messages.slice(-40)) };
    if (record) {
        await c.update(record, data);
    }
    else
        record = await c.create('ai.chats', data);
    status.textContent = r.model;
    paint();
}
catch (e) {
    messages.pop();
    message.input.value = content;
    paint();
    status.textContent = e.message;
    throw e;
}
finally {
    busy = false;
} }, 'primary'), btn('New chat', () => { if (busy)
    return; record = null; messages = []; paint(); }),btn('Export chat',()=>download('nova-conversation.txt',messages.map(m=>m.role.toUpperCase()+'\n'+m.content).join('\n\n'),'text/plain'))))), notice('Provider keys remain server-side. This version sends only the visible conversation, not your notes, health or finance records. Costs and free allowances depend on the provider.')); }
function providers(c) { const stage = box(); c.api('/api/ai/providers').then(p => stage.replaceChildren(grid(...p.map(x => card(h2(x.id), muted(x.available ? 'Configured: ' + x.model : 'Not configured')))))).catch(e => stage.replaceChildren(notice(e.message))); return page('Provider Manager', 'Configure keys and exact model identifiers on the server. Never paste API secrets into browser fields.', stage); }
export default { id: 'ai', code: 'AI', name: 'NOVA AI', color: '#d946ef', description: 'External AI gateway and future NOVA model', sections: [['hub', 'AI Chat', chat], ['providers', 'Provider Manager', providers], ['lab', 'NOVA Model Lab', () => page('NOVA Model Lab', 'Long-term model development roadmap.', card(h2('Research stage'), notice('No proprietary model has been trained. Fine-tuning, retrieval, evaluation, datasets, agents, and autonomous cross-product intelligence are reserved for later implementation.')))]] };
