export const isAirPlant = type => /^(?:air\s+plant|tillandsia)(?:\s|$)/i.test(type?.trim() || '');
export const COMMON_PLANTS = [
  'Pothos',
  'Snake Plant',
  'ZZ Plant',
  'Money Tree',
  'Spider Plant',
  'Peace Lily',
  'Monstera',
  'Philodendron',
  'Rubber Plant',
  'Fiddle Leaf Fig',
  'Air Plant',
  'Aloe Vera',
  'Jade Plant',
  'String of Pearls',
  'Bird of Paradise',
  'Calathea',
  'Prayer Plant',
  'Boston Fern',
  'Dracaena',
  'Chinese Evergreen',
  'Anthurium',
  'Bromeliad',
  'Succulent',
  'Cactus',
  'Fern',
  'Other',
];

export const PLANT_EMOJIS = {
  'Pothos': '🌿',
  'Snake Plant': '🐍',
  'ZZ Plant': '⚡',
  'Money Tree': '🌳',
  'Spider Plant': '🕷️',
  'Peace Lily': '🕊️',
  'Monstera': '🍃',
  'Philodendron': '💚',
  'Rubber Plant': '🌱',
  'Fiddle Leaf Fig': '🎋',
  'Air Plant': '🌬️',
  'Aloe Vera': '🌵',
  'Jade Plant': '💎',
  'String of Pearls': '✨',
  'Bird of Paradise': '🦜',
  'Calathea': '🎨',
  'Prayer Plant': '🙏',
  'Boston Fern': '🌿',
  'Dracaena': '🌴',
  'Chinese Evergreen': '🍀',
  'Anthurium': '🌺',
  'Bromeliad': '🍍',
  'Succulent': '🪴',
  'Cactus': '🌵',
  'Fern': '🌿',
  'Other': '➕',
};

export const POT_SIZES = [
  'Small (4-6 inches)',
  'Medium (6-8 inches)',
  'Large (8-10 inches)',
  'Extra Large (10+ inches)',
];

export const POT_SIZE_INFO = {
  'Small (4-6 inches)': { emoji: '🌱', desc: 'Seedlings & small plants' },
  'Medium (6-8 inches)': { emoji: '🪴', desc: 'Most common size' },
  'Large (8-10 inches)': { emoji: '🏺', desc: 'Established plants' },
  'Extra Large (10+ inches)': { emoji: '🌳', desc: 'Statement plants' },
};

export const LOCATIONS = [
  'Living room',
  'Bedroom',
  'Kitchen',
  'Bathroom',
  'Office',
  'Dining room',
  'Hallway',
  'Balcony',
  'Patio',
];

export const LOCATION_EMOJIS = {
  'Living room': '🛋️',
  'Bedroom': '🛏️',
  'Kitchen': '🍳',
  'Bathroom': '🚿',
  'Office': '💼',
  'Dining room': '🍽️',
  'Hallway': '🚪',
  'Balcony': '🌇',
  'Patio': '☀️',
};

export const LIGHT_LEVELS = [
  'Direct sunlight',
  'Bright light with some direct sun',
  'Bright indirect light',
  'Medium light',
  'Low light',
];

export const LIGHT_INFO = {
  'Direct sunlight': { emoji: '☀️', desc: 'Gets direct sun for several hours per day' },
  'Bright light with some direct sun': { emoji: '🌤️', desc: 'Some direct rays during the day' },
  'Bright indirect light': { emoji: '🌤️', desc: 'Bright at the leaves, with no direct rays' },
  'Medium light': { emoji: '⛅', desc: 'Moderate light, including a partly shaded window' },
  'Low light': { emoji: '🌙', desc: 'Dim at the leaves for most of the day' },
};

export const LIGHT_SOURCES = { window: 'Window light', mixed: 'Window + grow light', grow: 'Grow light only' };
export const SOIL_MIXES = { fast: 'Fast-draining', retentive: 'Moisture-retentive' };
export const isOutside = location => ['Balcony', 'Patio'].includes(location);
export const hasLamp = source => source === 'mixed' || source === 'grow';

// Both forms send the same settings. Use null to clear obsolete data on Edit.
export function growingConditions(form) {
  const lightSource = isOutside(form.location) ? null : form.lightSource || null;
  const hours = form.growLightHours;
  const type = form.type === 'Other' ? form.customType : form.type;
  return {
    lightSource,
    growLightHours: hasLamp(lightSource) && hours != null && hours !== '' ? Number(hours) : null,
    soilMix: isAirPlant(type) ? null : form.soilMix || null,
  };
}

export function lightSetup({ lightSource, growLightHours }) {
  const source = LIGHT_SOURCES[lightSource];
  if (!source) return null;
  return hasLamp(lightSource) && growLightHours != null ? `${source} · ${growLightHours} h/day` : source;
}
