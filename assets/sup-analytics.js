(() => {
  'use strict';
  const script = document.currentScript;
  const slot = document.getElementById('sup-analytics-preference');
  if (!slot || !script) return;
  const context = script.dataset.context === 'guide' ? 'guide' : 'lp';
  const key = 'sup.analytics.preference.v1';
  let choice = null, frame = null, suspended = false, started = false;
  try { choice = localStorage.getItem(key); } catch {}
  const social = new Set(['instagram','threads']);
  function attribution() {
    const source = new URLSearchParams(location.search).get('utm_source');
    const medium = new URLSearchParams(location.search).get('utm_medium');
    if (social.has(source) && medium === 'organic_social') return [source,'organic_social'];
    let host = '';
    try { host = new URL(document.referrer).hostname.toLowerCase(); } catch {}
    if (/^(?:[^.]+\.)*instagram\.com$/.test(host)) return ['instagram','organic_social'];
    if (/^(?:[^.]+\.)*threads\.(?:net|com)$/.test(host)) return ['threads','organic_social'];
    if (/^(?:www\.)?google\.(?:com|co\.jp|jp)$/.test(host)) return ['google','organic'];
    if (host && host !== location.hostname && !host.endsWith('.sup-app.org') && host !== 'sup-app.org') return ['other_referral','referral'];
    return null;
  }
  function stop() {
    if (frame) { frame.remove(); frame = null; }
  }
  function start() {
    if (suspended || started || choice !== 'allow') return;
    // No Google calls from Vercel previews; exercise consent controls there without polluting production.
    if (location.hostname !== 'www.sup-app.org') { slot.dataset.measurement = 'preview'; return; }
    started = true;
    const url = new URL('/measurement/frame.html', location.origin);
    url.searchParams.set('view', context);
    const pair = attribution();
    if (pair) {
      url.searchParams.set('utm_source', pair[0]);
      url.searchParams.set('utm_medium', pair[1]);
      if (social.has(pair[0])) url.searchParams.set('utm_campaign','sup_weekly');
    }
    frame = document.createElement('iframe');
    frame.title = 'アクセス計測';
    frame.hidden = true;
    frame.setAttribute('sandbox', 'allow-scripts');
    frame.setAttribute('referrerpolicy', 'no-referrer');
    frame.setAttribute('aria-hidden', 'true');
    frame.src = url.href;
    document.body.appendChild(frame);
    slot.dataset.measurement = 'consented';
  }
  function update(next) {
    choice = next;
    try { localStorage.setItem(key, next); } catch {}
    if (choice === 'allow') start(); else { stop(); slot.dataset.measurement='declined'; }
    draw();
  }
  function draw() {
    if (suspended) { slot.hidden=true; return; }
    slot.hidden=false;
    slot.textContent='';
    const p = document.createElement('p');
    p.textContent='Sup.では流入元と閲覧数の把握のため、同意いただいた場合だけGoogle Analyticsを利用します。診断の入力・結果や記事の健康情報、自由入力のURLパラメータは送信しません。広告目的に利用しません。';
    p.style.margin='0 0 8px'; slot.append(p);
    const link = document.createElement('a');
    link.href='https://policies.google.com/technologies/partner-sites?hl=ja';
    link.textContent='Googleによるデータの利用'; link.target='_blank'; link.rel='noopener noreferrer';
    slot.append(link);
    const controls=document.createElement('div'); controls.style.cssText='display:flex;gap:8px;flex-wrap:wrap;margin-top:8px';
    for (const [value,label] of [['allow','計測を許可'],['deny','許可しない']]) {
      const b=document.createElement('button'); b.type='button'; b.textContent=label;
      b.style.cssText='padding:6px 12px;border:1px solid #a8b7af;background:#fff;color:#164d35;border-radius:6px;cursor:pointer;font:inherit';
      b.setAttribute('aria-pressed', String(choice===value));
      b.addEventListener('click',()=>update(value)); controls.append(b);
    }
    slot.append(controls);
  }
  window.supAnalyticsSuspend=()=>{suspended=true;stop();slot.hidden=true;};
  draw(); start();
})();