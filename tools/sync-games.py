#!/usr/bin/env python3
"""ينسخ ألعاب مستودع games داخل موقع سين جيم، ويضيف لها جسر سين جيم (sj-link.js).

الاستخدام من مجلد سين جيم:  python3 tools/sync-games.py <مسار نسخة من مستودع games>

كل ما تتحدث لعبة في مستودع games شغّل هذا وارفع التغيير. ما يعدل على ملفات اللعبة إلا رابط الموقع
وسطر واحد في index.html، فلا تعدل على مجلدات الألعاب هنا مباشرة.
"""
import pathlib, shutil, sys

GAMES = ['safara', 'rakalat', 'tashkila']
OLD, NEW = 'https://marwanakhtar.github.io/games/', 'https://marwanakhtar.github.io/SeenJeem/'
TEXT = {'.html', '.js', '.css', '.json', '.webmanifest', '.txt'}
LINK = '<script src="../sj-link.js"></script>\n'

root = pathlib.Path(__file__).resolve().parent.parent
if len(sys.argv) != 2:
    sys.exit(__doc__)
src = pathlib.Path(sys.argv[1]).resolve()
for g in GAMES:
    if not (src / g / 'index.html').is_file():
        sys.exit(f'ما لقيت {src / g}/index.html')
for g in GAMES:
    dst = root / g
    shutil.rmtree(dst, ignore_errors=True)
    shutil.copytree(src / g, dst)
    for f in dst.rglob('*'):
        if f.suffix in TEXT and f.is_file() and f.stat().st_size < 400_000:
            t = f.read_text('utf-8')
            if OLD in t:
                f.write_text(t.replace(OLD, NEW), 'utf-8')
    page = dst / 'index.html'
    t = page.read_text('utf-8')
    assert t.count('</body>') == 1, page
    page.write_text(t.replace('</body>', LINK + '</body>'), 'utf-8')
    print(g, sum(1 for f in dst.rglob('*') if f.is_file()), 'ملف')
