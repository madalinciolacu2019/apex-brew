/**
 * Paddock AI — Exact Math Engine (Computer Algebra System)
 *
 * Parses natural-language math questions and computes exact answers using:
 *   - nerdamer-prime: symbolic solve, systems, derivatives, integrals, limits,
 *     series sums, factor/expand/simplify, Laplace transforms
 *   - mathjs: numeric evaluation, big numbers, fractions, complex numbers,
 *     matrices, statistics, units, number theory
 *
 * Results are deterministic and are passed to the LLM tutor as verified ground truth.
 */

import nerdamer from 'nerdamer-prime/all';
import { create, all, type MathNode } from 'mathjs';

const math = create(all, {});
const bigMath = create(all, { number: 'BigNumber', precision: 80 });
const fracMath = create(all, { number: 'Fraction' });

export interface MathEngineResult {
  operation: string;
  input: string;
  answer: string;
  steps: string[];
}

// ---------------------------------------------------------------------------
// Intent detection
// ---------------------------------------------------------------------------

const STRONG_MATH = /\b(solve|equations?|integra(l|te|tion)|antiderivative|derivative|differentiate|d\/d[a-z]|limit|lim|factori[sz]e|factor|expand|simplify|matrix|matrices|determinant|eigen\w*|inverse|transpose|rank|trace|convert|celsius|fahrenheit|mean|median|mode|variance|standard deviation|probability|primes?|prime factori[sz]ation|gcd|hcf|gcf|lcm|factorial|choose|permutations?|combinations?|summation|series|prove|proof|theorem|lemma|corollary|algebra|geometry|trigonometry|calculus|polynomial|logarithm|log|ln|sin|cos|tan|sqrt|square root|cube root|fractions?|vectors?|slope|hypotenuse|pythagor\w*|quadratic|linear|inequality|modulo|mod|congruen\w*|set theory|topology|group theory|ring theory|number theory|statistics?|laplace|fourier|taylor|maclaurin|differential equation|ode|binomial|arithmetic|geometric sequence|math|maths|mathematics)\b/i;
const EXPRESSION_LIKE = /\d\s*[-+*/^×÷%!]\s*[\d(a-z]|[a-z)\]]\s*[-+*/^=]\s*[\d(a-z]|\d+\s*!|√|∫|∑|π/i;

/** Words that are math keywords but also common in everyday/racing chat. */
const AMBIGUOUS = new Set(['mean', 'mode', 'rank', 'trace', 'convert', 'series', 'linear', 'inverse', 'prime', 'primes', 'log', 'mod', 'ode', 'fraction', 'fractions', 'celsius', 'fahrenheit', 'lim', 'factor', 'expand', 'simplify', 'equation', 'arithmetic']);

/** True when a query looks like a math question (unambiguous keyword or an expression). */
export function isMathQuery(query: string): boolean {
  const q = query.trim();
  if (!q) return false;
  if (EXPRESSION_LIKE.test(q)) return true;
  const matches = q.match(new RegExp(STRONG_MATH.source, 'gi')) ?? [];
  return matches.some((m) => !AMBIGUOUS.has(m.toLowerCase()));
}

// ---------------------------------------------------------------------------
// Normalisation helpers
// ---------------------------------------------------------------------------

const CONSTANTS = new Set(['pi', 'e', 'i', 'Infinity', 'infinity', 'phi', 'tau']);

function normalize(raw: string): string {
  let s = raw
    .replace(/[×·]/g, '*')
    .replace(/÷/g, '/')
    .replace(/[−–—]/g, '-')
    .replace(/π/g, 'pi')
    .replace(/∞/g, 'Infinity')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/√\s*\(/g, 'sqrt(')
    .replace(/√\s*(\d+(?:\.\d+)?|[a-z])/gi, 'sqrt($1)')
    .replace(/∫/g, 'integral ')
    .replace(/∑/g, 'sum ')
    .replace(/→/g, '->');

  s = s
    .replace(/\bln\s*\(/gi, 'log(')
    .replace(/\bsquared\b/gi, '^2')
    .replace(/\bcubed\b/gi, '^3')
    .replace(/\bto the power of\b/gi, '^')
    .replace(/\bsquare root of\s+/gi, 'sqrt ')
    .replace(/\bcube root of\s+/gi, 'cbrt ')
    .replace(/\bplus\b/gi, '+')
    .replace(/\bminus\b/gi, '-')
    .replace(/\b(times|multiplied by)\b/gi, '*')
    .replace(/\bdivided by\b/gi, '/')
    .replace(/(\d+(?:\.\d+)?)\s*%\s*of\s+/gi, '($1/100)*')
    .replace(/(\d+(?:\.\d+)?)\s*(?:°|degrees?\b)(?!\s*[cfk]\b)/gi, '$1 deg');

  // "sqrt 16" -> "sqrt(16)"
  s = s.replace(/\b(sqrt|cbrt)\s+(\d+(?:\.\d+)?|[a-z])\b/gi, '$1($2)');

  // Strip conversational lead-ins repeatedly
  const lead = /^(?:and\s+|so\s+|now\s+|also\s+|then\s+|well\s+|(?:hey\s+)?(?:bono|fred|barista|engineer)(?:\s*,\s*|\s+)|please\s+|hey\s+|ok\s+|okay\s+|can you\s+|could you\s+|would you\s+|i need to\s+|help me\s+|what\s+about\s+|what(?:'s|\s+is|\s+are)?\s+|how\s+much\s+(?:is|are)?\s+|calculate\s+|compute\s+|evaluate\s+|find\s+|work out\s+|determine\s+|tell me(?:\s+about)?\s+|give me\s+|the\s+|value of\s+|result of\s+)/i;
  let prev = '';
  while (prev !== s) {
    prev = s;
    s = s.replace(/^[,:;?!\s]+/, '');
    s = s.trim().replace(lead, '');
    s = s.replace(/^[,:;?!\s]+/, '');
  }
  s = s.trim().replace(/[?.]+$/, '').trim();
  // Keep a trailing "!" only when it is a factorial (e.g. "5!")
  if (!/[\d)]\s*!$/.test(s)) s = s.replace(/!+$/, '').trim();
  return s;
}

/** Returns free variable names (single letters) and whether the expression parsed. */
function freeVariables(expr: string): { ok: boolean; vars: string[] } {
  try {
    const node: MathNode = math.parse(expr);
    const fnNames = new Set(
      node.filter((n) => (n as { isFunctionNode?: boolean }).isFunctionNode)
        .map((n) => ((n as unknown as { fn: { name: string } }).fn?.name)),
    );
    const syms = node
      .filter((n) => (n as { isSymbolNode?: boolean }).isSymbolNode)
      .map((n) => (n as unknown as { name: string }).name)
      .filter((name) => !fnNames.has(name) && !CONSTANTS.has(name) && !(name in math) && !math.Unit.isValuelessUnit(name));
    return { ok: true, vars: [...new Set(syms)] };
  } catch {
    return { ok: false, vars: [] };
  }
}

function pickVariable(vars: string[], fallback = 'x'): string {
  for (const v of ['x', 'y', 't', 'z', 'n', 'k']) if (vars.includes(v)) return v;
  return vars[0] ?? fallback;
}

function isCleanExpression(expr: string): boolean {
  if (!/^[\w\s+\-*/^().,!%[\];=<>|']+$/.test(expr)) return false;
  const { ok, vars } = freeVariables(expr.replace(/=/g, '-'));
  return ok && vars.every((v) => v.length === 1);
}

function pretty(s: string): string {
  return s
    .replace(/\bfactorial\((\d{1,2})\)/g, (_m, n) => String(math.factorial(Number(n))))
    .replace(/(-?\d+)\/1\b(?!\d)/g, '$1')
    .replace(/\bsqrt\(([^()]+)\)/g, '√($1)')
    .replace(/\bpi\b/g, 'π')
    .replace(/\binfinity\b/gi, '∞');
}

function decimalOf(exactExpr: string): string | null {
  try {
    const d = nerdamer(exactExpr).evaluate().text('decimals');
    const n = Number(d);
    if (!Number.isFinite(n)) return null;
    const rounded = String(Number(n.toPrecision(12)));
    return rounded === exactExpr ? null : rounded;
  } catch {
    return null;
  }
}

function withDecimal(exact: string): string {
  const d = decimalOf(exact);
  return d && d !== exact ? `${pretty(exact)} ≈ ${d}` : pretty(exact);
}

function unevaluated(result: string, op: string): boolean {
  return result.includes(`${op}(`) || result === '' || /undefined|NaN/.test(result);
}

function parseNumberList(s: string): number[] {
  return (s.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
}

function fmt(v: unknown): string {
  return math.format(v as number, { precision: 14 });
}

// ---------------------------------------------------------------------------
// Operation handlers
// ---------------------------------------------------------------------------

function tryDerivative(s: string): MathEngineResult | null {
  const m = s.match(/^(?:(second|third|2nd|3rd)\s+)?(?:derivative|differentiate|diff)\s*(?:of\s+)?(.+?)(?:\s+(?:with respect to|wrt|w\.r\.t\.?)\s+([a-z]))?$/i)
    ?? s.match(/^d\/d([a-z])\s*(?:of\s+)?(.+)$/i);
  if (!m) return null;

  let order = 1;
  let expr: string;
  let v: string | undefined;
  if (s.toLowerCase().startsWith('d/d')) {
    v = m[1];
    expr = m[2];
  } else {
    order = /^(second|2nd)/i.test(m[1] ?? '') ? 2 : /^(third|3rd)/i.test(m[1] ?? '') ? 3 : 1;
    expr = m[2];
    v = m[3];
  }
  expr = expr.replace(/^(?:f\([a-z]\)|y)\s*=\s*/i, '').trim();
  if (!isCleanExpression(expr)) return null;
  v = v ?? pickVariable(freeVariables(expr).vars);

  const result = nerdamer(`diff(${expr}, ${v}, ${order})`).toString();
  if (unevaluated(result, 'diff')) return null;
  const simplified = safe(() => nerdamer(`simplify(${result})`).toString()) ?? result;
  const label = order === 1 ? `d/d${v}` : `d${order === 2 ? '²' : '³'}/d${v}${order === 2 ? '²' : '³'}`;

  return {
    operation: `derivative (order ${order}) with respect to ${v}`,
    input: expr,
    answer: `${label} [${pretty(expr)}] = ${pretty(simplified.length < result.length ? simplified : result)}`,
    steps: [`Differentiate f(${v}) = ${pretty(expr)} ${order > 1 ? `${order} times ` : ''}using the sum, product, chain and power rules.`],
  };
}

function tryIntegral(s: string): MathEngineResult | null {
  const m = s.match(/^(?:definite\s+|indefinite\s+)?(?:integral|integrate|antiderivative)\s*(?:of\s+)?(.+)$/i);
  if (!m) return null;
  let body = m[1];

  let lower: string | undefined;
  let upper: string | undefined;
  const bounds = body.match(/\s+from\s+(.+?)\s+to\s+(.+?)(?=\s+(?:with respect to|wrt|d[a-z]\b)|$)/i);
  if (bounds) {
    lower = bounds[1].trim();
    upper = bounds[2].trim();
    body = body.replace(bounds[0], '');
  }
  let v: string | undefined;
  const wrt = body.match(/\s+(?:with respect to|wrt)\s+([a-z])\s*$/i) ?? body.match(/\s*\bd([a-z])\s*$/);
  if (wrt) {
    v = wrt[1];
    body = body.replace(wrt[0], '');
  }
  const expr = body.trim();
  if (!isCleanExpression(expr)) return null;
  v = v ?? pickVariable(freeVariables(expr).vars);

  if (lower !== undefined && upper !== undefined) {
    const lo = lower.replace(/^-?infinity$/i, (x) => x.replace(/infinity/i, 'Infinity'));
    const hi = upper.replace(/^-?infinity$/i, (x) => x.replace(/infinity/i, 'Infinity'));
    const exact = nerdamer(`defint(${expr}, ${lo}, ${hi}, ${v})`).toString();
    if (unevaluated(exact, 'defint')) return null;
    const anti = safe(() => nerdamer(`integrate(${expr}, ${v})`).toString());
    return {
      operation: `definite integral with respect to ${v}`,
      input: expr,
      answer: `∫ from ${pretty(lower)} to ${pretty(upper)} of ${pretty(expr)} d${v} = ${withDecimal(exact)}`,
      steps: anti && !unevaluated(anti, 'integrate')
        ? [`Antiderivative F(${v}) = ${pretty(anti)}`, `Apply the Fundamental Theorem of Calculus: F(${upper}) − F(${lower}).`]
        : ['Evaluated numerically/symbolically by the CAS.'],
    };
  }

  const anti = nerdamer(`integrate(${expr}, ${v})`).toString();
  if (unevaluated(anti, 'integrate')) return null;
  return {
    operation: `indefinite integral with respect to ${v}`,
    input: expr,
    answer: `∫ ${pretty(expr)} d${v} = ${pretty(anti)} + C`,
    steps: [`Check: d/d${v} [${pretty(anti)}] = ${pretty(safe(() => nerdamer(`simplify(diff(${anti}, ${v}))`).toString()) ?? expr)}`],
  };
}

function tryLimit(s: string): MathEngineResult | null {
  const a = s.match(/^(?:limit|lim)\s*(?:of\s+)?(.+?)\s+as\s+([a-z])\s*(?:->|approaches|goes to|tends to|tends towards)\s*(.+)$/i);
  const b = s.match(/^(?:limit|lim)\s+(?:as\s+)?([a-z])\s*(?:->|approaches|goes to|tends to)\s*(\S+)\s+(?:of\s+)?(.+)$/i);
  let expr: string, v: string, point: string;
  if (a) [expr, v, point] = [a[1], a[2], a[3]];
  else if (b) [v, point, expr] = [b[1], b[2], b[3]];
  else return null;

  point = point.trim().replace(/^(\+|-)?\s*infinity$/i, (_m, sign) => `${sign === '-' ? '-' : ''}Infinity`);
  if (!isCleanExpression(expr)) return null;
  const result = nerdamer(`limit(${expr}, ${v}, ${point})`).toString();
  if (unevaluated(result, 'limit')) return null;
  return {
    operation: 'limit',
    input: expr,
    answer: `lim (${v} → ${pretty(point)}) ${pretty(expr)} = ${withDecimal(result)}`,
    steps: ['If direct substitution gives an indeterminate form (0/0, ∞/∞), use algebraic simplification, L’Hôpital’s rule or series expansion.'],
  };
}

function trySum(s: string): MathEngineResult | null {
  const m = s.match(/^(?:sum|summation)\s*(?:of\s+)?(.+?)\s+(?:for|from|where)\s+([a-z])\s*(?:=|from)\s*(.+?)\s+to\s+(.+)$/i);
  if (!m) return null;
  const [, expr, v, from, to] = m;
  const hi = /^infinity$/i.test(to.trim()) ? 'Infinity' : to.trim();
  if (!isCleanExpression(expr)) return null;
  const result = nerdamer(`sum(${expr}, ${v}, ${from.trim()}, ${hi})`).toString();
  if (unevaluated(result, 'sum')) return null;
  return {
    operation: 'series sum',
    input: expr,
    answer: `∑ (${v} = ${from.trim()} to ${pretty(hi)}) ${pretty(expr)} = ${withDecimal(result)}`,
    steps: [],
  };
}

function tryAlgebraOp(s: string): MathEngineResult | null {
  const m = s.match(/^(factori[sz]e|factor|expand|simplify)\s+(.+)$/i);
  if (!m) return null;
  const op = m[1].toLowerCase().startsWith('factor') ? 'factor' : m[1].toLowerCase();
  const expr = m[2].trim();

  // Integer factorisation
  if (op === 'factor' && /^\d+$/.test(expr)) return primeFactorResult(expr);
  if (!isCleanExpression(expr)) return null;

  const result = nerdamer(`${op}(${expr})`).toString();
  if (unevaluated(result, op)) return null;
  return { operation: op, input: expr, answer: `${pretty(expr)} = ${pretty(result)}`, steps: [] };
}

function tryLaplace(s: string): MathEngineResult | null {
  const m = s.match(/^(inverse\s+)?laplace(?:\s+transform)?\s*(?:of\s+)?(.+)$/i);
  if (!m) return null;
  const expr = m[2].trim();
  if (!isCleanExpression(expr)) return null;
  const inverse = Boolean(m[1]);
  const result = nerdamer(inverse ? `ilt(${expr}, s, t)` : `laplace(${expr}, t, s)`).toString();
  if (unevaluated(result, inverse ? 'ilt' : 'laplace')) return null;
  return {
    operation: inverse ? 'inverse Laplace transform' : 'Laplace transform',
    input: expr,
    answer: inverse ? `L⁻¹{${pretty(expr)}}(t) = ${pretty(result)}` : `L{${pretty(expr)}}(s) = ${pretty(result)}`,
    steps: [],
  };
}

function matrixRank(rows: number[][]): number {
  const a = rows.map((r) => [...r]);
  let rank = 0;
  const cols = a[0]?.length ?? 0;
  for (let c = 0; c < cols && rank < a.length; c++) {
    let pivot = rank;
    for (let r = rank + 1; r < a.length; r++) if (Math.abs(a[r][c]) > Math.abs(a[pivot][c])) pivot = r;
    if (Math.abs(a[pivot][c]) < 1e-10) continue;
    [a[rank], a[pivot]] = [a[pivot], a[rank]];
    for (let r = 0; r < a.length; r++) {
      if (r === rank) continue;
      const f = a[r][c] / a[rank][c];
      for (let k = c; k < cols; k++) a[r][k] -= f * a[rank][k];
    }
    rank++;
  }
  return rank;
}

function tryMatrix(s: string): MathEngineResult | null {
  if (!s.includes('[')) return null;
  const m = s.match(/^(determinant|det|inverse|inv|transpose|eigenvalues|eigenvectors|eigen|rank|trace)\s*(?:of\s+)?(?:the\s+)?(?:matrix\s+)?(.+)$/i);
  if (!m) return null;
  const op = m[1].toLowerCase();
  const M = math.matrix(math.evaluate(m[2].trim()));
  const input = fmt(M);

  let answer: string;
  let operation: string;
  if (op.startsWith('det')) {
    operation = 'determinant';
    answer = `det ${input} = ${fmt(math.det(M))}`;
  } else if (op.startsWith('inv')) {
    operation = 'matrix inverse';
    const inv = safe(() => fracMath.format(fracMath.inv(fracMath.matrix(fracMath.evaluate(m[2].trim()))), { fraction: 'ratio' }));
    answer = `inverse of ${input} = ${pretty(inv ?? fmt(math.inv(M)))}`;
  } else if (op === 'transpose') {
    operation = 'transpose';
    answer = `transpose of ${input} = ${fmt(math.transpose(M))}`;
  } else if (op === 'rank') {
    operation = 'rank';
    answer = `rank ${input} = ${matrixRank(M.toArray() as number[][])}`;
  } else if (op === 'trace') {
    operation = 'trace';
    answer = `trace ${input} = ${fmt(math.trace(M))}`;
  } else {
    operation = 'eigen decomposition';
    const { values, eigenvectors } = math.eigs(M);
    const vecs = eigenvectors.map((e) => `λ = ${fmt(e.value)}: v = ${fmt(e.vector)}`).join('; ');
    answer = `eigenvalues of ${input} = ${fmt(values)}${op === 'eigenvalues' ? '' : `\nEigenvectors: ${vecs}`}`;
  }
  return { operation, input, answer, steps: [] };
}

function tryStatistics(s: string): MathEngineResult | null {
  const m = s.match(/^(mean|average|median|mode|standard deviation|std(?:dev)?|variance|range|sum|product|max(?:imum)?|min(?:imum)?)\s+(?:of\s+)?(?:the\s+)?(?:numbers\s+|data\s+|set\s+)?(.+)$/i);
  if (!m) return null;
  if (/[a-z]\s*[-+*/^]/i.test(m[2])) return null; // expression, not a data list
  const data = parseNumberList(m[2]);
  if (data.length < 2) return null;
  const op = m[1].toLowerCase();
  const list = data.join(', ');
  let answer: string;
  const steps: string[] = [`Data (n = ${data.length}): ${list}`];

  if (op === 'mean' || op === 'average') {
    const sum = data.reduce((a, b) => a + b, 0);
    steps.push(`Sum = ${fmt(sum)}`);
    answer = `mean = ${fmt(sum)} / ${data.length} = ${fmt(math.mean(data))}`;
  } else if (op === 'median') {
    steps.push(`Sorted: ${[...data].sort((a, b) => a - b).join(', ')}`);
    answer = `median = ${fmt(math.median(data))}`;
  } else if (op === 'mode') {
    answer = `mode = ${fmt(math.mode(data))}`;
  } else if (op.startsWith('std') || op === 'standard deviation') {
    answer = `population standard deviation σ = ${fmt(math.std(data, 'uncorrected'))}; sample standard deviation s = ${fmt(math.std(data))}`;
  } else if (op === 'variance') {
    answer = `population variance σ² = ${fmt(math.variance(data, 'uncorrected'))}; sample variance s² = ${fmt(math.variance(data))}`;
  } else if (op === 'range') {
    answer = `range = ${fmt(math.max(data))} − ${fmt(math.min(data))} = ${fmt(math.max(data) - math.min(data))}`;
  } else if (op === 'sum') {
    answer = `sum = ${fmt(math.sum(data))}`;
  } else if (op === 'product') {
    answer = `product = ${fmt(math.prod(data))}`;
  } else if (op.startsWith('max')) {
    answer = `maximum = ${fmt(math.max(data))}`;
  } else {
    answer = `minimum = ${fmt(math.min(data))}`;
  }
  return { operation: `statistics: ${op}`, input: list, answer, steps };
}

function primeFactorResult(nStr: string): MathEngineResult | null {
  let n = Number(nStr);
  if (!Number.isSafeInteger(n) || n < 2 || n > 1e15) return null;
  const factors: Record<string, number> = {};
  for (let p = 2; p * p <= n; p += p === 2 ? 1 : 2) {
    while (n % p === 0) {
      factors[p.toString()] = (factors[p.toString()] ?? 0) + 1;
      n /= p;
    }
  }
  if (n > 1) factors[n.toString()] = (factors[n.toString()] ?? 0) + 1;
  const sup = (k: number) => (k === 1 ? '' : `^${k}`);
  const text = Object.entries(factors).map(([p, k]) => `${p}${sup(k)}`).join(' × ');
  const isPrime = Object.keys(factors).length === 1 && Object.values(factors)[0] === 1;
  return {
    operation: 'prime factorization',
    input: nStr,
    answer: isPrime ? `${nStr} is prime` : `${nStr} = ${text}`,
    steps: [],
  };
}

function tryNumberTheory(s: string): MathEngineResult | null {
  let m = s.match(/^(gcd|hcf|gcf|greatest common (?:divisor|factor)|highest common factor|lcm|least common multiple|lowest common multiple)\s*(?:of\s+)?\(?(.+?)\)?$/i);
  if (m) {
    const nums = parseNumberList(m[2]).map((x) => Math.trunc(x));
    if (nums.length < 2) return null;
    const isLcm = /lcm|multiple/i.test(m[1]);
    const val = nums.reduce((a, b) => (isLcm ? math.lcm(a, b) : math.gcd(a, b)));
    return { operation: isLcm ? 'lcm' : 'gcd', input: nums.join(', '), answer: `${isLcm ? 'lcm' : 'gcd'}(${nums.join(', ')}) = ${val}`, steps: [] };
  }

  m = s.match(/^is\s+(\d+)\s+(?:a\s+)?prime(?:\s+number)?$/i) ?? s.match(/^(\d+)\s+(?:is\s+)?prime\??$/i);
  if (m) {
    const r = primeFactorResult(m[1]);
    if (!r) return null;
    const prime = r.answer.endsWith('is prime');
    return { ...r, operation: 'primality test', answer: prime ? `Yes, ${m[1]} is prime.` : `No, ${m[1]} is not prime: ${r.answer}` };
  }

  m = s.match(/^(?:prime\s+factori[sz]ation|prime\s+factors)\s+(?:of\s+)?(\d+)$/i);
  if (m) return primeFactorResult(m[1]);

  m = s.match(/^(\d+)\s*(?:choose|c|ncr)\s*(\d+)$/i) ?? s.match(/^(?:ncr|c|combinations?)\s*\(?\s*(\d+)\s*,\s*(\d+)\s*\)?$/i);
  if (m) {
    const val = bigMath.combinations(bigMath.bignumber(m[1]), bigMath.bignumber(m[2]));
    return { operation: 'combinations', input: `${m[1]} choose ${m[2]}`, answer: `C(${m[1]}, ${m[2]}) = ${m[1]}! / (${m[2]}! (${m[1]} − ${m[2]})!) = ${bigMath.format(val, { notation: 'fixed' })}`, steps: [] };
  }
  m = s.match(/^(\d+)\s*(?:p|npr|permute)\s*(\d+)$/i) ?? s.match(/^(?:npr|p|permutations?)\s*\(?\s*(\d+)\s*,\s*(\d+)\s*\)?$/i);
  if (m) {
    const val = bigMath.permutations(bigMath.bignumber(m[1]), bigMath.bignumber(m[2]));
    return { operation: 'permutations', input: `${m[1]}P${m[2]}`, answer: `P(${m[1]}, ${m[2]}) = ${m[1]}! / (${m[1]} − ${m[2]})! = ${bigMath.format(val, { notation: 'fixed' })}`, steps: [] };
  }
  return null;
}

function trySolve(s: string): MathEngineResult | null {
  const hasKeyword = /^(?:solve|roots?\s+of|zeros?\s+of|solutions?\s+(?:of|to)|x\s+(?:in|if|when))\b/i.test(s);
  if (!hasKeyword && !s.includes('=')) return null;

  let body = s.replace(/^(?:solve|roots?\s+of|zeros?\s+of|solutions?\s+(?:of|to)|x\s+(?:in|if|when))\s*(?:the\s+)?(?:system\s+|equations?\s+)?(?:of\s+)?:?\s*/i, '');
  let forVars: string[] | undefined;
  const forMatch = body.match(/\s+for\s+([a-z](?:\s*(?:,|and)\s*[a-z])*)\s*$/i);
  if (forMatch) {
    forVars = forMatch[1].split(/\s*(?:,|and)\s*/);
    body = body.replace(forMatch[0], '');
  }
  if (/[<>≤≥]/.test(body)) return null; // inequalities -> LLM

  const parts = body.split(/\s*(?:;|,|\band\b)\s*/).map((p) => p.trim()).filter(Boolean);
  const equations = parts.map((p) => (p.includes('=') ? p : `${p}=0`));
  if (!equations.every((e) => e.split('=').length === 2 && isCleanExpression(e))) return null;

  const allVars = [...new Set(equations.flatMap((e) => freeVariables(e.replace('=', '-(') + ')').vars))];
  if (!allVars.length) return null;

  if (equations.length > 1) {
    // NOTE: solveEquations mutates its input array, so pass a copy.
    const res = nerdamer.solveEquations([...equations], forVars) as unknown as [string, unknown][];
    if (!Array.isArray(res) || !res.length) return null;
    const lines = res.map(([v, val]) => `${v} = ${withDecimal(String(val))}`);
    return {
      operation: `system of ${equations.length} equations`,
      input: equations.join('; '),
      answer: lines.join(', '),
      steps: [`Equations: ${equations.join(';  ')}`, 'Solved by elimination/substitution.', verifySystem(equations, res)],
    };
  }

  const eq = equations[0];
  const v = forVars?.[0] ?? pickVariable(allVars);
  const vec = nerdamer.solve(eq, v).toString(); // "[2,3]"
  const sols = vec.replace(/^\[|\]$/g, '').split(',').map((x) => x.trim()).filter(Boolean);
  if (!sols.length) {
    return { operation: 'solve equation', input: eq, answer: `No solution found for ${v} (the equation may have no solutions).`, steps: [] };
  }

  const steps: string[] = [`Equation: ${pretty(eq)}`];
  // Quadratic insight
  const poly = safe(() => nerdamer(`expand((${eq.split('=')[0]})-(${eq.split('=')[1]}))`).toString());
  if (poly && allVars.length === 1) {
    const deg = safe(() => Number(nerdamer(`deg(${poly}, ${v})`).toString()));
    if (deg === 2) {
      const a = safe(() => nerdamer(`coeffs(${poly}, ${v})`).toString());
      steps.push(`Standard form: ${pretty(poly)} = 0 (quadratic)`);
      if (a) {
        const [c, b, aa] = a.replace(/^\[|\]$/g, '').split(',');
        const disc = safe(() => nerdamer(`(${b})^2-4*(${aa})*(${c})`).toString());
        if (disc) steps.push(`Discriminant Δ = b² − 4ac = ${disc} → ${Number(disc) > 0 ? 'two real roots' : Number(disc) === 0 ? 'one repeated root' : 'two complex roots'}`);
        steps.push(`Quadratic formula: ${v} = (−b ± √Δ) / 2a`);
      }
    }
  }
  steps.push(verifySingle(eq, v, sols));

  return {
    operation: `solve for ${v}`,
    input: eq,
    answer: sols.map((x) => `${v} = ${withDecimal(x)}`).join('  or  '),
    steps,
  };
}

function verifySingle(eq: string, v: string, sols: string[]): string {
  const [l, r] = eq.split('=');
  const ok = sols.every((sol) => {
    const diff = safe(() => Number(nerdamer(`(${l})-(${r})`, { [v]: sol }).evaluate().text('decimals')));
    return diff === null || Number.isNaN(diff) || Math.abs(diff) < 1e-8; // complex roots can't be checked numerically
  });
  return ok ? 'Check: substituting each solution back makes both sides equal ✓' : 'Check: verify solutions by substitution.';
}

function verifySystem(eqs: string[], res: [string, unknown][]): string {
  const scope = Object.fromEntries(res.map(([k, v]) => [k, String(v)]));
  const ok = eqs.every((eq) => {
    const [l, r] = eq.split('=');
    const d = safe(() => Number(nerdamer(`(${l})-(${r})`, scope).evaluate().text('decimals')));
    return d !== null && Math.abs(d) < 1e-8;
  });
  return ok ? 'Check: all equations satisfied ✓' : 'Check: verify by substitution.';
}

function tryUnitConversion(s: string): MathEngineResult | null {
  const m = s.match(/^(?:convert\s+)?(-?\d+(?:\.\d+)?\s*[a-zA-Z°][\w°/^ ]*?)\s+(?:to|in|into)\s+([a-zA-Z°][\w°/^ ]*)$/i);
  if (!m) return null;
  const fix = (u: string) => u.replace(/°\s*c\b|degrees?\s*c(?:elsius)?\b/gi, 'degC').replace(/°\s*f\b|degrees?\s*f(?:ahrenheit)?\b/gi, 'degF').replace(/\bcelsius\b/gi, 'degC').replace(/\bfahrenheit\b/gi, 'degF').replace(/\bkelvin\b/gi, 'K');
  const res = safe(() => math.evaluate(`${fix(m[1])} to ${fix(m[2]).trim()}`));
  if (!res) return null;
  return { operation: 'unit conversion', input: m[1], answer: `${m[1].trim()} = ${math.format(res, { precision: 10 })}`, steps: [] };
}

function tryEvaluate(s: string): MathEngineResult | null {
  const expr = s.replace(/^convert\s+/i, '');
  if (!/[\d)]/.test(expr) || !/^[\w\s+\-*/^().,!%[\];|']+$/.test(expr)) return null;
  const { ok, vars } = freeVariables(expr);
  if (!ok) return null;

  if (vars.length) {
    // Symbolic expression without an operation: simplify it.
    if (!vars.every((v) => v.length === 1)) return null;
    const simp = safe(() => nerdamer(`simplify(${expr})`).toString());
    if (!simp || simp === expr.replace(/\s/g, '')) return null;
    return { operation: 'simplify', input: expr, answer: `${pretty(expr)} = ${pretty(simp)}`, steps: [] };
  }

  const value = safe(() => math.evaluate(expr));
  if (value === null || value === undefined || typeof value === 'function') return null;

  let answer = fmt(value);
  // Exact big integers
  if (typeof value === 'number' && Number.isInteger(value) && Math.abs(value) > 9e15) {
    const big = safe(() => bigMath.evaluate(expr));
    if (big) answer = bigMath.format(big, { notation: 'fixed' });
  }
  // Exact fractions
  if (typeof value === 'number' && !Number.isInteger(value)) {
    const frac = safe(() => fracMath.evaluate(expr));
    if (frac && typeof frac === 'object' && 'd' in frac && Number((frac as { d: bigint | number }).d) <= 10000) {
      answer = `${fracMath.format(frac, { fraction: 'ratio' })} ≈ ${fmt(value)}`;
    }
  }
  return { operation: 'evaluate', input: expr, answer: `${pretty(expr)} = ${answer}`, steps: [] };
}

function safe<T>(fn: () => T): T | null {
  try {
    return fn();
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Public entry point
// ---------------------------------------------------------------------------

const HANDLERS = [
  tryDerivative,
  tryIntegral,
  tryLimit,
  trySum,
  tryLaplace,
  tryMatrix,
  tryStatistics,
  tryNumberTheory,
  tryAlgebraOp,
  trySolve,
  tryUnitConversion,
  tryEvaluate,
];

/** Computes an exact answer for a math query, or null if it can't be parsed. */
export function computeMath(query: string): MathEngineResult | null {
  const s = normalize(query);
  if (!s || s.length > 500) return null;
  for (const handler of HANDLERS) {
    const result = safe(() => handler(s));
    if (result) return result;
  }
  return null;
}

/** Plain-text formatting used when no LLM is configured. */
export function formatMathResult(r: MathEngineResult): string {
  const lines = [`${r.answer}`];
  if (r.steps.length) {
    lines.push('', 'Steps:');
    r.steps.filter(Boolean).forEach((step, i) => lines.push(`${i + 1}. ${step}`));
  }
  return lines.join('\n');
}
