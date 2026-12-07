import { el, box, row, card, grid, btn, h2, muted, metric, metrics, progress, today, sum, input, select, page, notice, empty, toast, table, download } from '../../core/ui.js';
import { recordList, recordEditor } from '../../core/records.js';
import { haversine, angle, questTarget } from '../../core/domain.js';
function routeSvg(points) { const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', '0 0 400 200'); svg.setAttribute('class', 'route-map'); if (points.length < 2)
    return svg; const xs = points.map(p => p.lon), ys = points.map(p => p.lat), minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys), scale = Math.min(360 / Math.max(maxX - minX, .000001), 160 / Math.max(maxY - minY, .000001)); const line = document.createElementNS(svg.namespaceURI, 'polyline'); line.setAttribute('points', points.map(p => `${20 + (p.lon - minX) * scale},${180 - (p.lat - minY) * scale}`).join(' ')); line.setAttribute('fill', 'none'); line.setAttribute('stroke', '#22c55e'); line.setAttribute('stroke-width', '3'); svg.append(line); return svg; }
function gps(c) { const type = select('Activity', ['Run', 'Walk', 'Cycle', 'Hike', 'Swim'], 'Run'), dist = metric('Distance', '0.00 km'), time = metric('Duration', '0:00'), pace = metric('Pace', '—'), map = box(), status = muted('Ready'), points = []; let watch = null, start = 0, acc = 0, km = 0, last = null; const elapsed = () => acc + (start ? Date.now() - start : 0); function paint() { dist.querySelector('strong').textContent = km.toFixed(2) + ' km'; const sec = Math.floor(elapsed() / 1000); time.querySelector('strong').textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`; pace.querySelector('strong').textContent = km > 0 ? (elapsed() / 60000 / km).toFixed(2) + ' min/km' : '—'; map.replaceChildren(routeSvg(points)); } const timer = setInterval(paint, 1000); function stop() { if (watch !== null)
    navigator.geolocation.clearWatch(watch); watch = null; if (start)
    acc += Date.now() - start; start = 0; last = null; } c.cleanup(() => { stop(); clearInterval(timer); }); return page('Record Activity', 'Foreground GPS recording for supported devices. Pool swimming uses manual or imported data.', card(type.node, metrics(dist, time, pace), map, status, row(btn('Start / resume', () => { if (start)
    return; if (!navigator.geolocation)
    throw Error('GPS unavailable'); if (type.input.value === 'Swim')
    throw Error('Pool swimming requires manual or wearable data'); start = Date.now(); type.input.disabled = true; watch = navigator.geolocation.watchPosition(p => { const q = { lat: p.coords.latitude, lon: p.coords.longitude, time: p.timestamp, accuracy: p.coords.accuracy }; if (q.accuracy > 40) {
    status.textContent = 'Waiting for a more accurate GPS fix';
    return;
} if (last) {
    const d = haversine(last, q), seconds = (q.time - last.time) / 1000;
    if (d < .005)
        return;
    if (seconds <= 0 || d / seconds * 3600 > 100) {
        status.textContent = 'Ignored inaccurate location jump';
        last = q;
        return;
    }
    km += d;
} last = q; if (points.length < 4000)
    points.push(q); status.textContent = 'Tracking · accuracy ' + Math.round(q.accuracy) + ' m'; paint(); }, e => { status.textContent = e.message; stop(); }, { enableHighAccuracy: true, maximumAge: 2000, timeout: 20000 }); }, 'primary'), btn('Pause', () => { stop(); status.textContent = 'Paused'; paint(); }), btn('Finish & save', async () => { stop(); if (acc < 1000)
    throw Error('No activity recorded'); await c.create('nh.activities', { title: type.input.value + ' activity', type: type.input.value, date: today(), distance: km, minutes: Math.max(.01, acc / 60000), steps: 0, route: JSON.stringify(points), source: 'GPS' }); await c.refresh(); }), btn('Manual / swimming log', () => recordEditor(c, 'nh.activities', null, { type: type.input.value, date: today() }))), notice('Keep this screen open. Browser background GPS can stop; route shape is a local vector preview, not a street map. Do not use phone camera/GPS interaction while moving in traffic.'))); }
function steps(c) { const display = metric('Steps this session', '0'), status = muted('Ready'), stride = input('Approximate step length (metres)', 'number', '0.7', { min: 0.2, max: 1.5, step: '0.01' }); let active = false, count = 0, started = 0, last = 0, gravity = 9.81, above = false; function handle(e) { if (!active)
    return; const a = e.accelerationIncludingGravity; if (!a || ![a.x, a.y, a.z].every(Number.isFinite))
    return; const mag = Math.hypot(a.x, a.y, a.z); gravity = .93 * gravity + .07 * mag; const dynamic = mag - gravity; if (dynamic > 1.5 && !above && Date.now() - last > 260) {
    count++;
    last = Date.now();
    display.querySelector('strong').textContent = String(count);
    above = true;
} if (dynamic < .3)
    above = false; } function stop() { active = false; window.removeEventListener('devicemotion', handle); status.textContent = 'Stopped'; } c.cleanup(stop); return page('Step Tracker', 'Experimental foreground motion-sensor pedometer and manual step history.', card(display, stride.node, status, row(btn('Start counting', async () => { if (active)
    return; if (!('DeviceMotionEvent' in window))
    throw Error('Motion sensor unavailable'); if (typeof DeviceMotionEvent.requestPermission === 'function' && await DeviceMotionEvent.requestPermission() !== 'granted')
    throw Error('Motion permission not granted'); if (!started)
    started = Date.now(); active = true; window.addEventListener('devicemotion', handle); status.textContent = 'Counting while page is open; carry phone securely'; }, 'primary'), btn('Stop', stop), btn('Save steps', async () => { stop(); const len = Number(stride.input.value); if (!count || len < .2 || len > 1.5)
    throw Error('No steps or invalid stride length'); await c.create('nh.activities', { title: 'Step tracking session', type: 'Walk', date: today(), steps: count, distance: count * len / 1000, minutes: Math.max(.01, (Date.now() - started) / 60000), source: 'Sensor' }); await c.refresh(); }), btn('Manual entry', () => recordEditor(c, 'nh.activities', null, { type: 'Walk', date: today() }))), notice('Threshold-based estimate; may count non-walking motions or miss steps. Not background tracking. Calibrate stride length for approximate distance.'))); }
function importGpx(c) { const picker = el('input', { type: 'file', accept: '.gpx,application/gpx+xml' }), type = select('Activity type', ['Run', 'Walk', 'Cycle', 'Swim', 'Hike'], 'Run'), status = muted('Choose a GPX file from your own activity export.'); return card(h2('Import GPS activity'), picker, type.node, status, btn('Import GPX', async () => { const f = picker.files[0]; if (!f || f.size > 2 * 1024 * 1024)
    throw Error('Select a GPX file under 2 MiB'); const doc = new DOMParser().parseFromString(await f.text(), 'application/xml'); if (doc.querySelector('parsererror'))
    throw Error('Invalid GPX XML'); const pts = [...doc.getElementsByTagNameNS('*', 'trkpt')].map(p => ({ lat: p.hasAttribute('lat') ? Number(p.getAttribute('lat')) : NaN, lon: p.hasAttribute('lon') ? Number(p.getAttribute('lon')) : NaN, time: Date.parse(p.getElementsByTagNameNS('*', 'time')[0]?.textContent || '') })).filter(p => Number.isFinite(p.lat) && Math.abs(p.lat) <= 90 && Number.isFinite(p.lon) && Math.abs(p.lon) <= 180); if (pts.length < 2 || !Number.isFinite(pts[0].time) || !Number.isFinite(pts.at(-1).time) || pts.at(-1).time <= pts[0].time)
    throw Error('GPX requires valid coordinates and start/end timestamps'); let distance = 0; for (let i = 1; i < pts.length; i++)
    distance += haversine(pts[i - 1], pts[i]); const step = Math.max(1, Math.ceil(pts.length / 3500)), route = pts.filter((p, i) => i % step === 0 || i === pts.length - 1); await c.create('nh.activities', { title: f.name.replace(/\.gpx$/i, ''), type: type.input.value, date: new Date(pts[0].time).toISOString().slice(0, 10), distance, minutes: (pts.at(-1).time - pts[0].time) / 60000, route: JSON.stringify(route), source: 'GPX' }); await c.refresh(); }, 'primary')); }
function motion(c) {
    const exercise = select('Exercise', ['Push-ups', 'Squats'], 'Push-ups'), video = el('video', { autoplay: true, muted: true, playsinline: true }), canvas = el('canvas'), stage = el('div', { class: 'pose-stage' }, video, canvas), status = muted('Camera inactive'), count = el('div', { class: 'timer' }, '0'), feedback = muted('Position your full body in a side view.');
    let stream = null, landmarker = null, raf = 0, reps = 0, phase = 'unknown', active = false, lastVideo = -1, disposed = false;
    function stop() { active = false; cancelAnimationFrame(raf); stream?.getTracks().forEach(t => t.stop()); stream = null; video.srcObject = null; landmarker?.close(); landmarker = null; status.textContent = 'Camera stopped'; }
    c.cleanup(() => { disposed = true; stop(); });
    async function begin() { if (active)
        return; status.textContent = 'Loading local pose model…'; try {
        const { FilesetResolver, PoseLandmarker } = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22/+esm');
        const fileset = await FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22/wasm');
        landmarker = await PoseLandmarker.createFromOptions(fileset, { baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task' }, runningMode: 'VIDEO', numPoses: 1 });
        if (disposed) {
            landmarker.close();
            return;
        }
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
        if (disposed) {
            stop();
            return;
        }
        video.srcObject = stream;
        await video.play();
        active = true;
        exercise.input.disabled = true;
        status.textContent = 'Tracking locally';
        phase = 'unknown';
        lastVideo = -1;
        loop();
    }
    catch (e) {
        stop();
        status.textContent = 'Camera/model unavailable: ' + e.message;
        throw e;
    } }
    function loop() { if (!active)
        return; try {
        if (video.readyState >= 2 && video.currentTime !== lastVideo) {
            lastVideo = video.currentTime;
            const result = landmarker.detectForVideo(video, performance.now()), p = result.landmarks?.[0];
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const g = canvas.getContext('2d');
            g.clearRect(0, 0, canvas.width, canvas.height);
            if (p) {
                const side = (p[11].visibility + p[13].visibility + p[15].visibility + p[23].visibility + p[25].visibility + p[27].visibility) > (p[12].visibility + p[14].visibility + p[16].visibility + p[24].visibility + p[26].visibility + p[28].visibility) ? 0 : 1;
                const indices = [11 + side, 13 + side, 15 + side, 23 + side, 25 + side, 27 + side], l = indices.map(i => p[i]);
                if (l.every(x => x.visibility > .55)) {
                    const [shoulder, elbow, wrist, hip, knee, ankle] = l.map(x => ({ x: x.x * video.videoWidth, y: x.y * video.videoHeight }));
                    const a = exercise.input.value === 'Push-ups' ? angle(shoulder, elbow, wrist) : angle(hip, knee, ankle), alignment = angle(shoulder, hip, ankle), valid = exercise.input.value === 'Squats' || alignment > 150;
                    feedback.textContent = valid ? `Joint angle ${Math.round(a)}° · keep controlled form` : 'Keep shoulders, hips and ankles aligned';
                    if (valid && a < 100)
                        phase = 'down';
                    if (valid && a > 155 && phase === 'down') {
                        reps++;
                        phase = 'up';
                        count.textContent = String(reps);
                    }
                    if (!valid)
                        phase = 'unknown';
                    g.strokeStyle = valid ? '#22c55e' : '#f59e0b';
                    g.lineWidth = 4;
                    for (const [i, j] of [[0, 1], [1, 2], [0, 3], [3, 4], [4, 5]]) {
                        g.beginPath();
                        g.moveTo(l[i].x * canvas.width, l[i].y * canvas.height);
                        g.lineTo(l[j].x * canvas.width, l[j].y * canvas.height);
                        g.stroke();
                    }
                }
                else {
                    phase = 'unknown';
                    feedback.textContent = 'Keep all required joints visible';
                }
            }
            else {
                phase = 'unknown';
                feedback.textContent = 'No pose detected';
            }
        }
    }
    catch (e) {
        stop();
        status.textContent = e.message;
        return;
    } raf = requestAnimationFrame(loop); }
    return page('NOVA Motion', 'On-device experimental push-up and squat repetition counting.', card(exercise.node, stage, count, feedback, status, row(btn('Start camera', begin, 'primary'), btn('Stop', () => { stop(); exercise.input.disabled = false; }), btn('Save workout', async () => { if (!reps)
        throw Error('No repetitions counted'); stop(); await c.create('nh.workouts', { title: exercise.input.value + ' camera session', exercise: exercise.input.value, date: today(), reps, sets: 1, source: 'Camera' }); await c.refresh(); }), btn('Reset count', () => { reps = 0; phase = 'unknown'; count.textContent = '0'; })), notice('Camera frames are processed in the browser, not uploaded by NOVA-X. Model assets are downloaded from external CDNs. Counting accuracy depends on lighting, camera angle and form; not medical or injury assessment.')));
}
function quests(c) { const day = today(), logs = c.get('nh.questlogs'); const metricFor = q => q.exercise === 'Steps' ? sum(c.get('nh.activities').filter(x => x.date === day), x => x.steps) : ['Run', 'Walk', 'Cycle', 'Swim'].includes(q.exercise) ? sum(c.get('nh.activities').filter(x => x.date === day && x.type === q.exercise), x => x.distance) : sum(c.get('nh.workouts').filter(x => x.date === day && x.exercise === q.exercise), x => q.exercise === 'Plank' ? x.seconds : x.reps); return page('NOVA Quest', 'Adaptive self-development: real activity, recovery and personal levels.', metrics(metric('Completed quest days', logs.filter(x => x.actual >= x.target).length), metric('Quest XP', logs.filter(x => x.actual >= x.target).length * 100)), grid(...c.get('nh.quests').map(q => { const target = questTarget(q, logs, day), actual = metricFor(q), logged = logs.some(x => x.quest === q.id && x.date === day), rest = q.paused || q.start > day || q.recoveryDays.split(',').map(x => x.trim()).includes(String(new Date().getDay())); return card(h2(q.title), muted(rest ? 'Recovery / inactive day' : `${q.exercise} · target ${target}`), progress(actual / target * 100), muted(`${actual.toFixed(1)} / ${target} · ${logged ? 'Recorded' : 'Not recorded'}`), btn('Record today', async () => { if (rest || logged)
    throw Error('Quest unavailable or already recorded'); const recovered = confirm('Did you recover comfortably and feel ready for a small future increase? Cancel keeps progression unchanged.'); await c.create('nh.questlogs', { title: q.title, quest: q.id, date: day, target, actual, recovered }); await c.refresh(); }, 'primary')); })), recordList(c, 'nh.quests'), notice('Targets increase only following a successful recorded day and explicit recovery confirmation, capped at 10% per progression. Rest days are configurable. Stop exercising if you have pain or dizziness.')); }
function hub(c) { const a = c.get('nh.activities'), w = c.get('nh.workouts'), todayA = a.filter(x => x.date === today()); return page('Health Hub', 'Train, recover and improve.', metrics(metric('Distance today', sum(todayA, x => x.distance).toFixed(2) + ' km'), metric('Steps logged', sum(todayA, x => x.steps)), metric('Workout reps today', sum(w.filter(x => x.date === today()), x => x.reps)), metric('Water today', sum(c.get('nh.water').filter(x => x.date === today()), x => x.ml) + ' ml')), grid(card(h2('Record activity'), muted('Running, walking, cycling and hiking'), btn('Start GPS', () => c.go('health', 'gps'), 'primary')), card(h2('NOVA Motion'), muted('Camera-based exercise tracking'), btn('Open camera', () => c.go('health', 'motion'))), card(h2('Daily Quest'), muted('Build your personal progression'), btn('Open quests', () => c.go('health', 'quests'))))); }
function history(c) { return page('Activity History', 'Recorded activities with pace and route previews.', importGpx(c), recordList(c, 'nh.activities', { actions: r => r.route ? [btn('Export GPX', () => { let pts; try {
            pts = JSON.parse(r.route);
        }
        catch {
            throw Error('Invalid route');
        } ; if (!Array.isArray(pts) || !pts.length)
            throw Error('No route points'); const lines = pts.filter(p => Number.isFinite(p.lat) && Number.isFinite(p.lon)).map(p => `<trkpt lat="${p.lat}" lon="${p.lon}">${Number.isFinite(p.time) ? '<time>' + new Date(p.time).toISOString() + '</time>' : ''}</trkpt>`); download('nova-activity.gpx', '<?xml version="1.0"?><gpx version="1.1" creator="NOVA-X" xmlns="http://www.topografix.com/GPX/1/1"><trk><trkseg>' + lines.join('') + '</trkseg></trk></gpx>', 'application/gpx+xml'); }, 'small')] : [], detail: r => { let route = []; try {
        route = JSON.parse(r.route || '[]');
        if (!Array.isArray(route) || route.length > 4000)
            route = [];
        route = route.filter(p => p && Number.isFinite(p.lat) && Number.isFinite(p.lon));
    }
    catch { } return box(muted(r.distance > 0 ? `${(r.minutes / r.distance).toFixed(2)} min/km · ${(r.distance / r.minutes * 60).toFixed(2)} km/h` : 'No measured distance'), route.length > 1 ? routeSvg(route) : null); } })); }
function analytics(c) { const a = c.get('nh.activities'); return page('Performance Analytics', 'Recorded performance by activity type.', metrics(metric('Total km', sum(a, x => x.distance).toFixed(2)), metric('Total activity hours', (sum(a, x => x.minutes) / 60).toFixed(1)), metric('Steps recorded', sum(a, x => x.steps))), card(table(['Sport', 'Distance (km)', 'Sessions', 'Longest (km)'], ['Run', 'Walk', 'Cycle', 'Swim', 'Hike'].map(type => { const rows = a.filter(x => x.type === type); return [type, sum(rows, x => x.distance).toFixed(2), rows.length, Math.max(0, ...rows.map(x => x.distance)).toFixed(2)]; }))), notice('Personal records are calculated from saved activity, including manually logged data.')); }
export default { id: 'health', code: 'NH', name: 'NOVA Health', color: '#22c55e', description: 'Sports, wellness and self-development', sections: [['hub', 'Health Hub', hub], ['gps', 'Record Activity', gps], ['history', 'Activity History', history], ['steps', 'Step Tracker', steps], ['motion', 'NOVA Motion', motion], ['quests', 'NOVA Quest', quests], ['workout', 'Workout Studio', c => page('Workout Studio', 'Track repetitions, sets, load and exercise history.', recordList(c, 'nh.workouts'))], ['train', 'Training Planner', c => page('Training Planner', 'Your sessions also appear in Chronos.', recordList(c, 'nh.training'))], ['nutrition', 'Nutrition', c => page('Nutrition', 'Manual food and macro logging.', recordList(c, 'nh.nutrition'))], ['water', 'Hydration', c => page('Hydration', 'Water intake records.', recordList(c, 'nh.water'))], ['sleep', 'Sleep & Recovery', c => page('Sleep & Recovery', 'Track recovery and sleep.', recordList(c, 'nh.sleep'))], ['body', 'Measurements', c => page('Measurements', 'Private body measurement history.', recordList(c, 'nh.measurements'))], ['analytics', 'Health Analytics', analytics], ['devices', 'Device Integrations', () => page('Device Integrations', 'Current web capabilities and future native connections.', card(notice('Native Health Connect, HealthKit, background pedometer and swimming wearable integrations are not active. Record or import your activity manually for now.')))]] };
