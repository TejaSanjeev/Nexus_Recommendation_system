import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ContentCard from '../components/ContentCard';
import DomainTabs from '../components/DomainTabs';
import MoodSelector from '../components/MoodSelector';
import Navbar from '../components/Navbar';
import { getFeed, searchContent, updateDNA } from '../utils/api';
import {
  addLike,
  addSave,
  getDomains,
  getMood,
  getProfile,
  getTags,
  isOnboarded,
  updateProfile
} from '../utils/storage';

function SkeletonGrid() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {Array.from({ length: 8 }).map((_, idx) => (
        <div key={idx} className="bg-gray-200 rounded-xl h-64 w-full skeleton" />
      ))}
    </div>
  );
}

export default function FeedPage() {
  const navigate = useNavigate();
  const likedBufferRef = useRef([]);

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mood, setMood] = useState(getMood());
  const [activeDomain, setActiveDomain] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [userTags, setUserTags] = useState(getTags());
  const [domains] = useState(getDomains());

  const loadFeed = async ({ nextMood = mood, nextTags = userTags, query = '' } = {}) => {
    setLoading(true);
    try {
      const payload = query.trim()
        ? await searchContent(query.trim(), domains)
        : await getFeed(nextTags, nextMood, domains);
      setItems(Array.isArray(payload.items) ? payload.items : []);
    } catch (err) {
      console.error('loadFeed error:', err.message);
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isOnboarded()) {
      navigate('/onboarding', { replace: true });
      return;
    }

    const profile = getProfile();
    const profileTags = profile?.tags || [];
    const profileMood = profile?.mood || 'curious';

    setUserTags(profileTags);
    setMood(profileMood);

    loadFeed({ nextMood: profileMood, nextTags: profileTags });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return items
      .filter((item) => (activeDomain === 'all' ? true : item.type === activeDomain))
      .filter((item) => {
        if (!q) return true;
        return `${item.title || ''} ${item.description || ''}`.toLowerCase().includes(q);
      });
  }, [activeDomain, items, searchQuery]);

  const handleLike = async (item) => {
    addLike(item);
    setItems((prev) => prev.filter((i) => i.id !== item.id));

    likedBufferRef.current = [...likedBufferRef.current, item.title].slice(-3);
    if (likedBufferRef.current.length < 3) return;

    const likedTitles = [...likedBufferRef.current];
    likedBufferRef.current = [];

    try {
      const data = await updateDNA(likedTitles);
      const nextTags = Array.isArray(data.tags) && data.tags.length ? data.tags : userTags;

      setUserTags(nextTags);
      updateProfile((current) => ({ ...current, tags: nextTags }));
    } catch (err) {
      console.error('updateDNA error:', err.message);
    }
  };

  const handleSkip = (item) => {
    setItems((prev) => prev.filter((i) => i.id !== item.id));
  };

  const handleSave = (item) => {
    addSave(item);
  };

  const handleMoodChange = async (newMood) => {
    setMood(newMood);
    updateProfile((current) => ({ ...current, mood: newMood }));
    await loadFeed({ nextMood: newMood });
  };

  const handleSearchSubmit = async (e) => {
    e.preventDefault();
    await loadFeed({ query: searchQuery });
  };

  const handleReasonUpdate = (id, reason) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, reason } : item)));
  };

  return (
    <div className="min-h-screen">
      <Navbar />

      <div className="pt-16">
        <MoodSelector current={mood} onChange={handleMoodChange} />
        <DomainTabs active={activeDomain} onChange={setActiveDomain} />

        <section className="max-w-6xl mx-auto px-4 pt-4">
          <form onSubmit={handleSearchSubmit} className="flex gap-2 mb-4">
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search your feed..."
              className="flex-1 rounded-xl border border-gray-200 bg-white px-3 py-2 outline-none focus:ring-2 focus:ring-purple-300"
            />
            <button
              type="submit"
              className="rounded-xl px-4 py-2 text-white bg-gradient-to-r from-purple-600 to-sky-500"
            >
              Search
            </button>
          </form>
        </section>

        <main className="max-w-6xl mx-auto px-4 py-4">
          {loading ? (
            <SkeletonGrid />
          ) : (
            <>
              {filteredItems.length === 0 ? (
                <div className="rounded-xl border border-dashed border-gray-300 bg-white/70 p-8 text-center text-gray-500">
                  No items found. Try changing mood or search terms.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredItems.map((item) => (
                    <ContentCard
                      key={item.id}
                      item={item}
                      onLike={handleLike}
                      onSkip={handleSkip}
                      onSave={handleSave}
                      onReasonUpdate={handleReasonUpdate}
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
