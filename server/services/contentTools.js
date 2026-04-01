import { tool } from "@langchain/core/tools";
import { z } from "zod";
import fetch from "node-fetch";

function hasRealKey(value) {
  if (!value) return false;
  const key = String(value).trim().toLowerCase();
  if (!key) return false;
  if (key.startsWith("paste_")) return false;
  if (key === "your_api_key_here") return false;
  if (key === "your_glassfm_key_here") return false;
  return true;
}

function normalize(item) {
  return {
    id: String(item.id || Math.random()),
    type: item.type,
    title: item.title || "Untitled",
    description: (item.description || "").slice(0, 200),
    thumbnail:
      item.thumbnail ||
      `https://placehold.co/400x225/1a1a2e/ffffff?text=${encodeURIComponent(item.type || "content")}`,
    url: item.url || "#",
    source: item.source || item.type,
    tags: [],
    serendipity: false,
    reason: ""
  };
}

async function safeJson(url, source) {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`${source} request failed with status ${res.status}`);
  }
  return res.json();
}

function topicFromQuery(query, fallback) {
  const token = String(query || "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .find(Boolean);
  return token || fallback;
}

function titleCase(value) {
  return String(value || "")
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function getMockMovies(query) {
  const t = titleCase(topicFromQuery(query, "Future"));
  return [
    normalize({
      id: `mock-m1-${t}`,
      type: "movie",
      title: `${t} Horizon`,
      description: `A mind-bending thriller inspired by ${t.toLowerCase()}`,
      thumbnail: "https://placehold.co/400x225/1a1a2e/ffffff?text=Movie",
      url: "https://www.themoviedb.org/movie/27205",
      source: "Mock"
    }),
    normalize({
      id: `mock-m2-${t}`,
      type: "movie",
      title: `The ${t} Protocol`,
      description: "Space exploration epic",
      thumbnail: "https://placehold.co/400x225/1a1a2e/ffffff?text=Movie",
      url: "https://www.themoviedb.org/movie/157336",
      source: "Mock"
    })
  ];
}

function getMockNews(query) {
  const t = titleCase(topicFromQuery(query, "Innovation"));
  return [
    normalize({
      id: `mock-n1-${t}`,
      type: "news",
      title: `${t} trends shaping 2026`,
      description: `Latest breakthroughs in ${t.toLowerCase()}`,
      thumbnail: "https://placehold.co/400x225/0f172a/ffffff?text=News",
      url: "https://news.ycombinator.com",
      source: "Mock"
    })
  ];
}

function normalizeGlassMusicResults(payload) {
  const raw = payload?.items || payload?.results || payload?.tracks || payload?.data || [];
  if (!Array.isArray(raw)) return [];

  return raw.map((track) => {
    const title =
      track?.title ||
      track?.name ||
      track?.track?.title ||
      track?.track?.name ||
      "Untitled";

    const artist =
      track?.artist?.name ||
      track?.artist_name ||
      track?.artist ||
      track?.track?.artist?.name ||
      track?.track?.artist ||
      "Unknown";

    const album =
      track?.album?.name ||
      track?.album_name ||
      track?.album ||
      track?.track?.album?.name ||
      "";

    const thumbnail =
      track?.thumbnail ||
      track?.image ||
      track?.cover ||
      track?.coverArt ||
      track?.album?.image ||
      track?.track?.album?.image ||
      null;

    const url =
      track?.url ||
      track?.link ||
      track?.external_url ||
      track?.external_urls?.spotify ||
      "#";

    const id =
      track?.id ||
      track?.trackId ||
      track?.track_id ||
      track?.track?.id ||
      Math.random();

    return normalize({
      id: `music-${id}`,
      type: "music",
      title,
      description: `By ${artist}${album ? ` · ${album}` : ""}`,
      thumbnail,
      url,
      source: "Glass.fm"
    });
  });
}

async function searchMusicWithGlass(query) {
  if (!hasRealKey(process.env.GLASSFM_KEY)) {
    return [];
  }

  const q = encodeURIComponent(query);
  const candidates = [
    `https://api.glass.fm/v1/search?query=${q}&type=track&limit=10`,
    `https://api.glass.fm/v1/tracks/search?q=${q}&limit=10`,
    `https://api.glass.fm/v1/music/search?q=${q}&limit=10`
  ];

  for (const url of candidates) {
    try {
      const res = await fetch(url, {
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${process.env.GLASSFM_KEY}`,
          "x-api-key": process.env.GLASSFM_KEY
        }
      });

      if (!res.ok) {
        continue;
      }

      const data = await res.json();
      const mapped = normalizeGlassMusicResults(data).filter((item) => item.title && item.title !== "Untitled");
      if (mapped.length) {
        return mapped;
      }
    } catch (err) {
      console.error("searchMusicWithGlass error:", err.message);
    }
  }

  return [];
}

async function searchMusicFromItunes(query) {
  try {
    const data = await safeJson(
      `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&entity=song&limit=10`,
      "iTunes Music"
    );

    return (data.results || []).map((t) =>
      normalize({
        id: `music-it-${t.trackId || t.collectionId || Math.random()}`,
        type: "music",
        title: t.trackName || t.collectionName,
        description: `By ${t.artistName || "Unknown"} · ${t.collectionName || "Single"}`,
        thumbnail: t.artworkUrl100,
        url: t.trackViewUrl || t.collectionViewUrl,
        source: "iTunes Music"
      })
    );
  } catch (err) {
    console.error("searchMusicFromItunes error:", err.message);
    return [];
  }
}

async function searchMusic(query) {
  const glassResults = await searchMusicWithGlass(query);
  if (glassResults.length) {
    return glassResults;
  }

  return searchMusicFromItunes(query);
}

async function searchPodcasts(query) {
  try {
    const data = await safeJson(
      `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=podcast&limit=10`,
      "iTunes"
    );

    return (data.results || []).map((p) =>
      normalize({
        id: `pod-${p.trackId || p.collectionId || Math.random()}`,
        type: "podcast",
        title: p.trackName || p.collectionName,
        description: p.artistName || "",
        thumbnail: p.artworkUrl600 || p.artworkUrl100,
        url: p.trackViewUrl || p.collectionViewUrl,
        source: "iTunes"
      })
    );
  } catch (err) {
    console.error("searchPodcasts error:", err.message);
    return [];
  }
}

async function searchVideos(query) {
  if (!hasRealKey(process.env.YOUTUBE_KEY)) {
    return [];
  }

  try {
    const data = await safeJson(
      `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(query)}&type=video&maxResults=10&key=${process.env.YOUTUBE_KEY}`,
      "YouTube"
    );

    return (data.items || []).map((v) =>
      normalize({
        id: `video-${v.id?.videoId || Math.random()}`,
        type: "video",
        title: v.snippet?.title,
        description: v.snippet?.description,
        thumbnail: v.snippet?.thumbnails?.high?.url || v.snippet?.thumbnails?.default?.url,
        url: v.id?.videoId ? `https://www.youtube.com/watch?v=${v.id.videoId}` : "#",
        source: v.snippet?.channelTitle || "YouTube"
      })
    );
  } catch (err) {
    console.error("searchVideos error:", err.message);
    return [];
  }
}

async function searchMovies(query) {
  if (!hasRealKey(process.env.TMDB_KEY)) {
    return getMockMovies(query);
  }

  try {
    const data = await safeJson(
      `https://api.themoviedb.org/3/search/movie?api_key=${process.env.TMDB_KEY}&query=${encodeURIComponent(query)}`,
      "TMDB"
    );

    const results = (data.results || []).slice(0, 10).map((m) =>
      normalize({
        id: `movie-${m.id}`,
        type: "movie",
        title: m.title,
        description: m.overview,
        thumbnail: m.poster_path ? `https://image.tmdb.org/t/p/w500${m.poster_path}` : null,
        url: `https://www.themoviedb.org/movie/${m.id}`,
        source: "TMDB"
      })
    );

    return results.length ? results : getMockMovies(query);
  } catch (err) {
    console.error("searchMovies error:", err.message);
    return getMockMovies(query);
  }
}

async function searchNews(query) {
  if (!hasRealKey(process.env.GNEWS_KEY)) {
    return getMockNews(query);
  }

  try {
    const data = await safeJson(
      `https://gnews.io/api/v4/search?q=${encodeURIComponent(query)}&token=${process.env.GNEWS_KEY}&lang=en&max=10`,
      "GNews"
    );

    const results = (data.articles || []).map((a, i) =>
      normalize({
        id: `news-${i}-${Date.now()}`,
        type: "news",
        title: a.title,
        description: a.description,
        thumbnail: a.image,
        url: a.url,
        source: a.source?.name || "News"
      })
    );

    return results.length ? results : getMockNews(query);
  } catch (err) {
    console.error("searchNews error:", err.message);
    return getMockNews(query);
  }
}

function toJson(items) {
  return JSON.stringify(Array.isArray(items) ? items : []);
}

export const musicTool = tool(
  async ({ query }) => toJson(await searchMusic(query)),
  {
    name: "search_music",
    description: "Search for music tracks on Glass.fm. Falls back to iTunes if unavailable.",
    schema: z.object({
      query: z.string().describe("Search query for music e.g. 'jazz relaxing'")
    })
  }
);

export const podcastTool = tool(
  async ({ query }) => toJson(await searchPodcasts(query)),
  {
    name: "search_podcasts",
    description: "Search for podcasts on iTunes. Use for podcast recommendations.",
    schema: z.object({
      query: z.string().describe("Search query for podcasts e.g. 'technology deep dive'")
    })
  }
);

export const videoTool = tool(
  async ({ query }) => toJson(await searchVideos(query)),
  {
    name: "search_videos",
    description: "Search for videos on YouTube. Use for video recommendations.",
    schema: z.object({
      query: z.string().describe("Search query for videos e.g. 'science documentary'")
    })
  }
);

export const movieTool = tool(
  async ({ query }) => toJson(await searchMovies(query)),
  {
    name: "search_movies",
    description: "Search for movies via TMDB. Use for movie recommendations.",
    schema: z.object({
      query: z.string().describe("Search query for movies e.g. 'action adventure sci-fi'")
    })
  }
);

export const newsTool = tool(
  async ({ query }) => toJson(await searchNews(query)),
  {
    name: "search_news",
    description: "Search for news articles via GNews. Use for news recommendations.",
    schema: z.object({
      query: z.string().describe("Search query for news e.g. 'technology startups 2024'")
    })
  }
);

export const allContentTools = [musicTool, podcastTool, videoTool, movieTool, newsTool];

export const domainToolMap = {
  music: musicTool,
  podcast: podcastTool,
  video: videoTool,
  movie: movieTool,
  news: newsTool
};

export async function fetchMusic(query) {
  return searchMusic(query);
}

export async function fetchPodcasts(query) {
  return searchPodcasts(query);
}

export async function fetchVideos(query) {
  return searchVideos(query);
}

export async function fetchMovies(query) {
  return searchMovies(query);
}

export async function fetchNews(query) {
  return searchNews(query);
}

export async function runDomainSearch(domain, query) {
  if (domain === "music") return searchMusic(query);
  if (domain === "podcast") return searchPodcasts(query);
  if (domain === "video") return searchVideos(query);
  if (domain === "movie") return searchMovies(query);
  if (domain === "news") return searchNews(query);
  return [];
}
