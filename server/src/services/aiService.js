import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  AI_ART_STYLES,
  AI_FAN_CONTENT_DISCLAIMER,
  LANGUAGE_LABELS,
} from '../../../shared/constants.js';
import { env } from '../config/env.js';
import { GENERATED_DIR } from '../middleware/upload.js';

export class AiConfigurationError extends Error {
  constructor(message, details = {}) {
    super(message);
    this.name = 'AiConfigurationError';
    this.status = 503;
    this.code = 'AI_NOT_CONFIGURED';
    this.details = details;
  }
}

export function getAiStatus(config = env) {
  const textProvider =
    config.aiTextProvider === 'gemini' && config.geminiApiKey
      ? 'gemini'
      : config.openaiApiKey
        ? 'openai'
        : config.geminiApiKey
          ? 'gemini'
          : null;

  const imageProvider =
    config.aiImageProvider === 'gemini' && config.geminiApiKey
      ? 'gemini'
      : config.openaiApiKey
        ? 'openai'
        : config.geminiApiKey
          ? 'gemini'
          : null;

  return {
    textConfigured: Boolean(textProvider),
    imageConfigured: Boolean(imageProvider),
    textProvider,
    imageProvider,
    ready: Boolean(textProvider && imageProvider),
    supportedEnvVars: [
      'OPENAI_API_KEY',
      'GEMINI_API_KEY',
      'AI_TEXT_PROVIDER',
      'AI_IMAGE_PROVIDER',
    ],
  };
}

function buildStoryPrompt({
  title,
  prompt,
  pagesCount,
  panelsPerPage,
  artStyle,
  language,
  characters,
  genre,
}) {
  const langName = LANGUAGE_LABELS[language]?.englishName || 'English';
  const styleObj = AI_ART_STYLES.find((s) => s.id === artStyle) || AI_ART_STYLES[0];
  const charList = characters?.length ? characters.join(', ') : 'original superhero protagonists';

  return `You are an acclaimed comic-book scriptwriter creating an ORIGINAL fan-inspired superhero comic story (NOT an official Marvel Comics publication).

USER IDEA: ${prompt}
OPTIONAL TITLE: ${title || 'Create a bold, cinematic comic book title'}
TARGET LANGUAGE FOR ALL STORY TEXT (title, storyline, character descriptions, dialogue, narration): ${langName} (${language})
GENRE: ${genre}
FEATURED HEROES/CHARACTERS: ${charList}
ART STYLE: ${styleObj.name}
STRUCTURE: Exactly ${pagesCount} pages, and each page must have exactly ${panelsPerPage} panels.

RULES:
1. Respect intellectual property: frame this as an original fan-inspired story; avoid claiming it is an official Marvel publication.
2. Keep imagePrompt values in clear English so the image model renders accurate comic art, while keeping title, storyline, characterDescriptions, narration, and dialogue in ${langName}.
3. Make every panel visually distinct with dynamic camera angles, crisp action, and punchy comic-book dialogue.
4. Return ONLY valid JSON matching this exact schema:
{
  "title": "string",
  "storyline": "2-4 sentence synopsis of the full arc",
  "characterDescriptions": [
    { "name": "string", "role": "Hero | Ally | Villain", "description": "1-2 sentence visual & personality bio" }
  ],
  "pages": [
    {
      "pageNumber": 1,
      "title": "short page chapter heading",
      "panels": [
        {
          "panelNumber": 1,
          "sceneDescription": "detailed visual action description",
          "dialogue": "Character: spoken line",
          "narration": "short yellow caption box text",
          "charactersInScene": ["Name1"],
          "imagePrompt": "detailed English visual prompt for this single comic panel, no text/speech-bubbles in image"
        }
      ]
    }
  ]
}`;
}

function safeParseJson(rawText) {
  const trimmed = String(rawText || '').trim();
  const withoutFences = trimmed
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  return JSON.parse(withoutFences);
}

async function generateStoryWithOpenAI(storyPrompt, config) {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.openaiApiKey}`,
    },
    body: JSON.stringify({
      model: config.openaiTextModel,
      temperature: 0.8,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: 'You output strictly valid JSON comic scripts.' },
        { role: 'user', content: storyPrompt },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`OpenAI text API error (${res.status}): ${errText.slice(0, 300)}`);
  }

  const data = await res.json();
  const content = data.choices?.[0]?.message?.content;
  return safeParseJson(content);
}

async function generateStoryWithGemini(storyPrompt, config) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.geminiTextModel)}:generateContent?key=${encodeURIComponent(config.geminiApiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: storyPrompt }] }],
      generationConfig: {
        temperature: 0.8,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini text API error (${res.status}): ${errText.slice(0, 300)}`);
  }

  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  return safeParseJson(text);
}

async function saveImageBuffer(buffer, ext = '.png') {
  fs.mkdirSync(GENERATED_DIR, { recursive: true });
  const filename = `ai-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
  const fullPath = path.join(GENERATED_DIR, filename);
  await fs.promises.writeFile(fullPath, buffer);
  return `/uploads/generated/${filename}`;
}

async function generateImageWithOpenAI(prompt, config) {
  const res = await fetch('https://api.openai.com/v1/images/generations', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.openaiApiKey}`,
    },
    body: JSON.stringify({
      model: config.openaiImageModel,
      prompt,
      n: 1,
      size: '1024x1024',
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`OpenAI image API error (${res.status}): ${errText.slice(0, 300)}`);
  }

  const data = await res.json();
  const item = data.data?.[0];
  if (item?.b64_json) {
    return saveImageBuffer(Buffer.from(item.b64_json, 'base64'), '.png');
  }
  if (item?.url) {
    const imgRes = await fetch(item.url);
    if (!imgRes.ok) throw new Error('Failed to download generated OpenAI image');
    const arrBuf = await imgRes.arrayBuffer();
    return saveImageBuffer(Buffer.from(arrBuf), '.png');
  }
  throw new Error('OpenAI image API returned no image payload');
}

async function generateImageWithGemini(prompt, config) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.geminiImageModel)}:predict?key=${encodeURIComponent(config.geminiApiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      instances: [{ prompt }],
      parameters: { sampleCount: 1, aspectRatio: '1:1' },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini image API error (${res.status}): ${errText.slice(0, 300)}`);
  }

  const data = await res.json();
  const b64 = data.predictions?.[0]?.bytesBase64Encoded;
  if (!b64) {
    throw new Error('Gemini Imagen API returned no image bytes');
  }
  return saveImageBuffer(Buffer.from(b64, 'base64'), '.png');
}

export async function generateFullAiComic(input, config = env) {
  const status = getAiStatus(config);
  if (!status.textConfigured || !status.imageConfigured) {
    throw new AiConfigurationError(
      'AI text or image generation API key is not configured on the server. Set OPENAI_API_KEY or GEMINI_API_KEY in .env.',
      { status },
    );
  }

  const storyPrompt = buildStoryPrompt(input);
  const script =
    status.textProvider === 'gemini'
      ? await generateStoryWithGemini(storyPrompt, config)
      : await generateStoryWithOpenAI(storyPrompt, config);

  const styleObj = AI_ART_STYLES.find((s) => s.id === input.artStyle) || AI_ART_STYLES[0];
  const pages = Array.isArray(script.pages) ? script.pages.slice(0, input.pagesCount) : [];

  const enrichedPages = [];
  for (let pIdx = 0; pIdx < pages.length; pIdx++) {
    const page = pages[pIdx];
    const panels = Array.isArray(page.panels) ? page.panels.slice(0, input.panelsPerPage) : [];
    const enrichedPanels = [];

    for (let k = 0; k < panels.length; k++) {
      const panel = panels[k];
      const fullImgPrompt = `${panel.imagePrompt || panel.sceneDescription}. Style: ${styleObj.promptSuffix}. Single comic book panel illustration, no speech bubbles, no text overlays.`;
      const imageUrl =
        status.imageProvider === 'gemini'
          ? await generateImageWithGemini(fullImgPrompt, config)
          : await generateImageWithOpenAI(fullImgPrompt, config);

      enrichedPanels.push({
        panelNumber: k + 1,
        sceneDescription: String(panel.sceneDescription || ''),
        dialogue: panel.dialogue ? String(panel.dialogue) : null,
        narration: panel.narration ? String(panel.narration) : null,
        charactersInScene: Array.isArray(panel.charactersInScene) ? panel.charactersInScene : [],
        imageUrl,
        imagePrompt: fullImgPrompt,
      });
    }

    enrichedPages.push({
      pageNumber: pIdx + 1,
      title: page.title ? String(page.title) : `Page ${pIdx + 1}`,
      layout: input.panelsPerPage <= 2 ? 'split' : 'grid',
      panels: enrichedPanels,
    });
  }

  const coverUrl = enrichedPages[0]?.panels?.[0]?.imageUrl || null;
  const disclaimer = AI_FAN_CONTENT_DISCLAIMER[input.language] || AI_FAN_CONTENT_DISCLAIMER.en;

  return {
    title: String(input.title || script.title || 'Untitled Hero Saga').slice(0, 120),
    storyline: String(script.storyline || ''),
    characterDescriptions: Array.isArray(script.characterDescriptions)
      ? script.characterDescriptions
      : [],
    coverUrl,
    disclaimer,
    pages: enrichedPages,
  };
}

