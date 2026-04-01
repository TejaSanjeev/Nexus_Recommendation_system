import express from "express";
import {
  fetchMusic,
  fetchPodcasts,
  fetchVideos,
  fetchMovies,
  fetchNews
} from "../services/contentTools.js";

const router = express.Router();

router.get("/search", async (req, res) => {
  try {
    const q = req.query.q || "trending";
    const domains = req.query.domains
      ? String(req.query.domains)
          .split(",")
          .map((d) => d.trim())
          .filter(Boolean)
      : ["music", "podcast", "video", "movie", "news"];

    const fetchers = {
      music: () => fetchMusic(q),
      podcast: () => fetchPodcasts(q),
      video: () => fetchVideos(q),
      movie: () => fetchMovies(q),
      news: () => fetchNews(q)
    };

    const results = await Promise.allSettled(
      domains.filter((d) => fetchers[d]).map((d) => fetchers[d]())
    );

    const items = results
      .filter((r) => r.status === 'fulfilled')
      .flatMap((r) => r.value || []);

    res.json({ items, total: items.length });
  } catch (err) {
    console.error("content/search error:", err.message);
    res.status(200).json({ items: [], total: 0, error: "Unable to fetch content." });
  }
});

export default router;
