import { ChatPromptTemplate } from "@langchain/core/prompts";
import { JsonOutputParser } from "@langchain/core/output_parsers";
import { RunnablePassthrough, RunnableSequence } from "@langchain/core/runnables";
import { structuredLlm } from "./llmSetup.js";

const rankingPrompt = ChatPromptTemplate.fromMessages([
  [
    "system",
    `You are a recommendation ranking engine.
Score content items based on relevance to user interests.
Always respond with a valid JSON array only. No markdown, no explanation.`
  ],
  [
    "human",
    `User interests: {userTags}

Score each of these {itemCount} items from 0-100 for relevance.
Mark exactly 2 items as serendipity (intriguing but slightly outside their usual taste).
Keep reasons under 10 words.

Return ONLY a JSON array:
[{{"id":"...","score":85,"serendipity":false,"reason":"Short reason here"}}]

Items to score:
{itemSummaries}`
  ]
]);

const outputParser = new JsonOutputParser();

export const rankingChain = RunnableSequence.from([
  RunnablePassthrough.assign({
    itemSummaries: (input) =>
      JSON.stringify(
        input.items.slice(0, 20).map((c) => ({
          id: c.id,
          type: c.type,
          title: c.title,
          desc: (c.description || "").slice(0, 80)
        }))
      ),
    itemCount: (input) => Math.min(input.items.length, 20),
    userTags: (input) => input.userTags.join(", ")
  }),
  rankingPrompt,
  structuredLlm,
  outputParser
]);

function fallbackRank(userTags, items) {
  const tags = (userTags || []).map((t) => String(t).toLowerCase());
  return [...items].sort((a, b) => {
    const score = (item) => {
      const text = `${item.title || ""} ${item.description || ""}`.toLowerCase();
      return tags.filter((tag) => text.includes(tag)).length;
    };
    return score(b) - score(a);
  });
}

export async function rankItems(userTags, items) {
  if (!userTags.length || !items.length) return items;

  try {
    const scores = await rankingChain.invoke({ userTags, items });
    if (!Array.isArray(scores)) return fallbackRank(userTags, items);

    const scoreMap = {};
    scores.forEach((s) => {
      if (s && s.id) scoreMap[s.id] = s;
    });

    const scored = items.map((item) => ({
      ...item,
      score: Number(scoreMap[item.id]?.score ?? 50),
      serendipity: Boolean(scoreMap[item.id]?.serendipity ?? false),
      reason: scoreMap[item.id]?.reason ?? ""
    }));

    const regular = scored
      .filter((i) => !i.serendipity)
      .sort((a, b) => (b.score || 0) - (a.score || 0));
    const special = scored.filter((i) => i.serendipity);

    const result = [...regular, ...items.slice(20)];
    if (special[0]) result.splice(Math.min(7, result.length), 0, special[0]);
    if (special[1]) result.splice(Math.min(15, result.length), 0, special[1]);

    return result;
  } catch (err) {
    console.error("Ranking chain error:", err.message);
    return fallbackRank(userTags, items);
  }
}
