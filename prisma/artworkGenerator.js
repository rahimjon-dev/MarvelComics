import fs from 'node:fs';
import path from 'node:path';

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrapLines(text, maxChars = 22) {
  const words = String(text || '').split(/\s+/);
  const lines = [];
  let current = '';
  for (const w of words) {
    if ((current + ' ' + w).trim().length <= maxChars) {
      current = (current + ' ' + w).trim();
    } else {
      if (current) lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function buildComicCoverSvg({
  title,
  series,
  issueNumber,
  releaseYear,
  accentColor = '#E62429',
  heroName = 'MARVEL',
  author = 'Stan & Jack',
}) {
  const titleLines = wrapLines(title.toUpperCase(), 16).slice(0, 3);
  const titleSvg = titleLines
    .map(
      (line, idx) =>
        `<text x="40" y="${465 + idx * 54}" font-family="Impact, 'Arial Black', sans-serif" font-size="48" font-weight="900" fill="#FFFFFF" letter-spacing="1.5" stroke="#090909" stroke-width="4" paint-order="stroke">${escapeXml(line)}</text>`,
    )
    .join('\n');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 900" width="600" height="900">
  <defs>
    <linearGradient id="bgGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0B0B0D"/>
      <stop offset="55%" stop-color="${escapeXml(accentColor)}"/>
      <stop offset="100%" stop-color="#090909"/>
    </linearGradient>
    <radialGradient id="burst" cx="50%" cy="42%" r="55%">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.28"/>
      <stop offset="50%" stop-color="${escapeXml(accentColor)}" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="#090909" stop-opacity="0.95"/>
    </radialGradient>
    <pattern id="halftone" width="12" height="12" patternUnits="userSpaceOnUse">
      <circle cx="6" cy="6" r="2" fill="#FFFFFF" fill-opacity="0.08"/>
    </pattern>
  </defs>

  <rect width="600" height="900" fill="url(#bgGrad)"/>
  <rect width="600" height="900" fill="url(#burst)"/>
  <rect width="600" height="900" fill="url(#halftone)"/>

  <!-- Dynamic comic rays -->
  <g opacity="0.16" fill="#FFFFFF">
    <polygon points="300,370 0,120 120,0"/>
    <polygon points="300,370 480,0 600,120"/>
    <polygon points="300,370 600,520 600,720"/>
    <polygon points="300,370 0,720 0,520"/>
  </g>

  <!-- Central Emblem Silhouette -->
  <circle cx="300" cy="340" r="155" fill="#090909" fill-opacity="0.72" stroke="${escapeXml(accentColor)}" stroke-width="6"/>
  <circle cx="300" cy="340" r="132" fill="none" stroke="#FFFFFF" stroke-opacity="0.2" stroke-width="2" stroke-dasharray="10 8"/>
  <polygon points="300,205 342,300 445,305 365,372 392,472 300,415 208,472 235,372 155,305 258,300" fill="${escapeXml(accentColor)}" fill-opacity="0.88" stroke="#FFFFFF" stroke-width="3"/>
  <text x="300" y="352" text-anchor="middle" font-family="Impact, 'Arial Black', sans-serif" font-size="30" fill="#FFFFFF" letter-spacing="2">${escapeXml(heroName.toUpperCase().slice(0, 14))}</text>

  <!-- Top Marvel Masthead -->
  <rect x="0" y="0" width="600" height="122" fill="#090909" fill-opacity="0.92"/>
  <rect x="28" y="24" width="175" height="68" rx="4" fill="#E62429"/>
  <text x="115" y="74" text-anchor="middle" font-family="Impact, 'Arial Black', sans-serif" font-size="44" fill="#FFFFFF" letter-spacing="2">MARVEL</text>

  <!-- Issue Corner Box -->
  <rect x="468" y="24" width="104" height="74" rx="6" fill="#141414" stroke="#E62429" stroke-width="2.5"/>
  <text x="520" y="48" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="700" fill="#A1A1AA">ISSUE</text>
  <text x="520" y="82" text-anchor="middle" font-family="Impact, sans-serif" font-size="34" fill="#FFFFFF">#${escapeXml(issueNumber)}</text>

  <text x="220" y="54" font-family="Arial, sans-serif" font-size="16" font-weight="800" fill="#E62429" letter-spacing="2">${escapeXml(series.toUpperCase().slice(0, 26))}</text>
  <text x="220" y="80" font-family="Arial, sans-serif" font-size="14" font-weight="600" fill="#A1A1AA">COLLECTOR DIGITAL EDITION • ${escapeXml(releaseYear)}</text>

  <!-- Bottom Title Banner -->
  <rect x="0" y="405" width="600" height="495" fill="url(#burst)" opacity="0.25"/>
  <rect x="24" y="410" width="552" height="456" rx="14" fill="#090909" fill-opacity="0.78" stroke="#FFFFFF" stroke-opacity="0.14"/>
  <rect x="40" y="418" width="90" height="6" rx="3" fill="${escapeXml(accentColor)}"/>

  ${titleSvg}

  <line x1="40" y1="680" x2="560" y2="680" stroke="#FFFFFF" stroke-opacity="0.18" stroke-width="1.5"/>
  <text x="40" y="725" font-family="Arial, sans-serif" font-size="18" font-weight="700" fill="#FFFFFF">${escapeXml(heroName.toUpperCase())}</text>
  <text x="40" y="758" font-family="Arial, sans-serif" font-size="15" fill="#A1A1AA">Written by ${escapeXml(author)}</text>

  <!-- Barcode / Digital Stamp -->
  <rect x="40" y="790" width="140" height="52" rx="4" fill="#FFFFFF"/>
  <g fill="#090909">
    <rect x="50" y="798" width="4" height="36"/><rect x="58" y="798" width="2" height="36"/>
    <rect x="64" y="798" width="6" height="36"/><rect x="74" y="798" width="3" height="36"/>
    <rect x="82" y="798" width="5" height="36"/><rect x="92" y="798" width="2" height="36"/>
    <rect x="98" y="798" width="7" height="36"/><rect x="110" y="798" width="3" height="36"/>
    <rect x="118" y="798" width="4" height="36"/><rect x="128" y="798" width="6" height="36"/>
    <rect x="140" y="798" width="3" height="36"/><rect x="148" y="798" width="5" height="36"/>
    <rect x="158" y="798" width="4" height="36"/><rect x="166" y="798" width="3" height="36"/>
  </g>
  <text x="560" y="824" text-anchor="end" font-family="Arial, sans-serif" font-size="13" font-weight="700" fill="#E62429">MARVEL DIGITAL VAULT</text>
</svg>`;
}

export function buildCharacterPortraitSvg({ name, alias, accentColor = '#E62429' }) {
  const initials = name
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">
  <defs>
    <radialGradient id="cbg" cx="50%" cy="40%" r="65%">
      <stop offset="0%" stop-color="${escapeXml(accentColor)}" stop-opacity="0.75"/>
      <stop offset="100%" stop-color="#090909"/>
    </radialGradient>
  </defs>
  <rect width="400" height="400" fill="#090909"/>
  <rect width="400" height="400" fill="url(#cbg)"/>
  <circle cx="200" cy="165" r="88" fill="#141414" stroke="${escapeXml(accentColor)}" stroke-width="5"/>
  <text x="200" y="186" text-anchor="middle" font-family="Impact, sans-serif" font-size="68" fill="#FFFFFF" letter-spacing="3">${escapeXml(initials)}</text>
  <rect x="24" y="286" width="352" height="86" rx="12" fill="#090909" fill-opacity="0.86" stroke="#FFFFFF" stroke-opacity="0.16"/>
  <text x="200" y="324" text-anchor="middle" font-family="Impact, sans-serif" font-size="28" fill="#FFFFFF" letter-spacing="1.5">${escapeXml(name.toUpperCase())}</text>
  <text x="200" y="352" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" fill="#A1A1AA">${escapeXml(alias || 'Marvel Universe Hero')}</text>
</svg>`;
}

export function buildComicPageSvg({
  title,
  pageNumber,
  totalPages,
  heroName,
  accentColor = '#E62429',
  scenes = [],
}) {
  const defaultScenes = [
    {
      narration: `PAGE ${pageNumber} — NEW YORK SKYLINE`,
      dialogue: `${heroName}: Stay sharp! Energy spikes detected across Midtown!`,
      sfx: 'KRAAK!',
    },
    {
      narration: 'TACTICAL ENGAGEMENT',
      dialogue: `We hold the line right here — no innocent lives get caught in the crossfire!`,
      sfx: 'THWIP-BOOM!',
    },
    {
      narration: pageNumber === totalPages ? 'TO BE CONTINUED...' : 'MOMENTUM SHIFTS',
      dialogue:
        pageNumber === totalPages
          ? `The battle is won, yet a deeper multiverse signal awakens...`
          : `All systems at maximum output. Time to finish this strike!`,
      sfx: 'WHOOSH!',
    },
  ];

  const panels = [0, 1, 2].map((i) => scenes[i] || defaultScenes[i]);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1200" width="800" height="1200">
  <defs>
    <linearGradient id="pbg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#141414"/>
      <stop offset="100%" stop-color="#090909"/>
    </linearGradient>
    <pattern id="dots" width="14" height="14" patternUnits="userSpaceOnUse">
      <circle cx="7" cy="7" r="1.8" fill="#FFFFFF" fill-opacity="0.06"/>
    </pattern>
  </defs>

  <rect width="800" height="1200" fill="url(#pbg)"/>
  <rect width="800" height="1200" fill="url(#dots)"/>

  <!-- Header Strip -->
  <rect x="28" y="20" width="744" height="44" rx="6" fill="#1C1C1C" stroke="#27272A"/>
  <text x="46" y="48" font-family="Impact, sans-serif" font-size="20" fill="#E62429" letter-spacing="1.5">${escapeXml(title.toUpperCase().slice(0, 40))}</text>
  <text x="754" y="48" text-anchor="end" font-family="Arial, sans-serif" font-size="14" font-weight="700" fill="#A1A1AA">PAGE ${pageNumber} / ${totalPages}</text>

  <!-- Panel 1 (Top Wide) -->
  <g transform="translate(28, 80)">
    <rect width="744" height="330" rx="8" fill="#18181B" stroke="#FFFFFF" stroke-width="3"/>
    <polygon points="0,330 280,140 744,0 744,330" fill="${escapeXml(accentColor)}" fill-opacity="0.22"/>
    <circle cx="590" cy="170" r="95" fill="${escapeXml(accentColor)}" fill-opacity="0.35" stroke="#FFFFFF" stroke-opacity="0.25" stroke-width="2"/>
    <rect x="18" y="18" width="330" height="38" rx="4" fill="#FACC15" stroke="#090909" stroke-width="2"/>
    <text x="30" y="43" font-family="Arial, sans-serif" font-size="14" font-weight="900" fill="#090909">${escapeXml(panels[0].narration.slice(0, 38))}</text>
    <rect x="24" y="232" width="520" height="74" rx="22" fill="#FFFFFF" stroke="#090909" stroke-width="3"/>
    <text x="44" y="264" font-family="Arial, sans-serif" font-size="15" font-weight="700" fill="#090909">${escapeXml(panels[0].dialogue.slice(0, 56))}</text>
    <text x="44" y="288" font-family="Arial, sans-serif" font-size="15" font-weight="700" fill="#090909">${escapeXml(panels[0].dialogue.slice(56, 112))}</text>
    <text x="680" y="110" text-anchor="middle" transform="rotate(-12 680 110)" font-family="Impact, sans-serif" font-size="42" fill="#FACC15" stroke="#090909" stroke-width="4" paint-order="stroke">${escapeXml(panels[0].sfx)}</text>
  </g>

  <!-- Panel 2 (Middle Split Left & Right) -->
  <g transform="translate(28, 430)">
    <rect width="360" height="350" rx="8" fill="#1C1917" stroke="#FFFFFF" stroke-width="3"/>
    <polygon points="0,350 180,60 360,350" fill="${escapeXml(accentColor)}" fill-opacity="0.32"/>
    <rect x="16" y="16" width="230" height="34" rx="4" fill="#FACC15" stroke="#090909" stroke-width="2"/>
    <text x="26" y="38" font-family="Arial, sans-serif" font-size="13" font-weight="900" fill="#090909">${escapeXml(panels[1].narration.slice(0, 26))}</text>
    <text x="180" y="195" text-anchor="middle" transform="rotate(-8 180 195)" font-family="Impact, sans-serif" font-size="46" fill="#E62429" stroke="#FFFFFF" stroke-width="3" paint-order="stroke">${escapeXml(panels[1].sfx)}</text>
    <rect x="18" y="254" width="324" height="76" rx="18" fill="#FFFFFF" stroke="#090909" stroke-width="3"/>
    <text x="34" y="286" font-family="Arial, sans-serif" font-size="14" font-weight="700" fill="#090909">${escapeXml(panels[1].dialogue.slice(0, 38))}</text>
    <text x="34" y="308" font-family="Arial, sans-serif" font-size="14" font-weight="700" fill="#090909">${escapeXml(panels[1].dialogue.slice(38, 76))}</text>
  </g>

  <g transform="translate(412, 430)">
    <rect width="360" height="350" rx="8" fill="#111827" stroke="#FFFFFF" stroke-width="3"/>
    <circle cx="180" cy="150" r="105" fill="#E62429" fill-opacity="0.24" stroke="${escapeXml(accentColor)}" stroke-width="3"/>
    <polygon points="180,65 210,140 285,140 225,185 245,255 180,212 115,255 135,185 75,140 150,140" fill="#FFFFFF" fill-opacity="0.16"/>
    <text x="180" y="160" text-anchor="middle" font-family="Impact, sans-serif" font-size="28" fill="#FFFFFF" letter-spacing="2">${escapeXml(heroName.toUpperCase())}</text>
    <rect x="18" y="264" width="324" height="66" rx="16" fill="#090909" fill-opacity="0.9" stroke="${escapeXml(accentColor)}" stroke-width="2"/>
    <text x="180" y="303" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" font-weight="700" fill="#FFFFFF">COMIC ACTION SEQUENCE • #${pageNumber}</text>
  </g>

  <!-- Panel 3 (Bottom Climax) -->
  <g transform="translate(28, 800)">
    <rect width="744" height="365" rx="8" fill="#141418" stroke="#FFFFFF" stroke-width="3"/>
    <polygon points="0,0 744,0 520,365 0,365" fill="${escapeXml(accentColor)}" fill-opacity="0.18"/>
    <rect x="18" y="18" width="290" height="38" rx="4" fill="#FACC15" stroke="#090909" stroke-width="2"/>
    <text x="30" y="43" font-family="Arial, sans-serif" font-size="14" font-weight="900" fill="#090909">${escapeXml(panels[2].narration.slice(0, 32))}</text>
    <text x="585" y="130" text-anchor="middle" transform="rotate(8 585 130)" font-family="Impact, sans-serif" font-size="52" fill="#FFFFFF" stroke="${escapeXml(accentColor)}" stroke-width="5" paint-order="stroke">${escapeXml(panels[2].sfx)}</text>
    <rect x="24" y="255" width="696" height="86" rx="22" fill="#FFFFFF" stroke="#090909" stroke-width="3"/>
    <text x="46" y="292" font-family="Arial, sans-serif" font-size="16" font-weight="700" fill="#090909">${escapeXml(panels[2].dialogue.slice(0, 74))}</text>
    <text x="46" y="318" font-family="Arial, sans-serif" font-size="16" font-weight="700" fill="#090909">${escapeXml(panels[2].dialogue.slice(74, 148))}</text>
  </g>
</svg>`;
}

export function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

export function writeSeedSvg(dirPath, filename, svgContent) {
  ensureDir(dirPath);
  const fullPath = path.join(dirPath, filename);
  fs.writeFileSync(fullPath, svgContent, 'utf8');
  return `/uploads/seed/${filename}`;
}

