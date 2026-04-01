import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { saveProfile } from '../utils/storage';

const domainOptions = [
  { id: 'music', label: 'Music', icon: '\u{1F3B5}' },
  { id: 'podcast', label: 'Podcasts', icon: '\u{1F399}\u{FE0F}' },
  { id: 'video', label: 'Videos', icon: '\u{1F3AC}' },
  { id: 'movie', label: 'Movies', icon: '\u{1F3AD}' },
  { id: 'news', label: 'News', icon: '\u{1F4F0}' },
  { id: 'arts', label: 'Arts', icon: '\u{1F3A8}' }
];

const topicOptions = [
  'Technology',
  'Science',
  'Sports',
  'Food',
  'History',
  'Gaming',
  'Music',
  'Travel',
  'Business',
  'Health',
  'Comedy',
  'Space'
];

const moodOptions = [
  {
    id: 'curious',
    icon: '\u{1F50D}',
    label: 'Curious',
    subtitle: 'Teach me something new'
  },
  {
    id: 'relaxed',
    icon: '\u{1F33F}',
    label: 'Relaxed',
    subtitle: 'Easy and calming content'
  },
  {
    id: 'focused',
    icon: '\u26A1',
    label: 'Focused',
    subtitle: 'Deep dives and learning'
  },
  {
    id: 'energetic',
    icon: '\u{1F3AF}',
    label: 'Energetic',
    subtitle: 'Trending and exciting'
  }
];

export default function OnboardingPage() {
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [domains, setDomains] = useState(['music', 'podcast']);
  const [topics, setTopics] = useState([]);
  const [mood, setMood] = useState('curious');

  const canProceed = useMemo(() => {
    if (step === 1) return domains.length >= 2;
    if (step === 2) return topics.length >= 3;
    if (step === 3) return !!mood;
    return true;
  }, [step, domains.length, topics.length, mood]);

  const toggleDomain = (id) => {
    setDomains((prev) => {
      if (prev.includes(id)) return prev.filter((d) => d !== id);
      return [...prev, id];
    });
  };

  const toggleTopic = (topic) => {
    setTopics((prev) => {
      if (prev.includes(topic)) return prev.filter((t) => t !== topic);
      return [...prev, topic];
    });
  };

  const goNext = () => {
    if (!canProceed) return;
    setStep((s) => Math.min(4, s + 1));
  };

  const goBack = () => setStep((s) => Math.max(1, s - 1));

  const finishOnboarding = () => {
    saveProfile({
      onboarded: true,
      domains,
      topics,
      mood,
      tags: topics,
      history: [],
      saved: []
    });
    navigate('/feed');
  };

  return (
    <div className="min-h-screen px-4 py-6 sm:py-10">
      <div className="max-w-3xl mx-auto bg-white/80 backdrop-blur rounded-2xl border border-white shadow-lg p-5 sm:p-8">
        <div className="transition-opacity duration-300 fade-in">
          {step === 1 && (
            <section>
              <h1 className="text-3xl sm:text-4xl font-bold gradient-text mb-2">Welcome to Nexus</h1>
              <p className="text-gray-600 mb-6">One feed. Every format. Built around you.</p>

              <h2 className="text-lg font-semibold text-gray-900 mb-2">What do you want to discover?</h2>
              <p className="text-sm text-gray-500 mb-4">Pick at least 2 domains</p>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {domainOptions.map((domain) => {
                  const selected = domains.includes(domain.id);
                  return (
                    <button
                      key={domain.id}
                      type="button"
                      onClick={() => toggleDomain(domain.id)}
                      className={`rounded-xl border p-4 text-left transition ${
                        selected
                          ? 'border-purple-500 bg-purple-50'
                          : 'border-gray-200 bg-white hover:border-purple-300'
                      }`}
                    >
                      <div className="text-2xl mb-2">{domain.icon}</div>
                      <div className="font-semibold text-sm">{domain.label}</div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {step === 2 && (
            <section>
              <h2 className="text-2xl font-bold text-gray-900 mb-1">Pick topics you love</h2>
              <p className="text-gray-500 mb-4">Choose at least 3</p>

              <div className="flex flex-wrap gap-2">
                {topicOptions.map((topic) => {
                  const selected = topics.includes(topic);
                  return (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => toggleTopic(topic)}
                      className={`px-4 py-2 rounded-full text-sm font-medium transition ${
                        selected
                          ? 'bg-purple-600 text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {topic}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {step === 3 && (
            <section>
              <h2 className="text-2xl font-bold text-gray-900 mb-1">How are you feeling today?</h2>
              <p className="text-gray-500 mb-4">This shapes your feed right now</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {moodOptions.map((option) => {
                  const selected = mood === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setMood(option.id)}
                      className={`rounded-xl border p-4 text-left transition ${
                        selected
                          ? 'border-purple-500 bg-purple-50'
                          : 'border-gray-200 bg-white hover:border-purple-300'
                      }`}
                    >
                      <div className="text-xl mb-2">{option.icon}</div>
                      <div className="font-semibold">{option.label}</div>
                      <div className="text-sm text-gray-500">{option.subtitle}</div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {step === 4 && (
            <section className="min-h-[420px] flex flex-col items-center justify-center text-center">
              <div className="relative ring-pulse w-24 h-24 rounded-full bg-gradient-to-br from-purple-600 to-sky-500 text-white flex items-center justify-center text-4xl font-bold mb-6">
                N
              </div>

              <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Nexus is learning your taste.</h2>
              <p className="text-gray-500 mb-8">Like content to sharpen your recommendations.</p>

              <button
                type="button"
                onClick={finishOnboarding}
                className="w-full max-w-sm rounded-xl py-4 text-white font-semibold bg-gradient-to-r from-purple-600 to-sky-500 hover:opacity-95 transition"
              >
                Enter Nexus -&gt;
              </button>
            </section>
          )}
        </div>

        <div className="pt-6 mt-6 border-t border-gray-100">
          <div className="flex items-center justify-center gap-2 mb-4">
            {[1, 2, 3, 4].map((dot) => (
              <span
                key={dot}
                className={`w-2.5 h-2.5 rounded-full border ${
                  step === dot ? 'bg-purple-600 border-purple-600' : 'bg-transparent border-gray-300'
                }`}
              />
            ))}
          </div>

          {step < 4 && (
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={goBack}
                disabled={step === 1}
                className="px-4 py-2 rounded-lg border border-gray-200 text-gray-700 disabled:opacity-40"
              >
                Back
              </button>

              <button
                type="button"
                onClick={goNext}
                disabled={!canProceed}
                className="px-5 py-2 rounded-lg text-white bg-gradient-to-r from-purple-600 to-sky-500 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
