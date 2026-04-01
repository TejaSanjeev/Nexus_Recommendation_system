const moods = [
  { id: 'curious', emoji: '\u{1F50D}', label: 'Curious' },
  { id: 'relaxed', emoji: '\u{1F33F}', label: 'Relaxed' },
  { id: 'focused', emoji: '\u26A1', label: 'Focused' },
  { id: 'energetic', emoji: '\u{1F3AF}', label: 'Energetic' }
];

export default function MoodSelector({ current, onChange }) {
  return (
    <div className="px-4 py-3 bg-white/90 backdrop-blur border-b border-gray-100 overflow-x-auto scrollbar-hide">
      <div className="max-w-6xl mx-auto flex gap-2 min-w-max">
        {moods.map((mood) => {
          const active = current === mood.id;
          return (
            <button
              key={mood.id}
              type="button"
              onClick={() => onChange(mood.id)}
              className={`px-4 py-2 rounded-full text-sm font-medium cursor-pointer transition ${
                active
                  ? 'mood-active'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {mood.emoji} {mood.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
