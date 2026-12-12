# צובע את המצב הכהה של האתר לשחור מלא עם טקסט לבן וברור (השיחה בהודעות מעוצבת בנפרד).
# dark.min.css — כל הצבעים הכהים והניטרליים; style.min.css / card-head.css — רק הגוונים הכחלחלים
# שמופיעים בכללי המצב הכהה שלהם. רץ מתוך tools/build.sh על קבצים שנבנו מחדש.
import re, sys, os

FULL = {
    '#111111': '#000000', '#111': '#000', '#14161a': '#0a0a0a', '#121316': '#000000',
    '#1c1c1c': '#0d0d0d', '#222': '#141414', '#242424': '#1a1a1a', '#262626': '#161616',
    '#2a2a2a': '#262626', '#333': '#2e2e2e',
    '#d0d0d0': '#f0f0f0', '#9a9a9a': '#bdbdbd', '#5b6472': '#a3a3a3', '#c8cdd4': '#e0e0e0',
    '#eceef1': '#ffffff',
}
DARK_ONLY = {'#161b22': '#0d0d0d', '#21262d': '#161616', '#0f1115': '#000000', '#30363d': '#262626', '#0d1117': '#000000'}


def run(path):
    m = DARK_ONLY if path.endswith(('style.min.css', 'card-head.css')) else FULL
    pat = re.compile('(' + '|'.join(sorted((re.escape(k) for k in m), key=len, reverse=True)) + r')(?![0-9a-fA-F])', re.I)
    s = open(path, encoding='utf-8').read()
    out = pat.sub(lambda x: m[x.group(1).lower()], s)
    if out != s:
        open(path, 'w', encoding='utf-8').write(out)
    return sum(1 for _ in pat.finditer(s))


if __name__ == '__main__':
    root = os.path.join(os.path.dirname(__file__), '..')
    for f in sys.argv[1:] or ['dark.min.css']:
        print(f, run(os.path.join(root, f)))
