import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { COMIC_CATEGORIES } from '../shared/constants.js';
import {
  buildCharacterPortraitSvg,
  buildComicCoverSvg,
  buildComicPageSvg,
  writeSeedSvg,
} from './artworkGenerator.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const prisma = new PrismaClient();
// Seed artwork is a static asset of the client (served at /uploads/seed/* by Vercel/Vite).
const SEED_UPLOAD_DIR = path.resolve(__dirname, '../client/public/uploads/seed');

const CHARACTERS_DATA = [
  {
    slug: 'spider-man',
    name: 'Spider-Man',
    alias: 'Peter Parker',
    description: 'Bitten by a radioactive spider, Peter Parker defends New York with agility, genius intellect, and unshakable responsibility.',
    accentColor: '#E62429',
    isTrending: true,
  },
  {
    slug: 'iron-man',
    name: 'Iron Man',
    alias: 'Tony Stark',
    description: 'Genius inventor and armored Avenger who continuously upgrades bleeding-edge Stark tech to safeguard Earth.',
    accentColor: '#D97706',
    isTrending: true,
  },
  {
    slug: 'captain-america',
    name: 'Captain America',
    alias: 'Steve Rogers',
    description: 'Super-soldier sentinel of liberty armed with an indestructible vibranium shield and unwavering tactical command.',
    accentColor: '#2563EB',
    isTrending: true,
  },
  {
    slug: 'thor',
    name: 'Thor',
    alias: 'Odinson',
    description: 'God of Thunder and wielder of Mjolnir, defending the Nine Realms from cosmic and mythic threats.',
    accentColor: '#3B82F6',
    isTrending: true,
  },
  {
    slug: 'hulk',
    name: 'Hulk',
    alias: 'Bruce Banner',
    description: 'Gamma-powered titan whose boundless strength surges alongside his inner struggle for control.',
    accentColor: '#16A34A',
    isTrending: false,
  },
  {
    slug: 'doctor-strange',
    name: 'Doctor Strange',
    alias: 'Stephen Strange',
    description: 'Sorcerer Supreme safeguarding Earth against extradimensional mystic incursions from the Sanctum Sanctorum.',
    accentColor: '#9333EA',
    isTrending: true,
  },
  {
    slug: 'black-panther',
    name: 'Black Panther',
    alias: "T'Challa",
    description: 'King and protector of Wakanda combining Vibranium mastery, martial arts, and royal strategic brilliance.',
    accentColor: '#6D28D9',
    isTrending: true,
  },
  {
    slug: 'wolverine',
    name: 'Wolverine',
    alias: 'Logan',
    description: 'Adamantium-clawed mutant survivor with heightened senses and fierce loyalty to the X-Men.',
    accentColor: '#EAB308',
    isTrending: true,
  },
  {
    slug: 'deadpool',
    name: 'Deadpool',
    alias: 'Wade Wilson',
    description: 'Unpredictable mercenary with an accelerated healing factor, twin katanas, and relentless fourth-wall wit.',
    accentColor: '#B91C1C',
    isTrending: true,
  },
  {
    slug: 'venom',
    name: 'Venom',
    alias: 'Eddie Brock',
    description: 'Symbiotic lethal protector walking the razor edge between ferocious anti-hero and cosmic threat.',
    accentColor: '#52525B',
    isTrending: false,
  },
  {
    slug: 'daredevil',
    name: 'Daredevil',
    alias: 'Matt Murdock',
    description: "Blind attorney by day and fearless acrobat of Hell's Kitchen by night, guided by radar sense.",
    accentColor: '#991B1B',
    isTrending: false,
  },
  {
    slug: 'star-lord',
    name: 'Star-Lord',
    alias: 'Peter Quill',
    description: 'Outlaw-turned-captain leading the Guardians of the Galaxy across treacherous deep-space sectors.',
    accentColor: '#7C3AED',
    isTrending: false,
  },
  {
    slug: 'mister-fantastic',
    name: 'Mister Fantastic',
    alias: 'Reed Richards',
    description: 'Polymath pioneer and leader of the Fantastic Four exploring impossible dimensions and quantum anomalies.',
    accentColor: '#0284C7',
    isTrending: false,
  },
  {
    slug: 'scarlet-witch',
    name: 'Scarlet Witch',
    alias: 'Wanda Maximoff',
    description: 'Wielder of Chaos Magic capable of reshaping probability and reality across the multiverse.',
    accentColor: '#DC2626',
    isTrending: true,
  },
  {
    slug: 'thanos',
    name: 'Thanos',
    alias: 'The Mad Titan',
    description: 'Formidable cosmic warlord obsessed with Infinity artifacts and absolute galactic dominion.',
    accentColor: '#7E22CE',
    isTrending: false,
  },
  {
    slug: 'silver-surfer',
    name: 'Silver Surfer',
    alias: 'Norrin Radd',
    description: 'Cosmic wanderer riding the spaceways on the Power Cosmic, herald of worlds beyond stars.',
    accentColor: '#64748B',
    isTrending: false,
  },
];

const COMICS_DATA = [
  {
    slug: 'amazing-spider-man-neon-web',
    title: 'Amazing Spider-Man: Neon Web',
    description: "When an Oscorp quantum grid destabilizes Midtown Manhattan, Spider-Man must outsmart a cyber-enhanced Sinister syndicate before midnight.",
    categorySlug: 'spider-man',
    characterSlugs: ['spider-man', 'iron-man'],
    releaseYear: 2025,
    issueNumber: 1,
    genre: 'Action & Adventure',
    series: 'Amazing Spider-Man',
    author: 'Dan Slott',
    illustrator: 'Sara Pichelli',
    popularity: 990,
    isFeatured: true,
    accentColor: '#E62429',
    pageCount: 6,
  },
  {
    slug: 'spider-man-brooklyn-eclipse',
    title: 'Spider-Man: Brooklyn Eclipse',
    description: 'A strange dimensional rift opens above Brooklyn Bridge, forcing Spider-Man to protect civilians as shadows from another universe spill through.',
    categorySlug: 'spider-man',
    characterSlugs: ['spider-man', 'doctor-strange'],
    releaseYear: 2024,
    issueNumber: 14,
    genre: 'Multiverse Epic',
    series: 'Spider-Verse Chronicles',
    author: 'Saladin Ahmed',
    illustrator: 'Pepe Larraz',
    popularity: 910,
    isFeatured: false,
    accentColor: '#E62429',
    pageCount: 6,
  },
  {
    slug: 'invincible-iron-man-arc-protocol',
    title: 'Invincible Iron Man: Arc Protocol',
    description: 'Tony Stark uncovers a rogue AI inside Stark Satellite Alpha that hijacks armored drones across Europe. Only the Model-72 suit can stop it.',
    categorySlug: 'iron-man',
    characterSlugs: ['iron-man'],
    releaseYear: 2025,
    issueNumber: 5,
    genre: 'Sci-Fi & Cosmic',
    series: 'Invincible Iron Man',
    author: 'Gerry Duggan',
    illustrator: 'Juan Frigeri',
    popularity: 950,
    isFeatured: true,
    accentColor: '#D97706',
    pageCount: 6,
  },
  {
    slug: 'avengers-infinity-convergence',
    title: 'Avengers: Infinity Convergence',
    description: 'Earth’s Mightiest Heroes assemble across orbit and Wakanda when Thanos breaches the astral seal for a lost Infinity remnant.',
    categorySlug: 'avengers',
    characterSlugs: ['iron-man', 'captain-america', 'thor', 'black-panther', 'thanos'],
    releaseYear: 2025,
    issueNumber: 1,
    genre: 'Multiverse Epic',
    series: 'Avengers: Convergence',
    author: 'Jed MacKay',
    illustrator: 'Carlos Villa',
    popularity: 980,
    isFeatured: true,
    accentColor: '#DC2626',
    pageCount: 6,
  },
  {
    slug: 'avengers-manhattan-siege',
    title: 'Avengers: Manhattan Siege',
    description: 'Beneath Stark Tower, an ancient Leviathan engine awakens. Captain America and Hulk lead a desperate counter-assault.',
    categorySlug: 'avengers',
    characterSlugs: ['captain-america', 'hulk', 'iron-man'],
    releaseYear: 2023,
    issueNumber: 22,
    genre: 'Action & Adventure',
    series: 'Earth Mightiest',
    author: 'Jason Aaron',
    illustrator: 'Ed McGuinness',
    popularity: 860,
    isFeatured: false,
    accentColor: '#DC2626',
    pageCount: 6,
  },
  {
    slug: 'uncanny-x-men-krakoa-dawn',
    title: 'Uncanny X-Men: Krakoa Dawn',
    description: 'Wolverine and the X-Men infiltrate an orbital Sentinel foundry to rescue young mutants before the protocol goes live.',
    categorySlug: 'x-men',
    characterSlugs: ['wolverine', 'scarlet-witch'],
    releaseYear: 2024,
    issueNumber: 3,
    genre: 'Sci-Fi & Cosmic',
    series: 'Uncanny X-Men',
    author: 'Gail Simone',
    illustrator: 'David Marquez',
    popularity: 925,
    isFeatured: true,
    accentColor: '#EAB308',
    pageCount: 6,
  },
  {
    slug: 'thor-storm-over-asgard',
    title: 'Thor: Storm Over Asgard',
    description: 'A frost storm older than Odin freezes the Bifrost. Thor journeys beyond Helheim with Mjolnir blazing to reignite the Eternal Flame.',
    categorySlug: 'thor',
    characterSlugs: ['thor'],
    releaseYear: 2024,
    issueNumber: 8,
    genre: 'Mystic & Supernatural',
    series: 'Immortal Thor',
    author: 'Al Ewing',
    illustrator: 'Martin Coccolo',
    popularity: 880,
    isFeatured: false,
    accentColor: '#3B82F6',
    pageCount: 6,
  },
  {
    slug: 'captain-america-sentinel-shadow',
    title: 'Captain America: Sentinel Shadow',
    description: 'Steve Rogers uncovers a 1945 Hydra vault beneath Berlin still broadcasting encrypted orders into modern intelligence networks.',
    categorySlug: 'captain-america',
    characterSlugs: ['captain-america'],
    releaseYear: 2023,
    issueNumber: 12,
    genre: 'Noir & Mystery',
    series: 'Captain America: Sentinel',
    author: 'J. Michael Straczynski',
    illustrator: 'Jesus Saiz',
    popularity: 845,
    isFeatured: false,
    accentColor: '#2563EB',
    pageCount: 6,
  },
  {
    slug: 'immortal-hulk-gamma-horizon',
    title: 'Immortal Hulk: Gamma Horizon',
    description: 'Deep in the Nevada desert, a subterranean reactor triggers a new gamma storm, forcing Bruce Banner to confront the Titan within.',
    categorySlug: 'hulk',
    characterSlugs: ['hulk'],
    releaseYear: 2022,
    issueNumber: 40,
    genre: 'Action & Adventure',
    series: 'Immortal Hulk',
    author: 'Phillip Kennedy Johnson',
    illustrator: 'Nic Klein',
    popularity: 830,
    isFeatured: false,
    accentColor: '#16A34A',
    pageCount: 6,
  },
  {
    slug: 'doctor-strange-sanctum-fracture',
    title: 'Doctor Strange: Sanctum Fracture',
    description: 'When the Eye of Agamotto fractures into seven mirrors, Doctor Strange and Scarlet Witch race across astral dimensions to mend reality.',
    categorySlug: 'doctor-strange',
    characterSlugs: ['doctor-strange', 'scarlet-witch'],
    releaseYear: 2025,
    issueNumber: 2,
    genre: 'Mystic & Supernatural',
    series: 'Doctor Strange',
    author: 'Jed MacKay',
    illustrator: 'Pasqual Ferry',
    popularity: 935,
    isFeatured: true,
    accentColor: '#9333EA',
    pageCount: 6,
  },
  {
    slug: 'deadpool-mercenary-mayhem',
    title: 'Deadpool: Mercenary Mayhem',
    description: 'Wade Wilson steals a cursed time-bracelet by accident and must team up with Spider-Man to fix seventeen timelines before lunch.',
    categorySlug: 'deadpool',
    characterSlugs: ['deadpool', 'spider-man'],
    releaseYear: 2024,
    issueNumber: 7,
    genre: 'Team-Up',
    series: 'Deadpool Unchained',
    author: 'Cody Ziglar',
    illustrator: 'Rogê Antônio',
    popularity: 905,
    isFeatured: false,
    accentColor: '#B91C1C',
    pageCount: 6,
  },
  {
    slug: 'fantastic-four-negative-zone',
    title: 'Fantastic Four: Negative Zone Gate',
    description: 'Reed Richards calibrates a subspace gateway at the Baxter Building, only for cosmic raiders from the Negative Zone to breach Manhattan.',
    categorySlug: 'fantastic-four',
    characterSlugs: ['mister-fantastic', 'silver-surfer'],
    releaseYear: 2024,
    issueNumber: 19,
    genre: 'Sci-Fi & Cosmic',
    series: 'Fantastic Four',
    author: 'Ryan North',
    illustrator: 'Iban Coello',
    popularity: 820,
    isFeatured: false,
    accentColor: '#0284C7',
    pageCount: 6,
  },
  {
    slug: 'guardians-knowhere-heist',
    title: 'Guardians of the Galaxy: Knowhere Heist',
    description: 'Star-Lord and the Guardians pull off an impossible vault heist inside Knowhere before Nova Corps cruisers lock down the sector.',
    categorySlug: 'guardians-of-the-galaxy',
    characterSlugs: ['star-lord', 'thanos'],
    releaseYear: 2023,
    issueNumber: 9,
    genre: 'Sci-Fi & Cosmic',
    series: 'Guardians Cosmic',
    author: 'Collin Kelly',
    illustrator: 'Kev Walker',
    popularity: 855,
    isFeatured: false,
    accentColor: '#7C3AED',
    pageCount: 6,
  },
  {
    slug: 'venom-lethal-symbiote',
    title: 'Venom: Lethal Symbiote',
    description: 'A rogue symbiote hive awakens beneath San Francisco docks, pushing Eddie Brock and Venom to unleash their wildest form.',
    categorySlug: 'venom',
    characterSlugs: ['venom', 'spider-man'],
    releaseYear: 2024,
    issueNumber: 11,
    genre: 'Noir & Mystery',
    series: 'Venom: Lethal Protector',
    author: 'Al Ewing',
    illustrator: 'Bryan Hitch',
    popularity: 895,
    isFeatured: false,
    accentColor: '#52525B',
    pageCount: 6,
  },
  {
    slug: 'black-panther-wakanda-crown',
    title: 'Black Panther: Crown of Vibranium',
    description: "In the hidden valleys of Birnin Zana, T'Challa defends Wakanda's Vibranium heart from mercenaries armed with reverse-engineered tech.",
    categorySlug: 'black-panther',
    characterSlugs: ['black-panther'],
    releaseYear: 2025,
    issueNumber: 4,
    genre: 'Action & Adventure',
    series: 'Black Panther',
    author: 'Eve L. Ewing',
    illustrator: 'Chris Allen',
    popularity: 920,
    isFeatured: true,
    accentColor: '#6D28D9',
    pageCount: 6,
  },
  {
    slug: 'daredevil-crimson-rain',
    title: "Daredevil: Crimson Rain",
    description: "Rain hammers Hell's Kitchen as Matt Murdock follows an echoing heartbeat through criminal syndicates to clear an innocent client.",
    categorySlug: 'daredevil',
    characterSlugs: ['daredevil'],
    releaseYear: 2023,
    issueNumber: 6,
    genre: 'Noir & Mystery',
    series: 'Daredevil: Red Fist',
    author: 'Chip Zdarsky',
    illustrator: 'Marco Checchetto',
    popularity: 870,
    isFeatured: false,
    accentColor: '#991B1B',
    pageCount: 6,
  },
  {
    slug: 'silver-surfer-cosmic-requiem',
    title: 'Silver Surfer: Cosmic Requiem',
    description: 'Gliding across dying stars at the edge of Andromeda, the Silver Surfer confronts a planet-devouring herald from an elder cosmos.',
    categorySlug: 'other-marvel-characters',
    characterSlugs: ['silver-surfer'],
    releaseYear: 2021,
    issueNumber: 1,
    genre: 'Sci-Fi & Cosmic',
    series: 'Cosmic Requiem',
    author: 'Dan Slott',
    illustrator: 'Michael Allred',
    popularity: 810,
    isFeatured: false,
    accentColor: '#EA580C',
    pageCount: 6,
  },
  {
    slug: 'scarlet-witch-chaos-tapestry',
    title: 'Scarlet Witch: Chaos Tapestry',
    description: 'At the Last Door between worlds, Wanda Maximoff weaves unstable Chaos Magic to rescue trapped souls from a collapsing timeline.',
    categorySlug: 'other-marvel-characters',
    characterSlugs: ['scarlet-witch', 'doctor-strange'],
    releaseYear: 2025,
    issueNumber: 10,
    genre: 'Mystic & Supernatural',
    series: 'Scarlet Witch',
    author: 'Steve Orlando',
    illustrator: 'Sara Pichelli',
    popularity: 890,
    isFeatured: false,
    accentColor: '#DC2626',
    pageCount: 6,
  },
];

async function seed() {
  console.log('⚡ Seeding Marvel Comics database and comic artwork...');

  // 1. Seed Categories (all 15)
  const categoryMap = new Map();
  for (let i = 0; i < COMIC_CATEGORIES.length; i++) {
    const cat = COMIC_CATEGORIES[i];
    const coverSvg = buildComicCoverSvg({
      title: cat.name,
      series: 'Marvel Category',
      issueNumber: i + 1,
      releaseYear: 2025,
      accentColor: cat.accentColor,
      heroName: cat.name,
      author: 'Marvel Digital Archive',
    });
    const coverUrl = writeSeedSvg(SEED_UPLOAD_DIR, `cat-${cat.slug}.svg`, coverSvg);

    const record = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {
        name: cat.name,
        accentColor: cat.accentColor,
        coverUrl,
        sortOrder: i + 1,
        description: `Explore all ${cat.name} issues, team-ups, and legendary storylines.`,
      },
      create: {
        slug: cat.slug,
        name: cat.name,
        accentColor: cat.accentColor,
        coverUrl,
        sortOrder: i + 1,
        description: `Explore all ${cat.name} issues, team-ups, and legendary storylines.`,
      },
    });
    categoryMap.set(cat.slug, record);
  }

  // 2. Seed Characters
  const characterMap = new Map();
  for (const ch of CHARACTERS_DATA) {
    const portraitSvg = buildCharacterPortraitSvg(ch);
    const imageUrl = writeSeedSvg(SEED_UPLOAD_DIR, `char-${ch.slug}.svg`, portraitSvg);

    const record = await prisma.character.upsert({
      where: { slug: ch.slug },
      update: {
        name: ch.name,
        alias: ch.alias,
        description: ch.description,
        accentColor: ch.accentColor,
        isTrending: ch.isTrending,
        imageUrl,
      },
      create: {
        slug: ch.slug,
        name: ch.name,
        alias: ch.alias,
        description: ch.description,
        accentColor: ch.accentColor,
        isTrending: ch.isTrending,
        imageUrl,
      },
    });
    characterMap.set(ch.slug, record);
  }

  // 3. Seed Comics & Pages
  for (const item of COMICS_DATA) {
    const category = categoryMap.get(item.categorySlug);
    const primaryChar = characterMap.get(item.characterSlugs[0]);
    const heroName = primaryChar?.name || category?.name || 'Marvel';

    const coverSvg = buildComicCoverSvg({
      title: item.title,
      series: item.series,
      issueNumber: item.issueNumber,
      releaseYear: item.releaseYear,
      accentColor: item.accentColor,
      heroName,
      author: item.author,
    });
    const coverUrl = writeSeedSvg(SEED_UPLOAD_DIR, `cover-${item.slug}.svg`, coverSvg);

    const comic = await prisma.comic.upsert({
      where: { slug: item.slug },
      update: {
        title: item.title,
        description: item.description,
        coverUrl,
        releaseYear: item.releaseYear,
        issueNumber: item.issueNumber,
        genre: item.genre,
        series: item.series,
        author: item.author,
        illustrator: item.illustrator,
        popularity: item.popularity,
        isFeatured: item.isFeatured,
        pageCount: item.pageCount,
        categoryId: category.id,
      },
      create: {
        slug: item.slug,
        title: item.title,
        description: item.description,
        coverUrl,
        releaseYear: item.releaseYear,
        issueNumber: item.issueNumber,
        genre: item.genre,
        series: item.series,
        author: item.author,
        illustrator: item.illustrator,
        popularity: item.popularity,
        isFeatured: item.isFeatured,
        pageCount: item.pageCount,
        categoryId: category.id,
      },
    });

    // Replace character links
    await prisma.comicCharacter.deleteMany({ where: { comicId: comic.id } });
    for (const cSlug of item.characterSlugs) {
      const charRec = characterMap.get(cSlug);
      if (charRec) {
        await prisma.comicCharacter.create({
          data: { comicId: comic.id, characterId: charRec.id },
        });
      }
    }

    // Create/refresh pages
    await prisma.comicPage.deleteMany({ where: { comicId: comic.id } });
    for (let p = 1; p <= item.pageCount; p++) {
      const pageSvg = buildComicPageSvg({
        title: item.title,
        pageNumber: p,
        totalPages: item.pageCount,
        heroName,
        accentColor: item.accentColor,
      });
      const pageUrl = writeSeedSvg(SEED_UPLOAD_DIR, `page-${item.slug}-${p}.svg`, pageSvg);
      await prisma.comicPage.create({
        data: {
          comicId: comic.id,
          pageNumber: p,
          imageUrl: pageUrl,
          caption: `${item.title} — Page ${p}`,
        },
      });
    }
  }

  console.log(`✅ Seeded ${COMIC_CATEGORIES.length} categories, ${CHARACTERS_DATA.length} characters, and ${COMICS_DATA.length} multi-page comics.`);
}

seed()
  .catch((err) => {
    console.error('❌ Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

