import { execFileSync } from 'node:child_process'
import { mkdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const tracks = [
  { src: 'Emerald Valley.mp3', out: 'valley-hearth.mp3', loop: true },
  { src: 'Three Silks Cup.mp3', out: 'silks-gallop.mp3', loop: true },
  { src: 'The Forgotten Jungle.mp3', out: 'jungle-canopy.mp3', loop: true },
  { src: "Corsair's Paradise.mp3", out: 'coast-tides.mp3', loop: true },
  { src: 'Hollowwood & Midnight Pursuit.mp3', out: 'hollow-lanterns.mp3', loop: true },
  { src: 'Kingdom of the Lost Sun & The Rain Below.mp3', out: 'sun-caravan.mp3', loop: true },
  { src: 'Heartwood Bond & Reunions.mp3', out: 'heartwood-bond.mp3', loop: false },
]

mkdirSync('assets-web/music', { recursive: true })
let total = 0
for (const t of tracks) {
  const inPath = join('music', t.src)
  const outPath = join('assets-web/music', t.out)
  // Strip embedded album art, trim leading/trailing dead air, normalize to -18 LUFS / -1.5 dBTP, encode 64k stereo MP3
  const af = t.loop
    ? 'silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.25,areverse,loudnorm=I=-18:TP=-1.5:LRA=11,afade=t=in:st=0:d=0.04'
    : 'silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.05,loudnorm=I=-18:TP=-1.5:LRA=11,afade=t=in:st=0:d=0.04'
  execFileSync('ffmpeg', [
    '-y', '-hide_banner', '-loglevel', 'error',
    '-i', inPath,
    '-vn', '-map_metadata', '-1',
    '-af', af,
    '-c:a', 'libmp3lame', '-b:a', '64k', '-ar', '44100', '-ac', '2',
    outPath,
  ], { stdio: 'inherit' })
  const sz = statSync(outPath).size
  total += sz
  console.log(t.out.padEnd(24), (sz / 1024).toFixed(1).padStart(7), 'KB')
}
console.log('TOTAL'.padEnd(24), (total / 1024 / 1024).toFixed(2).padStart(7), 'MB')
