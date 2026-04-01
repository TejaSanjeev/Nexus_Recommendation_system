import { ChatPromptTemplate } from "@langchain/core/prompts";
import { StringOutputParser } from "@langchain/core/output_parsers";
import { RunnableSequence } from "@langchain/core/runnables";
import { llm } from "./llmSetup.js";

const explanationPrompt = ChatPromptTemplate.fromMessages([
  [
    "system",
    `You are a friendly recommendation assistant.
Write very short, specific, enthusiastic explanations.
Never exceed 15 words. No quotes. Just the sentence.`
  ],
  [
    "human",
    `The user loves: {userTags}
Explain in one sentence (max 15 words) why they would enjoy
"{title}" which is a {contentType}.`
  ]
]);

export const explanationChain = RunnableSequence.from([
  explanationPrompt,
  llm,
  new StringOutputParser()
]);

export async function explainRecommendation(userTags, title, contentType) {
  try {
    const explanation = await explanationChain.invoke({
      userTags: userTags.slice(0, 3).join(", ") || "great content",
      title,
      contentType
    });

    return String(explanation || "").trim();
  } catch (err) {
    console.error("Explanation chain error:", err.message);
    return `Matches your interest in ${userTags[0] || "this topic"}.`;
  }
}
