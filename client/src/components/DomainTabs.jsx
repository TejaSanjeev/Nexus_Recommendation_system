const tabs = [
  { id: 'all', emoji: '\u{1F310}', label: 'All' },
  { id: 'music', emoji: '\u{1F3B5}', label: 'Music' },
  { id: 'podcast', emoji: '\u{1F399}\u{FE0F}', label: 'Podcasts' },
  { id: 'video', emoji: '\u{1F3AC}', label: 'Videos' },
  { id: 'movie', emoji: '\u{1F3AD}', label: 'Movies' },
  { id: 'news', emoji: '\u{1F4F0}', label: 'News' }
];

export default function DomainTabs({ active, onChange }) {
  return (
    <div className="px-4 bg-white/90 backdrop-blur border-b border-gray-100 overflow-x-auto scrollbar-hide">
      <div className="max-w-6xl mx-auto flex min-w-max">
        {tabs.map((tab) => {
          const isActive = active === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChange(tab.id)}
              className={`px-4 py-3 text-sm whitespace-nowrap cursor-pointer transition ${
                isActive
                  ? 'border-b-2 border-purple-600 text-purple-700 font-semibold'
                  : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              {tab.emoji} {tab.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
