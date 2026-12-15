"""Check submission media directly. Decode both videos through the final frame."""
from pathlib import Path
import hashlib, json, re, struct, subprocess
media = Path('output/P09/media')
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
    assert 'Duration: 00:00:16.30' in log and re.search(r'frame=\s*489\b',log)
    results[video.name] = dict(size=[width,height],fps=30,seconds=16.3,frames=489,audio=False)
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(video),'-vf',
                    'fps=1/2.7,scale=320:-2,tile=2x3','-frames:v','1','review/P09/'+name+'.jpg'],check=True)
for file,report in results.items():
    data = (media/file).read_bytes()
    report.update(bytes=len(data), sha256=hashlib.sha256(data).hexdigest())
    print(file,report['size'],len(data))
Path('review/P09/media.json').write_text(json.dumps(results,indent=2)+'\n',encoding='utf8')
