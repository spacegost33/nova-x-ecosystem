// Lightweight DOM smoke test. This is not a real-browser or device test.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { schemas } from '../server/core/records.js';
class FakeNode {
    constructor(tag = 'text') { this.tagName = tag; this.children = []; this.attributes = {}; this.style = {}; this.value = ''; this.checked = false; this.disabled = false; this.className = ''; this.textContent = ''; this.files = []; }
    append(...nodes) { this.children.push(...nodes); }
    replaceChildren(...nodes) { this.children = nodes; }
    setAttribute(k, v) { this.attributes[k] = v; }
    addEventListener() { }
    get options() { return this.children.filter(x => x.tagName === 'option'); }
    querySelector(tag) { return this.children.find(x => x.tagName === tag) || new FakeNode(tag); }
}
globalThis.Node = FakeNode;
globalThis.document = { createElement: t => new FakeNode(t), createElementNS: (ns, t) => Object.assign(new FakeNode(t), { namespaceURI: ns }), createTextNode: t => Object.assign(new FakeNode(), { textContent: String(t) }) };
globalThis.sessionStorage = { getItem: () => null, setItem: () => { } };
globalThis.location = { origin: 'http://localhost' };
globalThis.cancelAnimationFrame = () => { };
globalThis.window = { removeEventListener: () => { } };
const ids = ['life', 'learn', 'finance', 'health', 'cloud', 'connect', 'meet', 'store', 'developer', 'pay', 'ai', 'account', 'admin'];
test('all registered product screens construct with empty records', async () => { let count = 0; for (const id of ids) {
    const p = (await import(`../web/products/${id}/index.js`)).default;
    assert.equal(p.id, id);
    assert.ok(/^#[\da-f]{6}$/i.test(p.color));
    for (const [section, label, render] of p.sections) {
        const clean = [];
        const ctx = { user: { id: 'user', name: 'Test', email: 'test@example.test' }, get: () => [], records: [], files: [], schemas, cleanup: f => clean.push(f), go() { }, api: async (path) => path === '/api/admin/metrics' ? { users: 0 } : [] };
        try {
            assert.ok(render(ctx) instanceof FakeNode, `${id}/${section}`);
            await new Promise(r => setImmediate(r));
            count++;
        }
        catch (e) {
            throw new Error(`${id}/${section} (${label}): ${e.message}`, { cause: e });
        }
        finally {
            for (const f of clean)
                f();
        }
    }
} console.log(`Constructed ${count} product screens`); assert.ok(count >= 75); });
