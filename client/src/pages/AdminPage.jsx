import React, { useCallback, useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import {
  BookOpen,
  FolderKanban,
  Plus,
  ShieldAlert,
  Sparkles,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../lib/api.js';

export function AdminPage() {
  const { user, t, showToast } = useApp();
  const [tab, setTab] = useState('comics');

  const [comics, setComics] = useState([]);
  const [categories, setCategories] = useState([]);
  const [characters, setCharacters] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [aiComics, setAiComics] = useState([]);

  // New/Edit Comic Form
  const [comicForm, setComicForm] = useState({
    id: null,
    title: '',
    description: '',
    coverUrl: '',
    releaseYear: 2025,
    issueNumber: 1,
    genre: 'Action & Adventure',
    series: '',
    author: '',
    illustrator: '',
    popularity: 500,
    isFeatured: false,
    categoryId: '',
  });
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCharacter, setNewCharacter] = useState({ name: '', alias: '' });

  const loadAll = useCallback(async () => {
    try {
      const [comicsRes, catsRes, charsRes, usersRes, aiRes] = await Promise.all([
        api.get('/comics?limit=50'),
        api.get('/categories'),
        api.get('/characters'),
        api.get('/admin/users'),
        api.get('/admin/ai-comics'),
      ]);
      setComics(comicsRes.comics || []);
      setCategories(catsRes.categories || []);
      setCharacters(charsRes.characters || []);
      setUsersList(usersRes.users || []);
      setAiComics(aiRes.comics || []);

      if (!comicForm.categoryId && catsRes.categories?.[0]?.id) {
        setComicForm((prev) => ({ ...prev, categoryId: catsRes.categories[0].id }));
      }
    } catch (err) {
      showToast(err.message || t('common.errorGeneric'), 'error');
    }
  }, [comicForm.categoryId, showToast, t]);

  useEffect(() => {
    if (user?.role === 'ADMIN') {
      loadAll();
    }
  }, [user, loadAll]);

  if (user && user.role !== 'ADMIN') {
    return <Navigate to="/" replace />;
  }

  const handleCoverUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('cover', file);
    try {
      const res = await api.post('/admin/upload/cover', formData);
      setComicForm((prev) => ({ ...prev, coverUrl: res.url }));
      showToast('Cover uploaded', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handlePagesUpload = async (comicId, e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const formData = new FormData();
    files.forEach((f) => formData.append('pages', f));
    try {
      const res = await api.post(`/admin/comics/${comicId}/pages`, formData);
      showToast(`Uploaded ${res.pages.length} pages`, 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSaveComic = async (e) => {
    e.preventDefault();
    try {
      if (comicForm.id) {
        await api.put(`/admin/comics/${comicForm.id}`, comicForm);
        showToast('Comic updated', 'success');
      } else {
        await api.post('/admin/comics', comicForm);
        showToast('Comic created', 'success');
      }
      setComicForm({
        id: null,
        title: '',
        description: '',
        coverUrl: '',
        releaseYear: 2025,
        issueNumber: 1,
        genre: 'Action & Adventure',
        series: '',
        author: '',
        illustrator: '',
        popularity: 500,
        isFeatured: false,
        categoryId: categories[0]?.id || '',
      });
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteComic = async (id) => {
    try {
      await api.delete(`/admin/comics/${id}`);
      showToast('Comic deleted', 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    try {
      await api.post('/admin/categories', { name: newCategoryName.trim() });
      setNewCategoryName('');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleAddCharacter = async (e) => {
    e.preventDefault();
    if (!newCharacter.name.trim()) return;
    try {
      await api.post('/admin/characters', newCharacter);
      setNewCharacter({ name: '', alias: '' });
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleToggleRole = async (u) => {
    try {
      const nextRole = u.role === 'ADMIN' ? 'USER' : 'ADMIN';
      await api.patch(`/admin/users/${u.id}/role`, { role: nextRole });
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteAi = async (id) => {
    try {
      await api.delete(`/admin/ai-comics/${id}`);
      showToast('AI comic removed', 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const tabs = [
    { id: 'comics', label: t('admin.tabComics'), icon: BookOpen },
    { id: 'categories', label: t('admin.tabCategories'), icon: FolderKanban },
    { id: 'characters', label: t('admin.tabCharacters'), icon: Users },
    { id: 'users', label: t('admin.tabUsers'), icon: ShieldAlert },
    { id: 'ai', label: t('admin.tabAiModeration'), icon: Sparkles },
  ];

  return (
    <div className="mx-auto max-w-2xl space-y-5 px-4 pb-32 pt-1">
      <div>
        <h1 className="text-[28px] font-bold tracking-tight text-white">{t('admin.title')}</h1>
        <p className="text-xs text-[#8E8E93]">{t('admin.subtitle')}</p>
      </div>

      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {tabs.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-semibold transition active:scale-95 ${
                tab === item.id
                  ? 'bg-white text-black'
                  : 'bg-white/10 text-white/80'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {tab === 'comics' && (
        <div className="space-y-6">
          <form
            onSubmit={handleSaveComic}
            className="grid gap-3 rounded-2xl bg-white/[0.04] p-4 sm:grid-cols-2"
          >
            <h2 className="sm:col-span-2 text-[17px] font-semibold tracking-tight text-white">
              {comicForm.id ? t('admin.editComic') : t('admin.addComic')}
            </h2>
            <input
              placeholder="Title"
              value={comicForm.title}
              onChange={(e) => setComicForm({ ...comicForm, title: e.target.value })}
              required
              className="rounded-xl bg-white/10 px-3 py-2.5 text-[13px] text-white outline-none placeholder:text-[#8E8E93]"
            />
            <input
              placeholder="Series"
              value={comicForm.series}
              onChange={(e) => setComicForm({ ...comicForm, series: e.target.value })}
              required
              className="rounded-xl bg-white/10 px-3 py-2.5 text-[13px] text-white outline-none placeholder:text-[#8E8E93]"
            />
            <select
              value={comicForm.categoryId}
              onChange={(e) => setComicForm({ ...comicForm, categoryId: e.target.value })}
              className="rounded-xl bg-white/10 px-3 py-2.5 text-[13px] text-white outline-none placeholder:text-[#8E8E93]"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              placeholder="Genre"
              value={comicForm.genre}
              onChange={(e) => setComicForm({ ...comicForm, genre: e.target.value })}
              required
              className="rounded-xl bg-white/10 px-3 py-2.5 text-[13px] text-white outline-none placeholder:text-[#8E8E93]"
            />
            <input
              type="number"
              placeholder="Release Year"
              value={comicForm.releaseYear}
              onChange={(e) => setComicForm({ ...comicForm, releaseYear: Number(e.target.value) })}
              className="rounded-xl bg-white/10 px-3 py-2.5 text-[13px] text-white outline-none placeholder:text-[#8E8E93]"
            />
            <input
              type="number"
              placeholder="Issue #"
              value={comicForm.issueNumber}
              onChange={(e) => setComicForm({ ...comicForm, issueNumber: Number(e.target.value) })}
              className="rounded-xl bg-white/10 px-3 py-2.5 text-[13px] text-white outline-none placeholder:text-[#8E8E93]"
            />
            <div className="flex gap-2 sm:col-span-2">
              <input
                placeholder="Cover URL (or upload)"
                value={comicForm.coverUrl}
                onChange={(e) => setComicForm({ ...comicForm, coverUrl: e.target.value })}
                required
                className="flex-1 rounded-xl bg-white/10 px-3 py-2.5 text-[13px] text-white outline-none placeholder:text-[#8E8E93]"
              />
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1C1C1C] border border-white/15 px-3 py-2 text-xs font-bold text-white">
                <Upload className="h-3.5 w-3.5 text-white/70" />
                <span>{t('admin.uploadCover')}</span>
                <input type="file" accept="image/*" onChange={handleCoverUpload} className="hidden" />
              </label>
            </div>
            <textarea
              placeholder="Description"
              value={comicForm.description}
              onChange={(e) => setComicForm({ ...comicForm, description: e.target.value })}
              required
              rows={2}
              className="sm:col-span-2 rounded-xl bg-white/10 px-3 py-2.5 text-[13px] text-white outline-none placeholder:text-[#8E8E93]"
            />
            <button
              type="submit"
              className="sm:col-span-2 rounded-full bg-white py-3 text-[14px] font-semibold text-black"
            >
              {t('admin.saveComic')}
            </button>
          </form>

          <div className="space-y-2.5">
            {comics.map((c) => (
              <div
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white/[0.04] p-3"
              >
                <div className="flex items-center gap-3">
                  <img src={c.coverUrl} alt={c.title} className="h-14 w-10 rounded object-cover" />
                  <div>
                    <p className="text-sm font-bold text-white">{c.title}</p>
                    <p className="text-xs text-[#8E8E93]">
                      {c.category?.name} • #{c.issueNumber} • {c.pageCount} pages
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <label className="cursor-pointer rounded-lg border border-white/15 bg-[#141414] px-2.5 py-1.5 text-[11px] font-bold text-white">
                    + {t('admin.uploadPages')}
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={(e) => handlePagesUpload(c.id, e)}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setComicForm({
                        id: c.id,
                        title: c.title,
                        description: c.description,
                        coverUrl: c.coverUrl,
                        releaseYear: c.releaseYear,
                        issueNumber: c.issueNumber,
                        genre: c.genre,
                        series: c.series,
                        author: c.author || '',
                        illustrator: c.illustrator || '',
                        popularity: c.popularity,
                        isFeatured: c.isFeatured,
                        categoryId: c.categoryId,
                      })
                    }
                    className="rounded-lg bg-white/10 px-2.5 py-1.5 text-[11px] font-bold text-white"
                  >
                    {t('common.edit')}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteComic(c.id)}
                    className="rounded-lg bg-red-950/60 p-1.5 text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'categories' && (
        <div className="space-y-4">
          <form onSubmit={handleAddCategory} className="flex gap-2">
            <input
              placeholder={t('admin.addCategory')}
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              className="flex-1 rounded-xl bg-white/10 px-3 py-2.5 text-[13px] text-white outline-none placeholder:text-[#8E8E93]"
            />
            <button type="submit" className="rounded-full bg-white px-4 py-2 text-[13px] font-semibold text-black">
              <Plus className="inline h-4 w-4" />
            </button>
          </form>
          <div className="grid gap-2 sm:grid-cols-3">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="flex items-center justify-between rounded-2xl bg-white/[0.04] px-3 py-2.5 text-xs"
              >
                <span className="font-bold text-white">{cat.name}</span>
                <span className="text-[#8E8E93]">{cat.comicsCount} comics</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'characters' && (
        <div className="space-y-4">
          <form onSubmit={handleAddCharacter} className="flex flex-wrap gap-2">
            <input
              placeholder="Character Name"
              value={newCharacter.name}
              onChange={(e) => setNewCharacter({ ...newCharacter, name: e.target.value })}
              className="flex-1 rounded-xl bg-white/10 px-3 py-2.5 text-[13px] text-white outline-none placeholder:text-[#8E8E93]"
            />
            <input
              placeholder="Alias"
              value={newCharacter.alias}
              onChange={(e) => setNewCharacter({ ...newCharacter, alias: e.target.value })}
              className="flex-1 rounded-xl bg-white/10 px-3 py-2.5 text-[13px] text-white outline-none placeholder:text-[#8E8E93]"
            />
            <button type="submit" className="rounded-full bg-white px-4 py-2 text-[13px] font-semibold text-black">
              {t('admin.addCharacter')}
            </button>
          </form>
          <div className="grid gap-2 sm:grid-cols-3">
            {characters.map((ch) => (
              <div
                key={ch.id}
                className="flex items-center justify-between rounded-2xl bg-white/[0.04] px-3 py-2.5 text-xs"
              >
                <div>
                  <p className="font-bold text-white">{ch.name}</p>
                  <p className="text-[#8E8E93]">{ch.alias}</p>
                </div>
                <span className="text-[#8E8E93]">{ch.comicsCount}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="space-y-2.5">
          {usersList.map((u) => (
            <div
              key={u.id}
              className="flex items-center justify-between rounded-2xl bg-white/[0.04] p-3 text-xs"
            >
              <div>
                <p className="font-bold text-white">
                  {u.displayName || u.firstName} (@{u.username || u.telegramId})
                </p>
                <p className="text-[#8E8E93]">
                  TG: {u.telegramId} • {u.language.toUpperCase()} • AI: {u._count?.generatedComics || 0}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleToggleRole(u)}
                className={`rounded-lg px-3 py-1.5 font-bold ${
                  u.role === 'ADMIN'
                    ? 'bg-[#E62429] text-white'
                    : 'border border-white/15 bg-[#141414] text-[#8E8E93]'
                }`}
              >
                {u.role}
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === 'ai' && (
        <div className="space-y-2.5">
          {aiComics.map((ai) => (
            <div
              key={ai.id}
              className="flex items-center justify-between gap-3 rounded-2xl bg-white/[0.04] p-3 text-xs"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold text-white">{ai.title}</p>
                <p className="truncate text-[#8E8E93]">
                  By {ai.user?.displayName || ai.user?.telegramId} • {ai.prompt}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleDeleteAi(ai.id)}
                className="rounded-lg bg-red-950/60 p-2 text-red-400"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

