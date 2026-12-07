export function parseUpi(raw) { let u; try {
    u = new URL(raw.trim());
}
catch {
    throw Error('Invalid UPI link');
} if (u.protocol !== 'upi:' || u.hostname.toLowerCase() !== 'pay')
    throw Error('Not a supported UPI payment URI'); const address = u.searchParams.get('pa') || ''; if (!/^[a-zA-Z0-9._-]{1,100}@[a-zA-Z0-9.-]{1,100}$/.test(address))
    throw Error('Invalid UPI address'); const am = u.searchParams.get('am'), amount = am === null ? null : Number(am); if (amount !== null && (!/^\d+(\.\d{1,2})?$/.test(am) || !Number.isFinite(amount) || amount <= 0 || amount > 1e7))
    throw Error('Invalid amount'); const currency = u.searchParams.get('cu') || 'INR'; if (currency !== 'INR')
    throw Error('Only INR supported'); return { address, amount, name: (u.searchParams.get('pn') || '').slice(0, 150), currency }; }
