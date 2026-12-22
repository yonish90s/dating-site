#!/usr/bin/env python3
"""מפרסם באתר את התמונות שבתיקיית photos, בלי כניסה לעמוד המנהל.

שימוש:  python3 tools/publish-photos.py <תיקיית תמונות> [titles.json]
titles.json (לא חובה): {"שם-קובץ.png": {"title": "...", "desc": "...", "city": "עיר", "credit": "שם האתר", "creditUrl": "https://..."}}

כל תמונה מוקטנת ל-WebP ונשמרת ב-site-photos/, ונרשמת ב-site-photos/index.json. אחרי הפרסום (push) היא מופיעה באתר.
תמונה שכבר פורסמה מזוהה לפי התוכן ולא תעלה פעמיים. מיועד לתמונות כלליות, לא לפרופילים של אנשים.
"""
import hashlib, io, json, os, sys, time
from PIL import Image, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'site-photos')
INDEX = os.path.join(OUT, 'index.json')


def main():
    src = sys.argv[1]
    titles = json.load(open(sys.argv[2], encoding='utf-8')) if len(sys.argv) > 2 else {}
    os.makedirs(OUT, exist_ok=True)
    items = json.load(open(INDEX, encoding='utf-8')) if os.path.exists(INDEX) else []
    known = {i['id'] for i in items}
    now, added = int(time.time() * 1000), 0
    for n, name in enumerate(sorted(os.listdir(src))):
        if name.startswith('.') or not name.lower().endswith(('.png', '.jpg', '.jpeg', '.webp')):
            continue
        raw = open(os.path.join(src, name), 'rb').read()
        pid = 'pic' + hashlib.sha256(raw).hexdigest()[:16]
        if pid in known:
            print('כבר באתר:', name)
            continue
        img = ImageOps.exif_transpose(Image.open(io.BytesIO(raw))).convert('RGB')   # בלי נתוני מיקום ומצלמה
        img.thumbnail((1600, 1600))
        img.save(os.path.join(OUT, pid + '.webp'), 'WEBP', quality=84)
        t = titles.get(name, {})
        items.insert(0, {'id': pid, 'file': pid + '.webp', 'title': (t.get('title') or 'תמונה').strip()[:80], 'desc': (t.get('desc') or '').strip()[:1000],
                         **({'city': t['city'].strip()[:60]} if t.get('city') else {}),
                         **({'credit': t['credit'].strip()[:80]} if t.get('credit') else {}), **({'creditUrl': t['creditUrl'].strip()[:400]} if t.get('creditUrl') else {}), 't': now + n})
        added += 1
        print('נוסף:', name)
    json.dump(items, open(INDEX, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('תמונות חדשות:', added)


if __name__ == '__main__':
    main()
