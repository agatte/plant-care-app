import dotenv from 'dotenv';

dotenv.config();

export const analyzePlantHealth = async (imageBase64, plantContext = {}) => {
  try {
    const model = process.env.ANTHROPIC_MODEL || 'claude-haiku-4-5-20251001';

    const { name, type, lightLevel, wateringFrequency } = plantContext;
    const contextLine = type
      ? `This is a ${type}${name ? ` named "${name}"` : ''}. It receives ${lightLevel || 'unknown'} light and is watered every ${wateringFrequency || 'unknown'} days.\n\n`
      : '';

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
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
                  media_type: 'image/jpeg',
                  data: imageBase64,
                },
              },
              {
                type: 'text',
                text: `${contextLine}Analyze this plant image for health issues. Provide your response as a JSON object with the following structure:
{
  "status": "Healthy" | "Needs Attention" | "Critical",
  "issues": ["array of specific issues found"],
  "recommendations": ["array of actionable recommendations"]
}

Look for:
- Leaf discoloration (yellowing, browning, spots)
- Wilting or drooping
- Pest presence
- Signs of overwatering (yellow leaves, soft stems, mold)
- Signs of underwatering (dry, crispy leaves)
- Nutrient deficiencies
- General plant vigor

Be specific and practical in your recommendations. Tailor advice to the plant type if known. If the plant looks healthy, say so. Return ONLY the JSON object, no additional text.`,
              },
            ],
          },
        ],
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('Anthropic API error:', response.status, errorData);
      throw new Error(`API request failed: ${response.statusText}`);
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

    return {
      status: analysis.status,
      issues: analysis.issues || [],
      recommendations: analysis.recommendations || [],
    };
  } catch (error) {
    console.error('Plant health analysis error:', error);
    throw new Error('Failed to analyze plant health');
  }
};

export const calculateWateringSchedule = (plantType, potSize, location, lightLevel, temperature = null) => {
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
    'rubber plant': { base: 7, seasonal: { winter: 10, summer: 5 } },
    philodendron: { base: 7, seasonal: { winter: 10, summer: 5 } },
    default: { base: 7, seasonal: { winter: 10, summer: 5 } },
  };

  // Get plant-specific watering frequency or use default
  const plantKey = plantType.toLowerCase();
  const plantData = plantWateringGuide[plantKey] || plantWateringGuide.default;

  // Determine current season (Northern Hemisphere)
  const month = new Date().getMonth();
  const season = month >= 5 && month <= 8 ? 'summer' : 'winter';
  
  let frequency = plantData.seasonal[season];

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

  // Adjust for temperature if provided
  if (temperature !== null) {
    // Very cold (below 50°F): water less frequently (1.3x days between watering)
    if (temperature < 50) frequency *= 1.3;
    // Cold (50-60°F): water slightly less (1.15x)
    else if (temperature < 60) frequency *= 1.15;
    // Moderate (60-75°F): normal watering (1.0x)
    else if (temperature < 75) frequency *= 1.0;
    // Warm (75-85°F): water slightly more often (0.9x)
    else if (temperature < 85) frequency *= 0.9;
    // Hot (85-95°F): water more often (0.8x)
    else if (temperature < 95) frequency *= 0.8;
    // Very hot (95°F+): water much more often (0.7x)
    else frequency *= 0.7;
  }

  // Round to nearest day
  return Math.round(frequency);
};
