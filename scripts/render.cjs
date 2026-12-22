#!/usr/bin/env node
// Draw timing.json as a 1920x1080, 30 fps lyric video.
const HELP = `usage: node render.cjs --timing timing.json --out lyrics.mp4 [options]
  --mode black|blue|green  black: glow and fades, for Screen blend (default)
                           blue, green: solid letters, for chroma key
  --audio song.wav         add the song; also sets the length
  --start S --end S        render only part of the song, in seconds
  --jobs N                 parallel browsers (default 3)
  --sheet sheet.png        no video: one still of every line, for proofreading`;
const { chromium } = require('playwright-core'), { spawn, spawnSync } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const FPS = 30, BG = { black: '#000000', blue: '#0000ff', green: '#00ff00' };
const die = m => { console.error(m); process.exit(1); };

const o = { mode: 'black', jobs: '3' }, av = process.argv.slice(2);
if (!av.length || av.includes('--help') || av.includes('-h')) { console.log(HELP); process.exit(0); }
for (let i = 0; i < av.length; i += 2) {
  const k = av[i].replace(/^--/, '');
  if (!['timing', 'out', 'mode', 'audio', 'start', 'end', 'jobs', 'sheet'].includes(k) || av[i + 1] === undefined) die(HELP);
  o[k] = av[i + 1];
}
if (!o.timing || !(o.out || o.sheet) || !BG[o.mode]) die(HELP);
const L = JSON.parse(fs.readFileSync(o.timing, 'utf8'));
if (!Array.isArray(L) || !L.length) die('the timing file is empty');
L.forEach((l, i) => { if (typeof l.text != 'string' || !(l.out > l.in)) die(`timing item ${i + 1}: needs text, and "out" later than "in"`); });

function run(cmd, args) {
  const r = spawnSync(cmd, args, { encoding: 'utf8' });
  if (r.error) die(`${cmd} not found: install ffmpeg`);
  if (r.status) die(`${cmd} failed: ${r.stderr}`);
  return r.stdout.trim();
}
async function open() {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--allow-file-access-from-files'] });
  const p = await b.newPage();
  p.on('pageerror', e => die('page error: ' + e.message));
  await p.goto('file://' + path.join(__dirname, o.mode == 'black' ? 'glow.html' : 'clean.html'));
  await p.evaluate(l => setup(l), L);
  return { b, p };
}
// JPEG 0.98 keeps the background flat and is much faster to pass around than PNG
const frame = async (p, t) => Buffer.from((await p.evaluate(([t, bg]) => { draw(t, bg); return c.toDataURL('image/jpeg', .98); }, [t, BG[o.mode]])).split(',')[1], 'base64');

async function sheet() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lyrics-')), { b, p } = await open();
  for (let i = 0; i < L.length; i++) fs.writeFileSync(path.join(dir, `${String(i).padStart(4, '0')}.jpg`), await frame(p, Math.max(L[i].in, L[i].out - .02)));
  await b.close();
  run('ffmpeg', ['-y', '-v', 'error', '-i', path.join(dir, '%04d.jpg'), '-vf', `crop=1920:400:0:680,scale=800:-1,tile=2x${Math.ceil(L.length / 2)}`, '-frames:v', '1', '-update', '1', o.sheet]);
  fs.rmSync(dir, { recursive: true });
  console.log(`wrote ${o.sheet}: ${L.length} items, left to right, top to bottom`);
}
async function segment(a, z, file) {
  const { b, p } = await open();
  const f = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', FPS, '-i', '-',
    '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', file].map(String), { stdio: ['pipe', 'inherit', 'inherit'] });
  f.stdin.on('error', () => {});
  const closed = new Promise(r => { f.on('close', r); f.on('error', () => r(1)); });
  for (let i = a; i < z; i++) {
    if (f.exitCode !== null) break;
    if (!f.stdin.write(await frame(p, i / FPS))) await Promise.race([new Promise(r => f.stdin.once('drain', r)), closed]);
  }
  f.stdin.end();
  const code = await closed;
  await b.close();
  if (code) throw new Error('ffmpeg failed while writing ' + file);
}
async function video() {
  const len = o.audio ? +run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', o.audio]) : Math.max(...L.map(l => l.out)) + 1;
  const S = +(o.start || 0), E = +(o.end || len), jobs = Math.max(1, +o.jobs || 1);
  if (!(E > S)) die('--end must be later than --start');
  const a = Math.round(S * FPS), z = Math.max(a + 1, Math.ceil(E * FPS - 1e-6)), n = Math.min(jobs, z - a);
  const dir = fs.mkdtempSync(path.join(path.dirname(path.resolve(o.out)), '.lyrics-'));
  try {
    const cut = i => a + Math.round((z - a) * i / n), parts = Array.from({ length: n }, (_, i) => path.join(dir, `${i}.mp4`));
    console.log(`rendering ${z - a} frames in ${n} part(s)`);
    await Promise.all(parts.map((f, i) => segment(cut(i), cut(i + 1), f)));
    fs.writeFileSync(path.join(dir, 'list.txt'), parts.map((_, i) => `file '${i}.mp4'\n`).join(''));
    run('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'list.txt'),
      ...(o.audio ? ['-ss', S, '-t', (z - a) / FPS, '-i', o.audio, '-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '320k'] : []),
      '-c:v', 'copy', '-movflags', '+faststart', o.out].map(String));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  const got = +run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-count_packets', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', o.out]);
  if (got != z - a) die(`expected ${z - a} frames, the file has ${got}`);
  run('ffmpeg', ['-v', 'error', '-i', o.out, '-f', 'null', '-']);
  console.log(`wrote ${o.out}: ${got} frames, ${(got / FPS).toFixed(2)} s, plays through cleanly`);
}
(o.sheet ? sheet() : video()).catch(e => die(e.message));
