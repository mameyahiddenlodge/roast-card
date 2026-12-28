/* 焙煎カード 共通処理 */
const CFG = window.ROAST_CARD_CONFIG;

/** LINEのログインを済ませる。ログイン画面へ移るときは false */
async function startLiff() {
  await liff.init({ liffId: CFG.liffId });
  if (!liff.isLoggedIn()) {
    liff.login({ redirectUri: location.href });
    return false;
  }
  return true;
}

/** 受付スクリプトを呼ぶ。ログインの期限切れは自動でやり直す */
async function api(action, extra) {
  let res;
  try {
    res = await fetch(CFG.apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(Object.assign({ action: action, idToken: liff.getIDToken() }, extra || {}))
    });
  } catch (e) {
    return { ok: false, error: 'network', message: '通信できませんでした。電波の良いところでもう一度お試しください。' };
  }
  const data = await res.json().catch(() => ({ ok: false, error: 'network', message: '通信できませんでした。' }));
  if (data.error === 'auth') {
    liff.logout();
    liff.login({ redirectUri: location.href });
  }
  return data;
}

/** 要素を作る。文字は必ず textContent で入れる */
function h(tag, attrs, children) {
  const e = document.createElement(tag);
  Object.entries(attrs || {}).forEach(([k, v]) => {
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v === true) e.setAttribute(k, '');
    else if (v !== false && v != null) e.setAttribute(k, v);
  });
  (children || []).forEach(c => { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
  return e;
}

/** 画面を差し替える */
function show(...nodes) {
  const root = document.getElementById('app');
  root.replaceChildren(...nodes);
  window.scrollTo(0, 0);
}

function loading(text) {
  show(h('div', { class: 'center' }, [h('div', { class: 'spinner', 'aria-hidden': 'true' }), h('p', { text: text || '読み込み中…', role: 'status' })]));
}

function errorBox(message, retry) {
  return h('div', { class: 'card error', role: 'alert' }, [
    h('p', { text: message || 'うまくいきませんでした。' }),
    retry ? h('button', { class: 'btn', type: 'button', text: 'もう一度', onclick: retry }) : null
  ]);
}

/** 購入履歴を日付ごとにまとめて表示する */
function historyList(items) {
  if (!items || !items.length) return h('p', { class: 'muted', text: 'まだ記録はありません。お会計のときに会員証を見せてください。' });
  const byDate = {};
  items.forEach(i => { (byDate[i.date] = byDate[i.date] || []).push(i); });
  return h('ul', { class: 'history' }, Object.keys(byDate).map(d => h('li', {}, [
    h('p', { class: 'date', text: d }),
    h('ul', {}, byDate[d].map(i => h('li', { class: 'item' }, [
      h('span', { class: 'name', text: i.name + (i.qty > 1 ? ' ×' + i.qty : '') }),
      i.roast ? h('span', { class: 'chip', text: i.roast }) : null
    ])))
  ])));
}
