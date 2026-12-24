// Entry point: open the database, apply preferences, draw the first screen.
import * as D from './db.js';
import { num, t, tr } from './core.js';
import { loadPrefs, render, toast } from './ui/shell.js';
import { lockIfNeeded } from './features/lock.js';
import { ingestIncomingSmsFromUrl } from './features/sms.js';
import { refreshAll } from './market.js';
import './actions.js'; // registers the tap / input / swipe handlers

function handleIncomingSms() {
  const res = ingestIncomingSmsFromUrl();
  if (res.disabled) { toast(tr('sms_disabled_toast')); return false; }
  if (res.added > 0) { toast(t('sms_added_toast', num(res.added))); return true; }
  return false;
}

async function boot() {
  await D.open();
  loadPrefs();
  handleIncomingSms();
  lockIfNeeded();
  render(false);
  window.addEventListener('hashchange', () => { if (handleIncomingSms()) render(); });
  // re-price gold / currency / crypto holdings in the background so every total is current
  if (D.assets().some((a) => a.market_key)) refreshAll().then(() => render());
  // the offline cache would hide edits while developing on localhost
  if ('serviceWorker' in navigator && location.hostname !== 'localhost') navigator.serviceWorker.register('sw.js').catch(() => {});
}

boot().catch((e) => {
  console.error(e);
  document.getElementById('app').innerHTML = `<div class="hint" style="padding:40px 20px">${String((e && e.message) || e)}</div>`;
});
