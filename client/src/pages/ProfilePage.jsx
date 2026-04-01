import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { getProfile, resetProfile } from '../utils/storage';

const domainMeta = {
  music: { label: 'Music', icon: '\u{1F3B5}' },
  podcast: { label: 'Podcasts', icon: '\u{1F399}\u{FE0F}' },
  video: { label: 'Videos', icon: '\u{1F3AC}' },
  movie: { label: 'Movies', icon: '\u{1F3AD}' },
  news: { label: 'News', icon: '\u{1F4F0}' },
  arts: { label: 'Arts', icon: '\u{1F3A8}' }
};

function openLink(url) {
  if (!url || url === '#') return;
  window.open(url, '_blank', 'noopener,noreferrer');
}

function ThumbRow({ items }) {
  if (!items.length) {
    return <p className="text-sm text-gray-500">Nothing here yet.</p>;
  }

  return (
    <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-1">
      {items.map((item) => (
        <button
          key={`${item.id}-${item.ts || ''}`}
          type="button"
          onClick={() => openLink(item.url)}
          className="w-32 flex-shrink-0 rounded-lg overflow-hidden bg-white border border-gray-100 text-left"
        >
          <img
            src={item.thumbnail}
            alt={item.title}
            className="w-full h-20 object-cover"
            onError={(e) => {
              e.currentTarget.src = 'https://placehold.co/320x180/111827/ffffff?text=Nexus';
            }}
          />
          <div className="p-2 text-xs line-clamp-2 text-gray-700">{item.title}</div>
        </button>
      ))}
    </div>
  );
}

export default function ProfilePage() {
  const navigate = useNavigate();
  const profile = getProfile();

  const tags = profile?.tags || [];
  const history = profile?.history || [];
  const saved = profile?.saved || [];

  const likes = history.filter((h) => h.action === 'like');

  const domainCount = useMemo(() => {
    const count = {};
    likes.forEach((item) => {
      if (!item.type) return;
      count[item.type] = (count[item.type] || 0) + 1;
    });
    return count;
  }, [likes]);

  const rows = Object.entries(domainCount)
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1]);
  const maxCount = rows.length ? rows[0][1] : 1;

  const handleReset = () => {
    const ok = window.confirm('Reset your taste profile?');
    if (!ok) return;

    resetProfile();
    navigate('/onboarding', { replace: true });
  };

  return (
    <div className="min-h-screen px-4 py-6 sm:py-10">
      <div className="max-w-5xl mx-auto">
        <button
          type="button"
          onClick={() => navigate('/feed')}
          className="mb-4 text-sm text-gray-600 hover:text-gray-900"
        >
          &larr; Back to feed
        </button>

        <div className="bg-white/80 backdrop-blur rounded-2xl border border-white shadow-lg p-5 sm:p-8">
          <header className="flex flex-col sm:flex-row sm:items-center gap-4 mb-8">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-purple-600 to-sky-500 text-white flex items-center justify-center text-3xl font-bold">
              N
            </div>
            <div>
              <h1 className="text-3xl font-bold gradient-text">Your Taste Profile</h1>
              <p className="text-gray-500">{history.length} items explored</p>
            </div>
          </header>

          <section className="mb-8">
            <h2 className="text-lg font-semibold mb-3">Your Content DNA</h2>
            {tags.length ? (
              <div className="flex flex-wrap gap-2">
                {tags.map((tag, idx) => (
                  <span
                    key={`${tag}-${idx}`}
                    className={`px-3 py-1 rounded-full bg-purple-100 text-purple-800 ${
                      idx < 3 ? 'text-sm font-semibold' : 'text-xs'
                    }`}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-gray-400 italic">Like content to build your DNA</p>
            )}
          </section>

          <section className="mb-8">
            <h2 className="text-lg font-semibold mb-3">Your Consumption Mix</h2>
            {rows.length ? (
              <div className="flex flex-col gap-3">
                {rows.map(([type, count]) => {
                  const meta = domainMeta[type] || { label: type, icon: '\u{1F310}' };
                  const width = Math.max(10, Math.round((count / maxCount) * 100));

                  return (
                    <div key={type} className="grid grid-cols-[120px_1fr_40px] items-center gap-3">
                      <span className="text-sm text-gray-700">
                        {meta.icon} {meta.label}
                      </span>
                      <div className="h-2 bg-purple-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-purple-500 rounded-full"
                          style={{ width: `${width}%` }}
                        />
                      </div>
                      <span className="text-sm text-gray-500 text-right">{count}</span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-gray-500">No interactions yet.</p>
            )}
          </section>

          <section className="mb-8">
            <h2 className="text-lg font-semibold mb-3">Recently Liked</h2>
            <ThumbRow items={likes.slice(0, 20)} />
          </section>

          <section className="mb-8">
            <h2 className="text-lg font-semibold mb-3">Saved Items ({saved.length})</h2>
            <ThumbRow items={saved.slice(0, 20)} />
          </section>

          <div className="pt-4 border-t border-gray-100">
            <button
              type="button"
              onClick={handleReset}
              className="px-3 py-2 text-sm rounded-lg border border-red-300 text-red-600 hover:bg-red-50"
            >
              Reset Profile
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
