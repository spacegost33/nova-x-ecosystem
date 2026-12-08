import { el, box, row, card, grid, btn, h2, muted, metric, metrics, input, textarea, page, notice, toast, simpleForm, money, sum, today } from '../../core/ui.js';
import { recordList, recordEditor } from '../../core/records.js';
import { parseUpi } from './upi.js';
function scan(c) { const raw = textarea('UPI QR payload / UPI link'), result = box(), file = el('input', { type: 'file', accept: 'image/*' }), video = el('video', { autoplay: true, muted: true, playsinline: true }), status = muted('Camera inactive'); let stream = null, interval = null; function stop() { clearInterval(interval); stream?.getTracks().forEach(t => t.stop()); stream = null; video.srcObject = null; status.textContent = 'Camera inactive'; } c.cleanup(stop); function parse(value) { const q = parseUpi(value); result.replaceChildren(card(h2('Decoded payment details'), muted('UPI ID: ' + q.address), muted('Name claimed by QR: ' + (q.name || 'Not provided')), muted(q.amount ? money(q.amount) : 'Amount not specified'), notice('QR contents are not verified merchant identity. No money can be sent from NOVA-X in this build.'))); } async function detector() { if (!('BarcodeDetector' in window))
    throw Error('Native QR detection unavailable in this browser. Paste the UPI link instead.'); return new BarcodeDetector({ formats: ['qr_code'] }); } return page('Scan & Pay', 'Decode interoperable UPI QR payloads. No real-money transfer is enabled.', card(raw.node, btn('Decode UPI link', () => parse(raw.input.value), 'primary'), result), card(h2('Camera / QR image'), video, status, row(btn('Start scanner', async () => { const d = await detector(); stop(); stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); video.srcObject = stream; await video.play(); status.textContent = 'Looking for QR'; let busy = false; interval = setInterval(async () => { if (busy)
    return; busy = true; try {
    const r = await d.detect(video);
    if (r.length) {
        raw.input.value = r[0].rawValue;
        stop();
        parse(raw.input.value);
    }
}
catch (e) {
    stop();
    toast(e.message, true);
}
finally {
    busy = false;
} }, 400); }, 'primary'), btn('Stop', stop)), file, btn('Decode uploaded image', async () => { const d = await detector(); if (!file.files[0])
    throw Error('Select an image'); const bitmap = await createImageBitmap(file.files[0]); try {
    const r = await d.detect(bitmap);
    if (!r.length)
        throw Error('No QR found');
    raw.input.value = r[0].rawValue;
    parse(raw.input.value);
}
finally {
    bitmap.close();
} })), notice('Browser QR detection is device-dependent. Actual PhonePe, Paytm, Google Pay and other compatible UPI transactions require authorized partner payment rails.')); }
function hub(c) { const r = c.get('np.records'); return page('Payment Hub', 'Your payment records and future interoperable payment workspace.', card(el('div', { class: 'eyebrow' }, 'NOVA WALLET'), h2('Not activated'), muted('No funds are stored or transferred. Real wallet requires authorized payment infrastructure.'), row(btn('Scan QR details', () => c.go('pay', 'scan'), 'primary'), btn('Record payment', () => recordEditor(c, 'np.records')))), metrics(metric('Recorded sent', money(sum(r.filter(x => x.direction === 'Sent'), x => x.amount))), metric('Recorded received', money(sum(r.filter(x => x.direction === 'Received'), x => x.amount))), metric('Open invoices', c.get('np.invoices').filter(x => x.status !== 'Manually recorded paid').length)), grid(card(h2('Invoices'), btn('Create invoice', () => c.go('pay', 'invoice'))), card(h2('Split bills'), btn('Calculate split', () => c.go('pay', 'split'))), card(h2('Wallet & transfers'), notice('Funding, sending, receiving real money and bank transfers are disabled by design.')))); }
export default { hiddenSections:['wallet'], id: 'pay', code: 'NP', name: 'NOVA Pay', color: '#14b8a6', description: 'Payments and future wallet', sections: [['hub', 'Payment Hub', hub], ['scan', 'Scan & Pay', scan], ['history', 'Payment Records', c => page('Payment Records', 'Manually recorded external transactions; not verified by payment networks.', recordList(c, 'np.records', { actions: r => c.get('nf.transactions').some(t=>t.payment===r.id)?[muted('Recorded in Finance')]:[btn('Add to Finance', () => recordEditor(c, 'nf.transactions', null, { title: r.title, type: r.direction === 'Sent' ? 'Expense' : 'Income', amount: r.amount, date: r.date, payment:r.id, notes: 'Manual NOVA Pay record: ' + r.id }), 'small')] }))], ['invoice', 'Invoices', c => page('Invoices', 'Create and track manually managed invoices.', recordList(c, 'np.invoices'))], ['split', 'Split Bills', c => page('Split Bills', 'Calculate equal shares; no settlement or money movement.', recordList(c, 'np.splits', { detail: r => muted('Share per person: ' + money(r.amount / r.people)) }))], ['wallet', 'Wallet & Transfers', () => page('Wallet & Transfers', 'Payment activation is reserved for the regulated integration phase.', card(h2('Wallet not activated'), notice('Add Money, Send Money, Receive Money, UPI transfers, bank links, KYC, bills and recharge remain disabled. No synthetic balances are shown.')))]] };
