import type {
  AIDecision,
  CachedDecision,
  ExtensionState,
} from "../types/extension";
import { getExtensionState, updateExtensionState } from "./storage";

export const DECISION_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
export const AI_REQUEST_TIMEOUT_MS = 12000;
const GEMINI_ENDPOINT =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent";

export interface ContextJudgeInput {
  url: string;
  title: string;
  interests: string[];
  fieldOfStudy: string;
  apiKey: string;
}

export interface ContextJudgeOutcome {
  decision: AIDecision;
  reason: string;
  source:
    | "NO_API_KEY"
    | "CACHE"
    | "CLOUD_AI"
    | "API_ERROR_ALLOW"
    | "RULE_ALLOW";
}

const SYSTEM_PROMPT = `You are a practical academic focus judge for a student study extension.
You receive:
- fieldOfStudy (for example, Computer Science or CS)
- interests (for example, JavaScript, React)
- url
- title

Core Rules:
1. NEVER block Google search or Google home pages. Students use Google to reach every resource.
2. Treat YouTube home/search as allowed for finding study videos; judge specific watch/shorts URLs/titles against fieldOfStudy and interests.
3. For software/CS/web students, ALLOW UI/design/dev inspiration and tools such as Dribbble, Figma, CodePen, Canva, MDN, documentation, tutorials, and coding/design study resources unless clearly off-topic entertainment.
4. For generic platforms like TikTok or Reddit, inspect the URL path and title carefully:
   - ALLOW clearly study-related, educational, or topic-relevant posts/videos.
   - BLOCK music, entertainment, memes, movies, celebrity gossip, or off-topic leisure.
5. Respond ONLY with a single valid JSON object:
{"decision":"ALLOW","reason":"Short reason in under 15 words."}
or
{"decision":"BLOCK","reason":"Short reason in under 15 words."}`;

function normalizeFieldForPrompt(fieldOfStudy: string): string {
  const trimmed = fieldOfStudy.trim();
  if (!trimmed) return "General Studies";
  const upper = trimmed.toUpperCase();
  if (upper === "CS" || upper === "COMP SCI") {
    return `${trimmed} (Computer Science)`;
  }
  return trimmed;
}

function isAlwaysAllowedSearchOrHome(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
    if (
      host === "google.com" ||
      host.startsWith("google.") ||
      host === "duckduckgo.com" ||
      host === "bing.com"
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function buildCacheKey(
  url: string,
  title: string,
  interests: string[],
  fieldOfStudy: string = "",
): string {
  const normalizedInterests = [...interests]
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean)
    .sort()
    .join(",");
  const normalizedField = normalizeFieldForPrompt(fieldOfStudy).toLowerCase();

  return `${url.trim()}||${title.trim().toLowerCase()}||${normalizedField}||${normalizedInterests}`;
}

export function getCachedDecision(
  cache: Record<string, CachedDecision>,
  cacheKey: string,
  nowMs: number = Date.now(),
): CachedDecision | null {
  const entry = cache[cacheKey];
  if (!entry) {
    return null;
  }

  if (nowMs - entry.cachedAt > DECISION_CACHE_TTL_MS) {
    return null;
  }

  if (entry.decision !== "ALLOW" && entry.decision !== "BLOCK") {
    return null;
  }

  return entry;
}

export function pruneExpiredCache(
  cache: Record<string, CachedDecision>,
  nowMs: number = Date.now(),
): Record<string, CachedDecision> {
  const nextCache: Record<string, CachedDecision> = {};
  for (const [key, entry] of Object.entries(cache)) {
    if (
      entry &&
      typeof entry.cachedAt === "number" &&
      nowMs - entry.cachedAt <= DECISION_CACHE_TTL_MS &&
      (entry.decision === "ALLOW" || entry.decision === "BLOCK")
    ) {
      nextCache[key] = entry;
    }
  }
  return nextCache;
}

function parseAiJsonResponse(
  rawText: string,
): { decision: AIDecision; reason: string } | null {
  const cleaned = rawText
    .replace(/```json\s*/gi, "")
    .replace(/```\s*/g, "")
    .trim();

  const jsonMatch = /\{[\s\S]*\}/.exec(cleaned);
  if (!jsonMatch) {
    console.warn("[AI Study Guard] AI returned non-JSON text:", rawText);
    return null;
  }

  try {
    const parsed = JSON.parse(jsonMatch[0]) as {
      decision?: unknown;
      reason?: unknown;
    };

    if (parsed.decision !== "ALLOW" && parsed.decision !== "BLOCK") {
      console.warn("[AI Study Guard] Invalid decision field from AI:", parsed);
      return null;
    }

    const reason =
      typeof parsed.reason === "string" && parsed.reason.trim().length > 0
        ? parsed.reason.trim()
        : parsed.decision === "ALLOW"
          ? "Matches your active study context."
          : "Off-topic content during your focus session.";

    return {
      decision: parsed.decision,
      reason,
    };
  } catch (err) {
    console.warn("[AI Study Guard] Failed to parse AI JSON:", err);
    return null;
  }
}

async function callCloudAiJudge(
  input: ContextJudgeInput,
): Promise<{ decision: AIDecision; reason: string } | null> {
  const apiKey = input.apiKey.trim();
  if (!apiKey) {
    return null;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => {
    controller.abort();
  }, AI_REQUEST_TIMEOUT_MS);

  const userPayload = {
    fieldOfStudy: normalizeFieldForPrompt(input.fieldOfStudy),
    interests: input.interests,
    url: input.url,
    title: input.title,
  };

  try {
    const response = await fetch(GEMINI_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      signal: controller.signal,
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: SYSTEM_PROMPT }],
        },
        contents: [
          {
            role: "user",
            parts: [{ text: JSON.stringify(userPayload) }],
          },
        ],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 120,
          responseMimeType: "application/json",
        },
      }),
    });

    if (!response.ok) {
      const errBody = await response.text();
      console.warn(
        `[AI Study Guard] Gemini API HTTP ${response.status}:`,
        errBody.slice(0, 240),
      );
      return null;
    }

    const data = (await response.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{ text?: string }>;
        };
      }>;
    };

    const modelText = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    const parsed = parseAiJsonResponse(modelText);
    if (parsed) {
      console.log("[AI Study Guard] AI decision:", parsed, "for", input.title);
    }
    return parsed;
  } catch (err) {
    console.warn("[AI Study Guard] AI request failed or timed out:", err);
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function judgePageContext(
  input: ContextJudgeInput,
  nowMs: number = Date.now(),
): Promise<{ outcome: ContextJudgeOutcome; state: ExtensionState }> {
  const state = await getExtensionState();

  if (isAlwaysAllowedSearchOrHome(input.url)) {
    return {
      outcome: {
        decision: "ALLOW",
        reason: "Search and home pages stay open for study navigation.",
        source: "RULE_ALLOW",
      },
      state,
    };
  }

  const trimmedKey = input.apiKey.trim();
  if (!trimmedKey) {
    return {
      outcome: {
        decision: "ALLOW",
        reason:
          "No AI API key configured; using manual blocker and YouTube controls only.",
        source: "NO_API_KEY",
      },
      state,
    };
  }

  const cacheKey = buildCacheKey(
    input.url,
    input.title,
    input.interests,
    input.fieldOfStudy,
  );
  const cached = getCachedDecision(
    state.aiConfig.decisionCache,
    cacheKey,
    nowMs,
  );
  if (cached) {
    return {
      outcome: {
        decision: cached.decision,
        reason: cached.reason,
        source: "CACHE",
      },
      state,
    };
  }

  const aiResult = await callCloudAiJudge({ ...input, apiKey: trimmedKey });
  if (aiResult) {
    const nextState = await updateExtensionState((current) => {
      const pruned = pruneExpiredCache(current.aiConfig.decisionCache, nowMs);
      pruned[cacheKey] = {
        decision: aiResult.decision,
        reason: aiResult.reason,
        cachedAt: nowMs,
      };
      return {
        ...current,
        aiConfig: {
          ...current.aiConfig,
          decisionCache: pruned,
        },
      };
    });

    return {
      outcome: {
        decision: aiResult.decision,
        reason: aiResult.reason,
        source: "CLOUD_AI",
      },
      state: nextState,
    };
  }

  return {
    outcome: {
      decision: "ALLOW",
      reason:
        "AI request timed out or failed; allowing page to prevent false blocks.",
      source: "API_ERROR_ALLOW",
    },
    state,
  };
}
