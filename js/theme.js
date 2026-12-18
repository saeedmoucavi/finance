// Colours used by charts and loan marks. Interface colours (backgrounds, text,
// accents) are CSS variables in css/tokens.css.

/** The looks the user can pick (css/skins.css & css/crystal.css). `dark` picks the dark base palette,
 *  `bar` is the browser / status bar colour, `pv` the picker preview: [page, headline card, card, accent]. */
export const SKINS = [
  { id: 'crystal-graphite-steel', code: '#45·1', crystal: true, dark: true, bar: '#12161D', navMode: 'center', heroMode: 'tiles', expMode: 'hbars',
    pv: ['linear-gradient(160deg,#2c3139,#12161d 68%)', 'rgba(255,255,255,.17)', 'rgba(255,255,255,.11)', '#5E7595'] },
  { id: 'crystal-nordic-slate', code: '#45·2', crystal: true, dark: true, bar: '#141C26', navMode: 'center', heroMode: 'tiles', expMode: 'hbars',
    pv: ['linear-gradient(160deg,#313b48,#141c26 68%)', 'rgba(255,255,255,.18)', 'rgba(255,255,255,.12)', '#637B9B'] },
  { id: 'crystal-monochrome-platinum', code: '#45·3', crystal: true, dark: true, bar: '#181818', navMode: 'center', heroMode: 'tiles', expMode: 'hbars',
    pv: ['linear-gradient(160deg,#3d3d3c,#141413 68%)', 'rgba(255,255,255,.18)', 'rgba(255,255,255,.12)', '#727881'] },
  { id: 'crystal-ios26-pure', code: '#53', crystal: true, dark: false, bar: '#DCEEFF', navMode: 'split', heroMode: 'donut', expMode: 'tubes',
    pv: ['linear-gradient(155deg,#bfe2ff,#eaf5ff 55%,#d4e7ff)', 'rgba(255,255,255,.54)', 'rgba(255,255,255,.40)', '#0284C7'] },
  { id: 'crystal-diamond-daylight', code: '#54', crystal: true, dark: false, bar: '#E8EFFB', navMode: 'center', heroMode: 'tiles', expMode: 'ribbon', twinStrip: 'assets',
    pv: ['linear-gradient(155deg,#c9dbff,#eef3fc 55%,#dce6ff)', 'rgba(255,255,255,.62)', 'rgba(255,255,255,.46)', '#1D4ED8'] },
  { id: 'crystal-emerald-lagoon', code: '#55', crystal: true, dark: false, bar: '#DFF8F2', navMode: 'integrated', heroMode: 'safe', expMode: 'hbars', stepper: true, payPill: true,
    pv: ['linear-gradient(155deg,#a7f3d0,#e4fbf6 55%,#bae6fd)', 'rgba(255,255,255,.54)', 'rgba(255,255,255,.38)', '#059669'] },
  { id: 'crystal-aurora-prism', code: '#58', crystal: true, dark: false, bar: '#EFEBFD', navMode: 'integrated', heroMode: 'toggle', expMode: 'hbars', dichroic: true,
    pv: ['linear-gradient(155deg,#bae6fd,#e9d5ff 50%,#fbcfe8)', 'rgba(255,255,255,.52)', 'rgba(255,255,255,.36)', '#6366F1'] },
  { id: 'crystal-sapphire-depth', code: '#56', crystal: true, dark: true, bar: '#061229', navMode: 'center', heroMode: 'spark', expMode: 'tubes',
    pv: ['linear-gradient(155deg,#0ea5e9,#091a3c 52%,#1e1b4b)', 'rgba(255,255,255,.18)', 'rgba(255,255,255,.10)', '#38BDF8'] },
  { id: 'crystal-arctic-ice', code: '#59', crystal: true, dark: false, bar: '#E3F3FF', navMode: 'center', heroMode: 'quick', expMode: 'ribbon', twinStrip: 'savings',
    pv: ['linear-gradient(155deg,#7dd3fc,#ebf7ff 54%,#bfdbfe)', 'rgba(255,255,255,.46)', 'rgba(255,255,255,.32)', '#0284C7'] },
  { id: 'light', dark: false, bar: '#ECEDEF', pv: ['#ECEDEF', '#1B1F26', '#FFFFFF', '#2E3440'] },
  { id: 'dark', dark: true, bar: '#121419', pv: ['#121419', '#0B0D11', '#1D2027', '#E6E9EE'] },
  { id: 'glass-night', dark: true, bar: '#0B1220', pv: ['linear-gradient(160deg,#2B4A8C,#0B1220 60%)', 'rgba(255,255,255,.16)', 'rgba(255,255,255,.10)', '#8FB4FF'] },
  { id: 'glass-graphite', dark: true, bar: '#141517', pv: ['linear-gradient(160deg,#3A3B3F,#141517 60%)', 'rgba(255,255,255,.16)', 'rgba(255,255,255,.10)', '#FFFFFF'] },
  { id: 'glass-snow', dark: false, bar: '#EEF2F8', pv: ['linear-gradient(160deg,#BFD6FF,#EEF2F8 60%)', 'rgba(255,255,255,.85)', 'rgba(255,255,255,.7)', '#0A84FF'] },
  { id: 'brutal', dark: false, bar: '#FAFAF7', pv: ['#FAFAF7', '#FFD43B', '#FFFFFF', '#3D5AFE'] },
  { id: 'soft', dark: false, bar: '#E7EAF0', pv: ['#E7EAF0', '#E7EAF0', '#E7EAF0', '#5361D9'] },
];

/** Switchable UI architectures (Home & navigation layouts that pair with any skin). */
export const ARCHS = [
  { id: 'classic', code: '', icon: 'home', customNav: false },
  { id: 'arch-apple-wallet-stack', code: '#33', icon: 'wallet', customNav: true },
  { id: 'arch-chronicle-stream', code: '#39', icon: 'list', customNav: false },
  { id: 'arch-activity-rings', code: '#41', icon: 'chart', customNav: false },
  { id: 'arch-treemap-mosaic', code: '#44', icon: 'other', customNav: false },
  { id: 'arch-bento-launchpad', code: '#45', icon: 'layers', customNav: false },
  { id: 'arch-envelope-buckets', code: '#49', icon: 'safe', customNav: false },
  { id: 'arch-pulse-comparator', code: '#52', icon: 'up', customNav: false },
];

export const themeKey = (id) => 'theme_' + id.replace(/-/g, '_');
export const archKey = (id) => (id === 'classic' ? 'arch_classic' : id.replace(/-/g, '_'));

const SKIN_ALIAS = {
  'bento-graphite-steel': 'crystal-graphite-steel',
  'bento-nordic-slate': 'crystal-nordic-slate',
  'bento-monochrome-platinum': 'crystal-monochrome-platinum',
};

/** The saved choice ('auto' follows the phone between Crystal Pure & Crystal Graphite Steel). */
export function resolveSkin(saved, sysDark) {
  const id = SKIN_ALIAS[saved] || saved;
  return SKINS.find((s) => s.id === id) || SKINS.find((s) => s.id === (sysDark ? 'crystal-graphite-steel' : 'crystal-ios26-pure'));
}
export function resolveArch(saved) {
  return ARCHS.find((a) => a.id === saved) || ARCHS[0];
}

/** Donut / legend colours shared with the desktop dashboard. */
export const FLOW = { income: '#4FCBA4', savingsWithdrawal: '#7FA7E0', expense: '#F08A7E', installments: '#E3C06A' };
/** Category bars, by rank. */
export const BAR_COLORS = ['#F08A7E', '#E3C06A', '#7FA7E0', '#4FCBA4', '#B39DDB', '#9AA3AE'];
/** Loan marks (light rim / dark body), picked by loan id as in the other apps. */
const ORB = [['#E3E7EC', '#9AA3AE'], ['#6FE0BD', '#2F9C7A'], ['#F59E92', '#C2574A'], ['#EBCB7A', '#B08A35'], ['#94B2EC', '#4E6FB0'], ['#C4A6EC', '#7E5BB0']];
export const loanColor = (id, dark) => ORB[id % ORB.length][dark ? 0 : 1];

/** Darken a hex colour toward black (for icon ink on light chips). */
export function shade(hex, k = 0.38) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v * (1 - k)));
  return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
}
export const alpha = (hex, a) => hex + Math.round(a * 255).toString(16).padStart(2, '0');

/** Asset groups: [chip background alpha base, ink]. Market groups first, then manual kinds. */
export const ASSET_COLORS = {
  gold: '#E3C06A', coin: '#D9A84E', currency: '#4FCBA4', crypto: '#7FA7E0',
  savings: '#9AA3AE', bank: '#7FA7E0', cash: '#4FCBA4', property: '#B39DDB', investment: '#F08A7E', other: '#9AA3AE',
};
/** The asset value chart. */
export const CHART_LINE = '#8FB0EA';
