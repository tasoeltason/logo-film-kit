// npm run preview  -> film-preview.mp4 (15 fps, rough 3D)
// npm run film     -> film.mp4 (1080p, 60 fps)
// add `-- 3d` to render only the 3D frames, or `-- 2d` to redo everything else and reuse them
import { spawn } from 'child_process'; import fs from 'fs';
const stage = process.argv[3];
const preview = process.argv[2] !== 'film', step = preview ? 4 : 1, FRAMES = 1200;
const mac = '/Applications/Blender.app/Contents/MacOS/Blender';
const blender = process.env.BLENDER || (fs.existsSync(mac) ? mac : 'blender');
const dir = preview ? 'build/preview' : 'build/film', f3d = 'frames3d', out = `${dir}/frames`;
const run = (cmd, args) => new Promise((ok, no) => {
  const p = spawn(cmd, args); let log = ''; p.stdout.on('data', d => log += d); p.stderr.on('data', d => log += d);
  p.on('error', e => no(new Error(`Could not start ${cmd}: ${e.message}`)));
  p.on('close', c => c || /Traceback|PAGE /.test(log) ? no(new Error(`${cmd} failed\n${log.slice(-1500)}`)) : ok(log));
});
const say = m => console.log(`${new Date().toTimeString().slice(0, 8)}  ${m}`);
const paths = [...fs.readFileSync('src/logo.svg', 'utf8').matchAll(/ d="([^"]+)"/g)].map(m => m[1]);
if (paths.length !== 2) throw new Error(`src/logo.svg needs exactly 2 paths (wordmark, then mark), found ${paths.length}`);
if (paths.some(d => /[^MLHVCZ\d\s,.eE+-]/.test(d))) throw new Error('src/logo.svg has path commands the kit cannot read. Convert it: node src/normalize.mjs raw.svg > src/logo.svg');
for (const d of [stage !== '2d' && f3d, stage !== '3d' && out].filter(Boolean)) fs.rmSync(d, { recursive: true, force: true }), fs.mkdirSync(d, { recursive: true });
await run('node', ['src/build.mjs']);
const SHOTS = { intro: 60, chrome: 60, through: 90, blue: 30, solid: 30, end: 60 };
if (stage !== '2d') for (const s in SHOTS) {
  say(`3D: ${s}`);
  await run(blender, ['-b', '-P', 'src/scene3d.py', '--', s, f3d, preview ? '8' : '24', preview ? '30' : '100', `/${step}`]);
}
for (const s in SHOTS) for (let f = 0; f < SHOTS[s]; f += step) { // a missing frame would show up as a dark red error frame
  const p = `${f3d}/${s}_${String(f).padStart(4, '0')}.png`; if (!fs.existsSync(p)) throw new Error(`missing 3D frame ${p}`);
}
if (stage === '3d') { say('3D done'); process.exit(); }
say('sound'); await run(blender, ['-b', '-P', 'src/sound.py']); // Blender's Python already has numpy
say('drawn scenes');
await Promise.all([0, 300, 600, 900].map(a => run('node', ['src/capture.mjs', 'range', a, a + 300, out, step].map(String))));
const n = fs.readdirSync(out).length; if (n !== FRAMES / step) throw new Error(`expected ${FRAMES / step} frames, got ${n}`);
const file = preview ? 'film-preview.mp4' : 'film.mp4';
await run('ffmpeg', ['-v', 'error', '-y', '-framerate', String(60 / step), '-i', `${out}/f_%05d.jpg`, '-i', 'sound.wav', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-crf', '15', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', file]);
say(`done: ${file}`);
