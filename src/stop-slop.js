import { parseFrontmatter } from "./markdown.js";

export const STOP_SLOP_AI_MODEL = "@cf/meta/llama-4-scout-17b-16e-instruct";

const ratedDbChecked = new WeakSet();

/**
 * Ensures the `articles.rating` column exists on legacy/local D1 databases.
 * Safe and idempotent across cold starts.
 */
export async function ensureArticleRatingColumn(db) {
  if (!db || ratedDbChecked.has(db)) return;
  try {
    const info = await db.prepare("PRAGMA table_info(articles)").all();
    const cols = new Set((info?.results || []).map((col) => String(col.name || "").toLowerCase()));
    if (!cols.has("rating")) {
      await db
        .prepare("ALTER TABLE articles ADD COLUMN rating INTEGER CHECK(rating IS NULL OR (rating >= 1 AND rating <= 10))")
        .run();
    }
    ratedDbChecked.add(db);
  } catch (err) {
    const msg = String(err?.message || "");
    if (/duplicate column/i.test(msg)) {
      ratedDbChecked.add(db);
      return;
    }
    throw err;
  }
}

/**
 * Validates and normalizes an article rating (integer 1-10 or null to clear).
 */
export function normalizeRating(value) {
  if (value === null || value === undefined || value === "") {
    return null;
  }
  const n = typeof value === "number" ? value : Number(String(value).trim());
  if (!Number.isInteger(n) || n < 1 || n > 10) {
    const err = new Error("Rating must be an integer between 1 and 10.");
    err.status = 400;
    throw err;
  }
  return n;
}

const THROAT_CLEARING_RE = /\b(here's the thing|here is the thing|here's what|here is what|here's this|here's that|here's why|here is why|the uncomfortable truth is|it turns out|the real [a-z]+ is|let me be clear|the truth is|i'll say it again|i'm going to be honest|can we talk about|here's what i find interesting|here's the problem though)\b/gi;
const EMPHASIS_CRUTCHES_RE = /\b(full stop\.|period\.|let that sink in|this matters because|make no mistake|here's why that matters)\b/gi;
const META_COMMENTARY_RE = /\b(hint:|plot twist:|spoiler:|you already know this|but that's another post|is a feature, not a bug|dressed up as|the rest of this essay|let me walk you through|in this section|as we'll see|i want to explore)\b/gi;
const RHETORICAL_SETUP_RE = /\b(here's what i mean|think about it:|and that's okay\.?|what if [a-z][^?.!]{2,60}\?)/gi;
const VAGUE_DECLARATIVE_RE = /\b(the reasons are structural|the implications are significant|this is the deepest problem|the stakes are high|the consequences are real)\b/gi;

const BINARY_CONTRAST_RE = /\b(not because [^.;!?\n]{1,60}[,.]?\s*but because|not because [^.;!?\n]{1,60}\.\s*because|isn't the problem\.\s*[^.;!?\n]{1,60}\s+is\b|the answer isn't [^.;!?\n]{1,50}\.\s*it's\b|the question isn't [^.;!?\n]{1,50}\.\s*it's\b|it feels like [^.;!?\n]{1,50}\.\s*it's actually\b|stops being [^.;!?\n]{1,40} and starts being\b|doesn't mean [^.;!?\n]{1,40},?\s*but actually\b|not just [^.;!?\n]{1,50} but also\b)/gi;
const SHORT_CONTRAST_RE = /\b(not [a-z0-9][a-z0-9\s-]{1,30},\s*it's\b|isn't [a-z0-9][a-z0-9\s-]{1,30},\s*it's\b)/gi;
const NEGATIVE_LISTING_RE = /\b(not a [^.\n]{1,35}\.\s*not a [^.\n]{1,35}\.|it wasn't [^.\n]{1,35}\.\s*it wasn't [^.\n]{1,35}\.)/gi;
const NARRATOR_DISTANCE_RE = /\b(nobody designed this|this happens because|this is why|people tend to)\b/gi;
const LAZY_EXTREME_RE = /\b(every|always|never|everyone|everybody|nobody)\b/gi;
const PERFORMATIVE_EMPHASIS_RE = /\b(creeps in|i promise|they exist, i promise)\b/gi;
const TELLING_NOT_SHOWING_RE = /\b(this is genuinely hard|genuinely hard|actually matters|what [a-z\s]{2,25} actually looks like)\b/gi;

const BUSINESS_JARGON_RE = /\b(navigate|unpack|lean into|landscape|game-changer|double down|deep dive|take a step back|moving forward|circle back|on the same page|delve|tapestry|holistic|synergy|leverage)\b/gi;
const FALSE_AGENCY_RE = /\b(complaint becomes|lives or dies|decision emerges|decisions emerge|culture shifts|conversation moves toward|data tells us|market rewards)\b/gi;
const PASSIVE_VOICE_RE = /\b(is|are|was|were|be|been|being)\s+[a-z]{3,}(?:ed|en)\b/gi;

const BANNED_ADVERBS_RE = /\b(really|just|literally|genuinely|honestly|simply|actually|deeply|truly|fundamentally|inherently|inevitably|interestingly|importantly|crucially)\b/gi;
const FILLER_PHRASES_RE = /\b(at its core|in today's|it's worth noting|it is worth noting|at the end of the day|when it comes to|in a world where|the reality is)\b/gi;
const LY_WORD_RE = /\b[a-z]{4,}ly\b/gi;

const NON_ADVERB_LY = new Set([
  "only", "family", "early", "daily", "weekly", "monthly", "yearly", "quarterly",
  "apply", "reply", "supply", "rely", "july", "italy", "friendly", "likely",
  "unlikely", "timely", "costly", "elderly", "holy", "fly", "ally", "bully",
  "rally", "belly", "jelly", "lily", "ugly", "silly", "lonely", "lovely",
  "lively", "orderly", "scholarly", "worldly", "homely", "manly", "womanly",
  "brotherly", "assembly", "anomaly", "monopoly", "butterfly", "multiply",
]);

function countMatches(text, regex) {
  const m = text.match(regex);
  return m ? m.length : 0;
}

function clampDim(val) {
  return Math.max(1, Math.min(10, Math.round(val)));
}

/**
 * Strips Markdown formatting, code blocks, tables, links, and YAML frontmatter
 * so stop-slop scoring inspects actual editorial prose.
 */
export function extractProse(markdownContent) {
  const { body } = parseFrontmatter(markdownContent || "");
  return String(body || "")
    .replace(/```[\s\S]*?```/g, "\n")
    .replace(/~~~[\s\S]*?~~~/g, "\n")
    .replace(/`[^`\n]+`/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^\s*\|.*\|\s*$/gm, " ")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^\s{0,3}>\s?/gm, "")
    .replace(/^\s*([-*_]){3,}\s*$/gm, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/[*_~]+/g, "")
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .trim();
}

/**
 * Deterministic Stop-Slop editorial rubric scorer based on hardikpandya/stop-slop.
 * Evaluates 5 dimensions (Directness, Rhythm, Trust, Authenticity, Density) 1-10 each,
 * returning total50 (5-50), overall rating (1-10), needsRevision (<35/50), and diagnostic flags.
 */
export function analyzeStopSlop(markdownContent) {
  const prose = extractProse(markdownContent);
  const words = prose.match(/[A-Za-z0-9][A-Za-z0-9'’-]{0,}/g) || [];
  const wordCount = words.length;
  const scale = Math.max(wordCount / 100, 1);
  const effScale = Math.pow(scale, 0.45);

  const paragraphs = prose
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const rawSentences = prose
    .replace(/\n+/g, " ")
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && /[A-Za-z0-9]/.test(s));
  const sentenceCount = Math.max(rawSentences.length, wordCount > 0 ? 1 : 0);

  const sentenceLengths = rawSentences.map((s) => (s.match(/[A-Za-z0-9][A-Za-z0-9'’-]*/g) || []).length);

  // 1. Directness (throat-clearing, emphasis crutches, meta-commentary, rhetorical setups, vague declaratives)
  const throatCount = countMatches(prose, THROAT_CLEARING_RE);
  const crutchCount = countMatches(prose, EMPHASIS_CRUTCHES_RE);
  const metaCount = countMatches(prose, META_COMMENTARY_RE);
  const setupCount = countMatches(prose, RHETORICAL_SETUP_RE);
  const vagueCount = countMatches(prose, VAGUE_DECLARATIVE_RE);
  const directnessHits = throatCount + crutchCount + metaCount + setupCount + vagueCount;
  let directness = 9.7 - (directnessHits / effScale) * 2.1 - (wordCount < 40 ? 1.8 : 0);
  if (directnessHits === 0 && wordCount >= 120) directness = 10;
  directness = clampDim(directness);

  // 2. Rhythm (em-dashes, Wh- starters, So/Look openers, uniform consecutive sentence streaks, low CV, dramatic fragments)
  const emDashCount = (prose.match(/—|\s--\s/g) || []).length;
  const whStarters = rawSentences.filter((s) => /^(What|When|Where|Which|Who|Why|How)\b/.test(s)).length;
  const soLookStarters =
    paragraphs.filter((p) => /^So\b/.test(p)).length +
    rawSentences.filter((s) => /^Look,\s/i.test(s)).length;
  const fragmentHits = countMatches(prose, /\b(that's it\.|that's the [a-z]+\.)/gi);

  let uniformStreaks = 0;
  let run = 1;
  for (let i = 1; i < sentenceLengths.length; i++) {
    if (Math.abs(sentenceLengths[i] - sentenceLengths[i - 1]) <= 3) {
      run++;
      if (run === 3) uniformStreaks++;
    } else {
      run = 1;
    }
  }

  let rhythmCvBonus = 0;
  if (sentenceLengths.length >= 4) {
    const mean = sentenceLengths.reduce((a, b) => a + b, 0) / sentenceLengths.length;
    const variance =
      sentenceLengths.reduce((acc, len) => acc + (len - mean) ** 2, 0) / sentenceLengths.length;
    const cv = mean > 0 ? Math.sqrt(variance) / mean : 0;
    if (cv >= 0.45) rhythmCvBonus = 0.8;
    else if (cv < 0.25) rhythmCvBonus = -1.5;
  }

  const rhythmPenalty =
    (emDashCount / effScale) * 1.9 +
    (whStarters / Math.max(sentenceCount, 1)) * 7.5 +
    (soLookStarters / effScale) * 2.4 +
    (fragmentHits / effScale) * 2.8 +
    uniformStreaks * 0.55;
  const rhythm = clampDim(9.1 + rhythmCvBonus - rhythmPenalty - (wordCount < 40 ? 1.5 : 0));

  // 3. Trust (binary contrasts, negative listings, narrator-from-a-distance, lazy extremes, performative emphasis, telling vs showing)
  const binaryCount = countMatches(prose, BINARY_CONTRAST_RE) + countMatches(prose, SHORT_CONTRAST_RE);
  const negListCount = countMatches(prose, NEGATIVE_LISTING_RE);
  const distanceCount = countMatches(prose, NARRATOR_DISTANCE_RE);
  const extremeCount = countMatches(prose, LAZY_EXTREME_RE);
  const performativeCount = countMatches(prose, PERFORMATIVE_EMPHASIS_RE);
  const tellingCount = countMatches(prose, TELLING_NOT_SHOWING_RE);

  const trustPenalty =
    (binaryCount / effScale) * 2.4 +
    (negListCount / effScale) * 3.0 +
    (distanceCount / effScale) * 2.2 +
    Math.max(0, extremeCount / scale - 0.15) * 1.9 +
    (performativeCount / effScale) * 2.6 +
    (tellingCount / effScale) * 2.6;
  const trust = clampDim(9.5 - trustPenalty - (wordCount < 40 ? 1.5 : 0));

  // 4. Authenticity (business jargon, false agency, passive voice)
  const jargonCount = countMatches(prose, BUSINESS_JARGON_RE);
  const falseAgencyCount = countMatches(prose, FALSE_AGENCY_RE);
  const passiveCount = countMatches(prose, PASSIVE_VOICE_RE);
  const passivePer100 = passiveCount / scale;
  const authPenalty =
    (jargonCount / effScale) * 1.9 +
    (falseAgencyCount / effScale) * 2.8 +
    Math.max(0, passivePer100 - 0.35) * 1.45;
  const authenticity = clampDim(9.5 - authPenalty - (wordCount < 40 ? 1.5 : 0));

  // 5. Density (banned adverbs, general -ly adverbs, filler phrases)
  const bannedAdverbCount = countMatches(prose, BANNED_ADVERBS_RE);
  const fillerCount = countMatches(prose, FILLER_PHRASES_RE);
  const generalLyCount = (prose.match(LY_WORD_RE) || []).filter(
    (w) => !NON_ADVERB_LY.has(w.toLowerCase())
  ).length;
  const effectiveLyCount = Math.max(0, generalLyCount - bannedAdverbCount * 0.4);
  const densityPenalty =
    (bannedAdverbCount / effScale) * 1.65 +
    Math.max(0, effectiveLyCount / scale - 0.6) * 1.15 +
    (fillerCount / effScale) * 2.4;
  const density = clampDim(9.5 - densityPenalty - (wordCount < 40 ? 1.8 : 0));

  const dimensions = { directness, rhythm, trust, authenticity, density };
  const total50 = directness + rhythm + trust + authenticity + density;
  const rating = Math.max(1, Math.min(10, Math.round(total50 / 5)));

  const flags = [];
  if (throatCount + crutchCount + metaCount + setupCount + vagueCount > 0) {
    flags.push(`Throat-clearing / meta phrases (${throatCount + crutchCount + metaCount + setupCount + vagueCount})`);
  }
  if (emDashCount > 0) flags.push(`Em-dashes (${emDashCount})`);
  if (binaryCount + negListCount > 0) flags.push(`Binary contrasts / negative listings (${binaryCount + negListCount})`);
  if (jargonCount > 0) flags.push(`Business jargon (${jargonCount})`);
  if (bannedAdverbCount > 0 || generalLyCount > 4) {
    flags.push(`Adverbs (${bannedAdverbCount} banned, ${generalLyCount} -ly)`);
  }
  if (fillerCount > 0) flags.push(`Filler openers (${fillerCount})`);
  if (whStarters > 1) flags.push(`Wh- sentence starters (${whStarters})`);
  if (passivePer100 > 1.2) flags.push(`Passive voice density (${passiveCount} matches)`);
  if (extremeCount > 2) flags.push(`Sweeping absolutes every/always/never (${extremeCount})`);

  return {
    rating,
    total50,
    needsRevision: total50 < 35,
    dimensions,
    flags: flags.slice(0, 6),
    wordCount,
    sentenceCount,
    source: "stop-slop-rubric",
  };
}

/**
 * Rates an article using Cloudflare Workers AI (`env.AI`) guided by the stop-slop rubric,
 * falling back cleanly to the deterministic rubric scorer when AI is unavailable or returns invalid JSON.
 */
export async function rateArticleWithAI(ai, markdownContent, title = "") {
  const baseline = analyzeStopSlop(markdownContent);
  if (!ai || typeof ai.run !== "function") {
    return baseline;
  }

  const proseSnippet = extractProse(markdownContent).slice(0, 5500);
  if (!proseSnippet) {
    return baseline;
  }

  const systemPrompt = [
    "You are an editorial critic applying Hardik Pandya's Stop-Slop rubric (https://github.com/hardikpandya/stop-slop).",
    "Score prose 1-10 on five dimensions:",
    "1. directness: Direct statements vs throat-clearing ('Here is why', 'It turns out'), meta-commentary, or vague declaratives.",
    "2. rhythm: Varied sentence length and endings vs metronomic cadence, em-dashes, Wh- openers, or dramatic fragments.",
    "3. trust: Respects reader intelligence vs binary contrasts ('Not X, it's Y'), sweeping absolutes, and hand-holding.",
    "4. authenticity: Human active voice vs business jargon ('navigate', 'unpack', 'landscape', 'delve'), false agency, passive voice.",
    "5. density: Tight cuttable-free prose vs adverbs (-ly, really/just/literally/actually) and filler phrases.",
    'Respond ONLY with compact JSON: {"directness":int,"rhythm":int,"trust":int,"authenticity":int,"density":int,"flags":["short issue"]}.',
  ].join("\n");

  const userPrompt = [
    `Title: ${title || "Untitled"}`,
    `Deterministic heuristic signals: ${baseline.flags.join("; ") || "none"} (${baseline.wordCount} words)`,
    "Article prose:",
    proseSnippet,
  ].join("\n\n");

  try {
    const res = await ai.run(STOP_SLOP_AI_MODEL, {
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      max_tokens: 300,
      temperature: 0.1,
    });
    const rawText =
      typeof res === "string"
        ? res
        : res?.response || res?.choices?.[0]?.message?.content || "";
    const jsonMatch = String(rawText).match(/\{[\s\S]*\}/);
    if (!jsonMatch) return baseline;
    const parsed = JSON.parse(jsonMatch[0]);
    const directness = clampDim(Number(parsed.directness));
    const rhythm = clampDim(Number(parsed.rhythm));
    const trust = clampDim(Number(parsed.trust));
    const authenticity = clampDim(Number(parsed.authenticity));
    const density = clampDim(Number(parsed.density));
    if ([directness, rhythm, trust, authenticity, density].some((v) => !Number.isFinite(v))) {
      return baseline;
    }
    const total50 = directness + rhythm + trust + authenticity + density;
    const rating = Math.max(1, Math.min(10, Math.round(total50 / 5)));
    const aiFlags = Array.isArray(parsed.flags)
      ? parsed.flags.map((f) => String(f || "").trim()).filter(Boolean).slice(0, 6)
      : baseline.flags;
    return {
      rating,
      total50,
      needsRevision: total50 < 35,
      dimensions: { directness, rhythm, trust, authenticity, density },
      flags: aiFlags.length ? aiFlags : baseline.flags,
      wordCount: baseline.wordCount,
      sentenceCount: baseline.sentenceCount,
      source: STOP_SLOP_AI_MODEL,
    };
  } catch {
    return baseline;
  }
}
