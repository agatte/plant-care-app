import dotenv from 'dotenv';
import { getTemperatureMultiplier, getHumidityMultiplier } from './weatherService.js';
import { logger } from '../utils/logger.js';

dotenv.config();

export const analyzePlantHealth = async (imageBase64, plantContext = {}) => {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error('ANTHROPIC_API_KEY environment variable is not configured');
  }

  try {
    const model = process.env.ANTHROPIC_MODEL || 'claude-haiku-4-5-20251001';

    const { name, type, lightLevel, wateringFrequency, mediaType = 'image/jpeg' } = plantContext;
    const contextLine = type
      ? `This is a ${type}${name ? ` named "${name}"` : ''}. It receives ${lightLevel || 'unknown'} light and is watered every ${wateringFrequency || 'unknown'} days.\n\n`
      : '';

    const historyLine = plantContext.healthHistory?.length > 0
      ? `Previous health checks:\n${plantContext.healthHistory.map(h => `- ${h.date}: ${h.status}${h.issues?.length ? ` (Issues: ${h.issues.join(', ')})` : ''}`).join('\n')}\n\nCompare current health to previous checks and note any improvements or deterioration.\n\n`
      : '';

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      signal: AbortSignal.timeout(30000),
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model,
        max_tokens: 1024,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'image',
                source: {
                  type: 'base64',
                  media_type: mediaType,
                  data: imageBase64,
                },
              },
              {
                type: 'text',
                text: `${contextLine}${historyLine}Analyze this plant image for health issues. Provide your response as a JSON object with the following structure:
{
  "status": "Healthy" | "Needs Attention" | "Critical",
  "issues": ["array of specific issues found"],
  "recommendations": ["array of actionable recommendations"],
  "suggestedWateringFrequencyDays": null | integer
}

Look for:
- Leaf discoloration (yellowing, browning, spots)
- Wilting or drooping
- Pest presence
- Signs of overwatering (yellow leaves, soft stems, mold)
- Signs of underwatering (dry, crispy leaves)
- Nutrient deficiencies
- General plant vigor

Only set suggestedWateringFrequencyDays when there is clear visual evidence of overwatering (yellow leaves, soft/mushy stems, mold, root rot signs) or underwatering (crispy edges, drooping, dry/cracked soil). Otherwise return null. Value must be an integer between 1 and 90 representing the recommended base interval in days; weather and light multipliers will still be applied on top by the app.

Be specific and practical in your recommendations. Tailor advice to the plant type if known. If the plant looks healthy, say so. Return ONLY the JSON object, no additional text.`,
              },
            ],
          },
        ],
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const apiMessage = errorData?.error?.message || response.statusText || 'unknown error';
      logger.error(`Anthropic API error: status=${response.status} model=${model} mediaType=${mediaType} message=${apiMessage} body=${JSON.stringify(errorData)}`);
      throw new Error(`API request failed: ${response.status} ${apiMessage}`);
    }

    const data = await response.json();
    const textContent = data.content.find((block) => block.type === 'text');
    
    if (!textContent) {
      throw new Error('No text content in API response');
    }

    // Parse the JSON response from Claude
    const analysisText = textContent.text.trim();
    // Remove markdown code blocks if present
    const cleanedText = analysisText.replace(/```json\n?|\n?```/g, '');
    const analysis = JSON.parse(cleanedText);

    const rawSuggested = analysis.suggestedWateringFrequencyDays;
    const suggestedWateringFrequencyDays =
      Number.isInteger(rawSuggested) && rawSuggested >= 1 && rawSuggested <= 90
        ? rawSuggested
        : null;

    return {
      status: analysis.status,
      issues: analysis.issues || [],
      recommendations: analysis.recommendations || [],
      suggestedWateringFrequencyDays,
    };
  } catch (error) {
    logger.error(`Plant health analysis error: ${error.message} | stack: ${error.stack}`);
    throw new Error('Failed to analyze plant health');
  }
};

export const calculateWateringSchedule = (plantType, potSize, location, lightLevel, temperature = null, humidity = null, baseOverride = null) => {
  // Base watering frequencies (in days) for common plants
  const plantWateringGuide = {
    pothos: { base: 7, seasonal: { winter: 10, summer: 5 } },
    'snake plant': { base: 14, seasonal: { winter: 21, summer: 10 } },
    'spider plant': { base: 7, seasonal: { winter: 10, summer: 5 } },
    'peace lily': { base: 7, seasonal: { winter: 10, summer: 5 } },
    monstera: { base: 7, seasonal: { winter: 10, summer: 5 } },
    succulent: { base: 14, seasonal: { winter: 21, summer: 10 } },
    cactus: { base: 21, seasonal: { winter: 28, summer: 14 } },
    fern: { base: 5, seasonal: { winter: 7, summer: 3 } },
    'air plant': { base: 4, seasonal: { winter: 7, summer: 3 } },
    'rubber plant': { base: 7, seasonal: { winter: 10, summer: 5 } },
    philodendron: { base: 7, seasonal: { winter: 10, summer: 5 } },
    default: { base: 7, seasonal: { winter: 10, summer: 5 } },
  };

  const useOverride = Number.isInteger(baseOverride) && baseOverride >= 1 && baseOverride <= 90;
  let frequency;

  if (useOverride) {
    // AI saw the actual plant — its suggestion already accounts for pot size and light.
    // Use the suggestion as-is for the base; only weather will layer on top.
    frequency = baseOverride;
  } else {
    // Get plant-specific watering frequency or use default
    const plantKey = plantType.toLowerCase();
    const plantData = plantWateringGuide[plantKey] || plantWateringGuide.default;

    // Determine current season (Northern Hemisphere)
    const month = new Date().getMonth();
    let season;
    if (month >= 2 && month <= 4) season = 'spring';
    else if (month >= 5 && month <= 8) season = 'summer';
    else if (month >= 9 && month <= 10) season = 'fall';
    else season = 'winter';

    // Spring and fall use the base frequency; summer and winter use seasonal overrides
    frequency = (season === 'spring' || season === 'fall')
      ? plantData.base
      : plantData.seasonal[season];

    // Adjust for pot size
    const potSizeMultiplier = {
      small: 0.8,  // Smaller pots dry faster
      medium: 1.0,
      large: 1.2,  // Larger pots retain moisture longer
    };

    const potKey = potSize.toLowerCase().includes('small') ? 'small' :
                   potSize.toLowerCase().includes('large') ? 'large' : 'medium';
    frequency *= potSizeMultiplier[potKey];

    // Adjust for light level
    const lightMultiplier = {
      'direct sunlight': 0.8,      // More light = faster drying
      'bright indirect': 1.0,
      'medium light': 1.2,
      'low light': 1.4,            // Less light = slower drying
    };

    const lightKey = lightLevel.toLowerCase();
    for (const [key, multiplier] of Object.entries(lightMultiplier)) {
      if (lightKey.includes(key.replace(' ', ''))) {
        frequency *= multiplier;
        break;
      }
    }
  }

  // Store base frequency before temperature adjustment
  const baseFrequency = Math.round(frequency);

  // Apply weather multipliers
  const tempMultiplier = temperature !== null ? getTemperatureMultiplier(temperature) : 1.0;
  const humidMultiplier = humidity !== null ? getHumidityMultiplier(humidity) : 1.0;
  const multiplier = tempMultiplier * humidMultiplier;
  frequency *= multiplier;

  // Round to nearest day
  const adjustedFrequency = Math.round(frequency);

  return {
    frequency: adjustedFrequency,
    baseFrequency,
    multiplier,
    temperature,
    humidity,
  };
};
