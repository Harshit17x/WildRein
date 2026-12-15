"""Pack only Vite runtime files with deterministic timestamps and a license."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
from hashlib import sha256
import json, sys

mode = sys.argv[1]
assert mode == 'basic'
source = Path('.cache/portal') / mode
target = Path('output/P09')
target.mkdir(parents=True, exist_ok=True)
archive = target / f'Wildrein-{mode}.zip'
files = {p.relative_to(source).as_posix(): p.read_bytes() for p in sorted(source.rglob('*')) if p.is_file()}
files.pop('packs/mustang/contacts.json',None)  # authoring metadata
assert len(files) < 1500 and all(k == 'index.html' or (k.startswith(('packs/','assets/')) and k.endswith(('.js','.css','.gz','.webp','.bin'))) for k in files), list(files)
# Start fetching the largest asset while the module loads. Same credentials as fetch().
files['index.html'] = files['index.html'].replace(b'<head>', b'<head><link rel="preload" href="./packs/mustang/sienna.glb.gz" as="fetch" crossorigin><link rel="preconnect" href="https://sdk.crazygames.com">')
files['index.html'] += b'\n<!-- Three.js\n' + Path('node_modules/three/LICENSE').read_bytes().replace(b'\r\n',b'\n') + b'-->\n'
js = b''.join(data for path,data in files.items() if path.endswith('.js'))
assert b'https://sdk.crazygames.com/crazygames-sdk-v3.js' in js
for token in (b'requestAd',b'hasAdblock',b'Watch ad',b'adFinished',b'rewarded'):
    assert token not in js, token
assert b'rideReview' not in js
assert sum(map(len,files.values())) <= 5_000_000
with ZipFile(archive,'w') as z:
    for name,data in files.items():
        z.writestr(ZipInfo(name),data,compress_type=ZIP_DEFLATED,compresslevel=9)
with ZipFile(archive) as z:
    assert z.testzip() is None and all(z.read(k)==v for k,v in files.items())
    extracted = Path('.cache/check') / sha256(archive.read_bytes()).hexdigest()
    z.extractall(extracted)
    assert {p.relative_to(extracted).as_posix() for p in extracted.rglob('*') if p.is_file()} == set(files)
digest = lambda data: sha256(data).hexdigest()
report = dict(mode=mode, bytes=archive.stat().st_size, raw=sum(map(len,files.values())),
              sha256=digest(archive.read_bytes()), files={k:digest(v) for k,v in files.items()})
(target / (mode+'.json')).write_text(json.dumps(report,indent=2)+'\n',encoding='utf8')
print(mode,len(files),report['bytes'],report['raw'],report['sha256'])
