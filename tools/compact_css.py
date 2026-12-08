#!/usr/bin/env python3
# מכווץ שרשראות חוזרות של ":not(#_)" ב-style.css.
# כל ":not(#_)" מוסיף ספציפיות של ID אחד (כדי לגבור על כללים ישנים). N העתקים של ":not(#_)" שקולים בדיוק
# ל-":not(#_#_…#_)" (N פעמים), כי ההתאמה והספציפיות זהות (אין אלמנט עם id="_"), אבל הקובץ קטן פי ~4.
# להריץ פעם אחת על style.css (וגם אחרי שמוסיפים שרשראות חדשות):  python3 tools/compact_css.py
import re, sys, os

PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'style.css')
RUN = re.compile(r'(?::not\(#_\)){2,}')

def repl(m):
    n = m.group(0).count(':not(#_)')
    return ':not(' + '#_' * n + ')'

with open(PATH, encoding='utf8') as f:
    src = f.read()
out = RUN.sub(repl, src)
with open(PATH, 'w', encoding='utf8') as f:
    f.write(out)
print('style.css:', len(src), '->', len(out), 'bytes')
