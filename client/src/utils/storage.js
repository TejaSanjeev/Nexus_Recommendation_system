const KEY = 'nexus_profile';

export const getProfile = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || null;
  } catch {
    return null;
  }
};

export const saveProfile = (profile) => {
  localStorage.setItem(KEY, JSON.stringify(profile));
};

export const updateProfile = (patch) => {
  const current = getProfile() || {};
  const next = typeof patch === 'function' ? patch(current) : { ...current, ...patch };
  saveProfile(next);
  return next;
};

export const isOnboarded = () => {
  const p = getProfile();
  return !!(p && p.onboarded);
};

export const addLike = (item) => {
  const p = getProfile() || { history: [] };
  const history = [{ ...item, action: 'like', ts: Date.now() }, ...(p.history || [])].slice(0, 100);
  saveProfile({ ...p, history });
};

export const addSave = (item) => {
  const p = getProfile() || { saved: [] };
  const saved = [item, ...(p.saved || []).filter((s) => s.id !== item.id)].slice(0, 50);
  saveProfile({ ...p, saved });
};

export const getTags = () => getProfile()?.tags || [];
export const getMood = () => getProfile()?.mood || 'curious';
export const getDomains = () =>
  getProfile()?.domains || ['music', 'podcast', 'video', 'movie', 'news'];

export const resetProfile = () => localStorage.removeItem(KEY);
