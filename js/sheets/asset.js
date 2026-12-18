// Asset form (live market holding or manual amount) and the buy / sell or deposit / withdraw dialog.
import * as D from '../db.js';
import * as J from '../jalali.js';
import { amount, date, esc, fromDisplay, group, isFa, t, toDisplay, toLatin, tr, unitLabel } from '../core.js';
import { forAsset, ic } from '../icons.js';
import { CATALOG, GROUPS, item } from '../market.js';
import { accName, dateField, field, pick, qty, seg, toggle } from '../ui/kit.js';
import { closeAll, confirmDialog, dialogBox, push, renderLayers, sheetHead } from '../ui/layers.js';
import { render, toast } from '../ui/shell.js';
import { ASSET_KINDS } from '../ui/state.js';

const decimal = (s) => Number(toLatin(String(s)).replace(/[^\d.]/g, '')) || 0;
const itemName = (m) => (isFa() ? m.fa : m.en);
const itemUnit = (m) => (isFa() ? m.unitFa : m.unitEn);

/** Best catalog match for a manual asset's name ("ربع سکه" -> quarter coin, "دلار" -> US dollar). */
function guessKey(name) {
  const n = (name || '').trim();
  if (!n) return null;
  const hit = CATALOG.find((c) => c.fa === n || c.en.toLowerCase() === n.toLowerCase())
    || CATALOG.find((c) => c.fa.includes(n) || n.includes(c.fa.split(' ')[0]));
  return hit ? hit.key : null;
}

export function openAsset(asset = null) {
  const hist = asset ? D.assetHistory(asset.id) : [];
  const prices = D.prices();
  const startKey = asset?.market_key || null;
  push({
    mode: asset && !asset.market_key ? 1 : 0,
    group: startKey ? item(startKey)?.group || 'gold' : 'gold',
    key: startKey,
    qty: asset?.market_key ? String(asset.quantity) : '',
    since: asset?.since || asset?.created_at || J.todayIso(),
    name: asset?.name ?? '', kind: asset && !asset.market_key ? asset.kind : 'savings',
    amt: asset && !asset.market_key ? String(toDisplay(asset.amount)) : '', note: asset?.note ?? '',
    render(L) {
      const head = `${sheetHead(tr(asset ? 'edit_asset' : 'new_asset'))}${seg([tr('market_price'), tr('manual_amount')], L.mode, '.setMode')}`;
      let body;
      if (L.mode === 0) {
        const items = CATALOG.filter((c) => c.group === L.group);
        const m = L.key ? item(L.key) : null;
        const p = m ? prices[m.key] : null;
        body = `${seg(GROUPS.map((g) => tr('grp_' + g)), GROUPS.indexOf(L.group), '.setGroup')}
          <div class="wrap">${items.map((c) => pick(itemName(c), c.key === L.key, '.pickItem', `data-k="${c.key}"`)).join('')}</div>
          ${m ? `<div class="field" style="justify-content:space-between"><span class="muted" style="font-size:12px">${tr('unit_price').replace('%s', itemUnit(m))}</span>
              <span class="sb">${p ? amount(p.toman, { withUnit: true }) : tr('no_price')}</span></div>
            ${field(tr('quantity'), 'qty', L.qty, { placeholder: itemUnit(m), decimal: true })}
            <div class="field" id="assetvalue" style="justify-content:space-between">${valueLine(L)}</div>
            ${dateField(tr('bought_on'), 'since', L.since)}` : `<div class="hint">${tr('pick_item')}</div>`}
          ${field(tr('note'), 'note', L.note, { placeholder: tr('optional') })}`;
      } else {
        body = `${field(tr('name'), 'name', L.name, { placeholder: tr('asset_hint') })}
          <div class="wrap">${ASSET_KINDS.map((k) => pick(tr('kind_' + k), k === L.kind, '.pickKind', `data-k="${k}"`, forAsset(k))).join('')}</div>
          ${field(tr('balance'), 'amt', L.amt, { amountField: true, placeholder: unitLabel() })}
          ${field(tr('note'), 'note', L.note, { placeholder: tr('optional') })}`;
      }
      const history = hist.length ? `<div class="b" style="font-size:13px;margin-top:6px">${tr('history')}</div>${hist.map((h) => {
        const d = h.new_amount - h.old_amount;
        return `<div class="row" style="font-size:12.5px;padding:3px 0"><span class="muted grow">${date(h.date)}${h.note ? ' · ' + esc(h.note) : ''}</span><span class="sb ${d >= 0 ? 'pos' : 'neg'}">${amount(d, { signed: true })}</span></div>`;
      }).join('')}` : '';
      return `${head}${body}<button class="btn" data-a=".save">${tr('save')}</button>${history}
        ${asset ? `<button class="obtn neg" data-a=".del">${ic('trash', 17)}${tr('delete')}</button>` : ''}`;
    },
    onInput(field_) { if (field_ === 'qty') { const el = document.getElementById('assetvalue'); if (el) el.innerHTML = valueLine(this); } },
    setMode(ds) {
      this.mode = Number(ds.i);
      // switching a manual asset to live pricing: guess the item and the quantity from its value
      if (this.mode === 0 && !this.key && asset) {
        const k = guessKey(asset.name);
        if (k) {
          this.key = k;
          this.group = item(k).group;
          const p = prices[k];
          if (p && p.toman) this.qty = String(Math.round((asset.amount / p.toman) * 100) / 100);
        }
      }
      renderLayers();
    },
    setGroup(ds) { this.group = GROUPS[Number(ds.i)]; renderLayers(); },
    pickItem(ds) { this.key = ds.k; renderLayers(); },
    pickKind(ds) { this.kind = ds.k; renderLayers(); },
    save() {
      if (this.mode === 0) {
        const m = this.key ? item(this.key) : null;
        const q = decimal(this.qty);
        if (!m || q <= 0) return;
        const price = prices[m.key]?.toman || 0;
        const value = Math.round(q * price);
        if (asset) D.updateAsset(asset.id, m.fa, m.group, value, this.note.trim(), m.key, q, this.since);
        else D.addAsset(m.fa, m.group, value, this.note.trim(), m.key, q, this.since);
      } else {
        if (!this.name.trim()) return;
        const v = fromDisplay(Number(this.amt) || 0);
        if (asset) D.updateAsset(asset.id, this.name.trim(), this.kind, v, this.note.trim(), null, 0, asset.since || asset.created_at);
        else D.addAsset(this.name.trim(), this.kind, v, this.note.trim());
      }
      closeAll(); render(); toast(tr('saved'));
    },
    del() { confirmDialog(tr('delete_q'), '', tr('delete'), () => { D.deleteAsset(asset.id); closeAll(); render(); }); },
  });
}

function valueLine(L) {
  const m = L.key ? item(L.key) : null;
  const p = m ? D.prices()[m.key] : null;
  const v = p ? Math.round(decimal(L.qty) * p.toman) : 0;
  return `<span class="muted" style="font-size:12px">${tr('current_value')}</span><span class="b">${p ? amount(v, { withUnit: true }) : '—'}</span>`;
}

const defaultBankAccountId = (accounts) => (accounts.find((a) => a.kind === 'card') || accounts[0])?.id ?? null;
const marketUnitPrice = (asset, m) => (m ? (D.prices()[m.key]?.toman || (asset.quantity ? asset.amount / asset.quantity : 0)) : 0);

function convertState(asset, m, qtyStr, tomanStr) {
  if (m) {
    const q = decimal(qtyStr);
    const toman = fromDisplay(Number(tomanStr) || 0);
    const exceeds = q > asset.quantity + 1e-9;
    return { delta: q, toman, exceeds, valid: q > 0 && !exceeds && toman > 0 };
  }
  const toman = fromDisplay(Number(tomanStr) || 0);
  const exceeds = toman > asset.amount;
  return { delta: toman, toman, exceeds, valid: toman > 0 && !exceeds };
}

function convertPreviewHtml(st) {
  if (st.exceeds) return `<div class="neg" style="font-size:12px">${tr('convert_exceeds')}</div>`;
  if (st.valid) return `<div class="pos sb" style="font-size:12px">${t('convert_preview', amount(st.toman, { withUnit: true }))}</div>`;
  return '';
}

function accountPickerHtml(accounts, selectedId) {
  if (!accounts.length) return '';
  return `<div class="row" style="align-items:flex-start"><span class="muted" style="font-size:12px;padding-top:8px">${tr('target_account')}</span>
    <div class="wrap grow">${accounts.map((a) => pick(accName(a), a.id === selectedId, '.pickAcc', `data-id="${a.id}"`)).join('')}</div></div>`;
}

function conversionNotes(asset, m, delta, userNote) {
  const clean = userNote.trim();
  const qtyPart = m ? `−${qty(delta)} ${itemUnit(m)}` : '';
  const assetNote = clean
    ? (qtyPart ? `${qtyPart} · ${clean}` : clean)
    : (qtyPart ? `${qtyPart} · ${tr('converted_to_bank_short')}` : tr('converted_to_bank_short'));
  const baseLabel = m
    ? (m.group === 'gold' ? `${qty(delta)} ${itemUnit(m)} ${itemName(m)}` : `${qty(delta)} ${itemName(m)}`)
    : asset.name;
  const txNote = clean ? `${baseLabel} · ${clean}` : baseLabel;
  return { assetNote, txNote };
}

function topLayerRoot() {
  const all = document.querySelectorAll('.layer');
  return all[all.length - 1] || document;
}

/** Convert part or all of an asset into Toman and add the proceeds to the bank account balance. */
export function openConvert(asset) {
  if (!asset) return;
  const m = asset.market_key ? item(asset.market_key) : null;
  if (!(m ? asset.quantity > 0 : asset.amount > 0)) return;
  const price = marketUnitPrice(asset, m);
  const accounts = D.accounts();
  push({
    qty: '', toman: '', tomanEdited: false, date: J.todayIso(), acc: defaultBankAccountId(accounts), note: '',
    render(L) {
      const title = `${tr('convert_to_bank')} · ${esc(m ? itemName(m) : asset.name)}`;
      const avail = m
        ? `${qty(asset.quantity)} ${itemUnit(m)}${asset.amount > 0 ? ` · ${amount(asset.amount, { withUnit: true })}` : ''}`
        : amount(asset.amount, { withUnit: true });
      const st = convertState(asset, m, L.qty, L.toman);
      return `${sheetHead(title)}
        <div class="field" style="justify-content:space-between">
          <span class="muted" style="font-size:12px">${tr('balance')}: <b style="color:var(--text)">${avail}</b></span>
          <button class="mini" data-a=".fillAll" style="padding:4px 10px">${tr('convert_all')}</button>
        </div>
        ${m ? field(tr('quantity'), 'qty', L.qty, { placeholder: `${itemUnit(m)} (${qty(asset.quantity)})`, decimal: true }) : ''}
        ${field(tr('deposit_amount'), 'toman', L.toman, { amountField: true, placeholder: unitLabel() })}
        ${dateField(tr('date'), 'date', L.date)}
        ${accountPickerHtml(accounts, L.acc)}
        ${field(tr('note'), 'note', L.note, { placeholder: tr('optional') })}
        <div id="conv-preview">${convertPreviewHtml(st)}</div>
        <button class="btn" id="conv-save" data-a=".save" ${st.valid ? '' : 'disabled'}>${tr('save')}</button>`;
    },
    onInput(bindKey) {
      const root = topLayerRoot();
      if (m && bindKey === 'qty' && !this.tomanEdited && price > 0) {
        const q = decimal(this.qty);
        const calc = q > 0 ? toDisplay(Math.round(q * price)) : 0;
        this.toman = calc > 0 ? String(calc) : '';
        const el = root.querySelector('[data-bind="toman"]');
        if (el) el.value = calc > 0 ? group(calc) : '';
      }
      if (m && bindKey === 'toman') this.tomanEdited = Boolean(this.toman);
      const st = convertState(asset, m, this.qty, this.toman);
      const pv = root.querySelector('#conv-preview');
      if (pv) pv.innerHTML = convertPreviewHtml(st);
      const btn = root.querySelector('#conv-save');
      if (btn) btn.disabled = !st.valid;
    },
    fillAll() {
      if (m) {
        this.qty = String(asset.quantity);
        const calc = price > 0 ? toDisplay(Math.round(asset.quantity * price)) : 0;
        this.toman = calc > 0 ? String(calc) : '';
        this.tomanEdited = false;
      } else {
        this.toman = String(toDisplay(asset.amount));
      }
      renderLayers();
    },
    pickAcc(ds) { this.acc = Number(ds.id); renderLayers(); },
    save() {
      const st = convertState(asset, m, this.qty, this.toman);
      if (!st.valid) return;
      const { assetNote, txNote } = conversionNotes(asset, m, st.delta, this.note);
      D.convertAssetToAccount(asset.id, st.delta, st.toman, this.date, this.acc, assetNote, txNote);
      closeAll(); render(); toast(t('converted_toast', amount(st.toman, { withUnit: true })));
    },
  });
}

/** Buy / sell (quantity) for market holdings, deposit / withdraw (Toman) for manual assets. */
export function openAdjust(asset, sign) {
  if (!asset) return;
  const m = asset.market_key ? item(asset.market_key) : null;
  const price = marketUnitPrice(asset, m);
  const accounts = sign < 0 ? D.accounts() : [];
  push({
    dialog: true, amt: '', toman: '', tomanEdited: false, toBank: false, acc: defaultBankAccountId(accounts), note: '',
    render(L) {
      const title = m ? `${tr(sign > 0 ? 'buy' : 'sell')} · ${esc(itemName(m))}` : `${tr(sign > 0 ? 'deposit' : 'withdraw')} · ${esc(asset.name)}`;
      const input = m ? field(tr('quantity'), 'amt', L.amt, { placeholder: `${itemUnit(m)} (${qty(asset.quantity)})`, decimal: true })
        : field(tr('amount'), 'amt', L.amt, { amountField: true, placeholder: unitLabel() });
      let bankSection = '';
      if (sign < 0) {
        const st = L.toBank ? convertState(asset, m, L.amt, m ? L.toman : L.amt) : null;
        bankSection = `<div class="row" style="padding:2px 0"><span class="grow" style="font-size:13px">${tr('add_to_bank_balance')}</span>${toggle(L.toBank, '.toggleBank')}</div>`
          + (L.toBank
            ? `${m ? field(tr('deposit_amount'), 'toman', L.toman, { amountField: true, placeholder: unitLabel() }) : ''}
               ${accountPickerHtml(accounts, L.acc)}
               <div id="adj-preview">${convertPreviewHtml(st)}</div>`
            : '');
      }
      return dialogBox(title, input + bankSection + field(tr('note'), 'note', L.note, { placeholder: tr('optional') }),
        [{ label: tr('cancel'), a: 'close' }, { label: tr('save'), a: '.ok', cls: 'ok' }]);
    },
    onInput(bindKey) {
      if (sign >= 0 || !this.toBank) return;
      const root = topLayerRoot();
      if (m && bindKey === 'amt' && !this.tomanEdited && price > 0) {
        const q = decimal(this.amt);
        const calc = q > 0 ? toDisplay(Math.round(q * price)) : 0;
        this.toman = calc > 0 ? String(calc) : '';
        const el = root.querySelector('[data-bind="toman"]');
        if (el) el.value = calc > 0 ? group(calc) : '';
      }
      if (m && bindKey === 'toman') this.tomanEdited = Boolean(this.toman);
      const st = convertState(asset, m, this.amt, m ? this.toman : this.amt);
      const pv = root.querySelector('#adj-preview');
      if (pv) pv.innerHTML = convertPreviewHtml(st);
    },
    toggleBank() {
      this.toBank = !this.toBank;
      if (this.toBank && m && !this.tomanEdited && price > 0) {
        const q = decimal(this.amt);
        const calc = q > 0 ? toDisplay(Math.round(q * price)) : 0;
        this.toman = calc > 0 ? String(calc) : '';
      }
      renderLayers();
    },
    pickAcc(ds) { this.acc = Number(ds.id); renderLayers(); },
    ok() {
      if (sign < 0 && this.toBank) {
        const st = convertState(asset, m, this.amt, m ? this.toman : this.amt);
        if (st.exceeds) { toast(tr('convert_exceeds')); return; }
        if (!st.valid) return;
        const { assetNote, txNote } = conversionNotes(asset, m, st.delta, this.note);
        D.convertAssetToAccount(asset.id, st.delta, st.toman, J.todayIso(), this.acc, assetNote, txNote);
        closeAll(); render(); toast(t('converted_toast', amount(st.toman, { withUnit: true })));
        return;
      }
      const v = m ? decimal(this.amt) : fromDisplay(Number(this.amt) || 0);
      if (v > 0) {
        D.adjustAsset(asset.id, v * sign, J.todayIso(), this.note.trim() || (m ? `${sign > 0 ? '+' : '−'}${qty(v)} ${itemUnit(m)}` : ''));
        toast(tr('saved'));
      }
      closeAll(); render();
    },
  });
}
