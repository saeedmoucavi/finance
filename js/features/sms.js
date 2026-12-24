// Bank withdrawal SMS capture: Iranian bank SMS parser, URL/Share receiver (for iOS Shortcuts
// & Web Share Target), clipboard/paste import, and the settings sheet.
import * as D from '../db.js';
import * as J from '../jalali.js';
import { amount, esc, isFa, num, t, toLatin, tr } from '../core.js';
import { openAdd } from '../sheets/add.js';
import { ic } from '../icons.js';
import { seg, toggle } from '../ui/kit.js';
import { closeAll, push, renderLayers, sheetHead } from '../ui/layers.js';
import { render, toast } from '../ui/shell.js';

const BANKS = [
  ['بلوبانک', 'بلوبانک'], ['بلو بانک', 'بلوبانک'], [/\bblubank\b|\bblu\b/i, 'بلوبانک'],
  ['ویپاد', 'ویپاد'], ['بانک ملت', 'بانک ملت'], ['ملت', 'بانک ملت'],
  ['بانک ملی', 'بانک ملی'], ['ملی ایران', 'بانک ملی'], ['بانک سامان', 'بانک سامان'], ['سامان', 'بانک سامان'],
  ['پاسارگاد', 'بانک پاسارگاد'], ['تجارت', 'بانک تجارت'], ['صادرات', 'بانک صادرات'],
  ['سپه', 'بانک سپه'], ['کشاورزی', 'بانک کشاورزی'], ['بانک رفاه', 'بانک رفاه'],
  ['پارسیان', 'بانک پارسیان'], ['بانک آینده', 'بانک آینده'], ['بانک شهر', 'بانک شهر'],
  ['اقتصاد نوین', 'اقتصاد نوین'], ['اقتصادنوین', 'اقتصاد نوین'], ['بانک مسکن', 'بانک مسکن'],
  ['بانک سینا', 'بانک سینا'], ['بانک گردشگری', 'بانک گردشگری'], ['رسالت', 'بانک رسالت'],
  ['مهر ایران', 'بانک مهر ایران'], ['مهرایران', 'بانک مهر ایران'], ['پست بانک', 'پست بانک'],
  ['کارآفرین', 'بانک کارآفرین'], ['ایران زمین', 'بانک ایران زمین'], ['بانک سرمایه', 'بانک سرمایه'],
  ['خاورمیانه', 'بانک خاورمیانه'], ['بانک دی', 'بانک دی'],
];

const OTP_RE = /رمز\s*(?:پویا|دوم|یکبار|یک‌بار|موقت|اینترنتی|عبور)|کد\s*(?:تایید|تأیید|ورود|فعالسازی|فعال‌سازی)|\botp\b|verification\s*code|passcode/i;
const BALANCE_SEG_RE = /(?:مانده|موجودی|باقی‌?مانده|balance|avail(?:able)?)\s*[:：\-]?\s*[+\-]?\s*[\d,،٬.\s]+(?:ریال|تومان|تومن|rial|irr|toman)?/gi;
const WITHDRAW_RE = /(?:برداشت|کسر|خرید|پرداخت|بدهکار|انتقال\s*وجه|کارت\s*به\s*کارت|انتقال\s*از|withdraw|debit|purchase|payment)/i;
const STRONG_DEBIT_RE = /(?:برداشت|کسر|خرید|پرداخت|بدهکار|withdraw|debit|purchase)/i;
const DEPOSIT_RE = /(?:واریز|افزایش|بستانکار|دریافت\s*وجه|برگشت\s*وجه|استرداد|deposit|credit)/i;
const NEG_AMT_RE = /(?:^|[\s:：])-\s*\d[\d,،٬]{2,}|\d[\d,،٬]{2,}\s*-(?=\s|$|ریال|تومان|تومن|rial|toman)/i;

function normalizeSms(raw) {
  return toLatin(String(raw || ''))
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '')
    .replace(/[−–—]/g, '-')
    .replace(/\r\n?/g, '\n')
    .trim();
}

function parseNumToken(tok) {
  if (!tok) return 0;
  let s = tok.replace(/[,،٬\s]/g, '');
  if (/^\d{1,3}(?:\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  else if (s.includes('.')) return 0;
  return /^\d+$/.test(s) ? Number(s) : 0;
}

function detectBank(norm) {
  for (const [pat, label] of BANKS) {
    if (typeof pat === 'string' ? norm.includes(pat) : pat.test(norm)) return label;
  }
  return '';
}

function detectDate(norm) {
  const full = norm.match(/(1[34]\d{2})[\/\-](\d{1,2})[\/\-](\d{1,2})/);
  if (full) {
    const [y, m, d] = [Number(full[1]), Number(full[2]), Number(full[3])];
    if (m >= 1 && m <= 12 && d >= 1 && d <= J.monthLength(y, m)) return J.toIso(y, m, d);
  }
  const short = norm.match(/(?:^|[\s\n])(\d{2})[\/\-](\d{1,2})[\/\-](\d{1,2})(?=\s|$|-|:)/);
  if (short) {
    const [y, m, d] = [1400 + Number(short[1]), Number(short[2]), Number(short[3])];
    if (m >= 1 && m <= 12 && d >= 1 && d <= J.monthLength(y, m)) return J.toIso(y, m, d);
  }
  return J.todayIso();
}

function detectUnit(matchUnit, norm, defaultUnit) {
  const u = (matchUnit || '').toLowerCase();
  if (/تومان|تومن|toman/.test(u)) return 'toman';
  if (/ریال|rial|irr/.test(u)) return 'rial';
  if (/تومان|تومن|\btoman\b/i.test(norm)) return 'toman';
  if (/ریال|\brial\b|\birr\b/i.test(norm)) return 'rial';
  return defaultUnit === 'toman' ? 'toman' : 'rial';
}

function fnvHash(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0') + '-' + str.length;
}

/** Parse one Iranian bank withdrawal SMS. Returns null for OTPs, deposits or non-bank messages. */
export function parseBankWithdrawalSms(raw, defaultUnit = 'rial') {
  const norm = normalizeSms(raw);
  if (!norm || OTP_RE.test(norm)) return null;

  const body = norm.replace(BALANCE_SEG_RE, ' ');
  const hasNeg = NEG_AMT_RE.test(body);
  const hasWithdraw = WITHDRAW_RE.test(body);
  const hasDeposit = DEPOSIT_RE.test(body);
  if (!hasWithdraw && !hasNeg) return null;
  if (hasDeposit && !STRONG_DEBIT_RE.test(body) && !hasNeg) return null;

  const cleaned = body
    .replace(/\b\d{2,4}[\/\-]\d{1,2}[\/\-]\d{1,2}\b/g, ' ')
    .replace(/\b\d{1,2}:\d{2}(?::\d{2})?\b/g, ' ')
    .replace(/\d{2,6}\*+\d{2,6}|\*\d{3,6}/g, ' ')
    .replace(/(?:حساب|کارت|شبا|شماره|پیگیری|ارجاع|ترمینال|پایانه|پذیرنده|مرجع)\s*[:：#\-]?\s*[A-Za-z]{0,2}[\d\-*.]+/gi, ' ')
    .replace(/(?<![\d,،٬])\d{10,}(?![\d,،٬])/g, ' ');

  let rawVal = 0;
  let unitToken = '';
  const patterns = [
    /(?:مبلغ(?:\s*برداشت|\s*خرید|\s*پرداخت)?|برداشت(?:\s*از\s*حساب)?|کسر|خرید|پرداخت|بدهکار|debit|withdraw(?:al)?|amount)\s*[:：\-]?\s*-?\s*(\d[\d,،٬.]*)\s*-?\s*(ریال|تومان|تومن|rial|irr|toman)?/i,
    /(?:^|[\s:：])-\s*(\d[\d,،٬.]+)\s*(ریال|تومان|تومن|rial|irr|toman)?/i,
    /(\d[\d,،٬.]+)\s*-\s*(ریال|تومان|تومن|rial|irr|toman)?/i,
    /(\d[\d,،٬.]+)\s*(ریال|تومان|تومن|rial|irr|toman)/i,
    /(\d{1,3}(?:[,،٬]\d{3})+)/,
  ];
  for (const re of patterns) {
    const m = cleaned.match(re);
    if (!m) continue;
    const v = parseNumToken(m[1]);
    if (v >= 100) { rawVal = v; unitToken = m[2] || ''; break; }
  }
  if (!rawVal) return null;

  const unit = detectUnit(unitToken, norm, defaultUnit);
  const amountToman = unit === 'rial' ? Math.round(rawVal / 10) : Math.round(rawVal);
  if (amountToman < 100) return null;

  const bank = detectBank(norm);
  const date = detectDate(norm);
  const cardMatch = norm.match(/(?:\*+|کارت\s*[:：]?\s*\d{0,6}\*+)(\d{4})/);
  const noteParts = [bank || tr('sms_bank_default')];
  if (cardMatch) noteParts.push(`*${cardMatch[1]}`);
  const descLine = norm.split('\n').map((l) => l.trim()).find((l) => l.startsWith('خرید از') || l.startsWith('پذیرنده'));
  if (descLine) noteParts.push(descLine.slice(0, 48));

  return {
    amount: amountToman,
    date,
    bank,
    note: noteParts.join(' · '),
    hash: fnvHash(norm.replace(/\s+/g, ' ')),
    raw: norm,
  };
}

function matchAccountId(bankName) {
  const accounts = D.accounts();
  if (!accounts.length) return null;
  if (bankName) {
    const key = bankName.replace(/^بانک\s+/, '');
    const hit = accounts.find((a) => a.name_fa.includes(key) || (a.name_en && a.name_en.toLowerCase().includes(key.toLowerCase())));
    if (hit) return hit.id;
  }
  return (accounts.find((a) => a.kind === 'card') || accounts[0]).id;
}

export const isSmsEnabled = () => (D.settings().sms_enabled ?? '0') === '1';
export const smsUnit = () => (D.settings().sms_unit === 'toman' ? 'toman' : 'rial');

/** Parse and store one or multiple SMS messages as incomplete (uncategorized) expense transactions. */
export function importSmsText(rawText) {
  const text = String(rawText || '').trim();
  if (!text) return { added: 0, duplicate: 0, ignored: 0 };
  const unit = smsUnit();
  let chunks = text.split(/\n\s*\n\s*\n|^-{3,}$/m).map((s) => s.trim()).filter(Boolean);
  if (chunks.length > 1) {
    const parsedMulti = chunks.map((c) => parseBankWithdrawalSms(c, unit));
    if (parsedMulti.filter(Boolean).length < 2) chunks = [text];
  } else {
    chunks = [text];
  }
  let added = 0;
  let duplicate = 0;
  let ignored = 0;
  for (const chunk of chunks) {
    const p = parseBankWithdrawalSms(chunk, unit);
    if (!p) { ignored += 1; continue; }
    const id = D.addIncompleteSmsTransaction(p.date, p.amount, matchAccountId(p.bank), p.note, p.hash, p.raw);
    if (id) added += 1;
    else duplicate += 1;
  }
  return { added, duplicate, ignored };
}

/** Check URL query (?sms= / ?text=) or hash (#sms=) sent by iPhone Shortcuts or Web Share Target. */
export function ingestIncomingSmsFromUrl() {
  if (typeof window === 'undefined' || !window.location) return { added: 0, disabled: false };
  const url = new URL(window.location.href);
  let smsText = url.searchParams.get('sms') || url.searchParams.get('text') || '';
  let fromHash = false;
  if (!smsText && url.hash.startsWith('#sms=')) {
    smsText = decodeURIComponent(url.hash.slice(5));
    fromHash = true;
  }
  if (!smsText.trim()) return { added: 0, disabled: false };

  // Strip the payload from the URL so reloading the page never re-imports the same SMS
  url.searchParams.delete('sms');
  url.searchParams.delete('text');
  url.searchParams.delete('title');
  if (fromHash) url.hash = '';
  try { window.history.replaceState(null, '', url.pathname + url.search + url.hash); } catch {}

  if (!isSmsEnabled()) return { added: 0, disabled: true };
  return { ...importSmsText(smsText), disabled: false };
}

/** Open the first incomplete SMS transaction inside the standard Add/Edit Transaction sheet. */
export function openPendingSmsQueue() {
  const pending = D.pendingSmsTransactions();
  if (!pending.length) { toast(tr('sms_none_pending')); return; }
  openAdd('expense', pending[0], { pending: true, queue: true });
}

function shortcutUrlTemplate() {
  if (typeof window === 'undefined' || !window.location) return '?sms=';
  const base = window.location.origin + window.location.pathname;
  return `${base}?sms=`;
}

/** Settings & manual paste sheet for Bank SMS withdrawal capture. */
export function openSmsSheet() {
  push({
    raw: '',
    render(L) {
      const enabled = isSmsEnabled();
      const unit = smsUnit();
      const pending = D.pendingSmsCount();
      const hookUrl = shortcutUrlTemplate();
      return `${sheetHead(tr('sms_capture'))}
        <div class="row" style="padding:4px 0">
          <div class="grow">
            <div class="sb" style="font-size:14px">${tr('sms_enable_title')}</div>
            <div class="muted" style="font-size:11.5px;line-height:1.6">${tr('sms_enable_sub')}</div>
          </div>
          ${toggle(enabled, '.toggleEnabled')}
        </div>
        ${pending > 0 ? `<button class="obtn" data-a=".openPending" style="border-color:var(--gold);color:var(--gold)">
          ${ic('phone', 17)} ${t('sms_pending_btn', num(pending))}
        </button>` : ''}
        ${enabled ? `
          <div class="col" style="gap:6px">
            <div class="muted" style="font-size:12px">${tr('sms_unit_title')}</div>
            ${seg([tr('rial'), tr('toman')], unit === 'toman' ? 1 : 0, '.setUnit')}
          </div>
          <div class="card col" style="gap:8px;padding:12px 14px;background:var(--field);box-shadow:none">
            <div class="sb" style="font-size:13px">${tr('sms_ios_title')}</div>
            <div class="t2" style="font-size:11.5px;line-height:1.75">${tr('sms_ios_steps')}</div>
            <div class="muted ell" style="font-size:11px;direction:ltr;text-align:left;padding:6px 8px;border-radius:10px;background:var(--card)">${esc(hookUrl)}</div>
            <button class="mini" data-a=".copyUrl" style="align-self:flex-start">${ic('share', 13)} ${tr('sms_copy_url')}</button>
          </div>
          <div class="col" style="gap:8px">
            <div class="row">
              <span class="sb grow" style="font-size:13px">${tr('sms_paste_title')}</span>
              <button class="mini" data-a=".pasteClip">${ic('download', 13)} ${tr('sms_from_clip')}</button>
            </div>
            <div class="field" style="align-items:stretch;padding:4px 12px">
              <textarea data-bind="raw" placeholder="${esc(tr('sms_paste_hint'))}" style="flex:1;min-width:0;border:0;background:none;outline:none;font:inherit;font-size:13.5px;color:var(--text);padding:8px 0;resize:vertical;min-height:76px;line-height:1.6">${esc(L.raw)}</textarea>
            </div>
          </div>
          <button class="btn" data-a=".submit">${tr('sms_parse_btn')}</button>
        ` : `<div class="hint" style="font-size:12px;line-height:1.7">${tr('sms_disabled_hint')}</div>`}`;
    },
    toggleEnabled() {
      D.setSetting('sms_enabled', isSmsEnabled() ? '0' : '1');
      render();
      renderLayers();
    },
    setUnit(ds) {
      D.setSetting('sms_unit', ds.i === '1' ? 'toman' : 'rial');
      renderLayers();
    },
    async copyUrl() {
      const url = shortcutUrlTemplate();
      try {
        await navigator.clipboard.writeText(url);
        toast(tr('sms_url_copied'));
      } catch {
        toast(url);
      }
    },
    async pasteClip() {
      try {
        const text = await navigator.clipboard.readText();
        if (!text || !text.trim()) { toast(tr('sms_clip_empty')); return; }
        this.raw = text;
        renderLayers();
      } catch {
        toast(tr('sms_clip_denied'));
      }
    },
    openPending() {
      closeAll();
      openPendingSmsQueue();
    },
    submit() {
      const res = importSmsText(this.raw);
      if (res.added > 0) {
        closeAll();
        render();
        toast(t('sms_added_toast', num(res.added)));
        return;
      }
      if (res.duplicate > 0) toast(tr('sms_duplicate_toast'));
      else toast(tr('sms_unrecognized_toast'));
    },
  });
}
