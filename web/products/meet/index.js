import { el, box, row, card, grid, btn, h2, muted, input, page, notice, empty, toast, simpleForm } from '../../core/ui.js';
import { recordList, recordEditor } from '../../core/records.js';
function hub(c) { const title = input('Meeting title'), email = input('Guest username or NOVA ID'), rooms = box(), call = box(); let pc = null, stream = null, interval = null, activeRoom = null, closed = false; function stop() { clearInterval(interval); interval = null; pc?.close(); pc = null; stream?.getTracks().forEach(t => t.stop()); stream = null; activeRoom = null; } c.cleanup(() => { closed = true; stop(); }); async function load() { const list = await c.api('/api/meet/rooms'); if (closed)
    return; rooms.replaceChildren(card(h2('Your meetings'), ...(list.length ? list.map(r => el('div', { class: 'record' }, el('strong', {}, r.title), muted(`${r.host_name} / ${r.guest_name} · ${r.status}`), r.status === 'Open' ? row(btn('Join call', () => join(r), 'primary small'), btn('Close room', async () => { await c.api('/api/meet/rooms/' + r.id + '/close', 'POST', {}); if (activeRoom === r.id) {
    stop();
    call.replaceChildren();
} await load(); }, 'small')) : null)) : [empty('No meeting rooms')]))); } async function join(r) { if (activeRoom)
    stop(); if (!navigator.mediaDevices?.getUserMedia)
    throw Error('Camera and microphone require a secure browser context'); activeRoom = r.id; const local = el('video', { autoplay: true, muted: true, playsinline: true }), remote = el('video', { autoplay: true, playsinline: true, controls: true }), status = muted('Opening camera…'); call.replaceChildren(card(h2(r.title), el('div', { class: 'video-grid' }, local, remote), status, row(btn('Toggle microphone', () => stream?.getAudioTracks().forEach(t => t.enabled = !t.enabled)), btn('Toggle camera', () => stream?.getVideoTracks().forEach(t => t.enabled = !t.enabled)), btn('Share screen', async () => { if (!pc)
    throw Error('Join first'); const display = await navigator.mediaDevices.getDisplayMedia({ video: true }); const track = display.getVideoTracks()[0], sender = pc.getSenders().find(s => s.track?.kind === 'video'); if (!sender) {
    track.stop();
    throw Error('No video sender');
} await sender.replaceTrack(track); track.onended = () => sender.replaceTrack(stream?.getVideoTracks()[0] || null).catch(() => { }); c.cleanup(() => track.stop()); }), btn('Leave', () => { stop(); call.replaceChildren(); }, 'danger')))); try {
    stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
    if (closed) {
        stop();
        return;
    }
    local.srcObject = stream;
    const config = await c.api('/api/meet/ice');
    pc = new RTCPeerConnection(config);
    for (const t of stream.getTracks())
        pc.addTrack(t, stream);
    const send = async (b) => c.api('/api/meet/rooms/' + r.id + '/signals', 'POST', b);
    pc.onicecandidate = e => { if (e.candidate)
        send({ type: 'candidate', candidate: e.candidate.toJSON() }).catch(e => status.textContent = e.message); };
    pc.ontrack = e => { remote.srcObject = e.streams[0]; };
    pc.onconnectionstatechange = () => status.textContent = 'Connection: ' + pc?.connectionState;
    let seen = new Set(), pending = [], polling = false;
    async function poll() { if (!pc || polling)
        return; polling = true; try {
        const items = await c.api('/api/meet/rooms/' + r.id + '/signals');
        for (const s of items) {
            if (seen.has(s.id))
                continue;
            seen.add(s.id);
            const b = s.body;
            if (b.type === 'offer' && r.owner !== c.user.id) {
                await pc.setRemoteDescription(b.description);
                await pc.setLocalDescription(await pc.createAnswer());
                await send({ type: 'answer', description: pc.localDescription.toJSON() });
            }
            else if (b.type === 'answer' && r.owner === c.user.id) {
                await pc.setRemoteDescription(b.description);
            }
            else if (b.type === 'candidate') {
                pending.push(b.candidate);
            }
            if (pc.remoteDescription) {
                for (const x of pending)
                    await pc.addIceCandidate(x);
                pending = [];
            }
        }
    }
    catch (e) {
        status.textContent = e.message;
    }
    finally {
        polling = false;
    } }
    interval = setInterval(poll, 2000);
    if (r.owner === c.user.id) {
        await pc.setLocalDescription(await pc.createOffer());
        await send({ type: 'offer', description: pc.localDescription.toJSON() });
    }
    await poll();
    status.textContent = 'Waiting for the other participant';
}
catch (e) {
    stop();
    status.textContent = e.message;
    throw e;
} } load().catch(e => toast(e.message, true)); return page('Meeting Hub', 'Invite an account to a one-to-one WebRTC call.', notice('Experimental peer-to-peer calling. Both participants must join the same new room. TURN may be necessary on restrictive networks; group calling, recording and background service are not enabled.'), card(simpleForm([title, email], async () => { await c.api('/api/meet/rooms', 'POST', { title: title.input.value, identifier: email.input.value }); await load(); }, 'Create meeting')), call, rooms, btn('Refresh rooms', load)); }
export default { id: 'meet', code: 'NM', name: 'NOVA Meet', color: '#8b5cf6', description: 'Meet and collaborate', sections: [['hub', 'Meeting Hub', hub], ['schedule', 'Scheduled Meetings', c => page('Scheduled Meetings', 'Meeting dates and notes also appear in Chronos.', recordList(c, 'nm.schedule', { actions: r => [btn('Create follow-up task', () => recordEditor(c, 'lo.tasks', null, { title: 'Follow up: ' + r.title, description: r.notes }), 'small')] }))]] };
