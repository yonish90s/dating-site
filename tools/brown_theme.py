# צובע את המצב הכהה (dark.min.css) בפלטה של האתר: חום כהה, ורוד וזהב.
# רץ אחרי בניית dark.min.css (ראו tools/build.sh). הרצה חוזרת לא משנה כלום.
import re, sys, os

MAP = {
    '#111111': '#1c1714', '#111': '#1c1714', '#14161a': '#191411', '#121316': '#1c1714',
    '#1c1c1c': '#231d19', '#222': '#221c18', '#242424': '#2e2620', '#262626': '#2a231f',
    '#2a2a2a': '#3a312b', '#333': '#4a3d33',
    '#d0d0d0': '#d8cbbd', '#9a9a9a': '#a8998b', '#5b6472': '#8d7f72', '#c8cdd4': '#cdbfb1',
    '#eceef1': '#f3ece4', '#e8823d': '#edc55f', '#8b5cf6': '#d99bc0', '#4c9bff': '#edc55f',
}
pat = re.compile('(' + '|'.join(sorted((re.escape(k) for k in MAP), key=len, reverse=True)) + r')(?![0-9a-fA-F])', re.I)

def run(path):
    s = open(path, encoding='utf-8').read()
    out = pat.sub(lambda m: MAP[m.group(1).lower()], s)
    if out != s:
        open(path, 'w', encoding='utf-8').write(out)
    return sum(1 for _ in pat.finditer(s))

if __name__ == '__main__':
    root = os.path.join(os.path.dirname(__file__), '..')
    for f in sys.argv[1:] or ['dark.min.css']:
        print(f, run(os.path.join(root, f)))
