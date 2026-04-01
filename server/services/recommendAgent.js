import { AgentExecutor, createToolCallingAgent } from "langchain/agents";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { llm } from "./llmSetup.js";
import { allContentTools, domainToolMap, runDomainSearch } from "./contentTools.js";

const agentPrompt = ChatPromptTemplate.fromMessages([
  [
    "system",
    `You are Nexus, an intelligent content recommendation agent.
Your job is to find relevant content across multiple domains for a user.

User interests: {userTags}
Current mood: {mood}
Requested domains: {domains}

MOOD GUIDE:
- curious  -> search for 'discovery fascinating {{tag}}'
- relaxed  -> search for 'calm chill {{tag}}'
- focused  -> search for 'educational in-depth {{tag}}'
- energetic-> search for 'trending popular {{tag}}'

STRICT INSTRUCTIONS TO PREVENT RATE LIMITS:
1. Use ONLY the tools for domains listed in requestedDomains.
2. Make EXACTLY 1 search per domain. Do NOT call the same tool multiple times.
3. Combine the user's top interest and mood into a single, highly effective search query.
4. Return all collected results combined.`
  ],
  ["human", "Fetch personalized content for this user."],
  ["placeholder", "{agent_scratchpad}"]
]);

function moodTerms(mood) {
  const map = {
    curious: "discovery fascinating",
    relaxed: "calm chill",
    focused: "educational in-depth",
    energetic: "trending popular"
  };
  return map[mood] || "popular";
}

function buildDomainQuery(domain, userTags, mood) {
  const topInterests = (userTags || []).slice(0, 3).join(" ") || "popular";
  const domainHint = {
    video: "video",
    music: "songs",
    podcast: "podcast",
    movie: "movie",
    news: "news"
  };

  return `${topInterests} ${moodTerms(mood)} ${domainHint[domain] || ""}`.trim();
}

function collectItemsFromText(text) {
  const out = [];
  const matches = String(text || "").match(/\[[\s\S]*?\]/g) || [];

  for (const match of matches) {
    try {
      const parsed = JSON.parse(match);
      if (Array.isArray(parsed)) {
        parsed.forEach((item) => {
          if (item && item.id && item.title) {
            out.push(item);
          }
        });
      }
    } catch {
      // Ignore non-JSON chunks.
    }
  }

  return out;
}

function dedupeItems(items) {
  const seen = new Set();
  return (items || []).filter((item) => {
    const key = item?.id || `${item?.type || "other"}|${String(item?.title || "").toLowerCase()}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function resolveTools(domains) {
  const picked = domains.map((domain) => domainToolMap[domain]).filter(Boolean);
  return picked.length ? picked : allContentTools;
}

async function fallbackDirectFetch(userTags, mood, domains) {
  const tasks = (domains || []).map((domain) =>
    runDomainSearch(domain, buildDomainQuery(domain, userTags, mood))
  );

  const results = await Promise.allSettled(tasks);
  const items = results
    .filter((r) => r.status === "fulfilled")
    .flatMap((r) => r.value || []);

  return dedupeItems(items);
}

export async function runRecommendAgent(userTags, mood, domains) {
  const tags = Array.isArray(userTags) ? userTags : [];
  const targetDomains = Array.isArray(domains) && domains.length
    ? domains
    : ["video", "music", "podcast", "movie", "news"];

  console.log("Agent starting", { tags, mood, domains: targetDomains });

  const tools = resolveTools(targetDomains);

  try {
    const agent = await createToolCallingAgent({
      llm,
      tools,
      prompt: agentPrompt
    });

    const agentExecutor = new AgentExecutor({
      agent,
      tools,
      // Hard cap: at most one tool action per requested domain.
      maxIterations: Math.max(1, targetDomains.length),
      verbose: true,
      returnIntermediateSteps: true
    });

    const result = await agentExecutor.invoke({
      input: "Fetch personalized content for this user.",
      userTags: tags.length ? tags.join(", ") : "popular trending",
      mood,
      domains: targetDomains.join(", ")
    });

    const allItems = [];
    allItems.push(...collectItemsFromText(result.output));

    for (const step of result.intermediateSteps || []) {
      if (typeof step?.observation === "string") {
        allItems.push(...collectItemsFromText(step.observation));
      } else if (Array.isArray(step?.observation)) {
        step.observation.forEach((item) => allItems.push(item));
      }
    }

    const unique = dedupeItems(allItems);
    if (unique.length) {
      console.log(`Agent collected ${unique.length} unique items`);
      return unique;
    }

    console.log("Agent returned no parsed items; using direct fallback");
    return fallbackDirectFetch(tags, mood, targetDomains);
  } catch (err) {
    console.error("Agent error:", err.message);
    return fallbackDirectFetch(tags, mood, targetDomains);
  }
}
