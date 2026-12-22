"""Reface sw.js cu lista tuturor fișierelor aplicației. Se rulează înaintea fiecărei publicări."""
import hashlib, json, pathlib
R = pathlib.Path(__file__).resolve().parent.parent
# varianta fără SIMD (telefoane foarte vechi) nu se descarcă din start
skip = {'pose/pose_solution_wasm_bin.js', 'pose/pose_solution_wasm_bin.wasm'}
out = {}
for f in [R / 'index.html', *sorted(p for d in ('3d', 'font', 'pose', 'voce') for p in (R / d).rglob('*') if p.is_file())]:
    n = f.relative_to(R).as_posix()
    if n in skip or f.suffix in ('.md', '.txt'): continue
    b = f.read_bytes(); out[n] = [hashlib.sha256(b).hexdigest()[:10], len(b)]
(R / 'sw.js').write_text((R / 'unelte/sw.src.js').read_text().replace('/*FILES*/', json.dumps(out, separators=(',', ':'))))
print(len(out), 'fișiere,', round(sum(v[1] for v in out.values()) / 1e6, 1), 'MB')
