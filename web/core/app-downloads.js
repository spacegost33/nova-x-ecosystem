import {el, row, btn, muted, box} from './ui.js';
// Update individual versioned release URLs here after publishing each signed APK.
// Do not use releases/latest: independent products have independent release tags.
const base='https://github.com/spacegost33/nova-x-ecosystem/releases/download/';
export const androidReleases=Object.freeze({life:Object.freeze({tag:'life-os-android-v0.1.0',asset:'NOVA-X-Life-OS-0.1.0.apk',version:'0.1.0'}),health:Object.freeze({tag:'health-android-v0.1.0',asset:'NOVA-Health-0.1.0.apk',version:'0.1.0'})});
export function androidUrl(id){const r=Object.hasOwn(androidReleases,id)?androidReleases[id]:null;return r?base+encodeURIComponent(r.tag)+'/'+encodeURIComponent(r.asset):null;}
export function androidButton(id){const href=androidUrl(id);return href?el('a',{class:'btn primary apk-download',href},'Download Android APK'):el('button',{class:'btn',type:'button',disabled:true},'Download Android APK — coming soon');}
export function lifeDownloadActions(install){return el('div',{class:'row app-download-actions'},androidButton('life'),btn('Install PWA',install));}
export function productDownloadActions(id,install){return id==='life'?lifeDownloadActions(install):androidButton(id);}
export function lifeDownloadPanel(install){return box(lifeDownloadActions(install),muted('Android: native APK · iPhone or browser: install the Life OS PWA. Android version '+androidReleases.life.version+'.'));}
