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
    <div className="mx-auto max-w-4xl space-y-6 px-4 pb-28 pt-4">
      {/* Studio Header */}
      <div className="relative overflow-hidden rounded-3xl border border-[#E62429]/30 bg-gradient-to-br from-[#1A0B0D] via-[#141414] to-[#090909] p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#E62429]/20 px-3 py-1 text-[11px] font-bold tracking-wider text-[#E62429]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>AI STUDIO</span>
            </div>
            <h1 className="mt-2 font-display text-3xl tracking-wide text-white sm:text-4xl">
              {t('creator.title')}
            </h1>
            <p className="mt-1 text-sm text-[#A1A1AA]">{t('creator.subtitle')}</p>
          </div>
          <Wand2 className="hidden h-10 w-10 text-[#E62429]/70 sm:block" />
        </div>

        {/* Disclaimer */}
        <div className="mt-4 rounded-xl border border-white/10 bg-black/40 p-3 text-xs text-[#A1A1AA]">
          <strong className="text-white">{t('creator.disclaimerTitle')}:</strong>{' '}
          {t('creator.disclaimerText')}
        </div>
      </div>

      {/* AI Configuration Notice if API keys are missing */}
      {aiStatus && !aiStatus.ready && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-500/40 bg-amber-950/25 p-4 text-xs text-amber-200">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
          <div className="space-y-1">
            <p className="font-bold text-amber-100">{t('creator.configMissingTitle')}</p>
            <p>{t('creator.configMissingDesc')}</p>
            <p className="font-mono text-[11px] text-amber-300/90">
              Text Ready: {String(aiStatus.textConfigured)} | Image Ready:{' '}
              {String(aiStatus.imageConfigured)}
            </p>
          </div>
        </div>
      )}

      {/* Generation Progress Screen */}
      {generating && (
        <div className="flex flex-col items-center justify-center space-y-5 rounded-3xl border border-[#E62429]/40 bg-[#141414] px-6 py-14 text-center">
          <Loader2 className="h-12 w-12 animate-spin text-[#E62429]" />
          <div className="space-y-2">
            <h2 className="font-display text-2xl tracking-wide text-white">
              {t('creator.generatingTitle')}
            </h2>
            <p className="text-sm text-[#A1A1AA]">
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
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-950/20 px-4 py-3 text-xs text-emerald-200">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <span>{t('creator.saveNotice')}</span>
            </div>
            <div className="flex items-center gap-2">
              <Link
                to="/library"
                className="rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white"
              >
                {t('creator.viewInLibrary')}
              </Link>
              <button
                type="button"
                onClick={() => setGeneratedComic(null)}
                className="rounded-lg border border-white/15 bg-[#1C1C1C] px-3 py-1.5 font-bold text-white"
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
        <form onSubmit={handleSubmit} className="space-y-6 rounded-3xl border border-white/10 bg-[#141414] p-5 sm:p-6">
          {errorMsg && (
            <div className="rounded-xl border border-red-500/40 bg-red-950/30 p-3.5 text-xs text-red-200">
              {errorMsg}
            </div>
          )}

          {/* Optional Title */}
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#A1A1AA]">
              {t('creator.comicTitleLabel')}
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('creator.comicTitlePlaceholder')}
              maxLength={120}
              className="w-full rounded-xl border border-white/10 bg-[#1C1C1C] px-4 py-3 text-sm text-white placeholder-[#A1A1AA]/60 outline-none focus:border-[#E62429]"
            />
          </div>

          {/* Story Prompt */}
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#A1A1AA]">
              {t('creator.promptLabel')} *
            </label>
            <textarea
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={t('creator.promptPlaceholder')}
              maxLength={1500}
              required
              className="w-full rounded-xl border border-white/10 bg-[#1C1C1C] p-4 text-sm text-white placeholder-[#A1A1AA]/60 outline-none focus:border-[#E62429]"
            />
            <div className="mt-2 space-y-1.5">
              <span className="text-[11px] font-semibold text-[#A1A1AA]">
                {t('creator.inspirationLabel')}:
              </span>
              <div className="flex flex-wrap gap-2">
                {EXAMPLE_PROMPTS.map((ex, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setPrompt(ex)}
                    className="rounded-lg border border-white/10 bg-[#1C1C1C] px-2.5 py-1.5 text-left text-[11px] text-[#A1A1AA] transition hover:border-[#E62429]/50 hover:text-white"
                  >
                    {ex.slice(0, 62)}...
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Characters Selection */}
          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#A1A1AA]">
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
                    className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                      active
                        ? 'bg-[#E62429] text-white shadow-marvel'
                        : 'border border-white/10 bg-[#1C1C1C] text-[#A1A1AA] hover:text-white'
                    }`}
                  >
                    {hero}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pages, Panels, Language, Genre */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#A1A1AA]">
                {t('creator.pagesLabel')} ({pagesCount})
              </label>
              <input
                type="range"
                min={1}
                max={6}
                value={pagesCount}
                onChange={(e) => setPagesCount(Number(e.target.value))}
                className="w-full accent-[#E62429]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#A1A1AA]">
                {t('creator.panelsLabel')} ({panelsPerPage})
              </label>
              <input
                type="range"
                min={2}
                max={4}
                value={panelsPerPage}
                onChange={(e) => setPanelsPerPage(Number(e.target.value))}
                className="w-full accent-[#E62429]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#A1A1AA]">
                {t('creator.languageLabel')}
              </label>
              <select
                value={storyLang}
                onChange={(e) => setStoryLang(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#1C1C1C] px-3 py-2.5 text-xs text-white outline-none focus:border-[#E62429]"
              >
                {Object.values(LANGUAGE_LABELS).map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.flag} {l.nativeName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#A1A1AA]">
                {t('creator.genreLabel')}
              </label>
              <select
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#1C1C1C] px-3 py-2.5 text-xs text-white outline-none focus:border-[#E62429]"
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
            <label className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#A1A1AA]">
              <Palette className="h-3.5 w-3.5 text-[#E62429]" />
              <span>{t('creator.artStyleLabel')}</span>
            </label>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {AI_ART_STYLES.map((style) => {
                const selected = artStyle === style.id;
                return (
                  <button
                    key={style.id}
                    type="button"
                    onClick={() => setArtStyle(style.id)}
                    className={`rounded-2xl border p-3.5 text-left transition ${
                      selected
                        ? 'border-[#E62429] bg-[#E62429]/15 text-white shadow-marvel'
                        : 'border-white/10 bg-[#1C1C1C] text-[#A1A1AA] hover:border-white/25 hover:text-white'
                    }`}
                  >
                    <p className="text-xs font-bold">{style.name}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            className="animate-marvel-glow flex w-full items-center justify-center gap-2 rounded-2xl bg-[#E62429] py-4 text-sm font-extrabold uppercase tracking-wider text-white transition hover:bg-[#B8161B]"
          >
            <Sparkles className="h-4 w-4" />
            <span>{t('creator.generateBtn')}</span>
          </button>
        </form>
      )}
    </div>
  );
}
