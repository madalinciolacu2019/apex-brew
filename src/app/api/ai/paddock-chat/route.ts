import { NextRequest, NextResponse } from 'next/server';
import { generatePaddockAIResponse, isHarmfulQuery } from '@/lib/paddockAI';
import { solveMath, solveChemistry, solvePhysics } from '@/lib/stemSolver';
import { handleConversationalQuery } from '@/lib/conversationalAI';
import { solveFactualKnowledge } from '@/lib/factualKnowledge';
import { analyzePhoto, VisualMetadata } from '@/lib/visionAnalyzer';
import { solveAnyExercise } from '@/lib/exerciseSolver';
import { computeMath, formatMathResult, isMathQuery } from '@/lib/mathEngine';
import { askMathLLM, isMathLLMConfigured } from '@/lib/mathTutorLLM';

// Clean question stop words to find the exact Wikipedia page
function cleanSearchQuery(raw: string): string {
  const lower = raw.toLowerCase();
  if (lower.includes('who invented') || lower.includes('inventor of')) {
    const item = raw.replace(/who\s+invented\s+(?:the\s+)?/i, '').replace(/inventor\s+of\s+(?:the\s+)?/i, '').replace(/[?!.,]/g, '').trim();
    return `invention of ${item}`;
  }
  if (lower.includes('who discovered') || lower.includes('discovery of')) {
    const item = raw.replace(/who\s+discovered\s+(?:the\s+)?/i, '').replace(/discovery\s+of\s+(?:the\s+)?/i, '').replace(/[?!.,]/g, '').trim();
    return `discovery of ${item}`;
  }
  const cleaned = raw
    .replace(/^(?:hey\s+)?(?:bono|fred|barista)\b/gi, ' ')
    .replace(/\b(?:and|so|now|also)\b/gi, ' ')
    .replace(/\b(?:who|what|where|when|why|how|which|is|are|was|were|can you|tell me about|explain|define|does|do)(?:'s|'re)?\b/gi, ' ')
    .replace(/[?!.,]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.length > 2 ? cleaned : raw.replace(/[?!]/g, '').trim();
}

// Live Knowledge Retriever (Wikipedia REST API with Media Disambiguation Filtering)
async function fetchFactualKnowledge(query: string): Promise<string | null> {
  try {
    const cleaned = cleanSearchQuery(query);
    // Skip knowledge search for expressions or empty queries
    if (!cleaned || /^[\d\s+\-*/^().=x×÷%]+$/i.test(cleaned)) return null;
    const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(cleaned)}&format=json&utf8=1`;
    const searchRes = await fetch(searchUrl, {
      headers: { 'User-Agent': 'ApexBrewsPaddockAI/2.0 (telemetry@apexbrews.com)' },
      next: { revalidate: 3600 },
    });
    if (!searchRes.ok) return null;
    const searchData = await searchRes.json();
    const results = searchData.query?.search || [];

    // Filter out disambiguation, song, film, album unless query specifically mentions them
    const isMediaIntent = /\b(song|music|album|movie|film|track|band|actor|singer)\b/i.test(query);
    const validResults = results.filter((s: { title: string }) => {
      if (isMediaIntent) return true;
      const t = s.title.toLowerCase();
      return !t.includes('(song)') && !t.includes('(film)') && !t.includes('(album)') && !t.includes('(disambiguation)') && !t.includes('(band)');
    });

    let topResult = validResults[0] || results[0];

    // If cleaned query returned an ambiguous page, try original query
    if (!topResult?.title || topResult.title.toLowerCase() === 'question') {
      const fallbackUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query.replace(/[?!]/g, ''))}&format=json&utf8=1`;
      const fallbackRes = await fetch(fallbackUrl, {
        headers: { 'User-Agent': 'ApexBrewsPaddockAI/2.0 (telemetry@apexbrews.com)' },
      });
      const fallbackData = await fallbackRes.json();
      topResult = fallbackData.query?.search?.[0];
    }

    if (!topResult?.title) return null;

    // Fetch verified summary
    const summaryUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(topResult.title)}`;
    const summaryRes = await fetch(summaryUrl, {
      headers: { 'User-Agent': 'ApexBrewsPaddockAI/2.0 (telemetry@apexbrews.com)' },
      next: { revalidate: 3600 },
    });
    if (!summaryRes.ok) return null;
    const summaryData = await summaryRes.json();
    if (summaryData.extract && summaryData.extract.length > 20) {
      const sentences = summaryData.extract.split(/(?<=[.?!])\s+/);
      return sentences.slice(0, 2).join(' ');
    }
  } catch {
    // Network fallback
  }
  return null;
}

export async function POST(req: NextRequest) {
  try {
    const { query = '', persona = 'bono', image, meta } = await req.json();

    if ((!query || typeof query !== 'string') && !image) {
      return NextResponse.json({ error: 'Query or image is required' }, { status: 400 });
    }

    const cleanQuery = (query || '').trim();

    // 1. Safety Check (Harm Prevention)
    if (cleanQuery && isHarmfulQuery(cleanQuery.toLowerCase())) {
      return NextResponse.json({
        text: "Safety Car deployed. Under FIA and paddock regulations, I cannot provide telemetry analysis on harmful, dangerous, or illegal activities. Let's keep it safe on and off the circuit. What science, math, or racing query can I solve for you?",
        telemetry: {
          trackTemp: '36.0°C',
          tireWear: '100%',
          delta: 'NEUTRALIZED',
          stratMode: 'Safety Car Active',
        },
      });
    }

    // 1.5. Optical Telemetry & Computer Vision Analysis
    if (image && typeof image === 'string') {
      const visionResult = await analyzePhoto(image, cleanQuery, meta as VisualMetadata, persona);
      return NextResponse.json(visionResult);
    }

    // 2. Conversational & Identity Handler (Direct, Natural Answers)
    const chatAnswer = handleConversationalQuery(cleanQuery, persona);
    if (chatAnswer) {
      return NextResponse.json({
        text: chatAnswer,
        telemetry: {
          trackTemp: '36.5°C',
          tireWear: '95%',
          delta: 'NOMINAL',
          stratMode: 'Telemetry Radio Active',
        },
      });
    }

    // 2.2. Hybrid Math Brain: exact CAS engine (mathjs + nerdamer) + Gemini LLM tutor
    //      The engine computes verified answers; the LLM explains them, and handles
    //      proofs / word problems / concepts the engine can't parse.
    const isRacingOrCoffeeQuery = /\b(apex|roastery|bento|espresso|nitro|pit stop|box box|undercut|c3 medium|p zero|overtake mode)\b/i.test(cleanQuery);
    const engineResult = computeMath(cleanQuery);
    if (engineResult || (isMathQuery(cleanQuery) && !isRacingOrCoffeeQuery)) {
      const llmAnswer = isMathLLMConfigured()
        ? await askMathLLM(cleanQuery, persona, engineResult)
        : null;
      const text = llmAnswer ?? (engineResult ? formatMathResult(engineResult) : null);
      if (text) {
        const prefix = persona === 'fred'
          ? 'Mamma mia, the pit wall mainframe has the numbers:\n\n'
          : persona === 'barista'
          ? 'Extraction verified. Here is the math:\n\n'
          : 'Telemetry calculation verified, driver:\n\n';
        return NextResponse.json({
          text: `${prefix}${text}`,
          telemetry: {
            trackTemp: '36.8°C',
            tireWear: '94%',
            delta: '0.000s',
            stratMode: llmAnswer
              ? (engineResult ? 'Math: CAS Verified + AI Explained' : 'Math: AI Reasoning')
              : 'Math: CAS Exact Result',
          },
        });
      }
    }

    // 2.5. Complete Step-by-Step Exercise Solver (Linear & Quadratic Equations, Integrals, Calculus)
    if (/\b(solve|calculate|evaluate|exercise|equation|integral|derivative|solution|roots|step by step|find x)\b/i.test(cleanQuery)) {
      const exerciseSolution = solveAnyExercise(cleanQuery);
      if (exerciseSolution) {
        const prefix = persona === 'fred'
          ? 'Mamma mia, telemetry calculation complete! Here is the complete step-by-step solution:\n\n'
          : persona === 'barista'
          ? 'Extraction verified. Here is the complete step-by-step mathematical solution:\n\n'
          : 'Telemetry calculation verified. Here is the complete step-by-step solution, driver:\n\n';
        return NextResponse.json({
          text: `${prefix}${exerciseSolution}`,
          telemetry: {
            trackTemp: '36.8°C',
            tireWear: '93%',
            delta: '0.000s',
            stratMode: 'Exercise Solved: Complete Step-by-Step',
          },
        });
      }
    }

    // 3. High-Precision Mathematical Evaluation (Arithmetic, Algebra, Calculus, Geometry, Equations)
    const mathAnswer = solveMath(cleanQuery);
    if (mathAnswer) {
      const prefix = persona === 'fred'
        ? 'Exact numbers from the pit wall mainframe: '
        : persona === 'barista'
        ? 'Ratio calculation confirmed: '
        : 'Telemetry calculation verified: ';
      return NextResponse.json({
        text: `${prefix}${mathAnswer}`,
        telemetry: {
          trackTemp: '36.8°C',
          tireWear: '92%',
          delta: '0.000s',
          stratMode: 'Math Calculated',
        },
      });
    }

    // 4. High-Precision Chemistry Evaluation (Periodic Table, Formulas, Reactions, Laws)
    const chemistryAnswer = solveChemistry(cleanQuery);
    if (chemistryAnswer) {
      const prefix = persona === 'fred'
        ? 'Mamma mia, chemical telemetry confirmed: '
        : persona === 'barista'
        ? 'Molecular extraction confirmed: '
        : 'Chemical telemetry archive confirms: ';
      return NextResponse.json({
        text: `${prefix}${chemistryAnswer}`,
        telemetry: {
          trackTemp: '37.4°C',
          tireWear: '89%',
          delta: '-0.110s',
          stratMode: 'Chemistry Verified',
        },
      });
    }

    // 5. High-Precision Physics Evaluation (Newton, Einstein, Ohm, Energy, Aero, Quantum)
    const physicsAnswer = solvePhysics(cleanQuery);
    if (physicsAnswer) {
      const prefix = persona === 'fred'
        ? 'Physics telemetry verified: '
        : persona === 'barista'
        ? 'Physical thermodynamics confirmed: '
        : 'Telemetry physics archive confirms: ';
      return NextResponse.json({
        text: `${prefix}${physicsAnswer}`,
        telemetry: {
          trackTemp: '37.0°C',
          tireWear: '86%',
          delta: '-0.240s',
          stratMode: 'Physics Verified',
        },
      });
    }

    // 5.5 Fast Encyclopedic Fact Lookup (World Capitals, Inventors, Geography, Astronomy)
    const instantFact = solveFactualKnowledge(cleanQuery);
    if (instantFact) {
      const prefix = persona === 'fred'
        ? 'Mamma mia, telemetry archive confirms: '
        : persona === 'barista'
        ? 'Knowledge archive confirmed: '
        : 'Telemetry archive confirms: ';
      return NextResponse.json({
        text: `${prefix}${instantFact}`,
        telemetry: {
          trackTemp: '37.1°C',
          tireWear: '87%',
          delta: '-0.150s',
          stratMode: 'Factual Knowledge Verified',
        },
      });
    }

    // 6. Live Universal Knowledge Lookup for ANY General Question
    const isGeneralQuestion = /^(who|what|where|when|why|how|which|tell me|explain|describe|is|are|can you|do you|define|give me|calculate|solve)\b/i.test(cleanQuery) || cleanQuery.includes('?');
    const isRacingOrCoffeeSpecific = /\b(apex|roastery|bento|espresso|nitro|pit stop|box box|undercut|c3 medium|p zero|overtake mode)\b/i.test(cleanQuery);

    if (isGeneralQuestion && !isRacingOrCoffeeSpecific) {
      const factualExtract = await fetchFactualKnowledge(cleanQuery);
      if (factualExtract) {
        let contextualized = '';
        if (persona === 'bono') {
          contextualized = `Telemetry archive confirms: ${factualExtract}`;
        } else if (persona === 'fred') {
          contextualized = `Mamma mia, the data is verified: ${factualExtract}`;
        } else {
          contextualized = `Paddock research confirms: ${factualExtract}`;
        }

        return NextResponse.json({
          text: contextualized,
          telemetry: {
            trackTemp: '37.2°C',
            tireWear: '88%',
            delta: '-0.140s',
            stratMode: 'Knowledge Verified',
          },
        });
      }
    }

    // 7. Check for Formula 1 & Specialty Coffee domain match
    const localResponse = generatePaddockAIResponse(cleanQuery, persona);
    if (
      !localResponse.text.startsWith('Regarding "') &&
      !localResponse.text.startsWith('Understood, transmission received: "')
    ) {
      return NextResponse.json(localResponse);
    }

    // 8. Fallback Live Knowledge Lookup if not already checked
    if (!isGeneralQuestion) {
      const factualExtract = await fetchFactualKnowledge(cleanQuery);
      if (factualExtract) {
        const prefix = persona === 'fred' ? 'Mamma mia, data confirmed: ' : 'Telemetry archive confirms: ';
        return NextResponse.json({
          text: `${prefix}${factualExtract}`,
          telemetry: {
            trackTemp: '37.2°C',
            tireWear: '88%',
            delta: '-0.140s',
            stratMode: 'Knowledge Verified',
          },
        });
      }
    }

    // 9. Final local generator fallback
    return NextResponse.json(localResponse);
  } catch (error) {
    return NextResponse.json(
      generatePaddockAIResponse('status', 'bono'),
      { status: 200 }
    );
  }
}
