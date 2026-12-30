import { requestClaudeJson } from '../services/aiService.js';
import dotenv from 'dotenv';
import recommendationPlants from '../data/recommendationPlants.js';
import { logger } from '../utils/logger.js';

dotenv.config();

/**
 * Maps quiz maintenance answers to plant maintenanceLevel values.
 */
const MAINTENANCE_MAP = {
  low: 'low',
  moderate: 'moderate',
  high: 'high',
};

/**
 * Numeric maintenance levels for proximity scoring.
 */
const MAINTENANCE_RANK = {
  low: 1,
  moderate: 2,
  high: 3,
};

/**
 * Maps quiz space answers to plant spaceType values.
 */
const SPACE_MAP = {
  desk: ['desk', 'shelf'],
  floor_small: ['floor_small'],
  floor_large: ['floor_large'],
  hanging: ['hanging'],
};

/**
 * Hard-filter plants based on safety and experience constraints.
 *
 * @param {Array} plants - Full plant database
 * @param {Object} quizAnswers - User's quiz responses
 * @returns {Array} Filtered plants
 */
function applyHardFilters(plants, quizAnswers) {
  const { experience, petsKids } = quizAnswers;

  let filtered = [...plants];

  // Safety filter: remove toxic plants based on pet/child situation
  const hasPets = ['pets', 'pets_and_children'].includes(petsKids);
  const hasChildren = ['children', 'pets_and_children'].includes(petsKids);

  if (hasPets) {
    filtered = filtered.filter((p) => !p.toxicToPets);
  }
  if (hasChildren) {
    filtered = filtered.filter((p) => !p.toxicToChildren);
  }

  // Difficulty filter: beginners skip advanced plants
  if (experience === 'beginner') {
    filtered = filtered.filter((p) => p.difficulty <= 2);
  }

  // Category filter: hide herbs and specialty plants from less experienced users
  if (experience === 'beginner') {
    filtered = filtered.filter((p) => p.category !== 'herb' && p.category !== 'specialty');
  } else if (experience === 'some') {
    filtered = filtered.filter((p) => p.category !== 'specialty');
  }

  return filtered;
}

/**
 * Score each plant based on how well it matches the user's quiz answers.
 * Returns a score from 0-100.
 *
 * @param {Object} plant - A plant entry from the database
 * @param {Object} quizAnswers - User's quiz responses
 * @returns {number} Score 0-100
 */
function scorePlant(plant, quizAnswers) {
  const { experience, maintenance, light, space, goals } = quizAnswers;
  let score = 0;

  // Maintenance match (20 pts): exact = 20, one level off = 8, two off = 0
  const userMaintRank = MAINTENANCE_RANK[maintenance] || 2;
  const plantMaintRank = MAINTENANCE_RANK[plant.maintenanceLevel] || 2;
  const maintDiff = Math.abs(userMaintRank - plantMaintRank);
  if (maintDiff === 0) {
    score += 20;
  } else if (maintDiff === 1) {
    score += 8;
  }

  // Light match (20 pts): plant supports user's light level
  if (plant.lightNeeds.includes(light)) {
    score += 20;
  }

  // Space match (15 pts): plant fits user's space
  const userSpaceTypes = SPACE_MAP[space] || ['desk', 'shelf'];
  const spaceMatch = plant.spaceType.some((s) => userSpaceTypes.includes(s));
  if (spaceMatch) {
    score += 15;
  }

  // Goal match (35 pts): 15 pts per matching goal, plus 5 bonus for matching both
  const userGoals = goals || [];
  const matchingGoals = plant.goals.filter((g) => userGoals.includes(g));
  score += matchingGoals.length * 15;
  if (matchingGoals.length >= 2) {
    score += 5;
  }
  if (matchingGoals.length === 0 && userGoals.length > 0) {
    score -= 5;
  }

  // Difficulty fit (20 pts): reward plants that match the user's experience level.
  // Penalizes mismatches so experience level meaningfully changes recommendations.
  if (experience === 'beginner') {
    if (plant.difficulty === 1) score += 20;
    else if (plant.difficulty === 2) score += 5;
    // difficulty 3: 0 pts (also hard-filtered out for beginners)
  } else if (experience === 'some') {
    if (plant.difficulty === 2) score += 20;
    else if (plant.difficulty === 3) score += 10;
    else if (plant.difficulty === 1) score += 5;
  } else if (experience === 'expert') {
    if (plant.difficulty === 3) score += 20;
    else if (plant.difficulty === 2) score += 10;
    // difficulty 1: 0 pts — easy plants don't get a bonus for experts
  }

  // Popularity boost (5-15 pts): iconic plants (3) beat common plants (2) on ties.
  // This is the decisive signal that floats household-name plants to the top of the list.
  score += (plant.popularity || 2) * 5;

  return score;
}

/**
 * Generate personalized AI blurbs for the top recommended plants.
 * Gracefully returns null blurbs if the AI call fails.
 *
 * @param {Array} plants - Top recommended plants
 * @param {Object} quizAnswers - User's quiz responses
 * @returns {Object} Map of plant name → blurb string (or empty object on failure)
 */
async function generateAiBlurbs(plants, quizAnswers) {
  try {
    if (!process.env.ANTHROPIC_API_KEY) return {};
    const { experience, petsKids, maintenance, light, space, goals } = quizAnswers;

    const petsContext =
      petsKids === 'none'
        ? 'No pets or children to worry about.'
        : petsKids === 'children'
          ? 'Has small children — only child-safe plants were recommended.'
          : petsKids === 'pets_and_children'
            ? 'Has both pets and small children — only pet-safe and child-safe plants were recommended.'
            : 'Has pets — only pet-safe plants were recommended.';

    const plantList = plants
      .map((p, i) => `${i + 1}. ${p.name} (${p.scientificName}) — ${p.description}`)
      .join('\n');

    const prompt = `You are a friendly, knowledgeable plant expert helping someone find their perfect houseplant.

User profile:
- Experience: ${experience}
- Maintenance preference: ${maintenance}
- Available light: ${light}
- Space: ${space}
- Goals: ${(goals || []).join(', ')}
- ${petsContext}

For each of the following recommended plants, write a short personalized blurb (2-3 sentences) explaining why this specific plant is a great fit for THIS specific user. Reference their actual preferences. Be warm, encouraging, and specific — not generic.

Plants:
${plantList}

Return ONLY a JSON array with no other text: [{"name": "Plant Name", "blurb": "Your personalized blurb here"}, ...]`;

    const items = await requestClaudeJson(prompt);
    const blurbMap = Object.create(null);
    if (!Array.isArray(items)) return {};
    for (const item of items) {
      if (plants.some(p => p.name === item?.name) && typeof item.blurb === 'string' && item.blurb.trim()) {
        blurbMap[item.name] = item.blurb.trim().slice(0, 800);
      }
    }
    return blurbMap;
  } catch (error) {
    logger.warn('Quiz using catalog guidance because Claude is unavailable');
    return {};
  }
}

/**
 * POST /api/recommendations/recommend
 *
 * Accepts quiz answers, filters and scores the plant database,
 * generates AI blurbs for the top results, and returns recommendations.
 */
export const getRecommendations = async (req, res) => {
  try {
    const { experience, petsKids, maintenance, light, space, goals } = req.body;

    // Validate required fields
    if (!experience || !petsKids || !maintenance || !light || !space) {
      return res.status(400).json({
        error: 'Missing required fields: experience, petsKids, maintenance, light, space',
      });
    }

    if (!Array.isArray(goals) || goals.length < 1 || goals.length > 2 || new Set(goals).size !== goals.length) {
      return res.status(400).json({
        error: 'Choose one or two different goals.',
      });
    }

    // Validate enum values
    const validExperience = ['beginner', 'some', 'expert'];
    const validPetsKids = ['none', 'pets', 'children', 'pets_and_children'];
    const validMaintenance = ['low', 'moderate', 'high'];
    const validLight = ['low', 'medium', 'bright_indirect', 'direct'];
    const validSpace = ['desk', 'shelf', 'floor_small', 'floor_large', 'hanging'];
    const validGoals = ['air_purification', 'better_sleep', 'stress_relief', 'focus_productivity', 'fragrance', 'dramatic_look'];

    if (!validExperience.includes(experience)) {
      return res.status(400).json({ error: `Invalid experience value. Must be one of: ${validExperience.join(', ')}` });
    }
    if (!validPetsKids.includes(petsKids)) {
      return res.status(400).json({ error: `Invalid petsKids value. Must be one of: ${validPetsKids.join(', ')}` });
    }
    if (!validMaintenance.includes(maintenance)) {
      return res.status(400).json({ error: `Invalid maintenance value. Must be one of: ${validMaintenance.join(', ')}` });
    }
    if (!validLight.includes(light)) {
      return res.status(400).json({ error: `Invalid light value. Must be one of: ${validLight.join(', ')}` });
    }
    if (!validSpace.includes(space)) {
      return res.status(400).json({ error: `Invalid space value. Must be one of: ${validSpace.join(', ')}` });
    }
    const invalidGoals = goals.filter((g) => !validGoals.includes(g));
    if (invalidGoals.length > 0) {
      return res.status(400).json({ error: `Invalid goal values: ${invalidGoals.join(', ')}. Must be from: ${validGoals.join(', ')}` });
    }

    const quizAnswers = { experience, petsKids, maintenance, light, space, goals };

    // Step 1: Hard filters
    let filtered = applyHardFilters(recommendationPlants, quizAnswers);

    // Step 2: Score remaining plants
    let scored = filtered.map((plant) => ({
      ...plant,
      score: scorePlant(plant, quizAnswers),
    }));

    // Sort by score descending, then by popularity descending (iconic > common),
    // then by difficulty ascending as final tiebreaker.
    scored.sort(
      (a, b) =>
        b.score - a.score ||
        (b.popularity || 2) - (a.popularity || 2) ||
        a.difficulty - b.difficulty
    );

    // Cap herbs at 1 in results to avoid all-herb recommendations
    let herbCount = 0;
    scored = scored.filter((plant) => {
      if (plant.category === 'herb') {
        herbCount++;
        return herbCount <= 1;
      }
      return true;
    });

    // Step 3: Take top 5
    let topPlants = scored.slice(0, 5);

    // If fewer than 5, relax difficulty filter and re-score
    // but still exclude specialty and herb plants from fallback
    if (topPlants.length < 5) {
      const relaxedFiltered = applyHardFilters(recommendationPlants, {
        ...quizAnswers,
        experience: 'expert', // removes difficulty and category filters
      }).filter((p) => p.category !== 'specialty' && p.category !== 'herb');

      const userGoals = quizAnswers.goals || [];
      const relaxedScored = relaxedFiltered
        .map((plant) => ({
          ...plant,
          score: scorePlant(plant, quizAnswers),
          hasGoalMatch: plant.goals.some((g) => userGoals.includes(g)),
        }))
        .sort((a, b) => {
          // Prefer plants with at least one matching goal
          if (a.hasGoalMatch !== b.hasGoalMatch) return b.hasGoalMatch - a.hasGoalMatch;
          return (
            b.score - a.score ||
            (b.popularity || 2) - (a.popularity || 2) ||
            a.difficulty - b.difficulty
          );
        });

      // Add plants not already in topPlants
      const existingNames = new Set(topPlants.map((p) => p.name));
      for (const plant of relaxedScored) {
        if (topPlants.length >= 5) break;
        if (!existingNames.has(plant.name)) {
          topPlants.push(plant);
          existingNames.add(plant.name);
        }
      }
    }

    // Public matches and failures both use the existing catalog.
    const blurbMap = req.user ? await generateAiBlurbs(topPlants, quizAnswers) : {};

    // Step 5: Build response
    const recommendations = topPlants.map((plant) => ({
      name: plant.name,
      scientificName: plant.scientificName,
      emoji: plant.emoji,
      imageUrl: plant.imageUrl,
      difficulty: plant.difficulty,
      description: plant.description,
      careHighlights: plant.careHighlights,
      wateringFrequencyDays: plant.wateringFrequencyDays,
      maintenanceLevel: plant.maintenanceLevel,
      goals: plant.goals,
      score: Math.min(100, Math.max(0, plant.score)),
      aiBlurb: blurbMap[plant.name] || null,
      catalogTip: plant.careHighlights?.[0] ?? null,
      addPlantType: plant.addPlantType,
      suggestedPotSize: plant.suggestedPotSize,
      suggestedLightLevel: plant.suggestedLightLevel,
    }));

    return res.json({ recommendations });
  } catch (error) {
    logger.error('Recommendation error', { error: error.message });
    return res.status(500).json({ error: 'Failed to generate recommendations' });
  }
};
