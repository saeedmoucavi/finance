// App shell: preferences and theme, rendering the current screen, bottom navigation, toasts.
import * as D from '../db.js';
import * as J from '../jalali.js';
import { amount, date, isFa, prefs, tr, weekday } from '../core.js';
import { ic } from '../icons.js';
import { renderLock } from '../features/lock.js';
import { startAutoRefresh, stopAutoRefresh } from '../market.js';
import { SCREENS } from '../screens/index.js';
import { resolveArch, resolveSkin } from '../theme.js';
import { layers, pop } from './layers.js';
import { $app, S, TABS } from './state.js';

export function loadPrefs() {
  const s = D.settings();
  prefs.lang = s.lang || 'fa';
  prefs.unit = s.unit || 'toman';
  prefs.faDigits = (s.fa_digits ?? '1') === '1';
  prefs.reminderDays = Number(s.reminder_days) || 3;
  prefs.theme = localStorage.getItem('theme') || 'crystal-graphite-steel';
  prefs.arch = resolveArch(localStorage.getItem('arch') || 'arch-bento-launchpad').id;
  const savedClarity = localStorage.getItem('clarity') || 'ultra';
  prefs.clarity = (savedClarity === 'silky' || savedClarity === 'reduced') ? savedClarity : 'ultra';
  document.documentElement.lang = prefs.lang;
  document.documentElement.dir = isFa() ? 'rtl' : 'ltr';
  applyTheme();
}

export function applyTheme() {
  const sysDark = typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-color-scheme: dark)').matches : false;
  const skin = resolveSkin(prefs.theme, sysDark);
  const arch = resolveArch(prefs.arch);
  S.dark = skin.dark;
  S.skin = skin.id;
  S.skinMeta = skin;
  S.arch.id = arch.id;
  document.documentElement.dataset.theme = skin.dark ? 'dark' : 'light';
  document.documentElement.dataset.skin = skin.id;
  document.documentElement.dataset.arch = arch.id;
  document.documentElement.dataset.clarity = prefs.clarity;
  const metaBar = document.querySelector('meta[name=theme-color]');
  if (metaBar) metaBar.content = skin.bar;
}
if (typeof window !== 'undefined' && window.matchMedia) {
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => { applyTheme(); render(); });
}

// Live pointer Fresnel reflection on crystal cards (skipped when reduced-motion is requested)
if (typeof document !== 'undefined') {
  document.addEventListener('pointermove', (e) => {
    if (!S.skin || !S.skin.startsWith('crystal-')) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const tgt = e.target;
    if (!tgt || typeof tgt.closest !== 'function') return;
    const card = tgt.closest('.page .card, .hero, .loanstrip, .tile, .arch-glass');
    if (!card) return;
    const r = card.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const px = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    const py = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
    card.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
    card.style.setProperty('--my', (py * 100).toFixed(1) + '%');
  }, { passive: true });
}

// Keep #45 Bento top live date synced across midnight or tab resume without full re-render
function syncLiveToday() {
  const el = document.querySelector('[data-bento-today]');
  if (!el) return;
  const iso = J.todayIso();
  el.textContent = isFa() ? `${weekday(iso)} ${date(iso, true)}` : `${weekday(iso)}, ${date(iso, true)}`;
}
if (typeof document !== 'undefined' && typeof window !== 'undefined') {
  document.addEventListener('visibilitychange', () => { if (!document.hidden) syncLiveToday(); });
  const dayTimer = setInterval(syncLiveToday, 60000);
  dayTimer.unref?.();
}

// ================================================================== render

export function render(keepScroll = true) {
  if (S.locked) return renderLock();
  const cur = S.stack[S.stack.length - 1];
  const y = keepScroll && S.last === cur ? window.scrollY : 0;
  const customHomeNav = cur === 'home' && resolveArch(S.arch.id).customNav;
  $app.innerHTML = '<div class="statusbar"></div>' + SCREENS[cur]() + (TABS.includes(cur) && !customHomeNav ? navHtml(cur) : '');
  window.scrollTo(0, y);
  S.last = cur;
  runCounters();
  // live prices while the assets screen is open
  if (cur === 'assets') startAutoRefresh(() => S.stack[S.stack.length - 1] === 'assets' && !document.hidden && !S.locked, (ok) => { S.assets.offline = !ok; render(); });
  else stopAutoRefresh();
}

export function navHtml(cur) {
  const it = (id, icon, label) => `<button class="it ${cur === id ? 'on' : ''}" data-a="go" data-s="${id}">${ic(icon, 23, cur === id ? 2 : 1.8)}<span>${tr(label)}</span><span class="ln"></span></button>`;
  const mode = S.skinMeta?.navMode;
  if (mode === 'split') {
    return `<nav class="nav nav-split"><div class="nav-capsule">${it('home', 'home', 'nav_home')}${it('tx', 'receipt', 'nav_tx')}${it('assets', 'safe', 'nav_assets')}${it('more', 'more', 'nav_more')}</div>
      <button class="fab nav-orb-fab" data-a="add" aria-label="+">${ic('plus', 24, 2.2)}</button></nav>`;
  }
  if (mode === 'integrated') {
    return `<nav class="nav nav-integrated"><div class="in">${it('home', 'home', 'nav_home')}${it('tx', 'receipt', 'nav_tx')}
      <button class="fab nav-mid-fab" data-a="add" aria-label="+">${ic('plus', 23, 2.2)}</button>
      ${it('assets', 'safe', 'nav_assets')}${it('more', 'more', 'nav_more')}</div></nav>`;
  }
  return `<nav class="nav"><button class="fab" data-a="add" aria-label="+">${ic('plus', 24, 2.2)}</button><div class="in">
    ${it('home', 'home', 'nav_home')}${it('tx', 'receipt', 'nav_tx')}<span style="width:56px"></span>${it('assets', 'safe', 'nav_assets')}${it('more', 'more', 'nav_more')}</div></nav>`;
}

/** Amounts with data-count roll up from their previous value. */
export function runCounters() {
  $app.querySelectorAll('[data-count]').forEach((el) => {
    const key = el.dataset.key;
    const to = Number(el.dataset.count);
    const from = S.counts[key] ?? 0;
    S.counts[key] = to;
    if (from === to) return;
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / 900);
      const e = 1 - Math.pow(1 - p, 3);
      el.textContent = amount(Math.round(from + (to - from) * e));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

export function go(s) {
  S.stack = s === 'home' ? ['home'] : TABS.includes(s) ? ['home', s] : [...S.stack, s];
  render(false);
}
export function back() {
  if (layers.length) return pop();
  if (S.stack.length > 1) { S.stack.pop(); render(false); }
}

export function toast(text) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = text;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1800);
}
