"""Check submission media directly. Decode both videos through the final frame."""
from pathlib import Path
import hashlib, json, re, struct, subprocess, sys
staging = '--stage' in sys.argv
out = Path('.cache/portal/candidate' if staging else 'review/P09')
media = out / 'media' if staging else Path('output/P09/media')
results = {}
for name, size in [('landscape',(1920,1080)), ('portrait',(800,1200)), ('square',(800,800))]:
    picture = media / (name+'.png')
    assert struct.unpack('>II',picture.read_bytes()[16:24]) == size
    results[picture.name] = dict(size=size)
    if name == 'square':
        continue
    video = media / (name+'.mp4')
    assert video.stat().st_size <= 50_000_000
    width,height = size if name=='landscape' else (1080,1620)
    probe = subprocess.run(['ffmpeg','-hide_banner','-nostats','-xerror','-i',str(video),
                            '-f','null','-'],capture_output=True,check=True)
    log = probe.stderr.decode(errors='replace')
    assert f'{width}x{height}' in log and 'Video: h264' in log and 'Audio:' not in log and '30 fps' in log
    assert 'Duration: 00:00:18.00' in log and re.search(r'frame=\s*540\b',log)
    results[video.name] = dict(size=[width,height],fps=30,seconds=18,frames=540,audio=False)
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(video),'-vf',
                    'fps=1/1.5,scale=300:-2,tile=3x4','-frames:v','1',str(out / (name+'.jpg'))],check=True)
for file,report in results.items():
    data = (media/file).read_bytes()
    report.update(bytes=len(data), sha256=hashlib.sha256(data).hexdigest())
    print(file,report['size'],len(data))
(out / 'media.json').write_text(json.dumps(results,indent=2)+'\n',encoding='utf8')
