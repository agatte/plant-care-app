import { Droplets, Sun, Plus, Sparkles } from 'lucide-react';

const DIFFICULTY_LABELS = {
  1: { label: 'Beginner', color: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/30' },
  2: { label: 'Intermediate', color: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/30' },
  3: { label: 'Advanced', color: 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/30' },
};

const GOAL_LABELS = {
  air_purification: 'Air Purifier',
  dramatic: 'Dramatic',
  stress_relief: 'Stress Relief',
  better_sleep: 'Better Sleep',
  boosts_focus: 'Boosts Focus',
  natural_fragrance: 'Fragrant',
};

const PlantRecommendationCard = ({ recommendation, rank, onAddPlant }) => {
  const {
    name,
    scientificName,
    emoji,
    imageUrl,
    difficulty,
    description,
    careHighlights,
    wateringFrequencyDays,
    suggestedLightLevel,
    goals,
    aiBlurb,
  } = recommendation;

  const difficultyInfo = DIFFICULTY_LABELS[difficulty] || DIFFICULTY_LABELS[1];

  return (
    <div className="card hover:shadow-md transition-shadow">
      {/* Header */}
      <div className="flex items-start gap-4 mb-4">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={name}
            className="w-14 h-14 rounded-2xl object-cover flex-shrink-0"
          />
        ) : (
          <div className="w-14 h-14 rounded-2xl bg-primary-50 dark:bg-primary-900/30 flex items-center justify-center text-3xl flex-shrink-0">
            {emoji}
          </div>
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <span className="text-xs font-bold text-primary-600 dark:text-primary-400">#{rank}</span>
            <h3 className="text-lg font-bold text-stone-900 dark:text-gray-100 truncate">{name}</h3>
          </div>
          <p className="text-xs text-stone-500 dark:text-gray-400 italic">{scientificName}</p>
          <div className="flex flex-wrap gap-1.5 mt-2">
            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${difficultyInfo.color}`}>
              {difficultyInfo.label}
            </span>
            {goals.map((goal) => (
              <span
                key={goal}
                className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-stone-100 dark:bg-gray-700 text-stone-600 dark:text-gray-300"
              >
                {GOAL_LABELS[goal] || goal}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* AI Blurb */}
      {aiBlurb && (
        <div className="mb-4 p-3 bg-purple-50 dark:bg-purple-900/20 rounded-xl border border-purple-100 dark:border-purple-800/50">
          <div className="flex items-center gap-1.5 mb-1.5">
            <Sparkles className="w-3.5 h-3.5 text-purple-500 dark:text-purple-400" />
            <span className="text-[10px] font-semibold text-purple-600 dark:text-purple-400 uppercase tracking-wide">
              Why it's perfect for you
            </span>
          </div>
          <p className="text-sm text-purple-900 dark:text-purple-200 leading-relaxed">{aiBlurb}</p>
        </div>
      )}

      {/* Description */}
      <p className="text-sm text-stone-600 dark:text-gray-300 mb-4 leading-relaxed">{description}</p>

      {/* Care Highlights */}
      <div className="mb-4">
        <ul className="space-y-1.5">
          {careHighlights.map((highlight, idx) => (
            <li key={idx} className="flex items-start gap-2 text-sm text-stone-600 dark:text-gray-400">
              <span className="text-primary-500 mt-0.5 flex-shrink-0">•</span>
              {highlight}
            </li>
          ))}
        </ul>
      </div>

      {/* Quick Info */}
      <div className="flex items-center gap-4 mb-5 text-xs text-stone-500 dark:text-gray-400">
        <div className="flex items-center gap-1.5">
          <Droplets className="w-3.5 h-3.5 text-blue-500" />
          <span>Every {wateringFrequencyDays} days</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Sun className="w-3.5 h-3.5 text-amber-500" />
          <span>{suggestedLightLevel}</span>
        </div>
      </div>

      {/* Add Button */}
      <button
        onClick={onAddPlant}
        className="btn-primary w-full flex items-center justify-center gap-2"
      >
        <Plus className="w-4 h-4" />
        Add to My Plants
      </button>
    </div>
  );
};

export default PlantRecommendationCard;
