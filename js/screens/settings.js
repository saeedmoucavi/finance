// Settings: crystal & classic themes, glass clarity, UI architectures, language, currency, reminder days.
import { isFa, num, prefs, tr } from '../core.js';
import { ic } from '../icons.js';
import { ARCHS, SKINS, archKey, themeKey } from '../theme.js';
import { ring, seg, toggle, topbar } from '../ui/kit.js';
import { S } from '../ui/state.js';

export { themeKey };

/** One card per look, drawn as a tiny phone in that look's colours. */
const renderSkins = (list) => `<div class="skins">${list.map((s) => {
  const [page, hero, card, accent] = s.pv;
  const on = S.skin === s.id;
  return `<button class="skin ${on ? 'on' : ''}" data-a="setTheme" data-t="${s.id}" aria-pressed="${on}">
    <span class="pv" style="background:${page}">${s.code ? `<span class="code">${s.code}</span>` : ''}<i class="h" style="background:${hero}"></i><i class="c" style="background:${card}"></i><i class="c" style="background:${card};width:70%"></i><i class="a" style="background:${accent}"></i></span>
    <span class="nm"><span class="ell">${tr(themeKey(s.id))}</span><span class="ck">${on ? ic('check', 11, 3) : ''}</span></span></button>`;
}).join('')}</div>`;

const archPicker = () => `<div class="arch-grid">${ARCHS.map((a) => {
  const on = S.arch.id === a.id;
  return `<button class="arch-opt ${on ? 'on' : ''}" data-a="setArch" data-id="${a.id}" aria-pressed="${on}">
    <div class="head">${ic(a.icon, 15, 1.9)}${a.code ? `<span class="code">${a.code}</span>` : ''}</div>
    <div class="t">${tr(archKey(a.id))}</div>
    <div class="s">${tr(archKey(a.id) + '_sub')}</div>
  </button>`;
}).join('')}</div>`;

export const settingsScreen = () => {
  const crystalSkins = SKINS.filter((s) => s.crystal);
  const classicSkins = SKINS.filter((s) => !s.crystal);
  const clarities = ['ultra', 'silky', 'reduced'];
  const cIdx = Math.max(0, clarities.indexOf(prefs.clarity));
  const section = (title, body) => `<div class="muted" style="font-size:12px;padding:0 6px">${title}</div><div class="card col" style="gap:12px;padding:14px">${body}</div>`;
  return `<div class="page sub">
  ${topbar(tr('settings'), true)}
  ${section(tr('crystal_skins'), renderSkins(crystalSkins) + `<div class="muted" style="font-size:11.5px;margin-top:2px">${tr('clarity_title')}</div>` +
    seg([tr('clarity_ultra'), tr('clarity_silky'), tr('clarity_reduced')], cIdx, 'setClarity'))}
  ${section(tr('ui_arch'), archPicker())}
  ${section(tr('classic_skins'), renderSkins(classicSkins))}
  ${section(tr('lang_unit'), seg(['فارسی', 'English'], isFa() ? 0 : 1, 'setLang') + seg([tr('toman'), tr('rial')], prefs.unit === 'rial' ? 1 : 0, 'setUnit') +
    (isFa() ? `<div class="row"><span class="grow" style="font-weight:500">${tr('fa_digits')}</span>${toggle(prefs.faDigits, 'setDigits')}</div>` : ''))}
  ${section(tr('reminders'), `<div class="row"><div class="grow"><div style="font-weight:500">${tr('remind_before')}</div><div class="muted" style="font-size:11px">${tr('calendar_sub')}</div></div>
    ${ring('minus', 'setDays', 'data-n="-1"', 'sm')}<span class="b center" style="width:26px;font-size:16px">${num(prefs.reminderDays)}</span>${ring('plus', 'setDays', 'data-n="1"', 'sm')}</div>
    <button class="obtn" data-a="calendar">${ic('calendar', 17)}${tr('calendar')}</button>`)}
  <div class="hint" style="font-size:11px">${tr('settings_note')}</div>
</div>`;
};
