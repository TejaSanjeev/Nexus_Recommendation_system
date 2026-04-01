import { ChatGoogleGenerativeAI } from "@langchain/google-genai";

const modelName = process.env.GEMINI_MODEL || "gemini-1.5-flash";

// Single shared model instance used across all chains and agents.
export const llm = new ChatGoogleGenerativeAI({
  model: modelName,
  apiKey: process.env.GEMINI_API_KEY,
  temperature: 0.7,
  maxOutputTokens: 1024,
  maxRetries: 0
});

// Lower temperature model for structured JSON output.
export const structuredLlm = new ChatGoogleGenerativeAI({
  model: modelName,
  apiKey: process.env.GEMINI_API_KEY,
  temperature: 0.1,
  maxOutputTokens: 2048,
  maxRetries: 0
});
