// Home: month balance with donut / crystal variants, loan-debt strip, expenses by category, upcoming installments,
// plus delegation to the 7 switchable UI architectures when selected.
import * as D from '../db.js';
import * as J from '../jalali.js';
import { amount, compact, esc, isFa, month, num, percent, t, tr, unitLabel } from '../core.js';
import { forCategory, ic } from '../icons.js';
import { BAR_COLORS, FLOW, alpha, loanColor, shade } from '../theme.js';
import { catName, chip, donut, hint, legend, pendingSmsBanner, pill, ring } from '../ui/kit.js';
import { S } from '../ui/state.js';
import { renderArchHome } from './architectures.js';

// the balance on the home card is counted from this day on
const BALANCE_START = J.monthRange(1405, 7)[0];

export const homeScreen = () => {
  const [curY, curM] = J.today();
  const [ty, tm] = S.home.ym || [curY, curM];
  const [ms, me] = J.monthRange(ty, tm);
  const [py, pm] = J.addMonths(ty, tm, -1);
  const [ps, pe] = J.monthRange(py, pm);
  const tot = D.totals(ms, me);
  // what was left at the end of last month carries into this month's balance (counted from Mehr 1405)
  const carry = ms > BALANCE_START ? D.totals(BALANCE_START, pe).net : 0;
  const balance = carry + tot.net;
  const prev = D.totals(ps, pe).expense;
  const lt = D.loanTotals(ms, me);
  const up = D.upcoming(30).slice(0, 4);
  const slices = topSlices(D.breakdown(ms, me));

  let cmp = '';
  if (prev > 0 && tot.expense > 0) {
    const diff = Math.round(((tot.expense - prev) * 100) / prev);
    const mname = J.monthName(pm, isFa());
    cmp = `<div style="font-size:10.5px" class="${diff <= 0 ? 'pos' : 'neg'}">${diff <= 0 ? t('less_than', percent(-diff), mname) : t('more_than', percent(diff), mname)}</div>`;
  }
  const lastBackup = Number(localStorage.getItem('last_backup') || 0);
  const needBackup = (D.transactions('0000-01-01', '9999-12-31').length > 0) && Date.now() - lastBackup > 14 * 86400000;

  // Delegate when one of the 7 switchable UI architectures (#33, #39, #41, #44, #45, #49, #52) is active
  if (S.arch.id && S.arch.id !== 'classic') {
    return renderArchHome(S.arch.id, { ty, tm, ms, me, py, pm, ps, pe, tot, carry, balance, prev, lt, up, slices, cmp, needBackup, instRow });
  }

  const meta = S.skinMeta || {};
  const isCrystal = !!meta.crystal;
  // the original light and dark looks keep the donut card; the newer looks use the tiled layout;
  // the 6 Crystal skins (#53, #54, #55, #58, #56, #59) each render their own signature faithful variant.
  const fresh = !isCrystal && S.skin !== 'light' && S.skin !== 'dark';

  const monthCtrl = meta.stepper
    ? `<span class="cr-stepper"><button data-a="homeMonth" data-n="-1" aria-label="-">${ic(isFa() ? 'chev_right' : 'chev_left', 13, 2)}</button>
        <span>${month(ty, tm)}</span><button data-a="homeMonth" data-n="1" aria-label="+">${ic(isFa() ? 'chev_left' : 'chev_right', 13, 2)}</button></span>`
    : `<span class="month-chip">${month(ty, tm)}</span>`;

  const heroHtml = isCrystal
    ? crystalHero(meta, balance, carry, tot, ms, me)
    : fresh ? balanceCard(balance, carry, tot) : classicDonutHero(balance, carry, tot);

  const stripHtml = isCrystal && meta.twinStrip
    ? crystalTwinStrip(meta.twinStrip, lt, tot, balance)
    : `<div class="loanstrip rise" style="animation-delay:.1s" data-a="go" data-s="loans">
        <div class="col"><span class="lbl">${tr('loan_debt')}</span><span style="font-size:17px;font-weight:600">${compact(lt.remaining)}</span></div>
        <div class="grow col" style="gap:5px">${lt.count === 0 ? `<span class="lbl">${tr('no_loans')}</span>` :
          `<span class="lbl ell" style="font-size:10.5px">${t('paid_of', num(lt.done), num(lt.count))}</span>${pill(lt.done / lt.count, true)}`}</div>
      </div>`;

  const expHtml = isCrystal
    ? crystalExpenseCard(meta, slices, tot.expense, cmp)
    : fresh ? expenseCard(slices, tot.expense, cmp) : `<div class="card click rise" style="animation-delay:.15s" data-a="go" data-s="reports">
        <div class="row" style="align-items:flex-start">${chip('down', 'var(--neg-bg)', 'var(--neg)', 34, 15)}
          <div class="grow"><div class="b" style="font-size:13.5px">${tr('month_expenses')}</div><div class="muted" style="font-size:11px">${tr('by_category')}</div></div>
          <div class="col" style="align-items:flex-end"><div class="neg b" style="font-size:20px">${amount(tot.expense)}</div>${cmp}</div></div>
        <div style="height:14px"></div>
        ${slices.length ? categoryBars(slices, tot.expense) : hint(tr('no_expenses'))}
      </div>`;

  return `<div class="page">
  <div class="row home-head rise" style="align-items:flex-end">
    <div class="grow"><div class="top">${tr('home_top')}</div><div class="main">${tr('home_main')}</div></div>
    ${monthCtrl}${ring('layers', 'openStyleSheet')}${ring('bell', 'go', 'data-s="loans"')}
  </div>
  ${pendingSmsBanner(D.pendingSmsCount())}
  ${needBackup ? `<div class="card click row rise" data-a="backup" style="padding:12px 14px">${chip('upload', 'var(--gold-bg)', 'var(--gold)', 32, 15)}
     <div class="grow" style="font-size:12.5px">${tr('backup_remind')}</div><span class="mini">${tr('backup_send')}</span></div>` : ''}
  ${heroHtml}
  ${stripHtml}
  ${expHtml}
  <div class="card rise" style="animation-delay:.2s;padding:12px 16px">
    <div class="row"><span class="b grow" style="font-size:13.5px">${tr('upcoming')}</span><button class="link" data-a="go" data-s="loans">${tr('all')}</button></div>
    ${up.length ? up.map((i) => instRow(i, !!meta.payPill)).join('') : hint(tr('no_upcoming'))}
  </div>
</div>`;
};

function classicDonutHero(balance, carry, tot) {
  return `<div class="hero rise" style="animation-delay:.05s">
    <div class="row" style="gap:8px"><span class="dot" style="width:6px;height:6px;background:#C7CED6"></span>
      <span class="lbl grow">${tr('month_balance')}</span>${ring('arrow_out', 'go', 'data-s="reports"', 'dark')}</div>
    <div class="row" style="gap:12px;margin-top:6px">
      <div class="grow col">
        <div class="big num" data-count="${balance}" data-key="net">${amount(S.counts.net ?? 0)}</div>
        <div class="lbl" style="margin-bottom:10px">${unitLabel()}</div>
        <div class="col" style="gap:6px">${legend('#C7CED6', tr('from_last_month'), amount(carry))}${legend(FLOW.income, tr('income'), amount(tot.income))}${legend(FLOW.savingsWithdrawal, tr('savings_withdrawal'), amount(tot.savingsWithdrawal))}${legend(FLOW.expense, tr('expenses'), amount(tot.expense))}${legend(FLOW.installments, tr('installments'), amount(tot.installments))}</div>
      </div>
      ${donut([tot.income, tot.savingsWithdrawal, tot.expense, tot.installments], [FLOW.income, FLOW.savingsWithdrawal, FLOW.expense, FLOW.installments], 118, 14, 'var(--hero-tint)', `<span class="lbl" style="font-size:11px">${tr('this_month')}</span>`)}
    </div>
  </div>`;
}

function crystalHero(meta, balance, carry, tot, ms, me) {
  const tile = (label, value, cls = '') => `<div class="bal-tile"><span class="k">${label}</span><span class="v num ${cls}">${value}</span></div>`;
  const swTile = `<div class="bal-tile" style="grid-column:span 2;flex-direction:row;align-items:center;justify-content:space-between"><span class="k">${tr('savings_withdrawal')}</span><span class="v num" style="color:${FLOW.savingsWithdrawal}">${amount(tot.savingsWithdrawal)}</span></div>`;
  const tiles4 = `<div class="bal-tiles">${tile(tr('from_last_month'), amount(carry))}${tile(tr('income'), amount(tot.income), 'pos')}${tile(tr('expenses'), amount(tot.expense), 'neg')}${tile(tr('installments'), amount(tot.installments), 'gold')}${swTile}</div>`;

  // #53 Pure iOS 26: classic donut balance card in wet optical crystal
  if (meta.heroMode === 'donut') return classicDonutHero(balance, carry, tot);

  // #58 Aurora Prism: in-card switcher between 2x2 tiles and Donut chart
  if (meta.heroMode === 'toggle') {
    const isRing = S.home.heroView === 'ring';
    return `<div class="hero bal rise" style="animation-delay:.05s">
      <div class="row"><span class="lbl grow">${tr('month_balance')}</span>
        <div class="cr-mini-seg"><button class="${!isRing ? 'on' : ''}" data-a="homeHeroView" data-v="tiles">${tr('hero_tiles')}</button>
          <button class="${isRing ? 'on' : ''}" data-a="homeHeroView" data-v="ring">${tr('hero_ring')}</button></div></div>
      ${isRing ? `<div class="row" style="gap:12px">
          <div class="grow col">
            <div class="big num" data-count="${balance}" data-key="net">${amount(S.counts.net ?? 0)}</div>
            <div class="lbl" style="margin-bottom:8px">${unitLabel()}</div>
            <div class="col" style="gap:5px">${legend('#94A3B8', tr('from_last_month'), amount(carry))}${legend(FLOW.income, tr('income'), amount(tot.income))}${legend(FLOW.savingsWithdrawal, tr('savings_withdrawal'), amount(tot.savingsWithdrawal))}${legend(FLOW.expense, tr('expenses'), amount(tot.expense))}${legend(FLOW.installments, tr('installments'), amount(tot.installments))}</div>
          </div>
          ${donut([tot.income, tot.savingsWithdrawal, tot.expense, tot.installments], [FLOW.income, FLOW.savingsWithdrawal, FLOW.expense, FLOW.installments], 112, 13, 'var(--hero-tint)', `<span class="lbl" style="font-size:11px">${tr('this_month')}</span>`)}
        </div>`
        : `<div class="bal-line"><span class="bal-unit">${unitLabel()}</span><span class="bal-big num" data-count="${balance}" data-key="net">${amount(S.counts.net ?? 0)}</span></div>${tiles4}`}
    </div>`;
  }

  // #55 Emerald Lagoon: safe-to-spend chip inside balance hero
  if (meta.heroMode === 'safe') {
    const unpaidThisMonth = D.reportTotals(ms, me).due;
    const safeBal = balance - unpaidThisMonth;
    return `<div class="hero bal click rise" style="animation-delay:.05s" data-a="go" data-s="reports">
      <div class="row"><span class="lbl grow">${tr('month_balance')}</span>
        <span class="cr-safe-pill">${tr('safe_balance')}: <span class="num">${compact(safeBal)}</span></span></div>
      <div class="bal-line"><span class="bal-unit">${unitLabel()}</span><span class="bal-big num" data-count="${balance}" data-key="net">${amount(S.counts.net ?? 0)}</span></div>
      ${tiles4}
    </div>`;
  }

  // #56 Sapphire Depth: glowing 30-day cumulative balance sparkline inside hero
  if (meta.heroMode === 'spark') {
    const flow = [
      ...D.transactions(ms, me).map((x) => ({ date: x.date, id: x.id, amt: x.kind === 'income' ? x.amount : -x.amount })),
      ...D.savingsWithdrawals(ms, me).map((s) => ({ date: s.date, id: s.id, amt: s.amount })),
    ].sort((a, b) => (a.date === b.date ? a.id - b.id : a.date < b.date ? -1 : 1));
    let run = carry;
    const pts = [run];
    for (const x of flow) { run += x.amt; pts.push(run); }
    if (pts.length < 2) pts.push(balance);
    const min = Math.min(...pts);
    const max = Math.max(...pts);
    const span = max - min || 1;
    const dPath = pts.map((v, i) => {
      const px = ((i / (pts.length - 1)) * 280).toFixed(1);
      const py = (38 - ((v - min) / span) * 30).toFixed(1);
      return `${i ? 'L' : 'M'}${px} ${py}`;
    }).join(' ');
    return `<div class="hero bal click rise" style="animation-delay:.05s" data-a="go" data-s="reports">
      <div class="row"><span class="lbl grow">${tr('month_balance')}</span><span class="bal-since">${tr('balance_since')}</span></div>
      <div class="bal-line"><span class="bal-unit">${unitLabel()}</span><span class="bal-big num" data-count="${balance}" data-key="net">${amount(S.counts.net ?? 0)}</span></div>
      <svg viewBox="0 0 280 42" width="100%" height="40" style="display:block;direction:ltr">
        <defs><linearGradient id="sapSpk" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#38BDF8" stop-opacity=".42"/><stop offset="100%" stop-color="#38BDF8" stop-opacity="0"/></linearGradient></defs>
        <path d="${dPath} L280 42 L0 42 Z" fill="url(#sapSpk)"/><path d="${dPath}" fill="none" stroke="#38BDF8" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      ${tiles4}
    </div>`;
  }

  // #59 Arctic Ice: inline 1-tap + Expense / + Income pills at hero footer
  if (meta.heroMode === 'quick') {
    return `<div class="hero bal rise" style="animation-delay:.05s">
      <div class="row"><span class="lbl grow">${tr('month_balance')}</span><span class="bal-since">${tr('balance_since')}</span></div>
      <div class="bal-line click" data-a="go" data-s="reports"><span class="bal-unit">${unitLabel()}</span><span class="bal-big num" data-count="${balance}" data-key="net">${amount(S.counts.net ?? 0)}</span></div>
      ${tiles4}
      <div class="cr-quick-row">
        <button class="cr-quick-btn prominent" data-a="addMode" data-m="expense">${ic('minus', 14, 2.2)}<span>${tr('add_expense')}</span></button>
        <button class="cr-quick-btn" data-a="addMode" data-m="income">${ic('plus', 14, 2.1)}<span>${tr('add_income')}</span></button>
      </div>
    </div>`;
  }

  // #54 Diamond Daylight (and default crystal): panoramic 2x2 tiled prism
  return balanceCard(balance, carry, tot);
}

function crystalTwinStrip(kind, lt, tot, balance) {
  const loanPct = lt.count > 0 ? Math.round((lt.done / lt.count) * 100) : 0;
  if (kind === 'assets') {
    const astTotal = D.assetsTotal();
    return `<div class="cr-twin rise" style="animation-delay:.1s">
      <button class="card cr-twin-card click" data-a="go" data-s="loans">
        <div class="row" style="width:100%"><span class="muted grow" style="font-size:11px">${tr('loan_debt')}</span><span class="muted num" style="font-size:10.5px">${lt.count ? `${num(lt.done)}/${num(lt.count)}` : num(0)}</span></div>
        <div class="b num" style="font-size:16.5px">${compact(lt.remaining)}</div>
        <div class="cr-twin-bar"><i style="width:${loanPct}%;background:var(--pill-fill-on)"></i></div>
      </button>
      <button class="card cr-twin-card click" data-a="go" data-s="assets">
        <div class="row" style="width:100%"><span class="muted grow" style="font-size:11px">${tr('my_assets')}</span>${ic('safe', 14, 1.8, 'muted')}</div>
        <div class="b num pos" style="font-size:16.5px">${compact(astTotal)}</div>
        <div class="cr-twin-bar"><i style="width:${astTotal > 0 ? 78 : 0}%;background:var(--pos)"></i></div>
      </button>
    </div>`;
  }
  const savePct = tot.income > 0 ? Math.max(0, Math.min(100, Math.round(((tot.income - tot.expense - tot.installments) / tot.income) * 100))) : (balance > 0 ? 100 : 0);
  return `<div class="cr-twin rise" style="animation-delay:.1s">
    <button class="card cr-twin-card click" data-a="go" data-s="loans">
      <div class="row" style="width:100%"><span class="muted grow" style="font-size:11px">${tr('loan_debt')}</span><span class="muted num" style="font-size:10.5px">${lt.count ? `${num(lt.done)}/${num(lt.count)}` : num(0)}</span></div>
      <div class="b num" style="font-size:16.5px">${compact(lt.remaining)}</div>
    </button>
    <button class="card cr-twin-card click" data-a="go" data-s="reports">
      <div class="row" style="width:100%"><span class="muted grow" style="font-size:11px">${tr('savings_rate')}</span><span class="pos b num" style="font-size:11px">${percent(savePct)}</span></div>
      <div class="b num pos" style="font-size:16.5px">${compact(Math.max(0, tot.income - tot.expense - tot.installments))}</div>
    </button>
  </div>`;
}

function crystalExpenseCard(meta, slices, total, cmp) {
  if (meta.expMode === 'ribbon') return expenseCard(slices, total, cmp);
  const col = (s, i) => (s.cid === -1 ? 'var(--cat5)' : `var(--cat${(i % 4) + 1})`);
  const pct = (s) => (total > 0 ? Math.round((s.total * 100) / total) : 0);

  let body = hint(tr('no_expenses'));
  if (slices.length) {
    if (meta.expMode === 'tubes') {
      const max = Math.max(...slices.map((s) => s.total), 1);
      body = `<div class="cr-tubes">${slices.map((s, i) => {
        const h = Math.max(14, Math.round((86 * s.total) / max));
        return `<div class="cr-tube"><span class="b num" style="font-size:10.5px">${percent(pct(s))}</span>
          <div class="tr"><div class="fl" style="height:${h}px;background:${col(s, i)}"></div></div>
          <span class="nm">${esc(catName(s))}</span></div>`;
      }).join('')}</div>`;
    } else {
      const max = Math.max(...slices.map((s) => s.total), 1);
      body = `<div class="cr-hbars">${slices.map((s, i) => `<div class="cr-hbar">
        <span class="nm">${esc(catName(s))}</span>
        <div class="tr"><div class="fl" style="width:${Math.max(6, Math.round((100 * s.total) / max))}%;background:${col(s, i)}"></div></div>
        <span class="pc num">${percent(pct(s))}</span></div>`).join('')}</div>`;
    }
  }
  return `<div class="card click rise" style="animation-delay:.15s" data-a="go" data-s="reports">
    <div class="row" style="align-items:flex-start"><span class="b grow" style="font-size:14.5px">${tr('month_expenses')}</span>
      <div class="col" style="align-items:flex-end"><span class="neg b" style="font-size:17px">${amount(total)}</span>${cmp}</div></div>
    ${body}
  </div>`;
}

/** Balance card of the newer looks: unit and amount on one line, then four tiles. */
function balanceCard(balance, carry, tot) {
  const tile = (label, value, cls = '') => `<div class="bal-tile"><span class="k">${label}</span><span class="v num ${cls}">${value}</span></div>`;
  return `<div class="hero bal click rise" style="animation-delay:.05s" data-a="go" data-s="reports">
    <div class="row"><span class="lbl grow">${tr('month_balance')}</span><span class="bal-since">${tr('balance_since')}</span></div>
    <div class="bal-line"><span class="bal-unit">${unitLabel()}</span><span class="bal-big num" data-count="${balance}" data-key="net">${amount(S.counts.net ?? 0)}</span></div>
    <div class="bal-tiles">${tile(tr('from_last_month'), amount(carry))}${tile(tr('income'), amount(tot.income), 'pos')}${tile(tr('expenses'), amount(tot.expense), 'neg')}${tile(tr('installments'), amount(tot.installments), 'gold')}<div class="bal-tile" style="grid-column:span 2;flex-direction:row;align-items:center;justify-content:space-between"><span class="k">${tr('savings_withdrawal')}</span><span class="v num" style="color:${FLOW.savingsWithdrawal}">${amount(tot.savingsWithdrawal)}</span></div></div>
  </div>`;
}

/** Expenses of the newer looks: one stacked bar and a legend. */
function expenseCard(slices, total, cmp) {
  const pct = (s) => (total > 0 ? Math.round((s.total * 100) / total) : 0);
  const col = (s, i) => (s.cid === -1 ? 'var(--cat5)' : `var(--cat${(i % 4) + 1})`);
  return `<div class="card click rise" style="animation-delay:.15s" data-a="go" data-s="reports">
    <div class="row" style="align-items:flex-start"><span class="b grow" style="font-size:14.5px">${tr('month_expenses')}</span>
      <div class="col" style="align-items:flex-end"><span class="neg b" style="font-size:17px">${amount(total)}</span>${cmp}</div></div>
    ${slices.length ? `<div class="stack">${slices.map((s, i) => `<i style="flex:${Math.max(pct(s), 2)};background:${col(s, i)}"></i>`).join('')}</div>
      <div class="stack-legend">${slices.map((s, i) => `<span><i style="background:${col(s, i)}"></i><span class="ell">${esc(catName(s))}</span> ${percent(pct(s))}</span>`).join('')}</div>`
      : hint(tr('no_expenses'))}
  </div>`;
}

export function topSlices(all) {
  const list = all.filter((s) => s.total > 0);
  if (list.length <= 5) return list;
  const rest = list.slice(4).reduce((s, c) => s + c.total, 0);
  return [...list.slice(0, 4), { cid: -1, name_fa: 'سایر', name_en: 'Others', color: '#9AA3AE', total: rest }];
}

export function categoryBars(slices, total) {
  const max = Math.max(...slices.map((s) => s.total));
  return `<div class="bars">${slices.map((s, i) => {
    const color = s.cid === -1 ? BAR_COLORS[5] : BAR_COLORS[i % 5];
    const ink = S.dark ? color : shade(color);
    const h = Math.max(8, Math.round((100 * s.total) / max));
    const pct = total > 0 ? Math.round((s.total * 100) / total) : 0;
    const icon = s.cid === -1 ? 'other' : forCategory(s.name_fa || '', s.name_en || '', 'expense');
    return `<div class="bar"><span class="b" style="font-size:11px">${percent(pct)}</span>
      <div class="track"><div class="fill" style="height:${h}px;background:linear-gradient(${color},${alpha(color, 0.8)});animation-delay:${0.2 + i * 0.07}s"></div></div>
      ${chip(icon, alpha(color, S.dark ? 0.22 : 0.2), ink, 28, 14)}<span class="name">${esc(catName(s))}</span></div>`;
  }).join('')}</div>`;
}

export function instRow(i, payPill = false) {
  const days = J.daysBetween(J.todayIso(), i.due_date);
  const status = days < 0 ? t('days_late', num(-days)) : days === 0 ? tr('due_today') : t('days_left', num(days));
  return `<div class="row click" style="padding:8px 0" data-a="pay" data-id="${i.id}">
    <span class="sq" style="background:${loanColor(i.loan_id, S.dark)}"></span>
    <div class="grow"><div class="sb ell" style="font-size:13px">${esc(i.lender)}</div>
      <div class="ell ${days < 0 ? 'neg' : 'muted'}" style="font-size:11px">${t('inst_n', num(i.seq))} · ${status}</div></div>
    ${payPill ? `<span class="mini num">${tr('pay')} · ${compact(i.amount - i.paid)}</span>` : `<span class="b" style="font-size:13px">${amount(i.amount - i.paid)}</span>`}</div>`;
}
