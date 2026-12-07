export async function api(path, method = 'GET', data) { const r = await fetch(path, { method, credentials: 'same-origin', headers: data === undefined ? {} : { 'Content-Type': 'application/json' }, body: data === undefined ? undefined : JSON.stringify(data) }); let result; try {
    result = await r.json();
}
catch {
    throw Error(`Server returned HTTP ${r.status}`);
} if (!r.ok)
    throw Error(result.error || `HTTP ${r.status}`); return result; }
