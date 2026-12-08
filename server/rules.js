// מנוע חוקי אבטחה תואם ל-Firebase Realtime Database (database.rules.json).
// מפרש את הביטויים בעצמו (ב-Workers אסור eval / new Function).
// תומך ב: auth, root, data, newData, now, $משתנים, && || ! ?: == === != !== < <= > >= + - * / %,
// מתודות snapshot: val child parent exists hasChild hasChildren isString isNumber isBoolean getPriority
// מתודות מחרוזת: length contains beginsWith endsWith replace toLowerCase toUpperCase matches split

// ---------- מנתח ביטויים ----------
const PUNCT = ['===', '!==', '==', '!=', '<=', '>=', '&&', '||', '<', '>', '+', '-', '*', '/', '%', '!', '?', ':', '(', ')', '[', ']', '.', ','];

function tokenize(src) {
  const toks = [];
  let i = 0;
  const operandExpected = () => {
    const t = toks[toks.length - 1];
    if (!t) return true;
    if (t.t === 'num' || t.t === 'str' || t.t === 'id' || t.t === 're') return false;
    return !(t.t === 'p' && (t.v === ')' || t.v === ']'));
  };
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) { i++; continue; }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] || ''))) {
      const m = /^[0-9]*\.?[0-9]+(?:[eE][+-]?[0-9]+)?/.exec(src.slice(i));
      toks.push({ t: 'num', v: Number(m[0]) }); i += m[0].length; continue;
    }
    if (/[A-Za-z_$]/.test(c)) {
      const m = /^[A-Za-z_$][A-Za-z0-9_$]*/.exec(src.slice(i));
      toks.push({ t: 'id', v: m[0] }); i += m[0].length; continue;
    }
    if (c === '"' || c === "'") {
      let j = i + 1, s = '';
      while (j < src.length && src[j] !== c) {
        if (src[j] === '\\') { const n = src[j + 1]; s += n === 'n' ? '\n' : n === 't' ? '\t' : n; j += 2; }
        else s += src[j++];
      }
      toks.push({ t: 'str', v: s }); i = j + 1; continue;
    }
    if (c === '/' && operandExpected()) {
      let j = i + 1, inClass = false;
      while (j < src.length) {
        if (src[j] === '\\') { j += 2; continue; }
        if (src[j] === '[') inClass = true;
        else if (src[j] === ']') inClass = false;
        else if (src[j] === '/' && !inClass) break;
        j++;
      }
      const body = src.slice(i + 1, j);
      let k = j + 1, flags = '';
      while (k < src.length && /[a-z]/.test(src[k])) flags += src[k++];
      toks.push({ t: 're', v: new RegExp(body, flags) }); i = k; continue;
    }
    const p = PUNCT.find(x => src.startsWith(x, i));
    if (!p) throw new Error('rules: bad char ' + c + ' in ' + src);
    toks.push({ t: 'p', v: p }); i += p.length;
  }
  return toks;
}

function parse(src) {
  const toks = tokenize(src);
  let pos = 0;
  const peek = () => toks[pos];
  const isP = v => toks[pos] && toks[pos].t === 'p' && toks[pos].v === v;
  const eat = v => { if (!isP(v)) throw new Error('rules: expected ' + v + ' in ' + src); pos++; };
  function expr() {
    const c = or();
    if (isP('?')) { pos++; const a = expr(); eat(':'); const b = expr(); return { k: 'cond', c, a, b }; }
    return c;
  }
  const bin = (next, ops) => () => {
    let l = next();
    while (toks[pos] && toks[pos].t === 'p' && ops.includes(toks[pos].v)) { const op = toks[pos++].v; l = { k: 'bin', op, l, r: next() }; }
    return l;
  };
  function unary() {
    if (isP('!')) { pos++; return { k: 'not', e: unary() }; }
    if (isP('-')) { pos++; return { k: 'neg', e: unary() }; }
    return postfix();
  }
  const mult = bin(unary, ['*', '/', '%']);
  const add = bin(mult, ['+', '-']);
  const rel = bin(add, ['<', '<=', '>', '>=']);
  const eq = bin(rel, ['==', '===', '!=', '!==']);
  const and = bin(eq, ['&&']);
  const or = bin(and, ['||']);
  function postfix() {
    let e = primary();
    for (;;) {
      if (isP('.')) { pos++; const t = toks[pos++]; if (!t || t.t !== 'id') throw new Error('rules: bad member in ' + src); e = { k: 'mem', o: e, n: t.v }; }
      else if (isP('[')) { pos++; const n = expr(); eat(']'); e = { k: 'idx', o: e, n }; }
      else if (isP('(')) {
        pos++; const args = [];
        if (!isP(')')) { args.push(expr()); while (isP(',')) { pos++; args.push(expr()); } }
        eat(')'); e = { k: 'call', f: e, args };
      } else return e;
    }
  }
  function primary() {
    const t = peek();
    if (!t) throw new Error('rules: unexpected end in ' + src);
    pos++;
    if (t.t === 'num' || t.t === 'str' || t.t === 're') return { k: 'lit', v: t.v };
    if (t.t === 'id') {
      if (t.v === 'true') return { k: 'lit', v: true };
      if (t.v === 'false') return { k: 'lit', v: false };
      if (t.v === 'null') return { k: 'lit', v: null };
      return { k: 'id', n: t.v };
    }
    if (t.t === 'p' && t.v === '(') { const e = expr(); eat(')'); return e; }
    if (t.t === 'p' && t.v === '[') { // מערך (ל-hasChildren)
      const items = [];
      if (!isP(']')) { items.push(expr()); while (isP(',')) { pos++; items.push(expr()); } }
      eat(']'); return { k: 'arr', items };
    }
    throw new Error('rules: unexpected ' + t.v + ' in ' + src);
  }
  const ast = expr();
  if (pos !== toks.length) throw new Error('rules: trailing tokens in ' + src);
  return ast;
}

// ---------- snapshot לחוקים ----------
// getter(path) מחזיר את הערך (JS) בנתיב, או null.
export class RuleSnap {
  constructor(getter, path) { this.g = getter; this.p = path; }
  _v() { const v = this.g(this.p); return v === undefined ? null : v; }
  val() { return this._v(); }
  exists() { return this._v() !== null; }
  child(p) {
    const parts = String(p).split('/').filter(Boolean);
    return new RuleSnap(this.g, this.p ? (parts.length ? this.p + '/' + parts.join('/') : this.p) : parts.join('/'));
  }
  parent() { const i = this.p.lastIndexOf('/'); return new RuleSnap(this.g, i < 0 ? '' : this.p.slice(0, i)); }
  hasChild(p) { return this.child(p).exists(); }
  hasChildren(list) {
    const v = this._v();
    if (v === null || typeof v !== 'object') return false;
    if (list === undefined) return Object.keys(v).length > 0;
    return list.every(k => this.child(k).exists());
  }
  isString() { return typeof this._v() === 'string'; }
  isNumber() { return typeof this._v() === 'number'; }
  isBoolean() { return typeof this._v() === 'boolean'; }
  getPriority() { return null; }
}
const SNAP_METHODS = new Set(['val', 'exists', 'child', 'parent', 'hasChild', 'hasChildren', 'isString', 'isNumber', 'isBoolean', 'getPriority']);

// קבצים שהועברו ל-R2 נשמרים ככתובת /media/... במקום data:...;base64. כשחוק בודק שזה data:image
// מתייחסים לכתובת המדיה כאילו הייתה ה-data URL המקורי.
const MEDIA_RE = /^\/media\/[0-9a-f]{16,64}\.([a-z0-9]+)$/;
const MIME = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml', webm: 'audio/webm', ogg: 'audio/ogg', mp3: 'audio/mpeg', mpeg: 'audio/mpeg', mp4: 'video/mp4', m4a: 'audio/x-m4a', wav: 'audio/wav', aac: 'audio/aac', mov: 'video/quicktime', pdf: 'application/pdf', bin: 'application/octet-stream' };
export const mimeOfExt = ext => MIME[ext] || 'application/octet-stream';
function asDataAlias(s) {
  const m = MEDIA_RE.exec(s);
  return m ? `data:${mimeOfExt(m[1])};base64,AAAA` : s;
}

function strMethod(s, name, args) {
  switch (name) {
    case 'contains': return s.includes(String(args[0]));
    case 'beginsWith': { const p = String(args[0]); return (p.startsWith('data:') ? asDataAlias(s) : s).startsWith(p); }
    case 'endsWith': return s.endsWith(String(args[0]));
    case 'replace': return s.split(String(args[0])).join(String(args[1]));
    case 'toLowerCase': return s.toLowerCase();
    case 'toUpperCase': return s.toUpperCase();
    case 'matches': { const re = args[0]; if (!(re instanceof RegExp)) return false; re.lastIndex = 0; return re.test(re.source.startsWith('^data:') ? asDataAlias(s) : s); }
    case 'split': return s.split(String(args[0]));
  }
  throw new Error('rules: unknown string method ' + name);
}

function evalAst(n, env) {
  switch (n.k) {
    case 'lit': return n.v;
    case 'arr': return n.items.map(x => evalAst(x, env));
    case 'id': {
      if (n.n in env) return env[n.n];
      throw new Error('rules: unknown identifier ' + n.n);
    }
    case 'not': return !evalAst(n.e, env);
    case 'neg': return -evalAst(n.e, env);
    case 'cond': return evalAst(n.c, env) ? evalAst(n.a, env) : evalAst(n.b, env);
    case 'bin': {
      if (n.op === '&&') return evalAst(n.l, env) ? evalAst(n.r, env) : false;
      if (n.op === '||') return evalAst(n.l, env) ? true : evalAst(n.r, env);
      const l = evalAst(n.l, env), r = evalAst(n.r, env);
      switch (n.op) {
        case '==': case '===': return l === r;
        case '!=': case '!==': return l !== r;
        case '<': return l < r; case '<=': return l <= r; case '>': return l > r; case '>=': return l >= r;
        case '+': return l + r; case '-': return l - r; case '*': return l * r; case '/': return l / r; case '%': return l % r;
      }
      throw new Error('rules: op ' + n.op);
    }
    case 'mem': case 'idx': {
      const o = evalAst(n.o, env);
      const name = n.k === 'mem' ? n.n : evalAst(n.n, env);
      if (o instanceof RuleSnap) {
        if (SNAP_METHODS.has(name)) return { __m: name, o };
        throw new Error('rules: unknown snapshot member ' + name);
      }
      if (typeof o === 'string') {
        if (name === 'length') return o.length;
        return { __s: name, o };
      }
      if (o === null || o === undefined) return null; // auth.token.x כשאין → null
      if (typeof o === 'object') { const v = o[name]; return v === undefined ? null : v; }
      return null;
    }
    case 'call': {
      const f = evalAst(n.f, env);
      const args = n.args.map(a => evalAst(a, env));
      if (f && f.__m) return f.o[f.__m](...args);
      if (f && f.__s) return strMethod(f.o, f.__s, args);
      throw new Error('rules: not a function');
    }
  }
  throw new Error('rules: bad node ' + n.k);
}

// ---------- עץ החוקים ----------
// מקמפל את database.rules.json לעץ עם ביטויים מנותחים מראש.
export function compileRules(json) {
  const compileExpr = v => {
    if (v === true || v === false) return { k: 'lit', v };
    if (typeof v === 'string') return parse(v);
    return null;
  };
  const walk = node => {
    const out = { read: null, write: null, validate: null, kids: {}, wild: null };
    for (const [k, v] of Object.entries(node || {})) {
      if (k === '.read') out.read = compileExpr(v);
      else if (k === '.write') out.write = compileExpr(v);
      else if (k === '.validate') out.validate = compileExpr(v);
      else if (k.startsWith('.')) continue; // .indexOn וכו'
      else if (k.startsWith('$')) out.wild = { name: k, node: walk(v) };
      else out.kids[k] = walk(v);
    }
    return out;
  };
  return walk(json.rules || json);
}

function step(node, key, vars) {
  if (!node) return null;
  if (node.kids[key]) return node.kids[key];
  if (node.wild) { vars[node.wild.name] = key; return node.wild.node; }
  return null;
}

function test(expr, env) {
  if (!expr) return false;
  try { return evalAst(expr, env) === true; } catch (e) { return false; }
}

const split = p => p.split('/').filter(Boolean);

// בודק הרשאת קריאה בנתיב (מספיק שחוק אחד בדרך מהשורש ומטה מאשר)
export function canRead(tree, path, ctx) {
  const parts = split(path);
  const vars = {};
  let node = tree, cur = '';
  const env = () => ({ ...vars, auth: ctx.auth, now: ctx.now, root: new RuleSnap(ctx.data, ''), data: new RuleSnap(ctx.data, cur) });
  if (node.read && test(node.read, env())) return true;
  for (const k of parts) {
    node = step(node, k, vars);
    cur = cur ? cur + '/' + k : k;
    if (!node) return false;
    if (node.read && test(node.read, env())) return true;
  }
  return false;
}

// בודק הרשאת כתיבה + ולידציה לכתיבה בנתיב path.
// ctx.data = getter לנתונים הקיימים, ctx.newData = getter לנתונים אחרי כל הכתיבות בבקשה.
export function canWrite(tree, path, ctx) {
  const parts = split(path);
  const vars = {};
  let node = tree, cur = '';
  let allowed = false;
  const env = () => ({ ...vars, auth: ctx.auth, now: ctx.now, root: new RuleSnap(ctx.data, ''), data: new RuleSnap(ctx.data, cur), newData: new RuleSnap(ctx.newData, cur) });
  const validateHere = () => {
    if (!node.validate) return true;
    const nv = ctx.newData(cur);
    if (nv === null || nv === undefined) return true; // מחיקה — אין ולידציה
    return test(node.validate, env());
  };
  if (node.write && test(node.write, env())) allowed = true;
  if (!validateHere()) return { ok: false, why: 'validate', at: '/' };
  for (const k of parts) {
    node = step(node, k, vars);
    cur = cur ? cur + '/' + k : k;
    if (!node) return allowed ? { ok: true } : { ok: false, why: 'write', at: cur };
    if (!allowed && node.write && test(node.write, env())) allowed = true;
    if (!validateHere()) return { ok: false, why: 'validate', at: cur };
  }
  if (!allowed) return { ok: false, why: 'write', at: cur };
  // ולידציה לכל הצמתים שנכתבים מתחת לנתיב
  const down = (n, p, vs) => {
    const v = ctx.newData(p);
    if (v === null || v === undefined || typeof v !== 'object') return null;
    for (const key of Object.keys(v)) {
      const vv = { ...vs };
      const child = step(n, key, vv);
      if (!child) continue;
      const cp = p ? p + '/' + key : key;
      if (child.validate && v[key] !== null) {
        const e = { ...vv, auth: ctx.auth, now: ctx.now, root: new RuleSnap(ctx.data, ''), data: new RuleSnap(ctx.data, cp), newData: new RuleSnap(ctx.newData, cp) };
        if (!test(child.validate, e)) return cp;
      }
      const bad = down(child, cp, vv);
      if (bad) return bad;
    }
    return null;
  };
  const bad = down(node, cur, vars);
  if (bad) return { ok: false, why: 'validate', at: bad };
  return { ok: true };
}
