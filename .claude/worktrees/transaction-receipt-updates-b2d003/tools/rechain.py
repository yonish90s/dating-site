#!/usr/bin/env python3
"""מקטין את שרשראות העדיפות ":not(#_#_…)" בלי לשנות איזה חוק גובר.

הבעיה: כ-8,000 בוררים מכילים עד 2,400 ‎#_‎ כדי לגבור על חוקים אחרים. זה מנפח את הקבצים
(כ-5MB מתוך 7MB ב-style.min.css) ומאט את ניתוח ה-CSS בטלפון.

איך זה עובד:
- Chromium סופר את ספירת ה-id של בורר עד 255 בלבד (נבדק: 255 מול 256 = תיקו). E = min(סך ה-id, 255).
- tools/chain_map.json הוא טבלת E -> E1 (מונוטונית קפדנית, לכן סדר הגבירה נשמר):
  ערכים עד M (בוררים בלי שרשרת) נשארים; ערכים מעל M מקבלים M + SHIFT + דירוג.
- השרשרת של כל בורר מוחלפת ב-(E1 פחות ה-id האחרים שבבורר) ‎#_‎.
- הטבלה נשמרת בקובץ ולא מחושבת מחדש, כדי ש-build חוזר יחיל בדיוק את אותו סולם על
  style.min.css ו-dark.min.css שנבנים מחדש. mono.min.css והבלוק הקריטי ב-index.html לא נבנים
  ע"י build.sh, ולכן הם מטופלים רק ב---init (ראו למטה).
- הפענוח מודע למחרוזות בתוך גרשיים (למשל [style*="…}"]).

שימוש:
    python3 tools/rechain.py --dry-run          # רק סטטיסטיקה ובדיקת שפיות
    python3 tools/rechain.py                    # נקרא מ-build.sh: מחיל את הטבלה על style.min.css ו-dark.min.css
    python3 tools/rechain.py --init             # חד-פעמי, רק על הקבצים המקוריים (לפני שינוי):
                                                #   בונה את הטבלה ומשנה גם את mono.min.css ואת הבלוק הקריטי
    python3 tools/rechain.py --init --force     # בונה טבלה מחדש (רק אם הקבצים עדיין במצב המקורי)

אם בבנייה מופיע ערך E שאינו בטבלה, הסקריפט עוצר: זה אומר שסדר ה-CSS או הכללים השתנו, וצריך --init מחדש.
"""
import json, re, sys, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TABLE = os.path.join(ROOT, 'tools', 'chain_map.json')
BUILT = ['style.min.css', 'dark.min.css']      # נבנים מחדש ב-build.sh
ALL = BUILT + ['mono.min.css']                 # נשמרים באותו סולם (--init בלבד עבור mono)
INDEX = 'index.html'
CAP = 255
CHAIN = re.compile(r':not\(((?:#_)+)\)')
WHERE_ARGS = re.compile(r':where\(([^()]*)\)')
NOID_PSEUDO = re.compile(r':(?:is|has|not|matches|any|-webkit-any|-moz-any|where)\(([^()#]*)\)')
MAX_ARGS = re.compile(r':(is|has|not|matches|any|-webkit-any|-moz-any)\(([^()]*)\)')
BLOCK = re.compile(r'(<style id="bw-critical">)(.*?)(</style>)', re.S)


def die(msg):
    raise SystemExit('rechain: ' + msg)


def outside_quotes(text):
    q, i, n = '', 0, len(text)
    while i < n:
        ch = text[i]
        if q:
            if ch == '\\':
                i += 2
                continue
            if ch == q:
                q = ''
        elif ch in '"\'':
            q = ch
        else:
            yield i, ch
        i += 1


def brace_count(text):
    return (sum(1 for _, c in outside_quotes(text) if c == '{'),
            sum(1 for _, c in outside_quotes(text) if c == '}'))


def strip_attrs(sel):
    """מוריד חלקי [..] (כולל מחרוזות בתוכם) — ערך של מאפיין אינו id."""
    out, depth, q, i, n = [], 0, '', 0, len(sel)
    while i < n:
        ch = sel[i]
        if q:
            if ch == '\\':
                i += 2
                continue
            if ch == q:
                q = ''
            i += 1
            continue
        if ch in '"\'' and depth:
            q = ch
        elif ch == '[':
            depth += 1
        elif ch == ']' and depth:
            depth -= 1
        elif not depth:
            out.append(ch)
        i += 1
    return ''.join(out)


def split_top(sel):
    """מפצל רשימת בוררים לפי פסיקים ברמה העליונה."""
    out, depth, cur, q, i, n = [], 0, '', '', 0, len(sel)
    while i < n:
        ch = sel[i]
        if q:
            cur += ch
            if ch == '\\' and i + 1 < n:
                cur += sel[i + 1]
                i += 2
                continue
            if ch == q:
                q = ''
        elif ch in '"\'':
            q = ch
            cur += ch
        else:
            if ch in '([':
                depth += 1
            elif ch in ')]':
                depth -= 1
            if ch == ',' and depth == 0:
                out.append(cur)
                cur = ''
            else:
                cur += ch
        i += 1
    out.append(cur)
    return out


def scan(text):
    """כל רשימת בוררים (לפני '{' שאינו @-rule) כ-(התחלה, סוף, טקסט)."""
    res, start, q, i, n = [], 0, '', 0, len(text)
    while i < n:
        ch = text[i]
        if q:
            if ch == '\\':
                i += 2
                continue
            if ch == q:
                q = ''
        elif ch in '"\'':
            q = ch
        elif ch == '{':
            pre = text[start:i]
            if pre.strip() and not pre.lstrip().startswith('@'):
                a = start + (len(pre) - len(pre.lstrip()))
                b = i - (len(pre) - len(pre.rstrip()))
                res.append((a, b, text[a:b]))
            start = i + 1
        elif ch in '};':
            start = i + 1
        i += 1
    return res


def own_ids(sel):
    """מספר ה-id של הבורר בלי השרשראות, לפי חוקי הספציפיות של CSS:
    :where() לא תורם; :is() / :has() / :not() תורמים את המקסימום של הארגומנטים שלהם."""
    t = strip_attrs(sel)
    if '#' not in t:
        return 0
    prev = None
    while prev != t:
        prev = t
        t = NOID_PSEUDO.sub('', t)
    t = WHERE_ARGS.sub('', t)
    extra = [0]

    def rep(m):
        args = m.group(2).split(',')
        extra[0] += max((len(re.findall(r'#[\w-]+', a)) for a in args), default=0)
        return ''
    t = MAX_ARGS.sub(rep, t)
    if re.search(r':(where|is|has|not|matches|any|-webkit-any|-moz-any)\(', t):
        die('nested pseudo with ids, check by hand: ' + sel[:160])
    return len(re.findall(r'#[\w-]+', t)) + extra[0]


def process_text(text, g=None, collect=None):
    """collect: אוסף (E0, own) לכל בורר שרשרת ו-upper bound לבוררים בלי שרשרת.
    g: כותב את השינוי ומחזיר (טקסט חדש, מספר שרשראות)."""
    out, last, n_hack = [], 0, 0
    for a, b, pre in scan(text):
        parts = []
        for item in split_top(pre):
            s = item.strip()
            if not s:
                parts.append(item)
                continue
            chains = list(CHAIN.finditer(s))
            if not chains:
                if collect is not None:
                    upper = len(re.findall(r'#[\w-]+', strip_attrs(s)))
                    collect.setdefault('nonhack_T', []).append(min(upper, CAP))
                parts.append(item)
                continue
            n_hack += 1
            N = sum(len(m.group(1)) // 2 for m in chains)
            own = own_ids(CHAIN.sub('', s))
            E0 = min(N + own, CAP)
            if collect is not None:
                collect.setdefault('hack', []).append((E0, own))
                parts.append(item)
                continue
            new_N = g(E0) - own
            assert new_N >= 1, (s[:80], E0, own)
            first = [True]

            def rep(m):
                if first[0]:
                    first[0] = False
                    return ':not(' + '#_' * new_N + ')'
                return ''
            parts.append(item.replace(s, CHAIN.sub(rep, s)))
        out.append(text[last:a])
        out.append(','.join(parts))
        last = b
    out.append(text[last:])
    return ''.join(out), n_hack


def max_chain(text):
    return max((len(m.group(1)) // 2 for m in CHAIN.finditer(text)), default=0)


def build_table(stats):
    M = max(stats.get('nonhack_T', [0]) or [0])
    SHIFT = max((own for _, own in stats.get('hack', [])), default=0)
    E0s = set(E for E, _ in stats.get('hack', []))
    above = sorted(E for E in E0s if E > M)
    table = {}
    for E in E0s:
        table[E] = E if E <= M else M + SHIFT + above.index(E) + 1
    top = max(table.values(), default=M)
    assert top <= CAP, top
    return {'M': M, 'SHIFT': SHIFT, 'top': top,
            'map': {str(k): v for k, v in sorted(table.items())}}


def table_g(tbl):
    m = {int(k): v for k, v in tbl['map'].items()}

    def g(E0):
        if E0 not in m:
            die('chain value %d is not in tools/chain_map.json (CSS changed). Re-run --init on the original files.' % E0)
        return m[E0]
    return g


def main():
    dry = '--dry-run' in sys.argv
    init = '--init' in sys.argv
    force = '--force' in sys.argv
    docs = {f: open(os.path.join(ROOT, f), encoding='utf8').read() for f in ALL}
    idx_path = os.path.join(ROOT, INDEX)
    idx = open(idx_path, encoding='utf8').read()
    m = BLOCK.search(idx)
    if not m:
        die('critical style block not found in index.html')
    crit = m.group(2)
    if idx.count(':not(#_') - crit.count(':not(#_'):
        die('index.html has id-chains outside the critical block')

    if init:
        if os.path.exists(TABLE) and not force:
            die('tools/chain_map.json already exists; --init is one-time. Use --force only on original files.')
        texts = dict(docs)
        texts['critical'] = crit
        stats = {}
        for name, t in texts.items():
            st = {}
            process_text(t, collect=st)
            for k, v in st.items():
                stats.setdefault(k, []).extend(v)
        tbl = build_table(stats)
        g = table_g(tbl)
        targets = dict(docs)
    else:
        if not os.path.exists(TABLE):
            die('missing tools/chain_map.json (run --init once on the original files)')
        tbl = json.load(open(TABLE, encoding='utf8'))
        g = table_g(tbl)
        targets = {f: docs[f] for f in BUILT}
        for f, t in targets.items():
            if max_chain(t) <= tbl['top']:
                die('%s already looks rechained (longest chain %d); rebuild it from source first' % (f, max_chain(t)))

    print('table: M=%d SHIFT=%d top=%d distinct E0=%d' % (tbl['M'], tbl['SHIFT'], tbl['top'], len(tbl['map'])), file=sys.stderr)

    new, per = {}, {}
    total = 0
    items = list(targets.items())
    if init:
        items.append(('critical', crit))
    for name, t in items:
        st = {}
        process_text(t, collect=st)
        per[name] = st.get('hack', [])
        out, n = process_text(t, g=g)
        assert brace_count(out) == brace_count(t), name
        new[name] = out
        total += n
        print('%s: %d -> %d bytes (%d chains)' % (name, len(t), len(out), n), file=sys.stderr)

    # בדיקת שפיות: בכל בורר שרשרת, הסכום החדש הוא g(E0) בדיוק, וה-id האחרים לא השתנו
    for name, t in new.items():
        st = {}
        process_text(t, collect=st)
        old, after = per[name], st.get('hack', [])
        assert len(old) == len(after), name
        for (E0, own0), (E1, own1) in zip(old, after):
            assert E1 == g(E0) and own1 == own0, (name, E0, E1, own0, own1)
    print('self-check ok: %d selectors' % total, file=sys.stderr)

    if dry:
        print('dry run, nothing written', file=sys.stderr)
        return
    for f in targets:
        open(os.path.join(ROOT, f), 'w', encoding='utf8').write(new[f])
    if init:
        idx = idx[:m.start(2)] + new['critical'] + idx[m.end(2):]
        open(idx_path, 'w', encoding='utf8').write(idx)
        with open(TABLE, 'w', encoding='utf8') as fh:
            json.dump(tbl, fh, ensure_ascii=False, indent=1)
        print('wrote', TABLE, file=sys.stderr)
    print('rechain: %d selectors rewritten' % total, file=sys.stderr)


if __name__ == '__main__':
    main()
