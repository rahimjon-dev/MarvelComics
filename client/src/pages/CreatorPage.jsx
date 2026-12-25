import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Palette,
  Sparkles,
  Wand2,
} from 'lucide-react';
import {
  AI_ART_STYLES,
  LANGUAGE_LABELS,
  STORY_GENRES,
} from '@shared/constants.js';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../lib/api.js';
import { AiComicViewer } from '../components/AiComicViewer.jsx';
import { hapticImpact, hapticNotification } from '../lib/telegram.js';

const EXAMPLE_PROMPTS = [
  'Create a story where Spider-Man and Iron Man work together to stop a powerful new enemy in New York.',
  'Doctor Strange and Black Panther investigate a shimmering Vibranium portal beneath Wakanda.',
  'Wolverine and Deadpool team up on a chaotic rescue mission inside an orbital research station.',
];

const HERO_PRESETS = [
  'Spider-Man',
  'Iron Man',
  'Captain America',
  'Thor',
  'Doctor Strange',
  'Black Panther',
  'Wolverine',
  'Deadpool',
  'Scarlet Witch',
  'Hulk',
  'Venom',
  'Original Hero',
];

export function CreatorPage() {
  const { language, t, showToast } = useApp();

  const [aiStatus, setAiStatus] = useState(null);
  const [title, setTitle] = useState('');
  const [prompt, setPrompt] = useState('');
  const [pagesCount, setPagesCount] = useState(2);
  const [panelsPerPage, setPanelsPerPage] = useState(3);
  const [artStyle, setArtStyle] = useState(AI_ART_STYLES[0].id);
  const [storyLang, setStoryLang] = useState(language || 'en');
  const [genre, setGenre] = useState(STORY_GENRES[0]);
  const [selectedCharacters, setSelectedCharacters] = useState(['Spider-Man', 'Iron Man']);

  const [generating, setGenerating] = useState(false);
  const [genStep, setGenStep] = useState(0);
  const [generatedComic, setGeneratedComic] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  useEffect(() => {
    api
      .get('/ai/status')
      .then(setAiStatus)
      .catch(() => {});
  }, []);

  useEffect(() => {
    setStoryLang(language || 'en');
  }, [language]);

  const toggleCharacter = (name) => {
    hapticImpact('light');
    setSelectedCharacters((prev) =>
      prev.includes(name) ? prev.filter((c) => c !== name) : [...prev, name].slice(0, 6),
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!prompt.trim() || prompt.trim().length < 10) {
      showToast(t('creator.promptRequired'), 'error');
      return;
    }

    setErrorMsg(null);
    setGenerating(true);
    setGenStep(1);
    hapticImpact('medium');

    const stepTimer1 = setTimeout(() => setGenStep(2), 3500);
    const stepTimer2 = setTimeout(() => setGenStep(3), 8500);

    try {
      const res = await api.post('/ai/generate', {
        title: title.trim(),
        prompt: prompt.trim(),
        pagesCount,
        panelsPerPage,
        artStyle,
        language: storyLang,
        characters: selectedCharacters,
        genre,
      });

      setGeneratedComic(res.comic);
      hapticNotification('success');
      showToast(t('creator.saveNotice'), 'success');
    } catch (err) {
      setErrorMsg(err.message || t('common.errorGeneric'));
      hapticNotification('error');
    } finally {
      clearTimeout(stepTimer1);
      clearTimeout(stepTimer2);
      setGenerating(false);
      setGenStep(0);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5 px-4 pb-32 pt-1">
      {/* Studio Header */}
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold tracking-wider text-white/80">
              <Sparkles className="h-3.5 w-3.5" />
              <span>AI STUDIO</span>
            </div>
            <h1 className="mt-2 text-[28px] font-bold leading-tight tracking-tight text-white">
              {t('creator.title')}
            </h1>
            <p className="mt-1 text-[13px] text-[#8E8E93]">{t('creator.subtitle')}</p>
          </div>
          <Wand2 className="hidden h-9 w-9 text-white/40 sm:block" />
        </div>

        {/* Disclaimer */}
        <div className="rounded-2xl bg-amber-400/10 px-4 py-3 text-[12px] leading-relaxed text-amber-100/80">
          <strong className="font-semibold text-amber-100">{t('creator.disclaimerTitle')}:</strong>{' '}
          {t('creator.disclaimerText')}
        </div>
      </div>

      {/* AI Configuration Notice if API keys are missing */}
      {aiStatus && !aiStatus.ready && (
        <div className="flex items-start gap-3 rounded-2xl bg-white/[0.04] p-4 text-[13px] text-[#8E8E93]">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#FF9F0A]" />
          <div className="space-y-1">
            <p className="font-semibold text-white">{t('creator.configMissingTitle')}</p>
            <p>{t('creator.configMissingDesc')}</p>
            <p className="font-mono text-[11px] text-[#8E8E93]">
              Text Ready: {String(aiStatus.textConfigured)} | Image Ready:{' '}
              {String(aiStatus.imageConfigured)}
            </p>
          </div>
        </div>
      )}

      {/* Generation Progress Screen */}
      {generating && (
        <div className="flex flex-col items-center justify-center space-y-5 rounded-2xl bg-white/[0.04] px-6 py-14 text-center">
          <Loader2 className="h-10 w-10 animate-spin text-white" />
          <div className="space-y-2">
            <h2 className="text-[20px] font-bold tracking-tight text-white">
              {t('creator.generatingTitle')}
            </h2>
            <p className="text-[13px] text-[#8E8E93]">
              {genStep === 1 && t('creator.generatingStep1')}
              {genStep === 2 && t('creator.generatingStep2')}
              {genStep >= 3 && t('creator.generatingStep3')}
            </p>
          </div>
        </div>
      )}

      {/* Preview Mode */}
      {!generating && generatedComic && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white/[0.04] px-4 py-3 text-[13px] text-white/80">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#30D158]" />
              <span>{t('creator.saveNotice')}</span>
            </div>
            <div className="flex items-center gap-2">
              <Link
                to="/library"
                className="rounded-full bg-white px-3.5 py-1.5 font-semibold text-black"
              >
                {t('creator.viewInLibrary')}
              </Link>
              <button
                type="button"
                onClick={() => setGeneratedComic(null)}
                className="rounded-full bg-white/10 px-3.5 py-1.5 font-semibold text-white"
              >
                {t('creator.createAnother')}
              </button>
            </div>
          </div>

          <AiComicViewer comic={generatedComic} />
        </div>
      )}

      {/* Creator Form */}
      {!generating && !generatedComic && (
        <form onSubmit={handleSubmit} className="space-y-6">
          {errorMsg && (
            <div className="rounded-2xl bg-[#FF453A]/10 px-4 py-3 text-[13px] text-[#FF8A80]">
              {errorMsg}
            </div>
          )}

          {/* Optional Title */}
          <div>
            <label className="mb-2 block px-1 text-[13px] text-[#8E8E93]">
              {t('creator.comicTitleLabel')}
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('creator.comicTitlePlaceholder')}
              maxLength={120}
              className="w-full rounded-2xl bg-white/10 px-4 py-3 text-[15px] text-white placeholder-[#8E8E93] outline-none focus:bg-white/[0.14]"
            />
          </div>

          {/* Story Prompt */}
          <div>
            <label className="mb-2 block px-1 text-[13px] text-[#8E8E93]">
              {t('creator.promptLabel')} *
            </label>
            <textarea
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={t('creator.promptPlaceholder')}
              maxLength={1500}
              required
              className="w-full resize-none rounded-2xl bg-white/10 p-4 text-[15px] leading-relaxed text-white placeholder-[#8E8E93] outline-none focus:bg-white/[0.14]"
            />
            <div className="mt-2 space-y-1.5">
              <span className="px-1 text-[12px] text-[#8E8E93]">
                {t('creator.inspirationLabel')}:
              </span>
              <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
                {EXAMPLE_PROMPTS.map((ex, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setPrompt(ex)}
                    className="w-56 shrink-0 rounded-2xl bg-white/[0.06] px-3 py-2.5 text-left text-[12px] leading-snug text-white/70 transition active:bg-white/[0.12]"
                  >
                    {ex.slice(0, 62)}...
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Characters Selection */}
          <div>
            <label className="mb-2 block px-1 text-[13px] text-[#8E8E93]">
              {t('creator.charactersLabel')}
            </label>
            <div className="flex flex-wrap gap-2">
              {HERO_PRESETS.map((hero) => {
                const active = selectedCharacters.includes(hero);
                return (
                  <button
                    key={hero}
                    type="button"
                    onClick={() => toggleCharacter(hero)}
                    className={`rounded-full px-3.5 py-2 text-[13px] font-semibold transition active:scale-95 ${
                      active
                        ? 'bg-white text-black'
                        : 'bg-white/10 text-white/80'
                    }`}
                  >
                    {hero}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pages, Panels, Language, Genre */}
          <div className="grid grid-cols-2 gap-3 rounded-2xl bg-white/[0.04] p-4">
            <div>
              <label className="mb-2 block px-1 text-[13px] text-[#8E8E93]">
                {t('creator.pagesLabel')} ({pagesCount})
              </label>
              <input
                type="range"
                min={1}
                max={6}
                value={pagesCount}
                onChange={(e) => setPagesCount(Number(e.target.value))}
                className="w-full accent-white"
              />
            </div>

            <div>
              <label className="mb-2 block px-1 text-[13px] text-[#8E8E93]">
                {t('creator.panelsLabel')} ({panelsPerPage})
              </label>
              <input
                type="range"
                min={2}
                max={4}
                value={panelsPerPage}
                onChange={(e) => setPanelsPerPage(Number(e.target.value))}
                className="w-full accent-white"
              />
            </div>

            <div>
              <label className="mb-2 block px-1 text-[13px] text-[#8E8E93]">
                {t('creator.languageLabel')}
              </label>
              <select
                value={storyLang}
                onChange={(e) => setStoryLang(e.target.value)}
                className="w-full appearance-none rounded-xl bg-[#1F1F1F] px-3 py-2.5 text-[13px] text-white outline-none"
              >
                {Object.values(LANGUAGE_LABELS).map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.flag} {l.nativeName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block px-1 text-[13px] text-[#8E8E93]">
                {t('creator.genreLabel')}
              </label>
              <select
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                className="w-full appearance-none rounded-xl bg-[#1F1F1F] px-3 py-2.5 text-[13px] text-white outline-none"
              >
                {STORY_GENRES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 5 Art Styles */}
          <div>
            <label className="mb-2 flex items-center gap-1.5 px-1 text-[13px] text-[#8E8E93]">
              <Palette className="h-3.5 w-3.5" />
              <span>{t('creator.artStyleLabel')}</span>
            </label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {AI_ART_STYLES.map((style) => {
                const selected = artStyle === style.id;
                return (
                  <button
                    key={style.id}
                    type="button"
                    onClick={() => setArtStyle(style.id)}
                    className={`rounded-2xl px-3.5 py-3 text-left transition active:scale-[0.98] ${
                      selected
                        ? 'bg-white text-black'
                        : 'bg-white/[0.06] text-white/80'
                    }`}
                  >
                    <p className="text-[13px] font-semibold">{style.name}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-full bg-white py-3.5 text-[15px] font-semibold text-black transition active:scale-[0.98]"
          >
            <Sparkles className="h-4 w-4" />
            <span>{t('creator.generateBtn')}</span>
          </button>
        </form>
      )}
    </div>
  );
}
