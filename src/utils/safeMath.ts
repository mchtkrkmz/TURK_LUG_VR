// Safe recursive-descent math expression parser for LabVIEW Formula Node (no eval / no Function)

type Token =
  | { type: 'num'; value: number }
  | { type: 'ident'; value: string }
  | { type: 'op'; value: string }
  | { type: 'lparen' }
  | { type: 'rparen' }
  | { type: 'comma' };

function tokenize(expr: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const s = expr.trim();
  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      while (i < s.length && /[0-9.]/.test(s[i])) {
        numStr += s[i++];
      }
      const val = Number(numStr);
      tokens.push({ type: 'num', value: Number.isFinite(val) ? val : 0 });
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let ident = '';
      while (i < s.length && /[a-zA-Z0-9_]/.test(s[i])) {
        ident += s[i++];
      }
      tokens.push({ type: 'ident', value: ident.toLowerCase() });
      continue;
    }
    if ('+-*/^%'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }
    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i++;
      continue;
    }
    if (ch === ',') {
      tokens.push({ type: 'comma' });
      i++;
      continue;
    }
    i++;
  }
  return tokens;
}

export function evaluateFormulaSafe(
  expression: string,
  vars: Record<string, number>,
): number {
  const tokens = tokenize(expression);
  if (tokens.length === 0) return 0;
  let pos = 0;

  const peek = (): Token | undefined => tokens[pos];
  const consume = (): Token | undefined => tokens[pos++];

  const parseExpr = (): number => {
    let left = parseTerm();
    while (true) {
      const tok = peek();
      if (tok && tok.type === 'op' && (tok.value === '+' || tok.value === '-')) {
        consume();
        const right = parseTerm();
        left = tok.value === '+' ? left + right : left - right;
      } else {
        break;
      }
    }
    return left;
  };

  const parseTerm = (): number => {
    let left = parsePower();
    while (true) {
      const tok = peek();
      if (tok && tok.type === 'op' && (tok.value === '*' || tok.value === '/' || tok.value === '%')) {
        consume();
        const right = parsePower();
        if (tok.value === '*') left *= right;
        else if (tok.value === '/') left = Math.abs(right) < 1e-9 ? 0 : left / right;
        else left = Math.abs(right) < 1e-9 ? 0 : left % right;
      } else {
        break;
      }
    }
    return left;
  };

  const parsePower = (): number => {
    const base = parseUnary();
    const tok = peek();
    if (tok && tok.type === 'op' && tok.value === '^') {
      consume();
      const exp = parsePower();
      return Math.pow(base, exp);
    }
    return base;
  };

  const parseUnary = (): number => {
    const tok = peek();
    if (tok && tok.type === 'op' && tok.value === '-') {
      consume();
      return -parseUnary();
    }
    if (tok && tok.type === 'op' && tok.value === '+') {
      consume();
      return parseUnary();
    }
    return parsePrimary();
  };

  const callFn = (name: string, args: number[]): number => {
    const a = args[0] ?? 0;
    const b = args[1] ?? 0;
    switch (name) {
      case 'sin':
        return Math.sin(a);
      case 'cos':
        return Math.cos(a);
      case 'tan':
        return Math.tan(a);
      case 'asin':
        return Math.asin(Math.max(-1, Math.min(1, a)));
      case 'acos':
        return Math.acos(Math.max(-1, Math.min(1, a)));
      case 'atan':
        return Math.atan(a);
      case 'atan2':
        return Math.atan2(a, b);
      case 'sinh':
        return Math.sinh(a);
      case 'cosh':
        return Math.cosh(a);
      case 'tanh':
        return Math.tanh(a);
      case 'sqrt':
        return Math.sqrt(Math.abs(a));
      case 'abs':
        return Math.abs(a);
      case 'ln':
        return Math.log(Math.max(1e-9, Math.abs(a)));
      case 'log':
      case 'log10':
        return Math.log10(Math.max(1e-9, Math.abs(a)));
      case 'log2':
        return Math.log2(Math.max(1e-9, Math.abs(a)));
      case 'exp':
        return Math.exp(Math.max(-20, Math.min(20, a)));
      case 'pow':
        return Math.pow(a, b);
      case 'min':
        return Math.min(a, b);
      case 'max':
        return Math.max(a, b);
      case 'floor':
        return Math.floor(a);
      case 'ceil':
        return Math.ceil(a);
      case 'round':
        return Math.round(a);
      default:
        return a;
    }
  };

  const parsePrimary = (): number => {
    const tok = peek();
    if (!tok) return 0;

    if (tok.type === 'num') {
      consume();
      return tok.value;
    }

    if (tok.type === 'ident') {
      consume();
      const next = peek();
      if (next && next.type === 'lparen') {
        consume();
        const args: number[] = [];
        if (peek()?.type !== 'rparen') {
          args.push(parseExpr());
          while (peek()?.type === 'comma') {
            consume();
            args.push(parseExpr());
          }
        }
        if (peek()?.type === 'rparen') consume();
        return callFn(tok.value, args);
      }
      if (tok.value === 'pi') return Math.PI;
      if (tok.value === 'e') return Math.E;
      return vars[tok.value] ?? 0;
    }

    if (tok.type === 'lparen') {
      consume();
      const val = parseExpr();
      if (peek()?.type === 'rparen') consume();
      return val;
    }

    consume();
    return 0;
  };

  const result = parseExpr();
  return Number.isFinite(result) ? result : 0;
}
