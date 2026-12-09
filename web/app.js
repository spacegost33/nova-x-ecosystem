import {workspaceMenu} from './core/workspace-design.js';
import {activityRecorder} from './core/activity-session.js';
import {activeActivityBar} from './products/health/activity.js';
import {pollAlerts,clearAlertState} from './core/notifications.js';
import {monitorFocus} from './products/life/productivity.js';
import { el, $, box, row, card, grid, btn, h2, muted, notice, input, select, modal, toast, empty } from './core/ui.js';
import { services, appIcon, tile, tileGrid, home, directory, activity, moneyHub, communicationHub, sectionTiles, parentRoute } from './core/navigation.js';
import { cosmic, authView } from './core/public.js';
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
let priorRoute=location.hash;
window.addEventListener('hashchange',()=>{if(priorRoute!==location.hash){priorRoute=location.hash;window.scrollTo(0,0);}});
function backTo(parent){if(history.state?.novaFrom===parent){history.back();}else{history.replaceState({},'',parent);render();window.scrollTo(0,0);}}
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
const ctx = { api, get user() { return session.user; }, get schemas() { return schemas; }, get records() { return records; }, get files() { return files; }, syncFiles(next,owner) { if(session.user?.id===owner&&Array.isArray(next)) files=next; }, get(kind) { return records.filter(r => r.kind === kind && !r.deleted); }, cleanup(f) { cleanups.push(f); }, go(p, s = 'hub') { const next = p + '/' + s; if (location.hash.slice(1) === next)
        render();
    else {const from=location.hash||'#life/hub';history.pushState({novaFrom:from},'', '#'+next);render();window.scrollTo(0,0);} }, async create(kind, data) { const r = await api('/api/records', 'POST', { kind, data }); records.unshift(r); return r; }, async update(r, data) { await api('/api/records/' + r.id, 'PATCH', { revision: r.revision, data }); Object.assign(r, data, { revision: r.revision + 1, updated: new Date().toISOString() }); return r; }, async trash(r) { await api('/api/records/' + r.id, 'PATCH', { revision: r.revision, deleted: true }); r.deleted = true; r.revision++; }, async reloadSession() { session = await api('/api/session'); }, async refresh() { const id = ++refreshId; const [r, f] = await Promise.all([api('/api/records'), api('/api/files')]); if (id !== refreshId || !session.user)
        return; records = r; files = f; render(); }, async signout() { activityRecorder.account(''); await api('/api/logout', 'POST', {});clearAlertState(); session = { user: null, registration: session.registration, emailDelivery:session.emailDelivery }; records = []; files = []; refreshId++; cleanup(); location.hash = 'login'; renderAuth(false); } };
function renderLanding(){cleanup();delete document.body.dataset.product;document.body.classList.remove('light');document.documentElement.style.setProperty('--accent','#8b5cf6');document.title='NOVA-X | Your digital ecosystem';app.replaceChildren(el('main',{class:'landing immersive'},el('header',{class:'auth-head landing-header'},brand(),row(btn('Install app',install),btn('Sign in',()=>location.hash='login','primary'))),el('section',{class:'landing-hero'},cosmic(),el('div',{class:'eyebrow'},'THE CONNECTED DIGITAL ECOSYSTEM'),el('h1',{},'One account. ',el('span',{class:'brand-highlight'},'All possibilities.')),el('p',{class:'lead'},'Plan your life, learn new skills, track performance, manage your money, connect and create in one workspace.'),row(btn('Explore NOVA-X',()=>location.hash=session.registration!==false?'register':'login','primary'),btn('Sign in',()=>location.hash='login')),muted('Development alpha · Available features and integrations vary.')),el('section',{class:'landing-products'},el('div',{class:'section-intro'},el('div',{class:'eyebrow'},'A WORLD OF POSSIBILITIES'),h2('Your whole ecosystem, one identity.')),el('div',{class:'grid'},...[[ 'life','Life OS','Your day, in sync'],...services].map(([id,name,desc])=>el('section',{class:'card landing-tile'},appIcon(id),h2(name),muted(desc))))),el('footer',{class:'auth-footer'},'NOVA-X · Orbit identity · Your digital ecosystem')));}
function publicRoute(){if(!session.user)activityRecorder.account('');const [mode,token]=location.hash.slice(1).split('/');if(mode==='login'||mode==='forgot'||mode==='reset-password'||mode==='verify-email'||mode==='register'&&session.registration!==false)return renderAuth(mode==='register',mode,token);renderLanding();}
function renderAuth(register=false,mode=register?'register':'login',token){cleanup();delete document.body.dataset.product;authView({app,brand,install,session,api,boot,mode,token});}
function globalSearch() { const q = input('Search your records', 'search'), stage = box(); function paint() { const term = q.input.value.trim().toLowerCase(); const matched = term ? records.filter(r => !r.deleted && r.kind!=='lo.notes' && r.title?.toLowerCase().includes(term)).slice(0, 40) : []; stage.replaceChildren(...matched.map(r => row(btn(r.title, () => { d.close(); recordEditor(ctx, r.kind, r); }, 'small'), muted(schemas[r.kind]?.label || r.kind))), ...(!matched.length ? [empty('Enter a title to find your records')] : [])); } const d = modal('Global search', box(q.node, stage)); q.input.oninput = paint; paint(); q.input.focus(); }
function render(){cleanup();activityRecorder.account(session.user?.id||'');if(!session.user)return publicRoute();const [pid,sid]=location.hash.slice(1).split('/');if(['verify-email','reset-password','forgot'].includes(pid))return publicRoute();if(session.user.emailRequired&&!session.user.emailVerified){app.replaceChildren(el('main',{class:'auth verify-gate'},brand(),card(h2('Verify your email'),muted('Check your inbox for '+session.user.email+'. Verify your email to access NOVA-X.'),btn('Resend verification',async()=>{await api('/api/auth/send-verification','POST',{});toast('Verification email sent');},'primary'),btn('I have verified my email',boot),btn('Sign out',()=>ctx.signout()))));return;}
const pref=ctx.get('na.preferences')[0]||{};const light=pref.theme==='Light'||pref.theme==='System'&&matchMedia('(prefers-color-scheme: light)').matches;document.body.classList.toggle('light',!!light);document.body.classList.toggle('reduced',!!pref.reducedMotion);document.documentElement.style.setProperty('--accent','#8b5cf6');const allowed=products.filter(p=>p.id!=='admin'||session.admin);let p=allowed.find(x=>x.id===pid)||life;let s=p.sections.find(x=>x[0]===sid&&(p.id!=='pay'||sid!=='wallet'))||p.sections[0];const mainRoute=(!pid||pid==='home'||pid==='life'&&s[0]==='hub'||!allowed.some(x=>x.id===pid)&&pid!=='money');const active=pid==='home'&&['services','activity'].includes(sid)?sid:'hub';let title=mainRoute?(active==='services'?'Services':active==='activity'?'Activity':'Home'):pid==='money'?'NOVA Money':p.name;const avatar=el('button',{class:'avatar',type:'button','aria-label':'My account',onClick:()=>ctx.go('account')},session.user.avatar?el('img',{src:session.user.avatar,alt:''}):session.user.name.slice(0,1).toUpperCase());const navItems=[['⌂','Home','life','hub'],['▦','Services','home','services'],['◷','Activity','home','activity'],['◎','Account','account','hub']];const primaryNav=()=>el('nav',{class:'primary-nav','aria-label':'Main navigation'},...navItems.map(([symbol,label,id,sec])=>el('button',{type:'button',class:(mainRoute&&active===sec&&id!=='account'?'active':''),'aria-current':mainRoute&&active===sec&&id!=='account'?'page':undefined,onClick:()=>ctx.go(id,sec)},el('span',{'aria-hidden':'true'},symbol),label)));const parent=pid==='money'?'#life/hub':s[0]===p.sections[0][0]&&s[0]!=='hub'?'#life/hub':parentRoute(p.id,s[0]);const header=el('header',{class:'topbar super-topbar'},mainRoute?brand():el('div',{class:'row'},btn('←',()=>backTo(parent),'back-btn'),appIcon(pid==='money'?'money':p.id),el('div',{class:'crumb'},title,s[0]!==p.sections[0][0]?' / '+s[1]:'')),mainRoute?primaryNav():null,el('div',{class:'header-actions'},el('button',{type:'button',class:'btn small alert-button','aria-label':'Reminders and alarms',title:'Reminders and alarms',onClick:()=>ctx.go('life','reminders')},'♧'),btn('Search',globalSearch,'small'),mainRoute?null:btn('Home',()=>ctx.go('life'),'small'),avatar));const workspace=el('div',{class:'workspace super-workspace',id:'workspace'});const productRoute=!mainRoute&&pid!=='money';document.body.dataset.product=mainRoute?'home':pid==='money'?'money':p.id;const surface=el('main',{class:'main'+(productRoute?' product-workspace':'')},productRoute?workspaceMenu(ctx,p,s[0]):null,workspace);app.replaceChildren(el('div',{class:'super-shell'+(mainRoute?' main-route':'')},header,activeActivityBar(ctx),surface));document.title=title+' | NOVA-X';try{if(mainRoute){if(active==='services')workspace.append(directory(ctx,true));else if(active==='activity')workspace.append(activity(ctx));else workspace.append(home(ctx));if(active==='hub'&&(!session.user.username||!session.user.dob||!session.user.phone))workspace.prepend(card(muted('Complete your account details to personalize NOVA-X.'),btn('Complete profile',()=>ctx.go('account'),'primary')));if(session.admin)workspace.append(btn('Admin workspace',()=>ctx.go('admin'),'small'));}else if(pid==='money')workspace.append(moneyHub(ctx,finance,pay));else if(p.id==='connect'&&s[0]==='hub')workspace.append(communicationHub(ctx,p,meet));else{if(s[0]===p.sections[0][0]&&['health','life','finance','pay','account'].includes(p.id))workspace.append(el('section',{class:'local-tools'},el('div',{class:'row between'},h2(p.name+' tools'),btn('Refresh',()=>ctx.refresh(),'small')),sectionTiles(p,ctx)));workspace.append(s[2](ctx));}if(mainRoute)workspace.append(el('footer',{class:'workspace-footer'},btn('Install NOVA-X',install,'small'),btn('Refresh',()=>ctx.refresh(),'small'),muted('Development alpha')));}catch(e){workspace.append(notice('Workspace error: '+e.message));console.error(e);}}
async function boot() { try {
    session = await api('/api/session');
    if (!session.user) {
        publicRoute();
        return;
    }
    if(session.user.emailRequired&&!session.user.emailVerified){render();return;}
    const s = await api('/api/schemas');
    schemas = s;
    await ctx.refresh();
}
catch (e) {
    app.replaceChildren(el('div', { class: 'boot' }, brand(), notice(e.message), btn('Retry', boot, 'primary')));
} }
matchMedia('(prefers-color-scheme: light)').addEventListener?.('change',()=>{if(session.user&&ctx.get('na.preferences')[0]?.theme==='System')render();});
window.addEventListener('hashchange', () => { if (session.user)
    render();
else
    publicRoute(); });
let polling=false;async function alertsTick(){if(!session.user||session.user.emailRequired&&!session.user.emailVerified||polling)return;polling=true;try{await pollAlerts(ctx);await monitorFocus(ctx);}catch{}finally{polling=false;}}
setInterval(alertsTick,5000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)void alertsTick();});
window.addEventListener('pagehide',()=>activityRecorder.pause('Page closed · draft paused'));
setInterval(()=>activityRecorder.checkpoint(),5000);
boot();
