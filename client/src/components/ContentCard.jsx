import { useState } from 'react';
import { explainItem } from '../utils/api';
import { getTags } from '../utils/storage';

const domainColor = {
  music: '#8B5CF6',
  podcast: '#F59E0B',
  video: '#3B82F6',
  movie: '#EF4444',
  news: '#10B981',
  arts: '#EC4899'
};

const domainEmoji = {
  music: '\u{1F3B5}',
  podcast: '\u{1F399}\u{FE0F}',
  video: '\u{1F3AC}',
  movie: '\u{1F3AD}',
  news: '\u{1F4F0}',
  arts: '\u{1F3A8}'
};

const fallbackUrl = 'https://placehold.co/400x225/111827/ffffff?text=Nexus';

function openItem(url) {
  if (!url || url === '#') return;
  window.open(url, '_blank', 'noopener,noreferrer');
}

export default function ContentCard({ item, onLike, onSkip, onSave, onReasonUpdate }) {
  const [showReason, setShowReason] = useState(false);
  const [explanation, setExplanation] = useState('');
  const [loadingExplain, setLoadingExplain] = useState(false);
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleWhyThis = async () => {
    if (item.reason || explanation) {
      setShowReason((v) => !v);
      return;
    }

    setLoadingExplain(true);
    try {
      const data = await explainItem(getTags(), item.title, item.type);
      const reason = data.explanation || 'This aligns with your current interests.';
      setExplanation(reason);
      setShowReason(true);
      if (onReasonUpdate) onReasonUpdate(item.id, reason);
    } catch (err) {
      console.error('handleWhyThis error:', err.message);
      const fallback = 'This aligns with your current interests.';
      setExplanation(fallback);
      setShowReason(true);
      if (onReasonUpdate) onReasonUpdate(item.id, fallback);
    } finally {
      setLoadingExplain(false);
    }
  };

  return (
    <div className="bg-white rounded-xl overflow-hidden card-hover fade-in border border-gray-100 flex flex-col">
      <div className="relative">
        <button type="button" onClick={() => openItem(item.url)} className="w-full block">
          <img
            src={item.thumbnail}
            alt={item.title}
            className="w-full aspect-video object-cover"
            onError={(e) => {
              e.currentTarget.src = fallbackUrl;
            }}
          />
        </button>

        <span
          className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-white text-xs font-medium"
          style={{ background: domainColor[item.type] || '#6B7280' }}
        >
          {domainEmoji[item.type] || '\u{1F4A1}'} {item.type}
        </span>

        {item.serendipity && (
          <span className="absolute top-2 right-2 bg-amber-400 text-amber-900 px-2 py-0.5 rounded-full text-xs font-medium">
            \u2728 Discover
          </span>
        )}
      </div>

      <div className="p-3 flex flex-col flex-1">
        <h3 className="font-semibold text-sm text-gray-900 line-clamp-2 mb-1">{item.title}</h3>
        <p className="text-xs text-gray-400 mb-2">{item.source}</p>

        <button
          type="button"
          onClick={handleWhyThis}
          className="text-xs text-purple-500 hover:text-purple-700 text-left mb-2 font-medium"
        >
          {loadingExplain ? '...' : '\u2726 Why this?'}
        </button>

        {showReason && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-2 mb-2 text-xs text-amber-800">
            \u2728 {item.reason || explanation}
          </div>
        )}

        <div className="flex-1" />

        <div className="flex gap-2 pt-2 border-t border-gray-100">
          <button
            type="button"
            onClick={() => {
              setLiked(true);
              onLike(item);
            }}
            className={`flex-1 py-1.5 rounded-lg text-sm font-medium transition ${
              liked
                ? 'bg-green-100 text-green-700'
                : 'bg-gray-100 text-gray-600 hover:bg-green-50 hover:text-green-600'
            }`}
          >
            {liked ? 'Liked' : 'Like'}
          </button>

          <button
            type="button"
            onClick={() => onSkip(item)}
            className="flex-1 py-1.5 rounded-lg text-sm bg-gray-100 text-gray-600 hover:bg-gray-200 transition"
          >
            Skip
          </button>

          <button
            type="button"
            onClick={() => {
              setSaved(true);
              onSave(item);
            }}
            className={`flex-1 py-1.5 rounded-lg text-sm font-medium transition ${
              saved
                ? 'bg-purple-100 text-purple-700'
                : 'bg-gray-100 text-gray-600 hover:bg-purple-50 hover:text-purple-600'
            }`}
          >
            {saved ? 'Saved' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
}
