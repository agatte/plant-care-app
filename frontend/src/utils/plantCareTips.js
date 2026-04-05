// Plant care tips database
export const plantCareTips = {
  'pothos': {
    watering: 'Water when top 1-2 inches of soil are dry. Pothos prefer slightly moist soil but tolerate some neglect.',
    light: 'Thrives in medium to bright indirect light, but tolerates low light. Avoid direct sunlight which can scorch leaves.',
    humidity: 'Average household humidity is fine. Tolerates dry air well.',
    temperature: 'Prefers 65-85°F. Keep away from drafts and heating vents.',
    soil: 'Well-draining potting mix. Can grow in water indefinitely.',
    fertilizer: 'Feed monthly during spring and summer with diluted liquid fertilizer.',
    commonIssues: [
      'Yellow leaves: Usually from overwatering',
      'Brown leaf tips: Low humidity or inconsistent watering',
      'Leggy growth: Needs more light',
      'Root rot: Overwatering or poor drainage'
    ],
    toxicity: 'Toxic to pets and humans if ingested',
    tips: [
      'Prune regularly to encourage bushier growth',
      'Can be propagated easily in water',
      'Tolerates pruning very well',
      'Great for beginners'
    ]
  },
  'snake plant': {
    watering: 'Water every 2-3 weeks. Allow soil to dry completely between waterings. Very drought-tolerant.',
    light: 'Tolerates low light but grows best in indirect bright light. Avoid direct sun.',
    humidity: 'Low humidity is fine. Does not need misting.',
    temperature: 'Prefers 60-85°F. Very adaptable.',
    soil: 'Well-draining cactus or succulent mix.',
    fertilizer: 'Feed 2-3 times during growing season with diluted fertilizer.',
    commonIssues: [
      'Soft, mushy leaves: Overwatering',
      'Wrinkled leaves: Underwatering (rare)',
      'Brown tips: Inconsistent watering or tap water with fluoride',
      'Slow growth: Normal - snake plants grow slowly'
    ],
    toxicity: 'Toxic to pets if ingested',
    tips: [
      'One of the easiest houseplants',
      'Can survive weeks without water',
      'NASA clean air study plant',
      'Propagates from leaf cuttings'
    ]
  },
  'monstera': {
    watering: 'Water when top 2-3 inches of soil are dry. Likes consistently moist but not soggy soil.',
    light: 'Bright, indirect light is ideal. Can tolerate some direct morning sun.',
    humidity: 'Prefers 60%+ humidity. Mist regularly or use a humidifier.',
    temperature: 'Prefers 65-85°F. Keep away from cold drafts.',
    soil: 'Rich, well-draining mix with peat moss or coco coir.',
    fertilizer: 'Feed monthly during spring and summer with balanced fertilizer.',
    commonIssues: [
      'Yellow leaves: Overwatering or low light',
      'Brown leaf tips: Low humidity or inconsistent watering',
      'No leaf holes: Young plants or insufficient light',
      'Leggy growth: Needs more light'
    ],
    toxicity: 'Toxic to pets and humans if ingested',
    tips: [
      'Provide a moss pole or trellis for climbing',
      'Wipe leaves regularly to keep them dust-free',
      'Mature plants develop iconic split leaves',
      'Easy to propagate from stem cuttings'
    ]
  },
  'spider plant': {
    watering: 'Water when top inch of soil is dry. Prefers evenly moist soil during growing season.',
    light: 'Bright, indirect light is best. Tolerates some shade.',
    humidity: 'Average humidity is fine. Tolerates dry air.',
    temperature: 'Prefers 60-75°F. Tolerates temperature fluctuations.',
    soil: 'Well-draining potting mix.',
    fertilizer: 'Feed monthly during spring and summer with diluted fertilizer.',
    commonIssues: [
      'Brown leaf tips: Fluoride in tap water, low humidity, or over-fertilizing',
      'Yellow leaves: Overwatering or too much direct sun',
      'No baby plantlets: Needs more light or plant is too young',
      'Pale leaves: Needs more light'
    ],
    toxicity: 'Non-toxic to pets',
    tips: [
      'Use distilled or rainwater if tap water causes brown tips',
      'Baby plantlets can be propagated easily',
      'Great air purifier',
      'Very forgiving and easy to grow'
    ]
  },
  'peace lily': {
    watering: 'Water when leaves start to droop slightly. Prefers consistently moist soil.',
    light: 'Low to medium indirect light. Can tolerate low light well.',
    humidity: 'Prefers high humidity (50%+). Mist regularly.',
    temperature: 'Prefers 65-80°F. Keep away from cold drafts.',
    soil: 'Rich, well-draining potting mix.',
    fertilizer: 'Feed every 6 weeks during growing season with diluted fertilizer.',
    commonIssues: [
      'Drooping leaves: Needs water (will perk up quickly after watering)',
      'Brown leaf tips: Low humidity, tap water chemicals, or over-fertilizing',
      'Yellow leaves: Overwatering or aging (normal for old leaves)',
      'No flowers: Needs more light'
    ],
    toxicity: 'Toxic to pets and humans if ingested',
    tips: [
      'Drooping is a reliable indicator it needs water',
      'Prefers to be slightly pot-bound for better flowering',
      'Excellent air purifier',
      'Wipe leaves to keep them glossy'
    ]
  },
  'succulent': {
    watering: 'Water deeply but infrequently. Allow soil to dry completely between waterings.',
    light: 'Bright light with some direct sun. South or west-facing window is ideal.',
    humidity: 'Low humidity preferred. Does not need misting.',
    temperature: 'Prefers 60-80°F. Can tolerate cooler temps.',
    soil: 'Cactus or succulent mix with excellent drainage.',
    fertilizer: 'Feed 2-3 times during spring/summer with diluted cactus fertilizer.',
    commonIssues: [
      'Soft, mushy leaves: Overwatering or rot',
      'Stretched/leggy growth: Needs more light',
      'Shriveled leaves: Underwatering',
      'Brown spots: Sunburn from too much direct sun'
    ],
    toxicity: 'Varies by species - check specific succulent type',
    tips: [
      'Bottom watering helps prevent rot',
      'Terracotta pots help soil dry faster',
      'Most prefer being slightly root-bound',
      'Many can be propagated from leaves'
    ]
  },
  'cactus': {
    watering: 'Water every 2-4 weeks in growing season, monthly in winter. Soil should dry completely.',
    light: 'Bright light with several hours of direct sun daily.',
    humidity: 'Low humidity preferred. Excellent for dry climates.',
    temperature: 'Prefers 65-90°F during day, cooler at night.',
    soil: 'Cactus mix with excellent drainage. Add perlite or sand.',
    fertilizer: 'Feed monthly during spring/summer with diluted cactus fertilizer.',
    commonIssues: [
      'Soft/mushy: Overwatering or rot',
      'Stretched growth: Insufficient light',
      'Shriveled: Severe underwatering',
      'Brown spots: Sunburn (gradual sun exposure needed)'
    ],
    toxicity: 'Generally non-toxic but has sharp spines',
    tips: [
      'Water less in winter when dormant',
      'Handle with thick gloves or newspaper',
      'Can live for decades with proper care',
      'Most need winter rest period to bloom'
    ]
  },
  'fern': {
    watering: 'Keep soil consistently moist but not soggy. Water frequently, especially in warm weather.',
    light: 'Bright, indirect light. Avoid direct sun which can scorch leaves.',
    humidity: 'High humidity essential (60%+). Mist daily or use humidifier.',
    temperature: 'Prefers 60-75°F. Avoid temperature extremes.',
    soil: 'Rich, well-draining mix with peat moss.',
    fertilizer: 'Feed monthly during growing season with diluted liquid fertilizer.',
    commonIssues: [
      'Brown, crispy fronds: Low humidity or underwatering',
      'Yellow fronds: Overwatering or poor drainage',
      'Brown tips: Low humidity or tap water chemicals',
      'Dropping leaves: Dry soil or low humidity'
    ],
    toxicity: 'Generally non-toxic to pets',
    tips: [
      'Bathroom is often ideal due to humidity',
      'Trim dead fronds at base',
      'Use distilled or rainwater for best results',
      'Sensitive to chemicals in tap water'
    ]
  },
  'rubber plant': {
    watering: 'Water when top inch of soil is dry. Prefers evenly moist soil but tolerates some dryness.',
    light: 'Bright, indirect light is ideal. Can tolerate some direct morning sun.',
    humidity: 'Moderate humidity (40-50%). Wipe leaves regularly.',
    temperature: 'Prefers 60-75°F. Keep away from cold drafts.',
    soil: 'Well-draining potting mix.',
    fertilizer: 'Feed monthly during spring and summer with diluted fertilizer.',
    commonIssues: [
      'Dropping leaves: Overwatering, underwatering, or temperature stress',
      'Yellow leaves: Overwatering',
      'Brown edges: Low humidity or underwatering',
      'Leggy growth: Insufficient light'
    ],
    toxicity: 'Toxic to pets and humans (sap can irritate skin)',
    tips: [
      'Wipe leaves with damp cloth to keep glossy',
      'Can grow quite tall - prune to control height',
      'Propagates easily from stem cuttings',
      'Tolerates some neglect'
    ]
  },
  'philodendron': {
    watering: 'Water when top inch of soil is dry. Prefers consistently moist but not soggy soil.',
    light: 'Medium to bright indirect light. Tolerates low light.',
    humidity: 'Prefers 50%+ humidity but adapts to average.',
    temperature: 'Prefers 65-80°F. Keep away from cold drafts.',
    soil: 'Well-draining, rich potting mix.',
    fertilizer: 'Feed monthly during spring and summer with balanced fertilizer.',
    commonIssues: [
      'Yellow leaves: Overwatering',
      'Brown leaf tips: Low humidity or inconsistent watering',
      'Leggy growth: Insufficient light',
      'Drooping: Needs water or too much sun'
    ],
    toxicity: 'Toxic to pets and humans if ingested',
    tips: [
      'Many varieties - climbing and non-climbing',
      'Provide moss pole for climbing varieties',
      'Easy to propagate from cuttings',
      'Very forgiving for beginners'
    ]
  },
  'zz plant': {
    watering: 'Water every 2-3 weeks. Very drought-tolerant. Let soil dry completely between waterings.',
    light: 'Tolerates low light but prefers bright, indirect light.',
    humidity: 'Low humidity is fine. Very adaptable.',
    temperature: 'Prefers 60-75°F. Very adaptable.',
    soil: 'Well-draining potting mix or cactus mix.',
    fertilizer: 'Feed 2-3 times during growing season with diluted fertilizer.',
    commonIssues: [
      'Yellow leaves: Overwatering',
      'Brown leaf tips: Inconsistent watering or low humidity',
      'Slow growth: Normal - ZZ plants grow slowly',
      'Stems falling over: Overwatering or rot'
    ],
    toxicity: 'Toxic to pets and humans if ingested',
    tips: [
      'One of the most low-maintenance plants',
      'Can survive in low light',
      'Stores water in rhizomes',
      'Perfect for beginners or busy people'
    ]
  },
  'zz plant': {
    watering: 'Water every 2-3 weeks. Allow soil to dry completely between waterings. Extremely drought-tolerant.',
    light: 'Tolerates low to bright indirect light. Very adaptable.',
    humidity: 'Low humidity is fine. Very tolerant of dry air.',
    temperature: 'Prefers 60-75°F. Very adaptable to different temperatures.',
    soil: 'Well-draining cactus or succulent mix.',
    fertilizer: 'Feed monthly during growing season with diluted fertilizer.',
    commonIssues: [
      'Yellow leaves: Usually from overwatering',
      'Brown tips: Underwatering or low humidity',
      'Leggy growth: Needs more light',
      'Soft stems: Overwatering or root rot'
    ],
    toxicity: 'Toxic to pets and humans if ingested',
    tips: [
      'One of the easiest houseplants to care for',
      'Can survive in very low light',
      'Grows from rhizomes underground',
      'Perfect for beginners and busy people'
    ]
  },
  'fiddle leaf fig': {
    watering: 'Water when top 2 inches of soil are dry. Prefers consistent moisture but not soggy soil.',
    light: 'Bright, indirect light is essential. Rotate regularly for even growth.',
    humidity: 'Prefers 40-60% humidity. Mist occasionally.',
    temperature: 'Prefers 60-75°F. Sensitive to temperature changes.',
    soil: 'Well-draining potting mix with peat moss.',
    fertilizer: 'Feed monthly during spring and summer.',
    commonIssues: [
      'Brown spots: Overwatering or root rot',
      'Dropping leaves: Environmental stress or inconsistent watering',
      'Yellow leaves: Overwatering or nutrient deficiency',
      'Brown edges: Low humidity or underwatering'
    ],
    toxicity: 'Toxic to pets if ingested',
    tips: [
      'Wipe leaves regularly to remove dust',
      'Very sensitive to changes in environment',
      'Prefers to stay in one spot',
      'Can grow quite tall indoors'
    ]
  },
  'rubber plant': {
    watering: 'Water when top inch of soil is dry. Prefers evenly moist soil in summer, drier in winter.',
    light: 'Bright, indirect light is best. Can tolerate some direct morning sun.',
    humidity: 'Moderate humidity (40-60%). Mist occasionally.',
    temperature: 'Prefers 60-75°F. Keep away from cold drafts.',
    soil: 'Well-draining potting mix.',
    fertilizer: 'Feed monthly during spring and summer.',
    commonIssues: [
      'Dropping leaves: Overwatering, underwatering, or temperature stress',
      'Yellow leaves: Overwatering',
      'Brown leaf edges: Low humidity or fluoride in water',
      'Leggy growth: Insufficient light'
    ],
    toxicity: 'Toxic to pets and humans if ingested',
    tips: [
      'Wipe leaves to keep them shiny',
      'Prune to encourage bushier growth',
      'Can grow very large indoors',
      'Easy to propagate from cuttings'
    ]
  },
  'aloe vera': {
    watering: 'Water every 2-3 weeks. Allow soil to dry completely between waterings.',
    light: 'Bright, indirect light. Can tolerate some direct sun.',
    humidity: 'Low humidity is fine. Very drought-tolerant.',
    temperature: 'Prefers 55-80°F. Sensitive to cold.',
    soil: 'Cactus or succulent mix with excellent drainage.',
    fertilizer: 'Feed sparingly, 2-3 times per year during growing season.',
    commonIssues: [
      'Brown or soft leaves: Overwatering',
      'Thin, curled leaves: Underwatering',
      'Brown tips: Too much direct sun or salt buildup',
      'Slow growth: Normal for aloe'
    ],
    toxicity: 'Toxic to pets if ingested',
    tips: [
      'Gel inside leaves has medicinal properties',
      'Very easy to propagate from pups',
      'Perfect for sunny windowsills',
      'Minimal care required'
    ]
  },
  'philodendron': {
    watering: 'Water when top inch of soil is dry. Prefers consistently moist but not soggy soil.',
    light: 'Medium to bright indirect light. Tolerates lower light.',
    humidity: 'Prefers 60%+ humidity. Mist regularly.',
    temperature: 'Prefers 65-80°F. Keep away from cold drafts.',
    soil: 'Well-draining potting mix with peat moss.',
    fertilizer: 'Feed monthly during spring and summer.',
    commonIssues: [
      'Yellow leaves: Overwatering',
      'Brown leaf tips: Low humidity or underwatering',
      'Leggy growth: Insufficient light',
      'Pale leaves: Too much light'
    ],
    toxicity: 'Toxic to pets and humans if ingested',
    tips: [
      'Easy to propagate in water',
      'Many varieties available (heart-leaf, brasil, etc.)',
      'Climbing varieties benefit from support',
      'Very forgiving and adaptable'
    ]
  },
  'jade plant': {
    watering: 'Water every 2-3 weeks. Allow soil to dry completely between waterings.',
    light: 'Bright light with some direct sun. South or west-facing window is ideal.',
    humidity: 'Low humidity is fine. Very drought-tolerant.',
    temperature: 'Prefers 65-75°F. Can tolerate cooler temperatures.',
    soil: 'Cactus or succulent mix with excellent drainage.',
    fertilizer: 'Feed every 2-3 months during growing season.',
    commonIssues: [
      'Soft, mushy leaves: Overwatering or root rot',
      'Wrinkled leaves: Underwatering',
      'Dropping leaves: Temperature stress or overwatering',
      'Leggy growth: Insufficient light'
    ],
    toxicity: 'Toxic to pets if ingested',
    tips: [
      'Can live for decades with proper care',
      'Pruning encourages branching and bushiness',
      'Easy to propagate from leaves or cuttings',
      'Symbolizes good luck and prosperity'
    ]
  },
  'air plant': {
    watering: 'Mist every 2-3 days or soak in water for 20-30 minutes weekly. Shake off excess water and let dry upside down to prevent rot in the base.',
    light: 'Bright, indirect light is ideal. Can handle some direct morning sun but avoid harsh afternoon sun.',
    humidity: 'Prefers 50-70% humidity. Regular misting helps, especially in dry environments.',
    temperature: 'Prefers 50-90°F. Protect from frost — they are tropical plants.',
    soil: 'No soil needed! Air plants absorb water and nutrients through their leaves (trichomes).',
    fertilizer: 'Mist or soak with bromeliad or tillandsia fertilizer once a month during spring and summer.',
    commonIssues: [
      'Brown, dry leaf tips: Underwatering or too much direct sun',
      'Soft, dark base: Rot from sitting in water — ensure thorough drying after soaking',
      'Curling leaves: Dehydration — increase misting or soak longer',
      'Pale or dull color: Needs more light'
    ],
    toxicity: 'Non-toxic to pets and humans',
    tips: [
      'Always dry upside down after soaking to prevent base rot',
      'Good air circulation is essential',
      'Display on driftwood, in terrariums, or mounted on walls',
      'Produces pups (offsets) after blooming — propagate by separating them'
    ]
  },
  'default': {
    watering: 'Water when top inch of soil is dry. Most houseplants prefer evenly moist soil.',
    light: 'Most houseplants prefer bright, indirect light. Avoid direct midday sun.',
    humidity: 'Average household humidity (40-50%) is suitable for most plants.',
    temperature: 'Most houseplants prefer 65-75°F. Avoid cold drafts and heating vents.',
    soil: 'Use well-draining potting mix appropriate for your plant type.',
    fertilizer: 'Feed during growing season (spring/summer) with diluted fertilizer.',
    commonIssues: [
      'Yellow leaves: Often from overwatering',
      'Brown tips: Low humidity or inconsistent watering',
      'Drooping: Needs water or too much sun',
      'Slow growth: May need more light or nutrients'
    ],
    toxicity: 'Check specific plant species for toxicity information',
    tips: [
      'Research your specific plant type for best care',
      'Observe your plant and adjust care as needed',
      'Most issues come from overwatering',
      'Consistent care is better than perfect care'
    ]
  }
};

export const getPlantCareTips = (plantType) => {
  // Normalize the plant type to lowercase and handle common variations
  const normalizedType = plantType.toLowerCase().trim();
  
  // Check for exact match
  if (plantCareTips[normalizedType]) {
    return plantCareTips[normalizedType];
  }
  
  // Check for partial matches
  for (const [key, tips] of Object.entries(plantCareTips)) {
    if (normalizedType.includes(key) || key.includes(normalizedType)) {
      return tips;
    }
  }
  
  // Return default if no match found
  return plantCareTips.default;
};
