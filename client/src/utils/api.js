const BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

async function safeJson(response) {
  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `Request failed with status ${response.status}`);
  }
  return response.json();
}

export const getFeed = (userTags, mood, domains) =>
  fetch(`${BASE}/api/recommend/feed`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userTags, mood, domains })
  }).then(safeJson);

export const explainItem = (userTags, title, type) =>
  fetch(`${BASE}/api/recommend/explain`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userTags, title, type })
  }).then(safeJson);

export const updateDNA = (likedTitles) =>
  fetch(`${BASE}/api/recommend/update-dna`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ likedTitles })
  }).then(safeJson);

export const searchContent = (q, domains) =>
  fetch(
    `${BASE}/api/content/search?q=${encodeURIComponent(q)}&domains=${(domains || []).join(',')}`
  ).then(safeJson);
