import { useState } from 'react';
import { Droplets, Sun, Plus, Sparkles, Leaf } from 'lucide-react';

const DIFFICULTY_LABELS = {
  1: { label: 'Beginner', color: 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/30 border-emerald-200 dark:border-emerald-800' },
  2: { label: 'Intermediate', color: 'text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/30 border-amber-200 dark:border-amber-800' },
  3: { label: 'Advanced', color: 'text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-900/30 border-red-200 dark:border-red-800' },
};

const GOAL_LABELS = {
  air_purification: 'Air Purifier',
  dramatic_look: 'Dramatic',
  stress_relief: 'Stress Relief',
  better_sleep: 'Better Sleep',
  focus_productivity: 'Boosts Focus',
  fragrance: 'Fragrant',
};

const PlantRecommendationCard = ({ recommendation, rank, onAddPlant }) => {
  const [imgError, setImgError] = useState(false);
  const {
    name,
    scientificName,
    imageUrl,
    difficulty,
    description,
    careHighlights,
    wateringFrequencyDays,
    suggestedLightLevel,
    goals,
    aiBlurb,
    catalogTip,
  } = recommendation;

  const difficultyInfo = DIFFICULTY_LABELS[difficulty] || DIFFICULTY_LABELS[1];

  return (
    <div className="card card-hover p-0 overflow-hidden">
      <div className="flex flex-col sm:flex-row">
        {/* Image */}
        <div className="sm:w-2/5 aspect-video sm:aspect-auto relative overflow-hidden">
          {imageUrl && !imgError ? (
            <img
              src={imageUrl}
              alt={name}
              className="w-full h-full object-cover min-h-[200px]"
              onError={() => setImgError(true)}
            />
          ) : (
            <div className="w-full h-full min-h-[200px] bg-gradient-to-br from-earth-100 to-earth-200 dark:from-primary-900/30 dark:to-primary-800/20 flex items-center justify-center">
              <Leaf className="w-12 h-12 text-primary-300 dark:text-primary-600" />
            </div>
          )}
          {/* Rank badge */}
          <div className="absolute top-3 left-3 w-8 h-8 bg-white/90 dark:bg-gray-900/80 backdrop-blur-sm rounded-full flex items-center justify-center shadow-sm">
            <span className="text-xs font-bold text-primary-600 dark:text-primary-400">#{rank}</span>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 p-5 sm:p-6 flex flex-col">
          <div className="mb-3">
            <h3 className="text-lg font-serif font-bold text-stone-900 dark:text-gray-100">{name}</h3>
            <p className="text-xs text-stone-500 dark:text-gray-500 italic">{scientificName}</p>
          </div>

          <div className="flex flex-wrap gap-1.5 mb-3">
            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${difficultyInfo.color}`}>
              {difficultyInfo.label}
            </span>
            {goals.map((goal) => (
              <span
                key={goal}
                className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-stone-100 dark:bg-gray-700 text-stone-600 dark:text-gray-300 border border-stone-200 dark:border-gray-600"
              >
                {GOAL_LABELS[goal] || goal}
              </span>
            ))}
          </div>

          {/* AI Blurb */}
          {(aiBlurb || catalogTip) && (
            <div className="mb-3 p-3 bg-purple-50 dark:bg-purple-900/20 rounded-organic-sm border border-purple-100 dark:border-purple-800/50">
              <div className="flex items-center gap-1.5 mb-1">
                <Sparkles className="w-3.5 h-3.5 text-purple-500 dark:text-purple-400" />
                <span className="text-[10px] font-semibold text-purple-600 dark:text-purple-400 uppercase tracking-wide">
                  {aiBlurb ? 'OpenAI · Why it may fit' : 'Catalog care tip'}
                </span>
              </div>
              <p className="text-sm text-purple-900 dark:text-purple-200 leading-relaxed">{aiBlurb || catalogTip}</p>
            </div>
          )}

          <p className="text-sm text-stone-600 dark:text-gray-300 mb-3 leading-relaxed line-clamp-2">{description}</p>

          {/* Care Highlights */}
          <ul className="space-y-1 mb-4">
            {careHighlights.slice(0, 3).map((highlight, idx) => (
              <li key={idx} className="flex items-start gap-2 text-xs text-stone-600 dark:text-gray-400">
                <span className="text-primary-500 mt-0.5 flex-shrink-0">•</span>
                {highlight}
              </li>
            ))}
          </ul>

          {/* Quick Info + CTA */}
          <div className="mt-auto flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-4 text-xs text-stone-500 dark:text-gray-500">
              <div className="flex items-center gap-1">
                <Droplets className="w-3.5 h-3.5 text-water-500" />
                <span>Check around {wateringFrequencyDays} days</span>
              </div>
              <div className="flex items-center gap-1">
                <Sun className="w-3.5 h-3.5 text-accent-500" />
                <span>{suggestedLightLevel}</span>
              </div>
            </div>

            <button
              onClick={onAddPlant}
              className="btn-primary !py-2 !px-4 text-sm flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              Add to My Plants
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PlantRecommendationCard;
