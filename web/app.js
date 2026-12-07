import { el, $, box, row, card, grid, btn, h2, muted, notice, input, select, modal, toast, empty } from './core/ui.js';
import { api } from './core/api.js';
import { recordEditor } from './core/records.js';
import life from './products/life/index.js';
import learn from './products/learn/index.js';
import finance from './products/finance/index.js';
import health from './products/health/index.js';
import cloud from './products/cloud/index.js';
import connect from './products/connect/index.js';
import meet from './products/meet/index.js';
import store from './products/store/index.js';
import developer from './products/developer/index.js';
import pay from './products/pay/index.js';
import ai from './products/ai/index.js';
import account from './products/account/index.js';
import admin from './products/admin/index.js';
const products = [life, learn, finance, health, cloud, connect, meet, store, developer, pay, ai, account, admin];
let session = { user: null }, schemas = {}, records = [], files = [], productId = 'life', sectionId = 'hub', cleanups = [], installEvent = null, refreshId = 0;
const app = $('#app');
function cleanup() { for (const f of cleanups.splice(0)) {
    try {
        f();
    }
    catch { }
} }
function brand() { return el('a', { class: 'brand', href: session.user ? '#life/hub' : '#home', 'aria-label': 'NOVA-X home' }, el('img', { src: '/assets/nova-orbit.svg', alt: '' }), el('span', {}, 'NOVA-', el('span', { class: 'x' }, 'X'))); }
function install() { if (installEvent) {
    const e = installEvent;
    installEvent = null;
    return e.prompt();
} modal('Install NOVA-X', box(muted('Open the browser menu and choose Install app or Add to Home Screen. On iOS Safari, use Share → Add to Home Screen. Installation varies by browser.'))); }
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvent = e; });
if ('serviceWorker' in navigator)
    navigator.serviceWorker.register('/sw.js').catch(() => { });
const ctx = { api, get user() { return session.user; }, get schemas() { return schemas; }, get records() { return records; }, get files() { return files; }, get(kind) { return records.filter(r => r.kind === kind && !r.deleted); }, cleanup(f) { cleanups.push(f); }, go(p, s = 'hub') { const next = p + '/' + s; if (location.hash.slice(1) === next)
        render();
    else
        location.hash = next; }, async create(kind, data) { const r = await api('/api/records', 'POST', { kind, data }); records.unshift(r); return r; }, async update(r, data) { await api('/api/records/' + r.id, 'PATCH', { revision: r.revision, data }); Object.assign(r, data, { revision: r.revision + 1, updated: new Date().toISOString() }); return r; }, async trash(r) { await api('/api/records/' + r.id, 'PATCH', { revision: r.revision, deleted: true }); r.deleted = true; r.revision++; }, async reloadSession() { session = await api('/api/session'); }, async refresh() { const id = ++refreshId; const [r, f] = await Promise.all([api('/api/records'), api('/api/files')]); if (id !== refreshId || !session.user)
        return; records = r; files = f; render(); }, async signout() { await api('/api/logout', 'POST', {}); session = { user: null, registration: session.registration }; records = []; files = []; refreshId++; cleanup(); location.hash = 'login'; renderAuth(false); } };
function renderLanding() { cleanup(); document.body.classList.remove('light'); document.documentElement.style.setProperty('--accent', '#8b5cf6'); document.title = 'NOVA-X | Your digital ecosystem'; app.replaceChildren(el('main', { class: 'landing' }, el('header', { class: 'auth-head' }, brand(), row(btn('Install app', install), btn('Sign in', () => location.hash = 'login', 'primary'))), el('section', { class: 'landing-hero' }, el('div', { class: 'cosmic' }, el('img', { src: '/assets/nova-orbit.svg', alt: 'NOVA-X Orbit logo' })), el('div', { class: 'eyebrow' }, 'THE CONNECTED DIGITAL ECOSYSTEM'), el('h1', {}, 'One account. ', el('span', { style: { color: '#a78bfa' } }, 'All possibilities.')), el('p', { class: 'lead' }, 'Plan your life, learn new skills, track performance, manage your money, connect and create in one workspace.'), row(btn('Explore NOVA-X', () => location.hash = session.registration !== false ? 'register' : 'login', 'primary'), btn('Sign in', () => location.hash = 'login')), muted('Development alpha · Available features and integrations vary.')), el('div', { class: 'grid landing-products' }, ...products.filter(p => p.id !== 'admin').map(p => card(el('span', { class: 'eyebrow', style: { color: p.color } }, p.code), h2(p.name), muted(p.description)))), el('footer', { class: 'auth-footer' }, 'NOVA-X · Orbit identity · Your digital ecosystem'))); }
function publicRoute() { if (location.hash === '#login')
    renderAuth(false);
else if (location.hash === '#register' && session.registration !== false)
    renderAuth(true);
else
    renderLanding(); }
function renderAuth(register = false) { cleanup(); document.body.classList.remove('light'); document.documentElement.style.setProperty('--accent', '#8b5cf6'); const name = input('Name', 'text'), email = input('Email', 'email'), password = input('Password', 'password', '', { minlength: 12, maxlength: 128, autocomplete: register ? 'new-password' : 'current-password', required: true }), error = el('p', { class: 'error', role: 'alert' }), form = el('form', {}, register ? name.node : null, email.node, password.node, error, el('button', { class: 'btn primary', type: 'submit' }, register ? 'Create your account' : 'Sign in')); email.input.required = true; name.input.required = register; form.addEventListener('submit', async (e) => { e.preventDefault(); const b = form.querySelector('button'); b.disabled = true; error.textContent = ''; try {
    await api(register ? '/api/register' : '/api/login', 'POST', { name: name.input.value, email: email.input.value, password: password.input.value });
    location.hash = 'life/hub';
    await boot();
}
catch (e) {
    error.textContent = e.message;
}
finally {
    b.disabled = false;
} }); app.replaceChildren(el('main', { class: 'auth' }, el('header', { class: 'auth-head' }, brand(), btn('Install app', install)), el('div', { class: 'auth-layout' }, el('section', { class: 'auth-hero' }, el('img', { src: '/assets/nova-orbit.svg', alt: 'NOVA-X Orbit emblem' }), el('div', { class: 'eyebrow' }, 'YOUR DIGITAL ECOSYSTEM'), el('h1', {}, 'One account. ', el('span', { style: { color: '#a78bfa' } }, 'All possibilities.')), el('p', { class: 'lead' }, 'Organize life, learn, manage finances, train, connect and build in one connected workspace.'), el('div', { class: 'row' }, ...products.filter(p => p.id !== 'admin').map(p => el('span', { class: 'pill', style: { borderColor: p.color } }, p.name)))), el('section', { class: 'card auth-card' }, el('div', { class: 'eyebrow' }, 'NOVA-X IDENTITY'), h2(register ? 'Create your account' : 'Welcome back'), muted(register ? 'Use at least 12 characters for your password.' : 'Sign in to your unified workspace.'), form, session.registration !== false ? btn(register ? 'Already have an account? Sign in' : 'New here? Create account', () => location.hash = register ? 'login' : 'register') : notice('Registration is closed. Contact the operator for test access.'), muted('Development alpha · Do not enter sensitive information until the operator has completed security review.'))), el('footer', { class: 'auth-footer' }, '© NOVA-X · Orbit identity · Installable web application'))); }
function globalSearch() { const q = input('Search your records', 'search'), stage = box(); function paint() { const term = q.input.value.trim().toLowerCase(); const matched = term ? records.filter(r => !r.deleted && r.title?.toLowerCase().includes(term)).slice(0, 40) : []; stage.replaceChildren(...matched.map(r => row(btn(r.title, () => { d.close(); recordEditor(ctx, r.kind, r); }, 'small'), muted(schemas[r.kind]?.label || r.kind))), ...(!matched.length ? [empty('Enter a title to find your records')] : [])); } const d = modal('Global search', box(q.node, stage)); q.input.oninput = paint; paint(); q.input.focus(); }
function render() { cleanup(); if (!session.user)
    return publicRoute(); const allowed = products.filter(p => p.id !== 'admin' || session.admin), parts = location.hash.slice(1).split('/'); let p = allowed.find(x => x.id === parts[0]) || life; let section = p.sections.find(x => x[0] === parts[1]) || p.sections[0]; productId = p.id; sectionId = section[0]; const pref = ctx.get('na.preferences')[0] || {}; const light = pref.theme === 'Light' || pref.theme === 'System' && matchMedia('(prefers-color-scheme: light)').matches; document.body.classList.toggle('light', !!light); document.body.classList.toggle('reduced', !!pref.reducedMotion); const accent = /^#[\da-f]{6}$/i.test(pref.accent || '') ? pref.accent : p.color; document.documentElement.style.setProperty('--accent', accent); document.title = `${section[1]} · ${p.name} | NOVA-X`; const chooser = el('select', { 'aria-label': 'Switch NOVA-X product' }, allowed.map(x => el('option', { value: x.id }, x.name))); chooser.value = p.id; chooser.onchange = () => ctx.go(chooser.value); const sidebar = el('aside', { class: 'sidebar' }, brand(), el('div', { class: 'product-switch' }, el('span', { class: 'eyebrow' }, 'SELECT WORKSPACE'), chooser), el('div', { class: 'eyebrow' }, p.code + ' / WORKSPACE'), el('nav', { class: 'nav', 'aria-label': 'Product sections' }, ...p.sections.map(([id, label]) => el('button', { class: id === section[0] ? 'active' : '', type: 'button', onClick: () => { sidebar.classList.remove('open'); ctx.go(p.id, id); }, 'aria-current': id === section[0] ? 'page' : undefined }, el('span', { class: 'nav-icon' }, id === section[0] ? '◆' : '◇'), label))), el('div', { class: 'sidebar-footer' }, btn('Account & settings', () => ctx.go('account')), btn('Install NOVA-X', install), btn('Sign out', () => ctx.signout()))); const main = el('main', { class: 'main' }, el('header', { class: 'topbar' }, btn('☰', () => sidebar.classList.toggle('open'), 'mobile-only'), el('div', { class: 'crumb' }, p.name + ' / ' + section[1]), btn('Search', globalSearch, 'small'), btn('Refresh', () => ctx.refresh(), 'small'), el('div', { class: 'avatar', title: session.user.name }, session.user.name.slice(0, 1).toUpperCase())), el('div', { class: 'workspace', id: 'workspace' })); app.replaceChildren(el('div', { class: 'shell' }, sidebar, main)); try {
    $('#workspace').append(section[2](ctx));
}
catch (e) {
    $('#workspace').append(notice('Workspace error: ' + e.message));
    console.error(e);
} }
async function boot() { try {
    session = await api('/api/session');
    if (!session.user) {
        publicRoute();
        return;
    }
    const s = await api('/api/schemas');
    schemas = s;
    await ctx.refresh();
}
catch (e) {
    app.replaceChildren(el('div', { class: 'boot' }, brand(), notice(e.message), btn('Retry', boot, 'primary')));
} }
window.addEventListener('hashchange', () => { if (session.user)
    render();
else
    publicRoute(); });
let notified = new Set();
setInterval(() => { if (!session.user || typeof Notification === 'undefined' || Notification.permission !== 'granted')
    return; const pref = ctx.get('na.preferences')[0], time = new Date().toTimeString().slice(0, 5), a = pref?.quietStart, b = pref?.quietEnd; if (a && b && (a <= b ? time >= a && time < b : time >= a || time < b))
    return; for (const r of ctx.get('lo.reminders')) {
    const key = r.id + ':' + r.due;
    if (!r.done && new Date(r.due) <= new Date() && !notified.has(key)) {
        notified.add(key);
        try {
            new Notification('NOVA-X reminder', { body: r.title, icon: '/assets/nova-icon-192.png' });
        }
        catch {
            toast('Reminder: ' + r.title);
        }
    }
} }, 15000);
boot();
