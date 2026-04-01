import { ChatPromptTemplate } from "@langchain/core/prompts";
import { JsonOutputParser } from "@langchain/core/output_parsers";
import { RunnableSequence } from "@langchain/core/runnables";
import { structuredLlm } from "./llmSetup.js";

const dnaPrompt = ChatPromptTemplate.fromMessages([
  [
    "system",
    `You are a taste analysis engine for a content recommendation system.
Analyze the content a user has liked and extract their core interests.
Always respond with a valid JSON array only. No explanation, no markdown.`
  ],
  [
    "human",
    `The user liked these items:
{likedContent}

Extract exactly 8 short interest tags that best describe this person's taste.
Focus on themes, not content types (e.g. "space exploration" not "documentary").
Return ONLY a JSON array:
["tag1", "tag2", "tag3", "tag4", "tag5", "tag6", "tag7", "tag8"]`
  ]
]);

const outputParser = new JsonOutputParser();

export const dnaChain = RunnableSequence.from([
  dnaPrompt,
  structuredLlm,
  outputParser
]);

export async function extractDNA(likedItems) {
  if (!likedItems.length) return [];

  const likedContent = likedItems
    .map((i) => `- [${i.type || "content"}] ${i.title || "Untitled"}: ${i.description || ""}`)
    .join("\n");

  try {
    const tags = await dnaChain.invoke({ likedContent });
    return Array.isArray(tags)
      ? tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 8)
      : [];
  } catch (err) {
    console.error("DNA chain error:", err.message);
    return likedItems
      .map((i) => String(i.title || "").split(" ")[0].toLowerCase())
      .filter(Boolean)
      .slice(0, 8);
  }
}
