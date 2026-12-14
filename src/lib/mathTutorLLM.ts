/**
 * Paddock AI — LLM Math Tutor
 *
 * Uses Google Gemini (REST API, no SDK) to explain math, write proofs and
 * solve word problems. When the symbolic engine (mathEngine.ts) has already
 * computed an exact answer, that answer is passed in as verified ground truth
 * so the LLM explains it instead of inventing its own arithmetic.
 *
 * Configure via environment variables (server-side only):
 *   GEMINI_API_KEY   – required to enable the LLM
 *   GEMINI_MODEL     – optional, defaults to "gemini-2.5-flash"
 */

import type { MathEngineResult } from './mathEngine';

type Persona = 'bono' | 'fred' | 'barista';

const PERSONA_STYLE: Record<Persona, string> = {
  bono: 'You are Bono, a calm, precise F1 race engineer. Speak briefly like a pit-wall radio call, but keep the math rigorous.',
  fred: 'You are Fred, an enthusiastic Italian F1 strategist who occasionally says "Mamma mia". Keep the math rigorous.',
  barista: 'You are the Apex Brews head barista, warm and methodical, occasionally using coffee analogies. Keep the math rigorous.',
};

const SYSTEM_RULES = `You are an expert mathematician and patient tutor covering all of mathematics:
arithmetic, algebra, geometry, trigonometry, precalculus, calculus (single and multivariable),
differential equations, linear algebra, discrete math, combinatorics, probability, statistics,
number theory, abstract algebra, real/complex analysis, topology, set theory, logic and proofs.

Rules:
- Solve step by step. Number the steps. State the final answer clearly on its own line starting with "Answer:".
- If a VERIFIED ENGINE RESULT is provided, it was computed exactly by a computer algebra system. Treat it as correct, and never contradict it. Explain how to reach it.
- For proofs, give a complete, rigorous proof and name the technique (induction, contradiction, contrapositive, etc.).
- For word problems, define variables, set up the equations, solve, then check the answer.
- If the question is ambiguous, state your interpretation briefly and proceed.
- Output PLAIN TEXT ONLY. No LaTeX, no Markdown symbols (#, *, **, backticks). Use Unicode math where helpful (², ³, √, π, ∫, ∑, ≤, ≥, ≠, →, ∞, ×, ÷).
- Be concise: aim for under 250 words unless a proof genuinely needs more.`;

export function isMathLLMConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}

export async function askMathLLM(
  query: string,
  persona: Persona = 'bono',
  engineResult?: MathEngineResult | null,
): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  let userPrompt = `Question: ${query}`;
  if (engineResult) {
    userPrompt += `\n\nVERIFIED ENGINE RESULT (${engineResult.operation}):\n${engineResult.answer}`;
    if (engineResult.steps.length) {
      userPrompt += `\nEngine notes:\n${engineResult.steps.join('\n')}`;
    }
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25_000);

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: `${PERSONA_STYLE[persona] ?? PERSONA_STYLE.bono}\n\n${SYSTEM_RULES}` }],
        },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: { temperature: 0.2, maxOutputTokens: 2048 },
      }),
      signal: controller.signal,
      cache: 'no-store',
    });

    if (!res.ok) {
      console.error('[mathTutorLLM] Gemini error', res.status, await res.text().catch(() => ''));
      return null;
    }

    const data = await res.json();
    const parts: { text?: string }[] = data?.candidates?.[0]?.content?.parts ?? [];
    const text = parts.map((p) => p.text ?? '').join('').trim();
    return text ? stripMarkdown(text) : null;
  } catch (err) {
    console.error('[mathTutorLLM] request failed', err);
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/** Safety net in case the model still emits Markdown/LaTeX in a plain-text chat bubble. */
function stripMarkdown(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/(^|\s)\*(\S.+?)\*(?=\s|$)/g, '$1$2')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\$\$?([^$]+)\$\$?/g, '$1');
}
