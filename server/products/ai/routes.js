import { assert, text } from '../../core/util.js';
// OpenAI-compatible chat adapters. Models must be set explicitly by the operator.
const providers = { gemini: ['GEMINI', 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions'], grok: ['GROK', 'https://api.x.ai/v1/chat/completions'], deepseek: ['DEEPSEEK', 'https://api.deepseek.com/chat/completions'], groq: ['GROQ', 'https://api.groq.com/openai/v1/chat/completions'], openrouter: ['OPENROUTER', 'https://openrouter.ai/api/v1/chat/completions'], openai: ['OPENAI', 'https://api.openai.com/v1/chat/completions'] };
export function configuration() { return Object.entries(providers).map(([id, [prefix]]) => ({ id, available: !!process.env[`${prefix}_API_KEY`] && !!process.env[`${prefix}_MODEL`], model: process.env[`${prefix}_MODEL`] || '' })); }
export default async function ai(ctx) {
    const { path, method, body, send } = ctx;
    if (path === '/api/ai/providers' && method === 'GET')
        return send(configuration());
    if (path === '/api/ai/chat' && method === 'POST') {
        const b = await body();
        assert(b.consent === true, 'Confirm that messages will be sent to the selected external provider');
        const conf = providers[b.provider];
        assert(typeof b.provider === 'string' && Object.hasOwn(providers, b.provider), 'Unknown AI provider');
        const [prefix, endpoint] = conf, key = process.env[`${prefix}_API_KEY`], model = process.env[`${prefix}_MODEL`];
        assert(key && model, 'Provider is not configured', 503);
        assert(Array.isArray(b.messages) && b.messages.length > 0 && b.messages.length <= 20, '1–20 messages required');
        const messages = b.messages.map(m => { assert(['user', 'assistant'].includes(m.role), 'Invalid message role'); return { role: m.role, content: text(m.content, 8000) }; });
        let response;
        try {
            response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` }, body: JSON.stringify({ model, messages: [{ role: 'system', content: 'You are NOVA AI, a helpful assistant. Do not claim access to private NOVA-X information or actions.' }, ...messages], max_tokens: 1000 }), signal: AbortSignal.timeout(45000) });
        }
        catch {
            assert(false, 'AI provider connection failed', 502);
        }
        assert(response.ok, `Provider returned HTTP ${response.status}`, 502);
        const result = await response.json();
        const reply = result.choices?.[0]?.message?.content;
        assert(typeof reply === 'string' && reply.length, 'Provider returned no text', 502);
        return send({ reply, provider: b.provider, model });
    }
}
