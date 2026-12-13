# צובע את כל האתר בעיצוב של מסך השיחה: רקע חום-שחור חם (#1b1714), מסגרות #38312c,
# טקסט קרם (#f1ece4), טקסט משני #a5998c ומבטא זהב (#e6c66f).
# כל גוון אפור/שחור/לבן (וגם אפור-כחלחל) מומר לגוון החם המקביל באותה בהירות,
# וצבעי המבטא הסגולים/כתומים/ורודים מומרים לזהב. אדום/ירוק/כחול (שגיאה/הצלחה/קישור) נשארים.
# ההמרה אידמפוטנטית — אפשר להריץ שוב ושוב. רץ מתוך tools/build.sh.
# אותה פונקציה בדיוק קיימת ב-JS בתוך index.html (warmTheme) עבור עיצובים שהקוד מוסיף בזמן ריצה.
import colorsys, os, re, sys

# אפור (0..255) -> צבע חם
ANCHORS = [(0, (27, 23, 20)), (51, (56, 49, 44)), (163, (165, 153, 140)), (221, (213, 203, 190)), (255, (241, 236, 228))]
GOLD_H = 43 / 360


def grey(v):
    for (a, ca), (b, cb) in zip(ANCHORS, ANCHORS[1:]):
        if v <= b:
            t = (v - a) / (b - a) if b > a else 0
            return tuple(round(x + (y - x) * t) for x, y in zip(ca, cb))
    return ANCHORS[-1][1]


def warm(r, g, b):
    mx, mn = max(r, g, b), min(r, g, b)
    # שחור/אפור/לבן ניטרלי, או אפור-כחלחל (slate) — לא גוונים חמים שכבר הומרו
    if mx - mn <= 6 or (b >= r and b >= g and mx - mn <= 40 and abs(r - g) <= 16):
        return grey(round(0.3 * r + 0.59 * g + 0.11 * b))
    h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
    deg = h * 360
    # מבטאים: סגול/סגלגל, ורוד בהיר, והכתום של המותג -> זהב
    if (250 <= deg <= 295 and s > 0.25) or (300 <= deg <= 340 and l > 0.7) or (18 <= deg <= 30 and s > 0.6 and 0.45 < l < 0.65):
        rr, gg, bb = colorsys.hls_to_rgb(GOLD_H, l, min(s, 0.72))
        return round(rr * 255), round(gg * 255), round(bb * 255)
    return r, g, b


def _hex(m):
    h = m.group(1)
    if len(h) in (3, 4):
        h = ''.join(c * 2 for c in h)
    r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
    out = warm(r, g, b)
    if out == (r, g, b):
        return m.group(0)
    return '#%02x%02x%02x' % out + h[6:8]


def _rgb(m):
    r, g, b = (int(m.group(i)) for i in (2, 3, 4))
    if max(r, g, b) > 255:
        return m.group(0)
    out = warm(r, g, b)
    if out == (r, g, b):
        return m.group(0)
    return '%s(%d,%d,%d%s' % (m.group(1), *out, m.group(5))


HEX = re.compile(r'(?<![\w&%])#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![\w-])')
RGB = re.compile(r'\b(rgba?)\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*([,)])')
NAMED = re.compile(r'(?<=[:\s,(])(black|white)(?=\s*[;!,)}])')


def css(s):
    s = HEX.sub(_hex, s)
    s = RGB.sub(_rgb, s)
    return NAMED.sub(lambda m: '#1b1714' if m.group(1) == 'black' else '#f1ece4', s)


def html(s):
    s = re.sub(r'(<style\b[^>]*>)(.*?)(</style>)', lambda m: m.group(1) + css(m.group(2)) + m.group(3), s, flags=re.S | re.I)
    s = re.sub(r'(\sstyle=")([^"]*)(")', lambda m: m.group(1) + css(m.group(2)) + m.group(3), s)
    return re.sub(r'(name="theme-color" content=")[^"]*', r'\g<1>#1b1714', s)


def run(path):
    s = open(path, encoding='utf-8').read()
    out = html(s) if path.endswith('.html') else css(s)
    if out != s:
        open(path, 'w', encoding='utf-8').write(out)
    return out != s


if __name__ == '__main__':
    root = os.path.join(os.path.dirname(__file__), '..')
    files = sys.argv[1:] or ['style.min.css', 'mono.min.css', 'dark.min.css', 'card-head.css', 'mobile-touch.css', 'viewer.css',
                             'index.html', '404.html', 'privacy.html', 'terms.html', 'ai-blocked.html']
    for f in files:
        print(f, 'changed' if run(os.path.join(root, f)) else 'same')
