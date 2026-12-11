import {test} from 'node:test';
import assert from 'node:assert/strict';
import {androidUrl,androidButton,lifeDownloadActions,productDownloadActions} from '../web/core/app-downloads.js';
import {appServices} from '../web/core/ecosystem-model.js';
class FakeNode{constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.events={};}append(x){this.children.push(x)}setAttribute(k,v){this.attrs[k]=v}addEventListener(k,v){this.events[k]=v}}
globalThis.Node=FakeNode;
globalThis.document={createElement:t=>new FakeNode(t),createTextNode:t=>Object.assign(new FakeNode('text'),{text:t})};
test('Life OS download targets a versioned public GitHub APK and offers separate PWA action',async()=>{let calls=0;const a=lifeDownloadActions(()=>{calls++});assert.equal(a.children.length,2);assert.equal(a.children[0].tag,'a');assert.equal(a.children[0].attrs.href,'https://github.com/spacegost33/nova-x-ecosystem/releases/download/life-os-android-v0.1.0/NOVA-X-Life-OS-0.1.0.apk');const p=a.children[1];assert.equal(p.children[0].text,'Install PWA');await p.events.click({currentTarget:p});assert.equal(calls,1);});
test('Unreleased services have only one disabled native download action until release',()=>{for(const [id] of appServices){if(id==='health')continue;const a=productDownloadActions(id,()=>{throw Error('Unexpected PWA')});assert.equal(androidUrl(id),null);assert.equal(a.tag,'button');assert.equal(a.disabled,true);assert.equal(a.children[0].text,'Download Android APK — coming soon');}assert.equal(androidUrl('__proto__'),null);});

test('Health has a single native APK action and no PWA action',()=>{const a=productDownloadActions('health',()=>{throw Error('Unexpected PWA')});assert.equal(a.tag,'a');assert.equal(a.attrs.href,'https://github.com/spacegost33/nova-x-ecosystem/releases/download/health-android-v0.1.0/NOVA-Health-0.1.0.apk');assert.equal(a.children[0].text,'Download Android APK');});
