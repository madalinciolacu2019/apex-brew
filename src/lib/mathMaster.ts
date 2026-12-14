/**
 * Master Mathematics Engine
 * Exhaustive coverage of arithmetic, algebra, calculus, geometry, trigonometry,
 * statistics, linear algebra, number theory, and famous mathematical theorems.
 */

// Helper functions for math
function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) {
    const t = b;
    b = a % b;
    a = t;
  }
  return a;
}

function lcm(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return Math.abs((a * b) / gcd(a, b));
}

function isPrime(n: number): boolean {
  if (n <= 1) return false;
  if (n <= 3) return true;
  if (n % 2 === 0 || n % 3 === 0) return false;
  for (let i = 5; i * i <= n; i += 6) {
    if (n % i === 0 || n % (i + 2) === 0) return false;
  }
  return true;
}

function primeFactorization(n: number): number[] {
  const factors: number[] = [];
  let d = 2;
  while (n >= 2) {
    if (n % d === 0) {
      factors.push(d);
      n = n / d;
    } else {
      d++;
      if (d * d > n) {
        if (n > 1) factors.push(n);
        break;
      }
    }
  }
  return factors;
}

function factorial(n: number): number {
  if (n < 0) return NaN;
  if (n === 0 || n === 1) return 1;
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return res;
}

function nCr(n: number, r: number): number {
  if (r < 0 || r > n) return 0;
  return factorial(n) / (factorial(r) * factorial(n - r));
}

function nPr(n: number, r: number): number {
  if (r < 0 || r > n) return 0;
  return factorial(n) / factorial(n - r);
}

function fibonacci(n: number): number {
  if (n <= 0) return 0;
  if (n === 1) return 1;
  let a = 0, b = 1;
  for (let i = 2; i <= n; i++) {
    const c = a + b;
    a = b;
    b = c;
  }
  return b;
}

export function masterMathSolver(query: string): string | null {
  const q = query.trim().toLowerCase();

  // 1. PRIME NUMBERS: "is 97 prime", "is 100 a prime number"
  const primeCheckMatch = q.match(/is\s+(\d+)\s+(?:a\s+)?prime/i);
  if (primeCheckMatch) {
    const num = parseInt(primeCheckMatch[1], 10);
    const prime = isPrime(num);
    if (prime) {
      return `${num} is a prime number. Its only divisors are 1 and ${num}.`;
    } else {
      const factors = primeFactorization(num);
      return `${num} is a composite number (not prime). Its prime factorization is: ${factors.join(' × ')}.`;
    }
  }

  // 2. PRIME FACTORIZATION: "prime factors of 60", "factor 120"
  const factorMatch = q.match(/(?:prime\s+factors\s+of|factorize|factorization\s+of)\s+(\d+)/i);
  if (factorMatch) {
    const num = parseInt(factorMatch[1], 10);
    const factors = primeFactorization(num);
    return `The prime factorization of ${num} is: ${factors.join(' × ')} (or ${[...new Set(factors)].map(f => `${f}^${factors.filter(x => x === f).length}`).join(' × ')}).`;
  }

  // 3. GCD & LCM: "gcd of 48 and 18", "lcm of 12 and 15"
  const gcdMatch = q.match(/(?:gcd|greatest\s+common\s+divisor|gcf)\s+(?:of\s+)?(\d+)\s*(?:and|,)\s*(\d+)/i);
  if (gcdMatch) {
    const a = parseInt(gcdMatch[1], 10);
    const b = parseInt(gcdMatch[2], 10);
    return `The Greatest Common Divisor (GCD) of ${a} and ${b} is ${gcd(a, b)}.`;
  }

  const lcmMatch = q.match(/(?:lcm|least\s+common\s+multiple)\s+(?:of\s+)?(\d+)\s*(?:and|,)\s*(\d+)/i);
  if (lcmMatch) {
    const a = parseInt(lcmMatch[1], 10);
    const b = parseInt(lcmMatch[2], 10);
    return `The Least Common Multiple (LCM) of ${a} and ${b} is ${lcm(a, b)}.`;
  }

  // 4. MODULAR ARITHMETIC: "17 mod 5", "what is 23 modulo 7"
  const modMatch = q.match(/(\d+)\s*(?:mod|modulo)\s*(\d+)/i);
  if (modMatch) {
    const a = parseInt(modMatch[1], 10);
    const b = parseInt(modMatch[2], 10);
    return `${a} mod ${b} = ${a % b} (since ${a} = ${Math.floor(a / b)} × ${b} + ${a % b}).`;
  }

  // 5. FIBONACCI: "10th fibonacci number", "fibonacci of 8"
  const fibMatch = q.match(/(?:(\d+)(?:st|nd|rd|th)?\s+fibonacci|fibonacci\s+(?:number\s+)?(?:of\s+)?(\d+))/i);
  if (fibMatch) {
    const n = parseInt(fibMatch[1] || fibMatch[2], 10);
    if (n > 78) return 'Fibonacci value exceeds standard 64-bit integer limit.';
    return `The ${n}th Fibonacci number is ${fibonacci(n)}. Sequence: 0, 1, 1, 2, 3, 5, 8, 13, 21, 34, 55, ...`;
  }

  // 6. PERMUTATIONS & COMBINATIONS: "5 choose 2", "combinations 10 choose 3", "permutations of 6 taken 2"
  const combMatch = q.match(/(\d+)\s+choose\s+(\d+)/i);
  if (combMatch) {
    const n = parseInt(combMatch[1], 10);
    const r = parseInt(combMatch[2], 10);
    return `${n} choose ${r} (Combination C(${n},${r})) = ${nCr(n, r)}. Formula: n! / (r!(n-r)!).`;
  }

  const permMatch = q.match(/(?:permutations?\s+of\s+)?(\d+)\s*p\s*(\d+)/i);
  if (permMatch) {
    const n = parseInt(permMatch[1], 10);
    const r = parseInt(permMatch[2], 10);
    return `P(${n},${r}) = ${nPr(n, r)}. Formula: n! / (n-r)!.`;
  }

  // 7. QUADRATIC EQUATION SOLVER: "solve x^2 - 5x + 6 = 0" or "solve 2x^2 + 4x - 6 = 0"
  const quadMatch = q.match(/(?:solve\s*)?(-?\d*(?:\.\d+)?)\s*x\^?2\s*([+-]\s*\d*(?:\.\d+)?)\s*x\s*([+-]\s*\d+(?:\.\d+)?)\s*=\s*0/i);
  if (quadMatch) {
    let aStr = quadMatch[1].replace(/\s+/g, '');
    let a = aStr === '' || aStr === '+' ? 1 : aStr === '-' ? -1 : parseFloat(aStr);
    let bStr = quadMatch[2].replace(/\s+/g, '');
    let b = bStr === '' || bStr === '+' ? 1 : bStr === '-' ? -1 : parseFloat(bStr);
    let c = parseFloat(quadMatch[3].replace(/\s+/g, ''));

    const discriminant = b * b - 4 * a * c;
    if (discriminant > 0) {
      const root1 = (-b + Math.sqrt(discriminant)) / (2 * a);
      const root2 = (-b - Math.sqrt(discriminant)) / (2 * a);
      return `For ${a}x² ${b >= 0 ? '+' : ''}${b}x ${c >= 0 ? '+' : ''}${c} = 0, the discriminant Δ = ${discriminant}. Two real roots: x₁ = ${Number(root1.toFixed(4))}, x₂ = ${Number(root2.toFixed(4))}.`;
    } else if (discriminant === 0) {
      const root = -b / (2 * a);
      return `For ${a}x² ${b >= 0 ? '+' : ''}${b}x ${c >= 0 ? '+' : ''}${c} = 0, the discriminant Δ = 0. One repeated real root: x = ${Number(root.toFixed(4))}.`;
    } else {
      const real = (-b / (2 * a)).toFixed(4);
      const imag = (Math.sqrt(-discriminant) / (2 * a)).toFixed(4);
      return `For ${a}x² ${b >= 0 ? '+' : ''}${b}x ${c >= 0 ? '+' : ''}${c} = 0, the discriminant Δ = ${discriminant} < 0. Complex roots: x = ${real} ± ${imag}i.`;
    }
  }

  // 8. 3D GEOMETRY VOLUMES & SURFACE AREAS
  // Volume of Sphere: "volume of sphere radius 4"
  const sphereVolMatch = q.match(/volume\s+of\s+(?:a\s+)?sphere\s+(?:with\s+)?(?:radius|r)\s*(?:of|=)?\s*(\d+(?:\.\d+)?)/i);
  if (sphereVolMatch) {
    const r = parseFloat(sphereVolMatch[1]);
    const vol = (4 / 3) * Math.PI * Math.pow(r, 3);
    return `The volume of a sphere with radius ${r} is V = (4/3)πr³ = ${Number(vol.toFixed(4))}.`;
  }

  // Volume of Cylinder: "volume of cylinder radius 3 height 5"
  const cylMatch = q.match(/volume\s+of\s+(?:a\s+)?cylinder.*?(?:radius|r)\s*(?:of|=)?\s*(\d+(?:\.\d+)?).*?(?:height|h)\s*(?:of|=)?\s*(\d+(?:\.\d+)?)/i);
  if (cylMatch) {
    const r = parseFloat(cylMatch[1]);
    const h = parseFloat(cylMatch[2]);
    const vol = Math.PI * r * r * h;
    return `The volume of a cylinder with radius ${r} and height ${h} is V = πr²h = ${Number(vol.toFixed(4))}.`;
  }

  // 9. LOGARITHMS: "log2(16)", "log(100)", "ln(e)"
  const logMatch = q.match(/log(?:_?(\d+))?\s*\(\s*(\d+(?:\.\d+)?)\s*\)/i);
  if (logMatch) {
    const base = logMatch[1] ? parseFloat(logMatch[1]) : 10;
    const val = parseFloat(logMatch[2]);
    const res = Math.log(val) / Math.log(base);
    return `log_${base}(${val}) = ${Number(res.toFixed(4))}.`;
  }
  const lnMatch = q.match(/ln\s*\(\s*(\d+(?:\.\d+)?)\s*\)/i);
  if (lnMatch) {
    const val = parseFloat(lnMatch[1]);
    return `ln(${val}) = ${Number(Math.log(val).toFixed(4))}.`;
  }

  // 10. STATISTICS: "mean of 4, 8, 6, 5", "average of 10, 20, 30"
  const statsMatch = q.match(/(?:mean|average)\s+(?:of\s+)?([0-9\s,\.]+)/i);
  if (statsMatch && statsMatch[1].includes(',')) {
    const nums = statsMatch[1].split(',').map(s => parseFloat(s.trim())).filter(n => !isNaN(n));
    if (nums.length > 0) {
      const sum = nums.reduce((a, b) => a + b, 0);
      const avg = sum / nums.length;
      return `For the data set [${nums.join(', ')}], the mean (average) is ${Number(avg.toFixed(4))} (Sum = ${sum}, Count = ${nums.length}).`;
    }
  }

  // 11. CALCULUS CONCEPTS & COMMON DERIVATIVES / INTEGRALS
  if (q.includes('derivative of')) {
    if (q.includes('sin')) return 'The derivative of sin(x) with respect to x is cos(x): d/dx [sin(x)] = cos(x).';
    if (q.includes('cos')) return 'The derivative of cos(x) with respect to x is -sin(x): d/dx [cos(x)] = -sin(x).';
    if (q.includes('tan')) return 'The derivative of tan(x) with respect to x is sec²(x): d/dx [tan(x)] = sec²(x).';
    if (q.includes('e^x') || q.includes('e to the x')) return 'The derivative of e^x is itself: d/dx [e^x] = e^x.';
    if (q.includes('ln(x)') || q.includes('ln x')) return 'The derivative of natural log ln(x) is 1/x for x > 0: d/dx [ln(x)] = 1/x.';
    if (q.includes('x^2') || q.includes('x squared')) return 'By the Power Rule (d/dx [x^n] = n·x^(n-1)), the derivative of x² is 2x.';
    if (q.includes('x^3') || q.includes('x cubed')) return 'By the Power Rule, the derivative of x³ is 3x².';
    return 'The derivative represents the instantaneous rate of change or slope of a tangent line: f\'(x) = lim(h→0) [f(x+h) - f(x)] / h. Key rules: Power Rule (n·x^(n-1)), Product Rule (u\'v + uv\'), Quotient Rule ((u\'v - uv\')/v²), and Chain Rule (f\'(g(x))·g\'(x)).';
  }

  if (q.includes('integral of') || q.includes('integration of')) {
    if (q.includes('1/x')) return 'The integral of 1/x dx is ln|x| + C.';
    if (q.includes('e^x')) return 'The integral of e^x dx is e^x + C.';
    if (q.includes('cos')) return 'The integral of cos(x) dx is sin(x) + C.';
    if (q.includes('sin')) return 'The integral of sin(x) dx is -cos(x) + C.';
    if (q.includes('x^2')) return 'The integral of x² dx is (1/3)x³ + C.';
    if (q.includes('x dx') || q.includes('x')) return 'The integral of x dx is (1/2)x² + C.';
    return 'The indefinite integral represents the antiderivative (area under the curve): ∫ x^n dx = (x^(n+1))/(n+1) + C (for n ≠ -1). The Fundamental Theorem of Calculus links derivatives and integrals: ∫_a^b f(x) dx = F(b) - F(a).';
  }

  // 12. FAMOUS MATHEMATICAL THEOREMS & CONSTANTS
  if (/\b(pi|π)\b/i.test(q) && (q.includes('value') || q.includes('what is') || q.includes('constant') || q.includes('equal'))) {
    return 'π (Pi) is the ratio of a circle’s circumference to its diameter. It is an irrational and transcendental number: π ≈ 3.14159265358979323846...';
  }
  if (/\beuler('?s)?\s+number\b/i.test(q) || /\bconstant\s+e\b/i.test(q)) {
    return 'e (Euler’s number) is the base of the natural logarithm, defined as lim(n→∞) (1 + 1/n)^n. It is irrational and transcendental: e ≈ 2.718281828459...';
  }
  if (/\b(phi|φ)\b/i.test(q) || q.includes('golden ratio')) {
    return 'The Golden Ratio φ (Phi) is (1 + √5)/2 ≈ 1.6180339887... It satisfies the equation φ² - φ - 1 = 0 and describes optimal geometric proportion in nature, art, and the Fibonacci sequence.';
  }
  if (q.includes('fermat')) {
    return "Fermat's Last Theorem states that no three positive integers a, b, and c satisfy the equation aⁿ + bⁿ = cⁿ for any integer value of n greater than 2. Proposed by Pierre de Fermat in 1637, it remained unsolved for 358 years until Andrew Wiles proved it in 1994.";
  }
  if (q.includes('riemann hypothesis')) {
    return "The Riemann Hypothesis, formulated by Bernhard Riemann in 1859, posits that all non-trivial zeros of the Riemann zeta function ζ(s) have a real part equal to 1/2. It is one of the seven Millennium Prize Problems and the holy grail of prime number theory.";
  }
  if (q.includes('bayes')) {
    return "Bayes' Theorem describes the probability of an event based on prior knowledge of conditions: P(A|B) = [P(B|A) × P(A)] / P(B). It forms the foundation of Bayesian statistical inference and machine learning.";
  }
  if (q.includes('pythagorean')) {
    return 'The Pythagorean Theorem states that in any right triangle with legs a and b and hypotenuse c: a² + b² = c².';
  }
  if (q.includes('quadratic formula')) {
    return 'The quadratic formula for ax² + bx + c = 0 is: x = (-b ± √(b² - 4ac)) / (2a).';
  }

  return null;
}
