// 7 switchable UI architectures (#33, #39, #41, #44, #45, #49, #52) powered by real finance.db data,
// plus the 1-tap Quick Look & Layout Switcher sheet and Envelope Jar Cap dialog.
import * as D from '../db.js';
import * as J from '../jalali.js';
import { amount, compact, date, dayMonth, esc, fromDisplay, isFa, month, num, percent, prefs, t, toDisplay, tr, unitLabel, weekday } from '../core.js';
import { forAsset, forCategory, ic } from '../icons.js';
import { item as marketItem } from '../market.js';
import { ARCHS, ASSET_COLORS, BAR_COLORS, FLOW, SKINS, alpha, archKey, loanColor, themeKey } from '../theme.js';
import { catName, chip, field, hint, pendingSmsBanner, pill, ring, seg, txAcc, txCat } from '../ui/kit.js';
import { closeAll, dialogBox, push, renderLayers, sheetHead } from '../ui/layers.js';
import { loadPrefs, render, toast } from '../ui/shell.js';
import { S } from '../ui/state.js';

const MOSAIC_GRADIENTS = [
  'linear-gradient(145deg,rgba(244,63,94,.76),rgba(190,18,60,.56))',
  'linear-gradient(145deg,rgba(37,99,235,.76),rgba(14,165,233,.56))',
  'linear-gradient(145deg,rgba(5,150,105,.76),rgba(16,185,129,.56))',
  'linear-gradient(145deg,rgba(124,58,237,.76),rgba(168,85,247,.56))',
  'linear-gradient(145deg,rgba(217,119,6,.78),rgba(245,158,11,.56))',
];

const JAR_FILLS = [
  'linear-gradient(180deg,rgba(14,165,233,.46),rgba(2,132,199,.76))',
  'linear-gradient(180deg,rgba(245,158,11,.48),rgba(217,119,6,.78))',
  'linear-gradient(180deg,rgba(236,72,153,.44),rgba(219,39,119,.74))',
  'linear-gradient(180deg,rgba(16,185,129,.46),rgba(5,150,105,.78))',
];

const ESSENTIAL_HINTS = ['خوراک', 'خواربار', 'سوپر', 'مسکن', 'اجاره', 'خانه', 'قبض', 'قبوض', 'شارژ', 'درمان', 'سلامت', 'دارو', 'حمل', 'بنزین', 'تاکسی', 'موبایل', 'اینترنت', 'food', 'grocer', 'rent', 'hous', 'bill', 'utilit', 'health', 'medic', 'transport', 'fuel', 'phone', 'internet'];

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function loadBucketCaps() {
  try {
    const raw = JSON.parse(localStorage.getItem('bucket_caps') || '{}');
    return raw && typeof raw === 'object' ? raw : {};
  } catch { return {}; }
}

function saveBucketCap(idx, toman) {
  const caps = loadBucketCaps();
  if (toman > 0) caps[idx] = toman;
  else delete caps[idx];
  localStorage.setItem('bucket_caps', JSON.stringify(caps));
}

function headerBar(title, sub, extra = '') {
  return `<div class="arch-bar rise">
    <div class="grow"><div class="arch-sub">${sub}</div><div class="arch-title ell">${title}</div></div>
    ${extra}${ring('layers', 'openStyleSheet')}${ring('bell', 'go', 'data-s="loans"')}
  </div>${pendingSmsBanner(D.pendingSmsCount())}`;
}

export function renderArchHome(archId, ctx) {
  switch (archId) {
    case 'arch-apple-wallet-stack': return renderWalletStack(ctx);
    case 'arch-chronicle-stream': return renderChronicle(ctx);
    case 'arch-activity-rings': return renderActivityRings(ctx);
    case 'arch-treemap-mosaic': return renderTreemapMosaic(ctx);
    case 'arch-bento-launchpad': return renderBentoLaunchpad(ctx);
    case 'arch-envelope-buckets': return renderEnvelopeBuckets(ctx);
    case 'arch-pulse-comparator': return renderPulseComparator(ctx);
    default: return '';
  }
}

// ================================================================== #33 Crystal Wallet Stack
function renderWalletStack(ctx) {
  const { ty, tm, ms, me, tot, balance, lt, up, instRow } = ctx;
  const assetsTotal = D.assetsTotal();
  const assetsList = D.assets();
  const front = clamp(S.arch.walletFront || 0, 0, 2);
  const tab = S.arch.walletTab ? 1 : 0;

  const topSeg = `<div class="row rise" style="gap:8px">
    <div class="grow">${seg([tr('wallet_tab_main'), tr('wallet_tab_tools')], tab, 'archWalletTab')}</div>
    ${ring('layers', 'openStyleSheet')}
  </div>`;

  if (tab === 1) {
    const tool = (icon, label, a, attrs = '') => `<button class="card click row" style="padding:13px 12px;gap:9px;text-align:start" data-a="${a}" ${attrs}>
      ${chip(icon, 'var(--field)', 'var(--accent)', 32, 15)}<span class="sb ell" style="font-size:12.5px">${label}</span></button>`;
    return `<div class="page sub">
      ${topSeg}
      <div class="arch-tools-grid rise">
        ${tool('receipt', tr('nav_tx'), 'go', 'data-s="tx"')}
        ${tool('safe', tr('nav_assets'), 'go', 'data-s="assets"')}
        ${tool('bank', tr('nav_loans'), 'go', 'data-s="loans"')}
        ${tool('swap', tr('debts'), 'go', 'data-s="debts"')}
        ${tool('chart', tr('reports'), 'go', 'data-s="reports"')}
        ${tool('calendar', tr('calendar'), 'calendar')}
        ${tool('share', tr('backup_send'), 'backup')}
        ${tool('moon', tr('settings'), 'go', 'data-s="settings"')}
      </div>
      <div class="card col rise" style="gap:8px;padding:14px">
        <div class="b" style="font-size:13.5px">${month(ty, tm)}</div>
        <div class="row"><span class="muted grow">${tr('income')}</span><span class="b pos num">${amount(tot.income, { signed: true })}</span></div>
        <div class="row"><span class="muted grow">${tr('savings_withdrawal')}</span><span class="b num" style="color:${FLOW.savingsWithdrawal}">${amount(tot.savingsWithdrawal, { signed: true })}</span></div>
        <div class="row"><span class="muted grow">${tr('expenses')}</span><span class="b neg num">${amount(-tot.expense)}</span></div>
        <div class="row"><span class="muted grow">${tr('installments')}</span><span class="b num" style="color:var(--gold)">${amount(tot.installments)}</span></div>
        <div class="divider"></div>
        <div class="row"><span class="b grow">${tr('month_balance')}</span><span class="b num" style="font-size:16px">${amount(balance, { withUnit: true })}</span></div>
      </div>
    </div>`;
  }

  const passes = [
    {
      cls: 'p0', title: tr('month_balance'), badge: month(ty, tm),
      val: amount(balance), sub: `${tr('balance_since')} · ${unitLabel()}`, screen: 'tx',
    },
    {
      cls: 'p1', title: tr('my_assets'), badge: t('tx_count_short', num(assetsList.length)),
      val: amount(assetsTotal), sub: `${tr('nav_assets')} · ${unitLabel()}`, screen: 'assets',
    },
    {
      cls: 'p2', title: tr('loan_debt'), badge: lt.count ? t('x_of_y', num(lt.done), num(lt.count)) : tr('no_loans'),
      val: amount(lt.remaining), sub: `${tr('upcoming')} · ${unitLabel()}`, screen: 'loans',
    },
  ];
  const order = [0, 1, 2].filter((i) => i !== front);
  order.push(front);

  const stackHtml = `<div class="arch-wallet-stack rise">${order.map((pIdx, depth) => {
    const p = passes[pIdx];
    const topPx = depth * 42;
    const scale = depth === 0 ? 0.92 : depth === 1 ? 0.96 : 1;
    return `<button class="arch-pass ${p.cls}" data-a="archWalletFront" data-i="${pIdx}" style="top:${topPx}px;transform:scale(${scale});z-index:${depth + 1}">
      <div class="row" style="width:100%"><span class="b grow" style="font-size:13px">${p.title}</span><span class="p-badge">${p.badge}</span></div>
      <div><div class="p-big num">${p.val}</div><div style="font-size:11px;opacity:.88">${p.sub}</div></div>
    </button>`;
  }).join('')}</div>`;

  const orbs = `<div class="arch-orbs rise">
    <button class="arch-orb-col" data-a="addMode" data-m="expense"><span class="arch-orb prominent">${ic('minus', 20, 2.2)}</span><span>${tr('expense')}</span></button>
    <button class="arch-orb-col" data-a="addMode" data-m="income"><span class="arch-orb">${ic('plus', 20, 2.1)}</span><span>${tr('income')}</span></button>
    <button class="arch-orb-col" data-a="go" data-s="assets"><span class="arch-orb">${ic('safe', 19, 1.9)}</span><span>${tr('nav_assets')}</span></button>
    <button class="arch-orb-col" data-a="addMode" data-m="installment"><span class="arch-orb">${ic('bank', 19, 1.9)}</span><span>${tr('pay_inst')}</span></button>
  </div>`;

  let detailRows = '';
  if (front === 0) {
    const recent = [
      ...D.transactions(ms, me).map((x) => ({ date: x.date, key: 't' + x.id, tx: x })),
      ...D.savingsWithdrawals(ms, me).map((s) => ({ date: s.date, key: 's' + s.id, sw: s })),
    ].sort((a, b) => (a.date === b.date ? (a.key < b.key ? 1 : -1) : a.date < b.date ? 1 : -1)).slice(0, 5);
    detailRows = recent.length ? recent.map((item_) => {
      if (item_.sw) {
        const s = item_.sw;
        return `<div class="row click" style="padding:7px 0" data-a="delSw" data-id="${s.id}">
          ${chip('swap', alpha(FLOW.savingsWithdrawal, S.dark ? 0.22 : 0.16), FLOW.savingsWithdrawal, 32, 15)}
          <div class="grow"><div class="sb ell" style="font-size:13px">${tr('savings_withdrawal')}</div>
            <div class="muted ell" style="font-size:11px">${dayMonth(s.date)}${s.note ? ' · ' + esc(s.note) : ''}</div></div>
          <span class="b num" style="font-size:13px;color:${FLOW.savingsWithdrawal}">${amount(s.amount, { signed: true })}</span></div>`;
      }
      const x = item_.tx;
      const icon = forCategory(x.cfa || '', x.cen || '', x.kind);
      const isInc = x.kind === 'income';
      return `<div class="row click" style="padding:7px 0" data-a="editTx" data-id="${x.id}">
        ${chip(icon, isInc ? 'var(--pos-bg)' : 'var(--neg-bg)', isInc ? 'var(--pos)' : 'var(--neg)', 32, 15)}
        <div class="grow"><div class="sb ell" style="font-size:13px">${esc(x.note || txCat(x) || tr(x.kind))}</div>
          <div class="muted ell" style="font-size:11px">${dayMonth(x.date)}${txAcc(x) ? ' · ' + esc(txAcc(x)) : ''}</div></div>
        <span class="b num ${isInc ? 'pos' : 'neg'}" style="font-size:13px">${amount(isInc ? x.amount : -x.amount, { signed: true })}</span></div>`;
    }).join('') : hint(tr('no_tx'));
  } else if (front === 1) {
    detailRows = assetsList.length ? assetsList.slice(0, 4).map((a) => {
      const meta = a.market_key ? marketItem(a.market_key) : null;
      const grp = meta ? meta.group : a.kind;
      const col = ASSET_COLORS[grp] || ASSET_COLORS.other;
      const title = meta ? (isFa() ? meta.fa : meta.en) : a.name;
      return `<div class="row click" style="padding:7px 0" data-a="go" data-s="assets">
        ${chip(forAsset(grp), 'var(--field)', col, 32, 15)}
        <div class="grow"><div class="sb ell" style="font-size:13px">${esc(title)}</div>
          <div class="muted ell" style="font-size:11px">${a.market_key ? tr('market_price') : tr('kind_' + a.kind)}</div></div>
        <span class="b num" style="font-size:13px">${amount(a.amount)}</span></div>`;
    }).join('') : hint(tr('no_assets'));
  } else {
    detailRows = up.length ? up.map(instRow).join('') : hint(tr('no_upcoming'));
  }

  return `<div class="page sub">
    ${topSeg}
    ${pendingSmsBanner(D.pendingSmsCount())}
    ${stackHtml}
    ${orbs}
    <div class="card rise" style="padding:14px 16px">
      <div class="row" style="margin-bottom:6px">
        <div class="grow"><div class="b" style="font-size:13.5px">${passes[front].title}</div><div class="muted" style="font-size:10.5px">${tr('wallet_tap_hint')}</div></div>
        <button class="mini" data-a="go" data-s="${passes[front].screen}">${tr('wallet_open_section')}</button>
      </div>
      ${detailRows}
    </div>
  </div>`;
}

// ================================================================== #39 Chronicle Optical Timeline
function renderChronicle(ctx) {
  const { ty, tm, ms, me, balance } = ctx;
  const todayIso = J.todayIso();
  const filter = S.arch.chrFilter || 'all';
  const filters = ['all', 'future', 'expense', 'income'];
  const fLabels = [tr('chr_all'), tr('chr_future'), tr('chr_expense'), tr('chr_income')];
  const fIdx = Math.max(0, filters.indexOf(filter));

  // Future obligations: open installments + open debts with due dates
  const openInst = D.openInstallments().slice(0, 5).map((i) => ({
    kind: 'future', sort: i.due_date, title: `${i.lender} · ${t('inst_n', num(i.seq))}`,
    sub: dayMonth(i.due_date), val: amount(i.amount - i.paid), cls: '', dot: 'var(--gold)',
    a: 'pay', attrs: `data-id="${i.id}"`,
  }));
  const openDebts = [...D.debts('receivable'), ...D.debts('payable')]
    .filter((d) => d.settled < d.amount && d.due_date)
    .slice(0, 3)
    .map((d) => ({
      kind: 'future', sort: d.due_date, title: d.counterparty,
      sub: `${tr(d.direction === 'receivable' ? 'receivables' : 'payables')} · ${dayMonth(d.due_date)}`,
      val: amount(d.direction === 'receivable' ? (d.amount - d.settled) : -(d.amount - d.settled), { signed: true }),
      cls: d.direction === 'receivable' ? 'pos' : 'neg', dot: d.direction === 'receivable' ? 'var(--pos)' : 'var(--neg)',
      a: 'go', attrs: 'data-s="debts"',
    }));
  const futureAll = [...openInst, ...openDebts].sort((a, b) => (a.sort < b.sort ? 1 : -1));

  // Past entries: recent transactions + paid installments
  const txs = D.transactions(ms, me).slice(0, 12).map((x) => ({
    kind: x.kind === 'income' ? 'income' : 'expense',
    sort: x.date,
    title: x.note || txCat(x) || tr(x.kind),
    sub: `${dayMonth(x.date)}${txCat(x) ? ' · ' + txCat(x) : ''}`,
    val: amount(x.kind === 'income' ? x.amount : -x.amount, { signed: true }),
    cls: x.kind === 'income' ? 'pos' : 'neg',
    dot: x.kind === 'income' ? 'var(--pos)' : 'var(--neg)',
    a: 'editTx', attrs: `data-id="${x.id}"`,
  }));
  const paidInst = D.paidInstallments(ms, me).slice(0, 4).map((i) => ({
    kind: 'expense', sort: i.paid_date || i.due_date,
    title: `${i.lender} (${tr('plan_done')})`, sub: dayMonth(i.paid_date || i.due_date),
    val: amount(-i.paid), cls: 'neg', dot: 'var(--gold)', a: 'pay', attrs: `data-id="${i.id}"`,
  }));
  const swPast = D.savingsWithdrawals(ms, me).slice(0, 6).map((s) => ({
    kind: 'savings', sort: s.date,
    title: tr('savings_withdrawal'),
    sub: `${dayMonth(s.date)}${s.note ? ' · ' + s.note : ''}`,
    val: amount(s.amount, { signed: true }), cls: '', dot: FLOW.savingsWithdrawal,
    a: 'delSw', attrs: `data-id="${s.id}"`,
  }));
  const pastAll = [...txs, ...swPast, ...paidInst].sort((a, b) => (a.sort < b.sort ? 1 : -1));

  const showFuture = filter === 'all' || filter === 'future';
  const shownFuture = showFuture ? futureAll : [];
  const shownPast = filter === 'future' ? [] : pastAll.filter((r) => filter === 'all' || r.kind === filter);

  const renderNode = (it, isFuture) => `<div class="arch-chr-item ${isFuture ? 'future' : ''}">
    <span class="arch-chr-dot" style="background:${it.dot}"></span>
    <div class="card click row" style="padding:11px 14px" data-a="${it.a}" ${it.attrs}>
      <div class="grow"><div class="sb ell" style="font-size:13px">${esc(it.title)}</div><div class="muted ell" style="font-size:11px">${esc(it.sub)}</div></div>
      <span class="b num ${it.cls}" style="font-size:13px">${it.val}</span>
    </div>
  </div>`;

  return `<div class="page">
    ${headerBar(tr('arch_chronicle_stream'), month(ty, tm), `<span class="month-chip num">${compact(balance)}</span>`)}
    ${seg(fLabels, fIdx, 'archChrFilter')}
    <div class="arch-chr-wrap rise">
      <div class="arch-chr-line"></div>
      ${showFuture ? (shownFuture.length ? shownFuture.map((i) => renderNode(i, true)).join('') : `<div class="muted" style="font-size:11.5px;padding:4px 0">${tr('chr_empty_future')}</div>`) : ''}
      <div class="arch-chr-today">${tr('today')} · ${date(todayIso, false)} · <span class="num">${amount(balance)}</span></div>
      ${filter !== 'future' ? (shownPast.length ? shownPast.map((i) => renderNode(i, false)).join('') : `<div class="muted" style="font-size:11.5px;padding:4px 0">${tr('chr_empty_past')}</div>`) : ''}
    </div>
    <button class="btn rise" data-a="add">${tr('chr_add_btn')}</button>
  </div>`;
}

// ================================================================== #41 3 Financial Health Rings Dome
function renderActivityRings(ctx) {
  const { ty, tm, ms, me, tot, balance, prev, lt } = ctx;
  const assetsTotal = D.assetsTotal();
  const txCount = D.transactions(ms, me).length;
  const netDebt = D.debtsOutstanding('receivable') - D.debtsOutstanding('payable');

  const savePct = tot.income > 0 ? Math.round(clamp((tot.income - tot.expense - tot.installments) / tot.income, 0, 1) * 100)
    : (balance > 0 ? 100 : 0);
  const spendRef = tot.income > 0 ? tot.income : (prev > 0 ? prev : (tot.expense || 1));
  const spendPct = tot.expense > 0 ? Math.round(clamp(tot.expense / spendRef, 0, 1) * 100) : 0;
  const loanPct = lt.count > 0 ? Math.round((lt.done / lt.count) * 100) : 100;
  const score = Math.round(clamp(savePct * 0.45 + (100 - Math.min(100, spendPct)) * 0.30 + loanPct * 0.25, 0, 100));

  const rings = [
    { name: tr('ring_savings'), pct: savePct, val: compact(Math.max(0, tot.income - tot.expense - tot.installments)), color: '#10B981', r: 80 },
    { name: tr('ring_budget'), pct: spendPct, val: compact(tot.expense), color: '#0EA5E9', r: 62 },
    { name: tr('ring_loans'), pct: loanPct, val: lt.count ? `${num(lt.done)}/${num(lt.count)}` : tr('ok'), color: '#F59E0B', r: 44 },
  ];
  const sel = clamp(S.arch.ringSel || 0, 0, 2);
  const cur = rings[sel];

  const svg = `<svg width="192" height="192" viewBox="0 0 192 192">${rings.map((rg, i) => {
    const c = 2 * Math.PI * rg.r;
    const off = c * (1 - clamp(rg.pct, 0, 100) / 100);
    return `<circle cx="96" cy="96" r="${rg.r}" fill="none" stroke="var(--track)" stroke-width="12"/>
      <circle cx="96" cy="96" r="${rg.r}" fill="none" stroke="${rg.color}" stroke-width="${i === sel ? 13.5 : 11}" stroke-linecap="round"
        stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}" transform="rotate(-90 96 96)"
        style="filter:drop-shadow(0 0 6px ${rg.color}77);transition:stroke-dashoffset .4s ease"/>`;
  }).join('')}</svg>`;

  const modTile = (icon, title, val, s, cls = '') => `<button class="card click col" style="padding:13px;gap:6px;text-align:start" data-a="go" data-s="${s}">
    <div class="row" style="width:100%"><span class="muted grow" style="font-size:11.5px">${title}</span>${ic(icon, 16, 1.8, 'muted')}</div>
    <div class="b num ${cls}" style="font-size:16px">${val}</div>
  </button>`;

  return `<div class="page">
    ${headerBar(tr('health_score'), month(ty, tm), `<span class="month-chip num">${percent(score)}</span>`)}
    <div class="arch-dome-wrap rise">
      <div class="arch-dome click" data-a="go" data-s="reports">
        ${svg}
        <div class="arch-dome-center">
          <div class="b num" style="font-size:22px;color:${cur.color}">${percent(cur.pct)}</div>
          <div class="sb" style="font-size:11.5px">${cur.name}</div>
          <div class="muted num" style="font-size:10px">${cur.val}</div>
        </div>
      </div>
    </div>
    <div class="arch-ring-pills rise">
      ${rings.map((rg, i) => `<button class="arch-ring-pill ${i === sel ? 'on' : ''}" data-a="archRing" data-i="${i}">
        <div style="font-size:11px;font-weight:700;color:${rg.color}">${rg.name}</div>
        <div class="b num" style="font-size:14px">${percent(rg.pct)}</div>
        <div class="muted ell" style="font-size:10px">${rg.val}</div>
      </button>`).join('')}
    </div>
    <div class="cr-twin rise">
      ${modTile('safe', tr('my_assets'), compact(assetsTotal), 'assets', 'pos')}
      ${modTile('bank', tr('loan_debt'), compact(lt.remaining), 'loans')}
      ${modTile('receipt', tr('nav_tx'), t('tx_count_short', num(txCount)), 'tx')}
      ${modTile('swap', tr('debts'), compact(netDebt), 'debts', netDebt >= 0 ? 'pos' : 'neg')}
    </div>
  </div>`;
}

// ================================================================== #44 Stained-Glass Prism Mosaic
function renderTreemapMosaic(ctx) {
  const { ty, tm, balance, slices, tot } = ctx;
  const mode = S.arch.mosaicMode === 'asset' ? 'asset' : 'expense';
  let items = [];
  let sum = 0;

  if (mode === 'expense') {
    sum = tot.expense;
    items = slices.slice(0, 5).map((s, i) => ({
      name: catName(s),
      total: s.total,
      pct: sum > 0 ? Math.round((s.total * 100) / sum) : 0,
      cid: s.cid,
      bg: MOSAIC_GRADIENTS[i % MOSAIC_GRADIENTS.length],
    }));
  } else {
    const raw = D.assets().filter((a) => a.amount > 0).sort((a, b) => b.amount - a.amount);
    const top = raw.slice(0, 4);
    const restSum = raw.slice(4).reduce((acc, a) => acc + a.amount, 0);
    const list = restSum > 0 ? [...top, { name: tr('kind_other'), amount: restSum, market_key: null }] : top;
    sum = list.reduce((acc, a) => acc + a.amount, 0);
    items = list.map((a, i) => {
      const m = a.market_key ? marketItem(a.market_key) : null;
      return {
        name: m ? (isFa() ? m.fa : m.en) : a.name,
        total: a.amount,
        pct: sum > 0 ? Math.round((a.amount * 100) / sum) : 0,
        cid: null,
        bg: MOSAIC_GRADIENTS[i % MOSAIC_GRADIENTS.length],
      };
    });
  }

  const sel = items.length ? clamp(S.arch.mosaicSel || 0, 0, items.length - 1) : 0;
  const cur = items[sel] || null;

  const mosaicBody = items.length ? `<div class="arch-mosaic-grid rise">${items.map((it, i) => {
    const cls = items.length === 1 ? 'span2' : `p${i}`;
    return `<button class="arch-mosaic-pane ${cls} ${i === sel ? 'on' : ''}" data-a="archMosaicSel" data-i="${i}" style="background:${it.bg}">
      <span class="b ell" style="font-size:12.5px">${esc(it.name)}</span>
      <div>
        <div class="b num" style="font-size:${i === 0 ? 22 : 16}px">${percent(it.pct)}</div>
        <div class="num" style="font-size:10.5px;opacity:.9">${compact(it.total)}</div>
      </div>
    </button>`;
  }).join('')}</div>` : `<div class="card col center rise" style="gap:10px;padding:24px">
    <div class="muted">${tr(mode === 'expense' ? 'no_expenses' : 'no_assets')}</div>
    <button class="btn" data-a="${mode === 'expense' ? 'add' : 'assetNew'}">${tr(mode === 'expense' ? 'new_tx' : 'new_asset')}</button>
  </div>`;

  const inspector = cur ? `<div class="card rise" style="padding:14px 16px">
    <div class="row" style="margin-bottom:8px">
      <div class="grow">
        <div class="b" style="font-size:14.5px">${esc(cur.name)} · ${percent(cur.pct)}</div>
        <div class="muted" style="font-size:11.5px">${tr(mode === 'expense' ? 'month_expenses' : 'my_assets')}</div>
      </div>
      <div class="b num" style="font-size:16px">${amount(cur.total, { withUnit: true })}</div>
    </div>
    <button class="obtn" style="width:100%" data-a="archMosaicGo" data-cid="${cur.cid ?? ''}">${tr(mode === 'expense' ? 'mosaic_filter_tx' : 'mosaic_open_assets')}</button>
  </div>` : '';

  return `<div class="page">
    ${headerBar(tr('arch_treemap_mosaic'), month(ty, tm), `<span class="month-chip num">${compact(balance)}</span>`)}
    ${seg([tr('mosaic_exp'), tr('mosaic_ast')], mode === 'asset' ? 1 : 0, 'archMosaicMode')}
    ${mosaicBody}
    ${inspector}
  </div>`;
}

// ================================================================== #45 Spatial 6-Window Bento Launchpad
function buildBentoMosaic(slices, total) {
  if (!slices.length || total <= 0) {
    return `<div class="bento-mosaic-empty">
      <span class="muted" style="font-size:12px">${tr('no_expenses')}</span>
      <button class="mini" data-a="addMode" data-m="expense">${ic('plus', 13, 2.1)}<span>${tr('add_expense')}</span></button>
    </div>`;
  }
  const items = slices.slice(0, 5).map((s) => ({
    s,
    name: catName(s),
    pct: slices.length === 1 ? 100 : Math.max(1, Math.round((s.total * 100) / total)),
  }));
  const tileAttr = (s) => (s.cid && s.cid > 0 ? `data-a="bentoCatGo" data-cid="${s.cid}"` : 'data-a="go" data-s="reports"');
  const mkTile = (it, cls, big = false) => `<button class="bento-m-tile ${cls}" ${tileAttr(it.s)}>
    <div class="row" style="width:100%;gap:4px">
      <span class="b ell" style="font-size:${big ? 12 : 11}px">${esc(it.name)}</span>
      ${big ? `<span class="muted num" style="font-size:10px;margin-inline-start:auto;flex-shrink:0">${compact(it.s.total)}</span>` : ''}
    </div>
    <div class="bento-m-pct num" style="font-size:${big ? 21 : 15}px">${percent(it.pct)}</div>
  </button>`;
  const mkRow = (it, cls) => `<button class="bento-m-row ${cls}" ${tileAttr(it.s)}>
    <span class="b ell" style="font-size:11px">${esc(it.name)}</span>
    <span class="bento-m-pct num" style="font-size:13.5px;flex-shrink:0">${percent(it.pct)}</span>
  </button>`;

  if (items.length === 1) {
    return `<div class="bento-mosaic-wrap" style="grid-template-columns:1fr">${mkTile(items[0], 'm0', true)}</div>`;
  }
  if (items.length === 2) {
    const w0 = clamp(items[0].pct, 36, 64);
    return `<div class="bento-mosaic-wrap" style="grid-template-columns:${w0}fr ${100 - w0}fr">
      ${mkTile(items[0], 'm0', true)}${mkTile(items[1], 'm1', true)}
    </div>`;
  }
  const w0 = clamp(items[0].pct, 34, 52);
  if (items.length === 3) {
    return `<div class="bento-mosaic-wrap" style="grid-template-columns:${w0}fr ${100 - w0}fr">
      ${mkTile(items[0], 'm0', true)}
      <div class="bento-mosaic-sub">${mkTile(items[1], 'm1', false)}${mkRow(items[2], 'm2')}</div>
    </div>`;
  }
  if (items.length === 4) {
    return `<div class="bento-mosaic-wrap" style="grid-template-columns:${w0}fr ${100 - w0}fr">
      ${mkTile(items[0], 'm0', true)}
      <div class="bento-mosaic-sub">
        <div class="bento-mosaic-pair" style="grid-template-columns:${Math.max(items[1].pct, 12)}fr ${Math.max(items[2].pct, 12)}fr">
          ${mkTile(items[1], 'm1', false)}${mkTile(items[2], 'm2', false)}
        </div>
        ${mkRow(items[3], 'm3')}
      </div>
    </div>`;
  }
  return `<div class="bento-mosaic-wrap" style="grid-template-columns:${w0}fr ${100 - w0}fr">
    ${mkTile(items[0], 'm0', true)}
    <div class="bento-mosaic-sub">
      <div class="bento-mosaic-pair" style="grid-template-columns:${Math.max(items[1].pct, 12)}fr ${Math.max(items[2].pct, 10)}fr">
        ${mkTile(items[1], 'm1', false)}${mkTile(items[2], 'm2', false)}
      </div>
      <div class="bento-mosaic-pair" style="grid-template-columns:${Math.max(items[3].pct, 12)}fr ${Math.max(items[4].pct, 8)}fr">
        ${mkRow(items[3], 'm3')}${mkRow(items[4], 'm4')}
      </div>
    </div>
  </div>`;
}

function renderBentoLaunchpad(ctx) {
  const { tot, balance, lt, slices } = ctx;
  const todayIso = J.todayIso();
  const liveDateText = isFa() ? `${weekday(todayIso)} ${date(todayIso, true)}` : `${weekday(todayIso)}, ${date(todayIso, true)}`;
  const assetsTotal = D.assetsTotal();
  const topAssets = D.assets().slice(0, 3);
  const assetsChipText = topAssets.length
    ? topAssets.map((a) => {
        const m = a.market_key ? marketItem(a.market_key) : null;
        return m ? (isFa() ? m.fa : m.en) : a.name;
      }).join(' · ')
    : tr('no_assets');
  const netDebt = D.debtsOutstanding('receivable') - D.debtsOutstanding('payable');
  const openDebtsCount = D.debts('receivable').filter((d) => d.settled < d.amount).length
    + D.debts('payable').filter((d) => d.settled < d.amount).length;
  const debtVal = netDebt > 0 ? `+${compact(netDebt)}` : compact(netDebt);
  const debtSub = netDebt > 0 ? tr('bento_net_in_favor') : netDebt < 0 ? tr('bento_net_owed') : tr('bento_settled');
  const loanFrac = lt.count > 0 ? lt.done / lt.count : 0;

  return `<div class="page">
    <div class="arch-bar rise">
      <div class="grow"><div class="arch-title ell">${tr('app_title')}</div></div>
      ${ring('layers', 'openStyleSheet')}${ring('bell', 'go', 'data-s="loans"')}
    </div>
    ${pendingSmsBanner(D.pendingSmsCount())}
    <div class="arch-bento-grid rise">
      <button class="card arch-bento-win arch-bento-date span2 click" data-bento="today" data-a="go" data-s="loanplan">
        <span data-bento-today="1" class="b" style="font-size:15px;letter-spacing:-.1px">${esc(liveDateText)}</span>
      </button>

      <button class="card arch-bento-win span2 click" data-bento="balance" data-a="go" data-s="reports">
        <div class="arch-bento-bal">
          <div class="col" style="gap:4px;min-width:0">
            <span class="b" style="font-size:13px">${tr('account_balance')}</span>
            <div class="bento-flow-stack">
              <div class="bento-flow-row">
                <span class="bento-flow-dot" style="background:var(--pos)"></span>
                <span class="muted">${tr('income')}:</span>
                <span class="num pos b">${amount(tot.income)}</span>
              </div>
              <div class="bento-flow-row">
                <span class="bento-flow-dot" style="background:${FLOW.savingsWithdrawal}"></span>
                <span class="muted">${tr('savings_withdrawal')}:</span>
                <span class="num b" style="color:${FLOW.savingsWithdrawal}">${amount(tot.savingsWithdrawal)}</span>
              </div>
              <div class="bento-flow-row">
                <span class="bento-flow-dot" style="background:var(--neg)"></span>
                <span class="muted">${tr('expenses')}:</span>
                <span class="num neg b">${amount(tot.expense)}</span>
              </div>
            </div>
          </div>
          <div class="bento-bal-end">
            <div class="b num" style="font-size:24px;letter-spacing:-.4px;line-height:1.1" data-count="${balance}" data-key="net">${amount(S.counts.net ?? balance)}</div>
            <div class="muted" style="font-size:11px;margin-top:3px">${unitLabel()}</div>
          </div>
        </div>
      </button>

      <div class="card arch-bento-win span2" data-bento="mosaic">
        <div class="row" style="width:100%">
          <span class="b" style="font-size:12.5px">${tr('bento_recent')}</span>
          <span class="muted" style="font-size:10.5px;margin-inline-start:auto">${tr('bento_cat_share')}</span>
        </div>
        ${buildBentoMosaic(slices, tot.expense)}
      </div>

      <button class="card arch-bento-win arch-bento-loan span2 click" data-bento="loans" data-a="go" data-s="loans">
        <div class="arch-bento-loan-head">
          <div class="col" style="gap:3px;min-width:0">
            <span class="b" style="font-size:13px">${tr('loan_debt')}</span>
            <span class="muted ell" style="font-size:11px">${lt.count === 0 ? tr('no_loans') : t('paid_of', num(lt.done), num(lt.count))}</span>
          </div>
          <span class="b num" style="font-size:18px;line-height:1.1;flex-shrink:0">${compact(lt.remaining)}</span>
        </div>
        ${pill(loanFrac, true)}
      </button>

      <button class="card arch-bento-win click" data-bento="assets" data-a="go" data-s="assets">
        <div class="row" style="width:100%">
          <span class="muted grow ell" style="font-size:11.5px">${tr('bento_assets_title')}</span>
          ${ic('safe', 14, 1.8, 'muted')}
        </div>
        <div class="b num" style="font-size:19px;color:var(--gold)">${compact(assetsTotal)}</div>
        <div class="bento-chip">${esc(assetsChipText)}</div>
      </button>

      <button class="card arch-bento-win click" data-bento="debts" data-a="go" data-s="debts">
        <div class="row" style="width:100%">
          <span class="muted grow ell" style="font-size:11.5px">${tr('bento_debts_title')}</span>
          <span class="muted num" style="font-size:10.5px;flex-shrink:0">${t('tx_count_short', num(openDebtsCount))}</span>
        </div>
        <div class="b num ${netDebt >= 0 ? 'pos' : 'neg'}" style="font-size:19px">${debtVal}</div>
        <div class="bento-chip">${esc(debtSub)}</div>
      </button>
    </div>
  </div>`;
}

// ================================================================== #49 Liquid Glass Budget Jars
function renderEnvelopeBuckets(ctx) {
  const { ty, tm, ms, me, tot, balance } = ctx;
  const rtot = D.reportTotals(ms, me);
  const allExp = D.breakdown(ms, me, 'expense');
  const caps = loadBucketCaps();
  const baseResources = Math.max(tot.income + tot.savingsWithdrawal, balance, tot.expense + rtot.installments, 1);

  let essentials = 0;
  let personal = 0;
  for (const row of allExp) {
    const label = `${row.name_fa || ''} ${row.name_en || ''}`.toLowerCase();
    if (ESSENTIAL_HINTS.some((h) => label.includes(h))) essentials += row.total;
    else personal += row.total;
  }
  const savedAmt = Math.max(0, tot.income - tot.expense - tot.installments);

  const jars = [
    { name: tr('jar_essentials'), used: essentials, cap: caps[0] || Math.max(essentials, Math.round(baseResources * 0.40)), mode: 'expense' },
    { name: tr('jar_loans'), used: rtot.installments, cap: caps[1] || Math.max(rtot.installments, Math.round(baseResources * 0.25)), mode: 'installment' },
    { name: tr('jar_personal'), used: personal, cap: caps[2] || Math.max(personal, Math.round(baseResources * 0.15)), mode: 'expense' },
    { name: tr('jar_savings'), used: savedAmt, cap: caps[3] || Math.max(savedAmt, Math.round(baseResources * 0.20)), mode: 'income' },
  ];

  return `<div class="page">
    ${headerBar(tr('arch_envelope_buckets'), month(ty, tm))}
    <div class="card row rise" style="padding:13px 16px">
      <div class="grow">
        <div class="muted" style="font-size:11.5px">${tr('jar_resources')}</div>
        <div class="b num" style="font-size:21px">${amount(balance, { withUnit: true })}</div>
      </div>
      <div class="col" style="align-items:flex-end;font-size:11px">
        <span class="pos num">${tr('income')} ${compact(tot.income)}</span>
        ${tot.savingsWithdrawal > 0 ? `<span class="num" style="color:${FLOW.savingsWithdrawal}">${tr('savings_withdrawal')} ${compact(tot.savingsWithdrawal)}</span>` : ''}
        <span class="neg num">${tr('expenses')} ${compact(tot.expense)}</span>
      </div>
    </div>
    <div class="arch-jars-grid rise">
      ${jars.map((j, i) => {
        const pct = j.cap > 0 ? Math.round(clamp((j.used / j.cap) * 100, 0, 100)) : 0;
        const warnFill = i !== 3 && pct >= 92 ? 'linear-gradient(180deg,rgba(244,63,94,.52),rgba(190,18,60,.82))' : JAR_FILLS[i];
        return `<div class="arch-jar click" data-a="archJarCap" data-i="${i}">
          <div class="arch-jar-liq" style="height:${Math.max(pct, j.used > 0 ? 12 : 4)}%;background:${warnFill}"></div>
          <div class="arch-jar-top row" style="align-items:flex-start;gap:6px">
            <span class="b grow" style="font-size:13px;line-height:1.3">${j.name}</span>
            <button class="arch-jar-drop" data-a="archJarAdd" data-m="${j.mode}" aria-label="+">${ic('plus', 15, 2.2)}</button>
          </div>
          <div class="arch-jar-foot">
            <span class="b num" style="font-size:15px">${percent(pct)}</span>
            <span class="num" style="font-size:10px;opacity:.85">${compact(j.used)} / ${compact(j.cap)}</span>
          </div>
        </div>`;
      }).join('')}
    </div>
  </div>`;
}

// ================================================================== #52 Capillary Bullet Pulse Comparator
function renderPulseComparator(ctx) {
  const { ty, tm, ms, me, py, pm, ps, pe, tot, prev, lt, slices } = ctx;
  const [, , todayDay] = J.today();
  const prevSameDay = J.toIso(py, pm, J.clampDay(py, pm, todayDay));
  const curSameDay = J.toIso(ty, tm, J.clampDay(ty, tm, todayDay));
  const curPace = D.totals(ms, curSameDay).expense;
  const prevPace = D.totals(ps, prevSameDay).expense;
  const paceMax = Math.max(curPace, prevPace, 1);
  const curPct = Math.round((curPace / paceMax) * 100);
  const prevTick = Math.round((prevPace / paceMax) * 100);
  const prevMonthName = J.monthName(pm, isFa());

  let paceBadge = tr('pulse_no_prev');
  let paceCls = 'muted';
  if (prevPace > 0) {
    const diff = Math.round(((curPace - prevPace) * 100) / prevPace);
    paceBadge = diff === 0 ? tr('pulse_equal') : diff < 0 ? t('less_than', percent(-diff), prevMonthName) : t('more_than', percent(diff), prevMonthName);
    paceCls = diff <= 0 ? 'pos' : 'neg';
  }

  const prevCats = new Map(D.breakdown(ps, pe, 'expense').map((r) => [r.cid, r.total]));
  const bullets = slices.slice(0, 4).map((s, i) => {
    const pv = prevCats.get(s.cid) || 0;
    const mx = Math.max(s.total, pv, 1);
    const diff = pv > 0 ? Math.round(((s.total - pv) * 100) / pv) : null;
    return {
      name: catName(s), now: s.total, prev: pv,
      nowPct: Math.round((s.total / mx) * 100),
      prevPct: Math.round((pv / mx) * 100),
      diff, color: BAR_COLORS[i % BAR_COLORS.length],
    };
  });
  const sel = bullets.length ? clamp(S.arch.pulseSel || 0, 0, bullets.length - 1) : 0;
  const curB = bullets[sel];
  const loanPct = lt.count > 0 ? Math.round((lt.done / lt.count) * 100) : 100;
  const assetsTotal = D.assetsTotal();

  return `<div class="page">
    ${headerBar(tr('arch_pulse_comparator'), `${month(ty, tm)} · ${prevMonthName}`)}
    <div class="card col rise" style="gap:10px;padding:15px 16px">
      <div class="row"><span class="b grow" style="font-size:13.5px">${t('pulse_pace_title', num(todayDay))}</span>
        <span class="b ${paceCls}" style="font-size:11.5px">${paceBadge}</span></div>
      <div class="arch-bullet-track">
        <div class="arch-bullet-fill" style="width:${curPct}%;background:linear-gradient(90deg,var(--fab-top),var(--fab-bottom))"></div>
        ${prevPace > 0 ? `<div class="arch-bullet-tick" style="inset-inline-start:${prevTick}%"></div>` : ''}
      </div>
      <div class="row" style="font-size:11px">
        <span class="muted">${month(ty, tm)}: <strong class="num" style="color:var(--text)">${compact(curPace)}</strong></span>
        <span class="muted" style="margin-inline-start:auto">${prevPace > 0 ? t('pulse_vs_prev', prevMonthName, compact(prevPace)) : tr('pulse_no_prev')}</span>
      </div>
    </div>

    <div class="card col rise" style="gap:6px;padding:14px 12px">
      <div class="row" style="padding:0 4px 4px">
        <span class="b grow" style="font-size:13px">${tr('pulse_cats')}</span>
        ${curB && curB.diff !== null ? `<span class="sb ${curB.diff <= 0 ? 'pos' : 'neg'}" style="font-size:11px">${curB.diff <= 0 ? t('less_than', percent(-curB.diff), prevMonthName) : t('more_than', percent(curB.diff), prevMonthName)}</span>` : ''}
      </div>
      ${bullets.length ? bullets.map((b, i) => `<button class="arch-bullet-row ${i === sel ? 'on' : ''}" data-a="archPulseSel" data-i="${i}">
        <div class="row" style="width:100%;font-size:12.5px"><span class="sb ell grow">${esc(b.name)}</span><span class="b num">${amount(b.now)}</span></div>
        <div class="arch-bullet-track" style="height:10px;width:100%">
          <div class="arch-bullet-fill" style="width:${b.nowPct}%;background:${b.color}"></div>
          ${b.prev > 0 ? `<div class="arch-bullet-tick" style="inset-inline-start:${b.prevPct}%"></div>` : ''}
        </div>
      </button>`).join('') : hint(tr('no_expenses'))}
    </div>

    <div class="cr-twin rise">
      <button class="card cr-twin-card click" data-a="go" data-s="assets">
        <span class="muted" style="font-size:11.5px">${tr('my_assets')}</span>
        <span class="b num pos" style="font-size:18px">${compact(assetsTotal)}</span>
      </button>
      <button class="card cr-twin-card click" data-a="go" data-s="loans">
        <span class="muted" style="font-size:11.5px">${tr('nav_loans')}</span>
        <span class="b num" style="font-size:18px;color:var(--gold)">${percent(loanPct)}</span>
      </button>
    </div>
  </div>`;
}

// ================================================================== Quick Style & Architecture Sheet
export function openStyleSheet() {
  const clarities = ['ultra', 'silky', 'reduced'];
  push({
    render() {
      const crystal = SKINS.filter((s) => s.crystal);
      const classic = SKINS.filter((s) => !s.crystal);
      const cIdx = Math.max(0, clarities.indexOf(prefs.clarity));
      const skinBtn = (s) => {
        const [page, hero, card, accent] = s.pv;
        const on = S.skin === s.id;
        return `<button class="skin ${on ? 'on' : ''}" data-a=".pickSkin" data-t="${s.id}" aria-pressed="${on}">
          <span class="pv" style="background:${page}">${s.code ? `<span class="code">${s.code}</span>` : ''}<i class="h" style="background:${hero}"></i><i class="c" style="background:${card}"></i><i class="a" style="background:${accent}"></i></span>
          <span class="nm"><span class="ell">${tr(themeKey(s.id))}</span><span class="ck">${on ? ic('check', 11, 3) : ''}</span></span></button>`;
      };
      return `${sheetHead(tr('quick_style'))}
        <div class="muted" style="font-size:12px">${tr('ui_arch')}</div>
        <div class="arch-grid">${ARCHS.map((a) => {
          const on = S.arch.id === a.id;
          return `<button class="arch-opt ${on ? 'on' : ''}" data-a=".pickArch" data-id="${a.id}" aria-pressed="${on}">
            <div class="head">${ic(a.icon, 15, 1.9)}${a.code ? `<span class="code">${a.code}</span>` : ''}</div>
            <div class="t">${tr(archKey(a.id))}</div>
            <div class="s">${tr(archKey(a.id) + '_sub')}</div>
          </button>`;
        }).join('')}</div>
        <div class="muted" style="font-size:12px;margin-top:4px">${tr('crystal_skins')}</div>
        <div class="skins">${crystal.map(skinBtn).join('')}</div>
        <div class="muted" style="font-size:12px;margin-top:4px">${tr('clarity_title')}</div>
        ${seg([tr('clarity_ultra'), tr('clarity_silky'), tr('clarity_reduced')], cIdx, '.pickClarity')}
        <div class="muted" style="font-size:12px;margin-top:4px">${tr('classic_skins')}</div>
        <div class="skins">${classic.map(skinBtn).join('')}</div>`;
    },
    pickSkin(ds) { localStorage.setItem('theme', ds.t); loadPrefs(); render(); renderLayers(); },
    pickArch(ds) { localStorage.setItem('arch', ds.id); loadPrefs(); render(); renderLayers(); },
    pickClarity(ds) { localStorage.setItem('clarity', clarities[Number(ds.i)] || 'ultra'); loadPrefs(); render(); renderLayers(); },
  });
}

export function openBucketCapDialog(idx) {
  const names = [tr('jar_essentials'), tr('jar_loans'), tr('jar_personal'), tr('jar_savings')];
  const caps = loadBucketCaps();
  push({
    dialog: true,
    cap: caps[idx] ? String(toDisplay(caps[idx])) : '',
    render(L) {
      return dialogBox(`${tr('jar_edit_cap')} · ${names[idx] || ''}`,
        field(tr('amount'), 'cap', L.cap, { amountField: true, placeholder: unitLabel() }),
        [{ label: tr('cancel'), a: 'close' }, { label: tr('save'), a: '.saveCap', primary: true }]);
    },
    saveCap() {
      const v = fromDisplay(Number(this.cap || 0));
      saveBucketCap(idx, v);
      closeAll();
      render();
      toast(tr('saved'));
    },
  });
}
