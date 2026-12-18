export const SUPPORTED_LANGUAGES = ['en', 'ru', 'uz'];

export const LANGUAGE_LABELS = {
  uz: { code: 'uz', flag: '🇺🇿', nativeName: "O'zbekcha", englishName: 'Uzbek' },
  ru: { code: 'ru', flag: '🇷🇺', nativeName: 'Русский', englishName: 'Russian' },
  en: { code: 'en', flag: '🇬🇧', nativeName: 'English', englishName: 'English' },
};

export const COMIC_CATEGORIES = [
  { slug: 'spider-man', name: 'Spider-Man', accentColor: '#E62429' },
  { slug: 'iron-man', name: 'Iron Man', accentColor: '#D97706' },
  { slug: 'avengers', name: 'Avengers', accentColor: '#DC2626' },
  { slug: 'x-men', name: 'X-Men', accentColor: '#EAB308' },
  { slug: 'thor', name: 'Thor', accentColor: '#3B82F6' },
  { slug: 'captain-america', name: 'Captain America', accentColor: '#2563EB' },
  { slug: 'hulk', name: 'Hulk', accentColor: '#16A34A' },
  { slug: 'doctor-strange', name: 'Doctor Strange', accentColor: '#9333EA' },
  { slug: 'deadpool', name: 'Deadpool', accentColor: '#B91C1C' },
  { slug: 'fantastic-four', name: 'Fantastic Four', accentColor: '#0284C7' },
  { slug: 'guardians-of-the-galaxy', name: 'Guardians of the Galaxy', accentColor: '#7C3AED' },
  { slug: 'venom', name: 'Venom', accentColor: '#52525B' },
  { slug: 'black-panther', name: 'Black Panther', accentColor: '#6D28D9' },
  { slug: 'daredevil', name: 'Daredevil', accentColor: '#991B1B' },
  { slug: 'other-marvel-characters', name: 'Other Marvel Characters', accentColor: '#EA580C' },
];

export const AI_ART_STYLES = [
  {
    id: 'classic-marvel',
    name: 'Classic Marvel-inspired comic art',
    promptSuffix: 'classic 1960s-1990s bronze-age superhero comic book illustration, bold ink outlines, halftone dot shading, vibrant primary colors, dynamic Kirby-inspired action composition',
  },
  {
    id: 'modern-comic',
    name: 'Modern comic book art',
    promptSuffix: 'modern digital superhero comic book art, crisp dynamic linework, rich cel shading, cinematic lighting, high-contrast color grading',
  },
  {
    id: 'cinematic-superhero',
    name: 'Cinematic superhero art',
    promptSuffix: 'cinematic concept art comic panel, dramatic rim lighting, atmospheric depth, detailed textures, blockbuster superhero movie frame aesthetic',
  },
  {
    id: 'anime-comic',
    name: 'Anime-inspired comic art',
    promptSuffix: 'anime-inspired superhero manga comic style, expressive dynamic speed lines, sharp cel-shaded highlights, vivid stylized action poses',
  },
  {
    id: 'dark-graphic-novel',
    name: 'Dark graphic novel style',
    promptSuffix: 'dark noir graphic novel illustration, heavy ink shadows, gritty atmospheric rain and neon contrast, moody dramatic framing',
  },
];

export const STORY_GENRES = [
  'Action & Adventure',
  'Sci-Fi & Cosmic',
  'Noir & Mystery',
  'Multiverse Epic',
  'Team-Up',
  'Origin Story',
  'Mystic & Supernatural',
];

export const AI_FAN_CONTENT_DISCLAIMER = {
  en: 'Fan-created AI comic inspired by superhero storytelling. Not an official Marvel Comics publication.',
  ru: 'Фанатский ИИ-комикс, вдохновлённый супергеройскими историями. Не является официальным изданием Marvel Comics.',
  uz: "Superqahramon hikoyalaridan ilhomlangan muxlislar uchun AI komiks. Rasmiy Marvel Comics nashri emas.",
};

export const AI_CREATOR_LIMITS = {
  minPages: 1,
  maxPages: 6,
  minPanelsPerPage: 2,
  maxPanelsPerPage: 4,
  maxPromptLength: 1500,
  maxTitleLength: 120,
};

export const CHARACTER_TYPES = ['HERO', 'VILLAIN', 'ANTIHERO', 'TEAM', 'OTHER'];

export const GENERATION_STATUSES = ['QUEUED', 'WRITING', 'ILLUSTRATING', 'READY', 'FAILED'];
export const GENERATION_ACTIVE_STATUSES = ['QUEUED', 'WRITING', 'ILLUSTRATING'];

export const AI_CHARACTER_LIMITS = {
  maxSelectedCharacters: 6,
  maxCustomCharacters: 3,
  maxCustomNameLength: 40,
  maxCustomDescriptionLength: 240,
};

export const DISPLAY_NAME_LIMITS = { min: 2, max: 50 };

export const COMIC_SORTS = ['popular', 'newest', 'alpha'];
