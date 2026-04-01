import express from "express";
import { runRecommendAgent } from "../services/recommendAgent.js";
import { rankItems } from "../services/rankingChain.js";
import { explainRecommendation } from "../services/explanationChain.js";
import { extractDNA } from "../services/dnaChain.js";

const router = express.Router();

router.post("/feed", async (req, res) => {
  const {
    userTags = [],
    mood = "curious",
    domains = ["video", "music", "podcast", "movie", "news"]
  } = req.body || {};

  console.log("Feed request", { userTags, mood, domains });

  try {
    const rawItems = await runRecommendAgent(userTags, mood, domains);

    const ranked = userTags.length > 0
      ? await rankItems(userTags, rawItems)
      : [...rawItems].sort(() => Math.random() - 0.5);

    res.json({ items: ranked.slice(0, 40) });
  } catch (err) {
    console.error("Feed route error:", err.message);
    res.status(200).json({ items: [], error: err.message || "Unable to generate feed" });
  }
});

router.post("/explain", async (req, res) => {
  const { userTags = [], title = "", type = "content" } = req.body || {};

  try {
    const explanation = await explainRecommendation(userTags, title, type);
    res.json({ explanation });
  } catch (err) {
    console.error("Explain route error:", err.message);
    res.status(200).json({ explanation: "You might enjoy this!" });
  }
});

router.post("/update-dna", async (req, res) => {
  const { likedItems = [], likedTitles = [] } = req.body || {};

  const items = likedItems.length > 0
    ? likedItems
    : likedTitles.map((title) => ({ title, type: "content", description: "" }));

  try {
    const tags = await extractDNA(items);
    res.json({ tags });
  } catch (err) {
    console.error("DNA route error:", err.message);
    res.status(200).json({ tags: [] });
  }
});

export default router;
