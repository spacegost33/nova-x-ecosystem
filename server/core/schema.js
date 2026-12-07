import { assert, text, number, safeUrl } from './util.js';
export const field = (type, label, opts = {}) => ({ type, label, ...opts });
export const s = (label, opts = {}) => field('text', label, opts), t = (label, opts = {}) => field('textarea', label, opts), n = (label, opts = {}) => field('number', label, opts), d = (label, opts = {}) => field('date', label, opts), dt = (label, opts = {}) => field('datetime-local', label, opts), b = (label, opts = {}) => field('checkbox', label, opts), e = (label, options, opts = {}) => field('select', label, { options, ...opts }), r = (label, ref, opts = {}) => field('ref', label, { ref, ...opts }), url = (label, opts = {}) => field('url', label, opts);
export function validate(schema, input) {
    assert(input && typeof input === 'object' && !Array.isArray(input));
    const out = {};
    for (const [key, f] of Object.entries(schema.fields)) {
        let v = input[key];
        if (v === undefined || v === null || v === '') {
            if (f.required)
                assert(false, `${f.label} is required`);
            v = f.default ?? (f.type === 'checkbox' ? false : f.type === 'number' ? 0 : '');
        }
        if (f.type === 'number') {
            out[key] = number(v, f.min ?? 0, f.max ?? 1e9);
            if (f.integer)
                assert(Number.isInteger(v), `${f.label} must be an integer`);
        }
        else if (f.type === 'checkbox') {
            assert(typeof v === 'boolean', `Invalid ${f.label}`);
            out[key] = v;
        }
        else if (f.type === 'select') {
            assert(f.options.includes(v), `Invalid ${f.label}`);
            out[key] = v;
        }
        else if (f.type === 'date' || f.type === 'datetime-local') {
            const pattern = f.type === 'date' ? /^\d{4}-\d{2}-\d{2}$/ : /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/;
            assert(v === '' || typeof v === 'string' && pattern.test(v) && Number.isFinite(Date.parse(v)), `Invalid ${f.label}`);
            out[key] = v;
        }
        else if (f.type === 'url') {
            out[key] = safeUrl(v);
        }
        else {
            out[key] = text(v, f.max ?? (f.type === 'textarea' ? 30000 : 300), !!f.required);
        }
    }
    return out;
}
export const collection = (label, fields, description = '') => ({ label, description, fields: { title: s('Title', { required: true, max: 200 }), ...fields } });
