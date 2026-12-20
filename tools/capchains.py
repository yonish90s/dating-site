#!/usr/bin/env python3
"""מקצר את שרשראות העדיפות ':not(#_#_…)' ל-255 לכל היותר — בלי לשנות איזה כלל גובר ב-Chrome.

הרקע: אלפי בוררים מכילים עד 2,400 '#_' כדי לגבור על כללים אחרים. זה ~72% מגודל style.min.css.
אבל Chrome סופר עד 255 מזהים (id) בבורר — מעבר לזה הכול נחשב 255 (נבדק: 300 מול 256 = תיקו, 255 מול 254 = 255 גובר,
ו-#x + 254 שווה ל-255). לכן מקצרים כל בורר כך שסך המזהים שלו יהיה min(הסך המקורי, 255). זו המרה מקומית לכל בורר,
בלי טבלה גלובלית, ולכן אותה תוצאה בדיוק ב-Chrome. בדפדפנים אחרים התוצאה זהה ל-Chrome.

שרשרת מקוצרת רק אם היא ברמה העליונה של הבורר (לא בתוך :is/:has של כמה אפשרויות) — אחרת לא נוגעים.

שימוש:  python3 tools/capchains.py FILE [FILE...]      (מעדכן במקום; קבצי .html — רק בתוך <style>)
         python3 tools/capchains.py --check FILE ...     (רק סטטיסטיקה)
"""
import re, sys

CAP = 255
FUNC_MAX = ('not', 'is', 'has', 'matches', 'any', '-webkit-any', '-moz-any')
CHAIN_RE = re.compile(r'^(?:#_)+$')


def split_top(s, sep=','):
    out, depth, cur, q, i = [], 0, [], None, 0
    while i < len(s):
        ch = s[i]
        if q:
            cur.append(ch)
            if ch == '\\' and i + 1 < len(s): cur.append(s[i + 1]); i += 1
            elif ch == q: q = None
        elif ch in '"\'': q = ch; cur.append(ch)
        elif ch in '([': depth += 1; cur.append(ch)
        elif ch in ')]': depth -= 1; cur.append(ch)
        elif ch == sep and depth == 0: out.append(''.join(cur)); cur = []
        else: cur.append(ch)
        i += 1
    out.append(''.join(cur))
    return out


def match_paren(s, i):
    """s[i] == '(' → index of matching ')'"""
    depth, q, j = 0, None, i
    while j < len(s):
        ch = s[j]
        if q:
            if ch == '\\': j += 1
            elif ch == q: q = None
        elif ch in '"\'': q = ch
        elif ch == '(': depth += 1
        elif ch == ')':
            depth -= 1
            if depth == 0: return j
        j += 1
    raise ValueError('unbalanced')


IDENT = re.compile(r'-?[A-Za-z_\u00a0-\uffff][\w\u00a0-\uffff-]*')


def analyze(sel):
    """→ (סך מזהים, רשימת שרשראות ברמה העליונה [(start, end, n)])"""
    total, chains, i, n = 0, [], 0, len(sel)
    while i < n:
        ch = sel[i]
        if ch in '"\'':
            q = ch; i += 1
            while i < n and sel[i] != q: i += 2 if sel[i] == '\\' else 1
            i += 1; continue
        if ch == '[':
            depth = 0
            while i < n:
                if sel[i] == '[': depth += 1
                elif sel[i] == ']':
                    depth -= 1
                    if depth == 0: break
                elif sel[i] in '"\'':
                    q = sel[i]; i += 1
                    while i < n and sel[i] != q: i += 2 if sel[i] == '\\' else 1
                i += 1
            i += 1; continue
        if ch == '\\': i += 2; continue
        if ch == '#':
            m = IDENT.match(sel, i + 1)
            if m: total += 1; i = m.end(); continue
        if ch == ':':
            m = re.match(r':{1,2}([\w-]+)\(', sel[i:])
            if m:
                name = m.group(1).lower()
                op = i + m.end() - 1
                cl = match_paren(sel, op)
                inner = sel[op + 1:cl]
                if name == 'not' and CHAIN_RE.match(inner):
                    k = len(inner) // 2
                    total += k
                    chains.append((op + 1, cl, k))
                elif name in FUNC_MAX:
                    total += max((analyze(a)[0] for a in split_top(inner)), default=0)
                # :where ו-:nth-child(... of S) וכו' — 0 מזהים (nth of S דווקא סופר, אבל לא מופיע אצלנו עם id)
                i = cl + 1; continue
        i += 1
    return total, chains


def cap_selector(sel):
    total, chains = analyze(sel)
    if total <= CAP or not chains: return sel, 0
    excess = total - CAP
    edits = []
    for st, en, k in sorted(chains, key=lambda c: -c[2]):
        if excess <= 0: break
        cut = min(excess, k - 1)  # משאירים לפחות #_ אחד (כדי לא לשבור את התחביר)
        if cut > 0: edits.append((st, en, k - cut)); excess -= cut
    if excess > 0: return sel, 0  # לא ניתן לקצץ בבטחה
    out = sel
    for st, en, k in sorted(edits, reverse=True):
        out = out[:st] + '#_' * k + out[en:]
    assert min(analyze(out)[0], CAP) == min(total, CAP), sel[:120]
    return out, len(sel) - len(out)


def process_css(css):
    """עובר על הקובץ, מוצא prelude של כל כלל (לפני '{') ומקצר את הבוררים שבו."""
    out, i, n, last, saved = [], 0, len(css), 0, 0
    stack = []  # 'rule' / 'at'
    q = None
    start = 0
    while i < n:
        ch = css[i]
        if q:
            if ch == '\\': i += 2; continue
            if ch == q: q = None
            i += 1; continue
        if ch == '/' and css.startswith('/*', i):
            e = css.find('*/', i + 2); i = n if e < 0 else e + 2; start = i; continue
        if ch in '"\'':
            q = ch; i += 1; continue
        if ch == '(':  # בתוך סוגריים (גם בתוך בורר) — מדלגים על כל הקבוצה
            try: i = match_paren(css, i) + 1
            except ValueError: i += 1
            continue
        if ch == '{':
            prelude = css[start:i]
            in_decl = stack and stack[-1] == 'rule'
            if not in_decl and not prelude.strip().startswith('@') and '#_' in prelude:
                lead = len(prelude) - len(prelude.lstrip())
                parts = split_top(prelude[lead:])
                new = []
                for sp in parts:
                    s2, d = cap_selector(sp); saved += d; new.append(s2)
                out.append(css[last:start + lead]); out.append(','.join(new)); last = i
            stack.append('at' if prelude.strip().startswith('@') else 'rule')
            i += 1; start = i; continue
        if ch == '}':
            if stack: stack.pop()
            i += 1; start = i; continue
        if ch == ';' and not (stack and stack[-1] == 'rule'):
            i += 1; start = i; continue
        if ch == ';':
            i += 1; start = i; continue
        i += 1
    out.append(css[last:])
    return ''.join(out), saved


def process_file(path, check):
    src = open(path, encoding='utf-8').read()
    if path.endswith('.html'):
        saved_total = 0
        def fix(m):
            nonlocal saved_total
            css, s = process_css(m.group(2)); saved_total += s
            return m.group(1) + css + m.group(3)
        new = re.sub(r'(<style[^>]*>)(.*?)(</style>)', fix, src, flags=re.S)
        saved = saved_total
    else:
        new, saved = process_css(src)
    print(f'{path}: {len(src)/1e6:.2f}MB -> {len(new)/1e6:.2f}MB (saved {saved/1e6:.2f}MB)')
    if not check and new != src:
        open(path, 'w', encoding='utf-8').write(new)


if __name__ == '__main__':
    args = sys.argv[1:]
    check = '--check' in args
    for f in [a for a in args if a != '--check']:
        process_file(f, check)
