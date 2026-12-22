#!/usr/bin/env python3
# בנייה ל-Cloudflare Pages: מעתיק לתיקייה dist רק את הקבצים שמוגשים לגולשים
# (בלי קבצי פיתוח — כמו ש-.vercelignore עשה ב-Vercel), ויוצר את dist/_headers במקום ה-headers של vercel.json.
# ב-Cloudflare Pages: Build command = python3 tools/cf-build.py   ·   Build output directory = dist
# הפונקציות (api/*) נמצאות ב-functions/api ו-Cloudflare בונה אותן לבד.
import fnmatch, os, shutil

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'dist')
# לא מוגשים לגולשים
SKIP_DIRS = {'.git', '.github', '.claude', '.firebase', '.vercel', '.wrangler', 'tools', 'api', 'functions', 'server', 'test', 'dist', 'node_modules'}
SKIP_FILES = ['.git', '.env*', '.firebaserc', '.gitignore', '.vercelignore', 'vercel.json', 'firebase.json', 'database.rules.json',
              'wrangler.toml', 'wrangler.jsonc', 'package.json', 'package-lock.json', '.dev.vars', '*.md', 'VeniceAI_*.png', '.DS_Store']

SECURITY = '''/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Content-Security-Policy: frame-ancestors 'none'; object-src 'none'; base-uri 'self'
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(self), microphone=(self), geolocation=(self), payment=()
  Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
  X-Robots-Tag: index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1
'''
LONG = 'public, max-age=31536000, immutable'            # js / css
IMG = 'public, max-age=604800, stale-while-revalidate=86400'
HOUR = 'public, max-age=3600'
NO_CACHE = 'no-cache, no-store, must-revalidate'


def skipped(name):
    return any(fnmatch.fnmatch(name, p) for p in SKIP_FILES)


def main():
    shutil.rmtree(OUT, ignore_errors=True)
    files = []
    for d, dirs, names in os.walk(ROOT):
        rel_dir = os.path.relpath(d, ROOT)
        if rel_dir == '.':
            dirs[:] = [x for x in dirs if x not in SKIP_DIRS]
        else:
            dirs[:] = [x for x in dirs if not x.startswith('.')]
        for n in names:
            if skipped(n):
                continue
            src = os.path.join(d, n)
            rel = os.path.relpath(src, ROOT).replace(os.sep, '/')
            dst = os.path.join(OUT, rel)
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            shutil.copy2(src, dst)
            files.append(rel)

    # בבנייה של Cloudflare: מכווצים מחדש את הקוד הראשי כדי שגרסת ה-min תמיד תתאים לקוד (כמו tools/build.sh)
    if os.environ.get('WORKERS_CI') or os.environ.get('CF_PAGES'):
        import subprocess
        subprocess.run(['npx', '--yes', 'esbuild@0.24.0', 'script.js', '--minify', '--format=esm', '--log-level=warning',
                        '--outfile=' + os.path.join(OUT, 'script.min.js')], cwd=ROOT, check=True)
        print('minified script.js -> dist/script.min.js')

    # כללי מטמון לפי קובץ (ב-_headers אין regex כמו ב-vercel.json, אז כותבים כלל לכל קובץ)
    # ב-Cloudflare יש מגבלה של 100 כללים ב-_headers, לכן תיקיית rent (רק תמונות) מקבלת כלל אחד
    rules = ['/rent/*\n  Cache-Control: ' + IMG + '\n', '/comics/*.webp\n  Cache-Control: ' + IMG + '\n']
    for rel in sorted(files):
        if rel.startswith(('rent/', 'comics/')):
            continue
        low = rel.lower()
        path = '/' + rel.replace(' ', '%20')
        if low == 'sw.js':
            cc = NO_CACHE
        elif low.startswith('fb/'):
            cc = 'public, max-age=0, must-revalidate'  # שכבת התאימות — בלי גרסה בכתובת, אז תמיד בודקים עדכון
        elif low.endswith(('.js', '.css')):
            cc = LONG
        elif low.endswith(('.png', '.webp', '.jpg', '.jpeg', '.svg', '.ico')):
            cc = IMG
        elif low in ('manifest.webmanifest', 'sitemap.xml', 'llms.txt', 'llms-full.txt'):
            cc = HOUR
        else:
            continue
        rules.append(f'{path}\n  Cache-Control: {cc}\n')
    with open(os.path.join(OUT, '_headers'), 'w', encoding='utf-8') as f:
        f.write(SECURITY + '\n' + '\n'.join(rules))
    print(f'dist: {len(files)} files, {len(rules)} cache rules')


if __name__ == '__main__':
    main()
