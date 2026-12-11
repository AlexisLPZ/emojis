import './style.css';
import rawData from './data/emojis.json';
import { CATEGORIES, strings } from './i18n';
import { createSearch } from './search';
import { maxSupportedVersion } from './support';
import type { EmojiData, Lang } from './types';

// Seuls les emojis que le système sait afficher sont proposés
const ALL = rawData as EmojiData[];
const maxVersion = maxSupportedVersion(ALL);
const DATA = ALL.filter((d) => d.v <= maxVersion);
const search = createSearch(DATA);

// ---------- État persistant ----------

const store = {
  get<T>(key: string, fallback: T): T {
    try {
      const v = localStorage.getItem(key);
      return v === null ? fallback : (JSON.parse(v) as T);
    } catch {
      return fallback;
    }
  },
  set(key: string, value: unknown) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* stockage indisponible (navigation privée…) */
    }
  },
};

const MAX_RECENTS = 32;
const TONE_PREVIEW = ['👋', '👋🏻', '👋🏼', '👋🏽', '👋🏾', '👋🏿'];

let lang: Lang = store.get<Lang>('lang', navigator.language?.toLowerCase().startsWith('fr') ? 'fr' : 'en');
let tone = store.get<number>('tone', 0);
let recents = store.get<string[]>('recents', []);
let favorites = new Set(store.get<string[]>('favorites', []));
let query = new URLSearchParams(location.search).get('q') ?? '';

/** Retrouve l'entrée d'un emoji, y compris pour une variante de teint. */
const byEmoji = new Map<string, EmojiData>();
for (const d of DATA) {
  byEmoji.set(d.e, d);
  d.s?.forEach((s) => byEmoji.set(s, d));
}

const t = () => strings(lang);
const display = (d: EmojiData) => (tone > 0 && d.s ? d.s[tone - 1] : d.e);
const nameOf = (d: EmojiData) => d.n[lang === 'en' ? 0 : 1];

// ---------- Éléments ----------

const $ = <T extends HTMLElement>(sel: string) => document.querySelector(sel) as T;
const searchInput = $<HTMLInputElement>('#search');
const content = $<HTMLDivElement>('#content');
const nav = $<HTMLElement>('#nav');
const tonesEl = $<HTMLDivElement>('#tones');
const langBtn = $<HTMLButtonElement>('#lang');
const themeBtn = $<HTMLButtonElement>('#theme');
const composeInput = $<HTMLInputElement>('#compose');
const toastEl = $<HTMLDivElement>('#toast');

// ---------- Rendu ----------

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function cell(d: EmojiData, shown = display(d)) {
  const name = escapeHtml(nameOf(d));
  const fav = favorites.has(d.e);
  const favLabel = fav ? t().removeFavorite : t().addFavorite;
  return `<div class="cell"><button class="emoji" type="button" data-emoji="${shown}" title="${name}" aria-label="${name}">${shown}</button><button class="fav${fav ? ' on' : ''}" type="button" data-fav="${d.e}" title="${favLabel}" aria-label="${favLabel}" aria-pressed="${fav}">${fav ? '★' : '☆'}</button></div>`;
}

function section(id: string, title: string, items: string) {
  return `<section id="${id}" class="group"><h2>${escapeHtml(title)}</h2><div class="grid">${items}</div></section>`;
}

function renderContent() {
  const q = query.trim();
  if (q) {
    const results = search(q);
    content.innerHTML = results.length
      ? section('results', t().results(results.length, q), results.map((d) => cell(d)).join(''))
      : `<p class="empty">${escapeHtml(t().noResults)} <span aria-hidden="true">🤷</span></p>`;
    return;
  }

  let html = '';
  const recentItems = recents.map((e) => byEmoji.get(e)).filter((d): d is EmojiData => !!d);
  if (recentItems.length) {
    // Les récents gardent le teint avec lequel ils ont été copiés
    html += section('recent', t().recent, recentItems.map((d, i) => cell(d, recents[i])).join(''));
  }
  const favItems = DATA.filter((d) => favorites.has(d.e));
  if (favItems.length) html += section('favorites', t().favorites, favItems.map((d) => cell(d)).join(''));

  for (const { key } of CATEGORIES) {
    const items = DATA.filter((d) => d.c === key);
    html += section(`cat-${key}`, t().cat[key], items.map((d) => cell(d)).join(''));
  }
  content.innerHTML = html;
  observeSections();
}

function renderNav() {
  const links: { id: string; icon: string; label: string }[] = [];
  if (recents.length) links.push({ id: 'recent', icon: '🕘', label: t().recent });
  if (favorites.size) links.push({ id: 'favorites', icon: '⭐', label: t().favorites });
  for (const c of CATEGORIES) links.push({ id: `cat-${c.key}`, icon: c.icon, label: t().cat[c.key] });

  nav.innerHTML =
    `<h2>${escapeHtml(t().categories)}</h2>` +
    links
      .map(
        (l) =>
          `<a href="#${l.id}" data-target="${l.id}" title="${escapeHtml(l.label)}"><span class="nav-icon" aria-hidden="true">${l.icon}</span><span class="nav-label">${escapeHtml(l.label)}</span></a>`,
      )
      .join('');
}

function renderTones() {
  tonesEl.setAttribute('aria-label', t().skinTone);
  tonesEl.innerHTML = TONE_PREVIEW.map(
    (e, i) =>
      `<button type="button" role="radio" class="tone${i === tone ? ' active' : ''}" data-tone="${i}" aria-checked="${i === tone}" title="${escapeHtml(t().tones[i])}" aria-label="${escapeHtml(t().tones[i])}">${e}</button>`,
  ).join('');
}

function renderChrome() {
  document.documentElement.lang = lang;
  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    const v = t()[el.dataset.i18n as keyof ReturnType<typeof t>];
    if (typeof v === 'string') el.textContent = v;
  });
  searchInput.placeholder = t().searchPlaceholder;
  searchInput.setAttribute('aria-label', t().searchPlaceholder);
  composeInput.placeholder = t().composePlaceholder;
  langBtn.textContent = lang === 'fr' ? 'EN' : 'FR';
  langBtn.title = t().switchLang;
  langBtn.setAttribute('aria-label', t().switchLang);
  renderThemeButton();
}

function renderThemeButton() {
  const dark = document.documentElement.dataset.theme === 'dark';
  themeBtn.textContent = dark ? '☀️' : '🌙';
  themeBtn.title = dark ? t().lightMode : t().darkMode;
  themeBtn.setAttribute('aria-label', themeBtn.title);
}

function renderAll() {
  renderChrome();
  renderTones();
  renderNav();
  renderContent();
}

// ---------- Catégorie active dans la barre latérale ----------

let observer: IntersectionObserver | undefined;
function observeSections() {
  observer?.disconnect();
  observer = new IntersectionObserver(
    (entries) => {
      const visible = entries.filter((e) => e.isIntersecting);
      if (!visible.length) return;
      const top = visible.sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      setActiveNav(top.target.id);
    },
    { rootMargin: '-80px 0px -70% 0px' },
  );
  content.querySelectorAll('section.group').forEach((s) => observer!.observe(s));
}

function setActiveNav(id: string) {
  nav.querySelectorAll('a').forEach((a) => a.classList.toggle('active', a.dataset.target === id));
  nav.querySelector('a.active')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

// ---------- Copie ----------

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Repli pour les contextes sans API Clipboard
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}

let toastTimer: number | undefined;
function toast(message: string) {
  toastEl.textContent = message;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastEl.classList.remove('show'), 1400);
}

function addRecent(emoji: string) {
  recents = [emoji, ...recents.filter((e) => e !== emoji)].slice(0, MAX_RECENTS);
  store.set('recents', recents);
}

function setCompose(value: string) {
  composeInput.value = value;
  store.set('compose', value);
}

// ---------- Événements ----------

content.addEventListener('click', async (ev) => {
  const target = ev.target as HTMLElement;

  const favBtn = target.closest<HTMLButtonElement>('button.fav');
  if (favBtn) {
    const e = favBtn.dataset.fav!;
    if (favorites.has(e)) favorites.delete(e);
    else favorites.add(e);
    store.set('favorites', [...favorites]);
    const keep = window.scrollY;
    renderNav();
    if (!query.trim()) renderContent();
    else {
      // En recherche, on met juste à jour l'étoile
      const on = favorites.has(e);
      favBtn.classList.toggle('on', on);
      favBtn.textContent = on ? '★' : '☆';
      favBtn.setAttribute('aria-pressed', String(on));
    }
    window.scrollTo({ top: keep });
    return;
  }

  const btn = target.closest<HTMLButtonElement>('button.emoji');
  if (!btn) return;
  const emoji = btn.dataset.emoji!;
  setCompose(composeInput.value + emoji);
  addRecent(emoji);
  const ok = await copyText(emoji);
  toast(ok ? `${t().copied} ${emoji}` : t().copyFailed);
  // Les récents ne bougent pas sous le curseur : ils seront à jour au prochain rendu
  if (!nav.querySelector('[data-target="recent"]')) renderNav();
});

nav.addEventListener('click', (ev) => {
  const a = (ev.target as HTMLElement).closest<HTMLAnchorElement>('a[data-target]');
  if (!a) return;
  ev.preventDefault();
  if (query.trim()) setQuery('');
  else if (a.dataset.target === 'recent') renderContent(); // rafraîchit l'ordre des récents
  document.getElementById(a.dataset.target!)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  setActiveNav(a.dataset.target!);
});

tonesEl.addEventListener('click', (ev) => {
  const b = (ev.target as HTMLElement).closest<HTMLButtonElement>('button[data-tone]');
  if (!b) return;
  tone = Number(b.dataset.tone);
  store.set('tone', tone);
  renderTones();
  const keep = window.scrollY;
  renderContent();
  window.scrollTo({ top: keep });
});

function setQuery(q: string) {
  query = q;
  if (searchInput.value !== q) searchInput.value = q;
  const url = new URL(location.href);
  if (q.trim()) url.searchParams.set('q', q);
  else url.searchParams.delete('q');
  history.replaceState(null, '', url);
  renderContent();
  window.scrollTo({ top: 0 });
}

searchInput.addEventListener('input', () => setQuery(searchInput.value));
searchInput.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape') setQuery('');
  if (ev.key === 'Enter') {
    // Entrée copie le premier résultat
    content.querySelector<HTMLButtonElement>('button.emoji')?.click();
  }
});

document.addEventListener('keydown', (ev) => {
  const typing = ev.target instanceof HTMLInputElement || ev.target instanceof HTMLTextAreaElement;
  if (ev.key === '/' && !typing) {
    ev.preventDefault();
    searchInput.focus();
    searchInput.select();
  }
});

langBtn.addEventListener('click', () => {
  lang = lang === 'fr' ? 'en' : 'fr';
  store.set('lang', lang);
  const keep = window.scrollY;
  renderAll();
  window.scrollTo({ top: keep });
});

themeBtn.addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  localStorage.setItem('theme', next);
  renderThemeButton();
});

composeInput.addEventListener('input', () => store.set('compose', composeInput.value));
$<HTMLButtonElement>('#compose-copy').addEventListener('click', async () => {
  if (!composeInput.value) return;
  const ok = await copyText(composeInput.value);
  toast(ok ? `${t().copied} ${composeInput.value}` : t().copyFailed);
});
$<HTMLButtonElement>('#compose-clear').addEventListener('click', () => {
  setCompose('');
  composeInput.focus();
});

// ---------- Démarrage ----------

searchInput.value = query;
composeInput.value = store.get('compose', '');
renderAll();
