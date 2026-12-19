/* 뱀브야구단 출석 앱 */
(() => {
  'use strict';
  document.addEventListener('click', async (e) => {
    const b = e.target.closest && e.target.closest('#reloadBtn'); if (!b) return;
    b.classList.add('spin');
    await hardReload();
  });
  // ---------- 새 버전 반영 ----------
  // GitHub Pages는 화면 파일을 최대 10분 캐시함 → 주소에 시각을 붙여 캐시를 건너뛰고 새로 받음
  const APP_V = 36;
  async function hardReload() {
    try {
      const r = await navigator.serviceWorker?.getRegistration(); if (r) await r.update();
      if (self.caches) for (const k of await caches.keys()) await caches.delete(k);
    } catch (_) {}
    const u = new URL(location.href); u.searchParams.set('_r', Date.now().toString(36));
    location.replace(u.toString());
  }
  async function checkVersion() {
    try {
      const j = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then((r) => r.json());
      if (j.v > APP_V && sessionStorage.getItem('bamb_upd') !== String(j.v)) {
        sessionStorage.setItem('bamb_upd', String(j.v));   // 같은 버전으로 무한 새로고침 방지
        hardReload();
      }
    } catch (_) {}
  }
  checkVersion();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkVersion(); });
  const C = self.APP_CONFIG || {};
  try { const u0 = new URL(location.href); if (u0.searchParams.has('_r')) { u0.searchParams.delete('_r'); history.replaceState(null, '', u0); } } catch (_) {}
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const ICONS = {
    ball: '<circle class="f" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><path d="M6.6 5.4c1.9 1.9 2.8 4 2.8 6.6s-.9 4.7-2.8 6.6M17.4 5.4c-1.9 1.9-2.8 4-2.8 6.6s.9 4.7 2.8 6.6"/>',
    trophy: '<path class="f" d="M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M7 6H4.5v1.5A3.5 3.5 0 0 0 8 11M17 6h2.5v1.5A3.5 3.5 0 0 1 16 11M12 14v4M8.5 21h7M9.5 18h5"/>',
    user: '<circle class="f" cx="12" cy="8" r="4"/><path class="f" d="M4.5 21c0-4.1 3.4-7 7.5-7s7.5 2.9 7.5 7z"/><circle cx="12" cy="8" r="4"/><path d="M4.5 21c0-4.1 3.4-7 7.5-7s7.5 2.9 7.5 7"/>',
    sliders: '<circle class="f" cx="15" cy="6" r="2.6"/><circle class="f" cx="9" cy="12" r="2.6"/><circle class="f" cx="17" cy="18" r="2.6"/><path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
    vs: '<circle class="f" cx="12" cy="12" r="6"/><path d="M4 5l7 7M20 5l-7 7M9.5 13.5l-5 5M14.5 13.5l5 5"/><path d="M3 20l2.5-.5M21 20l-2.5-.5M3.5 4l3 .5M20.5 4l-3 .5"/>',
    run: '<circle class="f" cx="15" cy="4.5" r="2.6"/><circle class="f" cx="10" cy="15" r="5"/><circle cx="15" cy="4.5" r="1.8"/><path d="M5 11.5l3.5-3h4.5l2.5 4h3M12 8.5l-2.5 6 3.5 2.5V22M9.5 14.5L7 21"/>',
    tag: '<path class="f" d="M3.5 12.5V4h8.5l9 9-8.5 8.5-9-9z"/><path d="M3.5 12.5V4h8.5l9 9-8.5 8.5-9-9z"/><circle cx="8" cy="8.5" r="1.3"/>',
    pin: '<path class="f" d="M12 21.5s-7-6.3-7-11.8a7 7 0 0 1 14 0c0 5.5-7 11.8-7 11.8z"/><path d="M12 21.5s-7-6.3-7-11.8a7 7 0 0 1 14 0c0 5.5-7 11.8-7 11.8z"/><circle cx="12" cy="9.7" r="2.6"/>',
    mega: '<path class="f" d="M3.5 10v4h3.5l8.5 5V5L7 10H3.5z"/><path d="M3.5 10v4h3.5l8.5 5V5L7 10H3.5z"/><path d="M19 9a4.2 4.2 0 0 1 0 6"/>',
    edit: '<path class="f" d="M4 20h4L19.5 8.5l-4-4L4 16v4z"/><path d="M4 20h4L19.5 8.5l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>',
    plus: '<circle class="f" cx="12" cy="12" r="9"/><path d="M12 5v14M5 12h14"/>',
    list: '<rect class="f" x="5" y="4" width="14" height="17" rx="2.5"/><rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 3.5h6M9 10h6M9 14h6M9 18h3"/>',
    cal: '<path class="f" d="M3.5 7.5a2.5 2.5 0 0 1 2.5-2.5h12a2.5 2.5 0 0 1 2.5 2.5V10h-17z"/><rect class="f" x="3.5" y="5" width="17" height="15.5" rx="2.5" style="opacity:.14"/><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    palette: '<path class="f" d="M12 3a9 9 0 0 0 0 18c1.2 0 1.8-.8 1.8-1.7 0-1.3-1-1.5-1-2.6 0-1 .8-1.7 1.8-1.7H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3z"/><path d="M12 3a9 9 0 0 0 0 18c1.2 0 1.8-.8 1.8-1.7 0-1.3-1-1.5-1-2.6 0-1 .8-1.7 1.8-1.7H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3z"/><circle cx="7.5" cy="11" r=".6"/><circle cx="10" cy="7" r=".6"/><circle cx="15" cy="7.5" r=".6"/>',
    phone: '<rect class="f" x="6.5" y="2.5" width="11" height="19" rx="2.5"/><rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M11 18h2"/>',
    bell: '<path class="f" d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15L6 16z"/><path d="M10 21h4"/>',
    users: '<circle class="f" cx="9" cy="8" r="3.5"/><path class="f" d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6z"/><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.5a3.5 3.5 0 0 1 0 7M18 14c2.2.6 3.5 2.8 3.5 6"/>',
    crown: '<path class="f" d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5L3 8z"/>',
    flame: '<path class="f" d="M12 22c4 0 7-2.8 7-6.8 0-4.2-3.5-6.7-4.5-11.2-2.3 1.7-3 3.8-3 5.6-1.3-.8-2-2.1-2.2-3.4C7 8.2 5 11 5 15.2 5 19.2 8 22 12 22z"/><path d="M12 22c4 0 7-2.8 7-6.8 0-4.2-3.5-6.7-4.5-11.2-2.3 1.7-3 3.8-3 5.6-1.3-.8-2-2.1-2.2-3.4C7 8.2 5 11 5 15.2 5 19.2 8 22 12 22z"/>',
    sprout: '<path class="f" d="M12 12c0-4-3-6.5-7.5-6.5 0 4 3 6.5 7.5 6.5zM12 11c0-3.5 2.5-6.5 7-6.5 0 4-2.5 6.5-7 6.5z"/><path d="M12 21v-9M12 12c0-4-3-6.5-7.5-6.5 0 4 3 6.5 7.5 6.5zM12 10.5c0-3.5 2.5-6 7-6 0 4-2.5 6.5-7 6.5"/>',
    medal: '<circle class="f" cx="12" cy="15" r="5.5"/><circle cx="12" cy="15" r="5.5"/><path d="M8.5 10.5L6 3h4l2 4 2-4h4l-2.5 7.5"/>',
    link: '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/>',
    check: '<circle class="f" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>',
    alert: '<path class="f" d="M12 3.5l9.5 17h-19z"/><path d="M12 3.5l9.5 17h-19L12 3.5z"/><path d="M12 10v4.5M12 17.5h.01"/>',
    gear: '<circle class="f" cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
    spark: '<path class="f" d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3zM19 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
    sun: '<circle class="f sunf" cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
    cloudsun: '<circle class="f sunf" cx="9" cy="10.5" r="3.8"/><path class="f" d="M8 20.5h9.5a3.5 3.5 0 0 0 .4-7A5 5 0 0 0 8.4 14 3.3 3.3 0 0 0 8 20.5z"/><path d="M9 3.5v1.3M3.9 5.6l.9.9M14.1 5.6l-.9.9M2.5 10.5h1.3M12.4 8.6A4 4 0 0 0 5.3 12"/><path d="M8 20.5h9.5a3.5 3.5 0 0 0 .4-7A5 5 0 0 0 8.4 14 3.3 3.3 0 0 0 8 20.5z"/>',
    cloud: '<path class="f" d="M7 19h10a4 4 0 0 0 .6-8 5.5 5.5 0 0 0-10.7 1.2A3.4 3.4 0 0 0 7 19z"/><path d="M7 19h10a4 4 0 0 0 .6-8 5.5 5.5 0 0 0-10.7 1.2A3.4 3.4 0 0 0 7 19z"/>',
    fog: '<path class="f" d="M7 14h10a3.6 3.6 0 0 0 .5-7.2 5 5 0 0 0-9.7 1.1A3 3 0 0 0 7 14z"/><path d="M7 14h10a3.6 3.6 0 0 0 .5-7.2 5 5 0 0 0-9.7 1.1A3 3 0 0 0 7 14zM4 17.5h16M7 21h10"/>',
    rain: '<path class="f" d="M7 14.5h10a3.7 3.7 0 0 0 .5-7.4 5.2 5.2 0 0 0-10 1.2A3.1 3.1 0 0 0 7 14.5z"/><path d="M7 14.5h10a3.7 3.7 0 0 0 .5-7.4 5.2 5.2 0 0 0-10 1.2A3.1 3.1 0 0 0 7 14.5zM8.5 17.5l-1 3M12.5 17.5l-1 3M16.5 17.5l-1 3"/>',
    snow: '<path class="f" d="M7 14.5h10a3.7 3.7 0 0 0 .5-7.4 5.2 5.2 0 0 0-10 1.2A3.1 3.1 0 0 0 7 14.5z"/><path d="M7 14.5h10a3.7 3.7 0 0 0 .5-7.4 5.2 5.2 0 0 0-10 1.2A3.1 3.1 0 0 0 7 14.5zM8 18h.01M12 19h.01M16 18h.01M10 21.5h.01M14 21.5h.01"/>',
    storm: '<path class="f" d="M7 14.5h10a3.7 3.7 0 0 0 .5-7.4 5.2 5.2 0 0 0-10 1.2A3.1 3.1 0 0 0 7 14.5z"/><path class="f sunf" d="M12.5 16l-2 3.5h3.5L12 23z"/><path d="M7 14.5h10a3.7 3.7 0 0 0 .5-7.4 5.2 5.2 0 0 0-10 1.2A3.1 3.1 0 0 0 7 14.5zM12.5 16l-2 3.5h3.5L12 23"/>',
    refresh: '<path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v5h-5"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>'
  };
  const ic = (n, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;
  const ST = {
    yes: { t: '참석', e: '🙋' }, late: { t: '늦참', e: '🏃' },
    no: { t: '불참', e: '🙅' }, maybe: { t: '미정', e: '🤔' },
  };
  const ERR = {
    INVALID_TOKEN: '코드가 맞지 않아요', BAD_JOIN_CODE: '팀 가입코드가 틀려요',
    ALREADY_TAKEN: '이미 다른 기기에서 선택된 이름이에요. 운영진에게 개인코드를 받아 주세요',
    NOT_ADMIN: '운영진만 할 수 있어요', GAME_OVER: '이미 지난 일정이에요', NO_GAME: '일정을 찾을 수 없어요',
    CANNOT_DEMOTE_SELF: '본인 권한은 해제할 수 없어요', NO_MEMBER: '회원을 찾을 수 없어요', BAD_PHONE: '휴대폰 번호를 확인해 주세요 (010으로 시작)',
  };

  // ---------- 환경 ----------
  const ua = navigator.userAgent;
  const isIOS = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /android/i.test(ua);
  const isKakao = /KAKAOTALK/i.test(ua);
  const inApp = isKakao || /NAVER\(inapp|Instagram|FBAN|FBAV|Line\/|DaumApps|everytimeApp|BAND\//i.test(ua);
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const pushOK = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const appUrl = location.origin + location.pathname.replace(/index\.html$/, '');
  const calHttps = (C.SUPABASE_URL || '') + '/functions/v1/notify/bamb.ics';  // 실시간 일정 피드
  const calWebcal = calHttps.replace(/^https?:/, 'webcal:');
  const calGoogle = 'https://calendar.google.com/calendar/r?cid=' + encodeURIComponent(calWebcal);
  const calState = { get: () => { try { return localStorage.getItem('bamb_cal'); } catch { return null; } }, set: (v) => { try { localStorage.setItem('bamb_cal', v); } catch {} } };

  let token = null, state = null, tab = 'vote', adminMembers = null, deferredPrompt = null, skew = 0;
  const now = () => Date.now() + skew;

  // ---------- 저장소 ----------
  const store = {
    get: () => { try { return localStorage.getItem('bamb_token'); } catch { return null; } },
    set: (v) => { try { v ? localStorage.setItem('bamb_token', v) : localStorage.removeItem('bamb_token'); } catch {} },
  };

  // ---------- 서버 호출 ----------
  async function api(fn, args = {}) {
    const h = { 'Content-Type': 'application/json', apikey: C.SUPABASE_KEY };
    if (String(C.SUPABASE_KEY).startsWith('eyJ')) h.Authorization = 'Bearer ' + C.SUPABASE_KEY;
    const r = await fetch(`${C.SUPABASE_URL}/rest/v1/rpc/${fn}`, { method: 'POST', headers: h, body: JSON.stringify(args) });
    const txt = await r.text();
    let j = null; try { j = JSON.parse(txt); } catch {}
    if (!r.ok) {
      const m = (j && j.message) || txt || String(r.status);
      const e = new Error(ERR[m] || m); e.code = m; throw e;
    }
    return j;
  }

  // ---------- 공통 UI ----------
  let toastT;
  function toast(msg, ms = 2200) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), ms);
  }
  async function copyText(t, btn) {
    let ok = false;
    try { await navigator.clipboard.writeText(t); ok = true; } catch {
      const ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); try { ok = document.execCommand('copy'); } catch {} ta.remove();
    }
    if (ok) { toast('복사했어요'); if (btn) { const o = btn.textContent; btn.textContent = '✓ 복사됨'; setTimeout(() => (btn.textContent = o), 1500); } }
    else prompt('아래 내용을 길게 눌러 복사하세요', t);
  }
  async function shareText(text, title) {
    try {
      if (navigator.share) { await navigator.share({ title: title || '뱀브출석', text }); return; }
    } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(text); toast('복사했어요. 카톡에 붙여넣기 하세요'); }
    catch { prompt('아래 내용을 복사하세요', text); }
  }

  // 시간: 한국시간 기준 표시
  const W = ['일', '월', '화', '수', '목', '금', '토'];
  function kst(iso) {
    const d = new Date(new Date(iso).getTime() + 9 * 3600e3);
    return { M: d.getUTCMonth() + 1, D: d.getUTCDate(), w: W[d.getUTCDay()], h: String(d.getUTCHours()).padStart(2, '0'), m: String(d.getUTCMinutes()).padStart(2, '0') };
  }
  const fmtDT = (iso) => { const k = kst(iso); return `${k.M}/${k.D}(${k.w}) ${k.h}:${k.m}`; };
  function gameLabel(g) {
    const d = new Date(g.game_date + 'T00:00:00Z');
    return `${d.getUTCMonth() + 1}/${d.getUTCDate()}(${W[d.getUTCDay()]})${g.start_time ? ' ' + g.start_time : ''}`;
  }
  function leftStr(ms) {
    const m = Math.floor(ms / 60000), h = Math.floor(m / 60), d = Math.floor(h / 24);
    if (d >= 1) return `${d}일 ${h % 24}시간 남음`;
    if (h >= 1) return `${h}시간 ${m % 60}분 남음`;
    return `${Math.max(m, 1)}분 남음`;
  }

  // ---------- 시작 ----------
  async function main() {
    if (!C.SUPABASE_URL || C.SUPABASE_URL.includes('여기에')) {
      $('#view').innerHTML = `<div class="card"><h2>설정이 필요해요</h2><p class="meta">docs/config.js 파일에 Supabase 주소와 키를 넣어 주세요. (설치 안내서 3·4단계)</p></div>`;
      return;
    }
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
      navigator.serviceWorker.addEventListener('message', (m) => { if (m.data === 'resubscribe' && token) syncPush(); });
    }
    window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e; renderBanner(); });
    window.addEventListener('appinstalled', () => { deferredPrompt = null; toast('설치 완료! 홈 화면 아이콘으로 열어 주세요'); renderBanner(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && token && state) { refresh(); syncPush(); } });
    $$('#tabs button').forEach((b) => b.addEventListener('click', () => { tab = b.dataset.tab; render(); window.scrollTo(0, 0); }));

    const u = new URL(location.href);
    let t = u.searchParams.get('t');
    // 로그아웃한 코드는 홈 화면 아이콘 주소에 남아 있어도 자동 로그인하지 않음
    let out = null; try { out = localStorage.getItem('bamb_out'); } catch {}
    if (t && out && t.toUpperCase() === out) { t = null; u.searchParams.delete('t'); history.replaceState(null, '', u); }
    if (t) { token = t.toUpperCase(); store.set(token); }
    else token = store.get();
    if (token) {
      // 주소에 개인코드를 남겨 두면 아이폰 '홈 화면에 추가' 시 로그인 상태가 유지됨
      if (!t) { u.searchParams.set('t', token); history.replaceState(null, '', u); }
      await refresh(true);
    } else {
      renderLogin();
    }
  }

  async function refresh(first) {
    try {
      state = await api('app_state', { p_token: token });
      skew = new Date(state.now).getTime() - Date.now();
      // 화면 색상 변경은 감독(이영민) 폰에서만 — 다른 사람은 항상 팀 기본(2번)
      if (!canTheme() && localStorage.getItem('bamb_theme')) { localStorage.removeItem('bamb_theme'); location.reload(); return; }
      if (state.me.is_admin && tab === 'admin') adminMembers = await api('admin_members', { p_token: token });
      render();
      if (first) { syncPush(); reportClient(); }
    } catch (e) {
      if (e.code === 'INVALID_TOKEN') { logout(); renderLogin('개인코드가 바뀌었거나 맞지 않아요. 다시 로그인해 주세요.'); }
      else if (first) $('#view').innerHTML = `<div class="empty">연결에 실패했어요<br><small>${esc(e.message)}</small><br><br><button class="btn ghost" onclick="location.reload()">다시 시도</button></div>`;
      else toast('연결 실패: ' + e.message);
    }
  }

  function logout() {
    try { if (token) localStorage.setItem('bamb_out', token); } catch {}
    token = null; state = null; store.set(null);
    const u = new URL(location.href); u.searchParams.delete('t'); history.replaceState(null, '', u);
  }

  // ---------- 로그인 ----------
  function renderLogin(msg) {
    $('#tabs').classList.add('hidden');
    $('#who').textContent = '';
    renderBanner();
    const jc = new URL(location.href).searchParams.get('j') || '';
    $('#view').innerHTML = `
      <div class="login">
        <h1>${ic('ball')} ${esc($('#teamName').textContent)} 출석</h1>
        <p>처음 한 번만 본인 이름을 선택하면 돼요.</p>
        ${msg ? `<div class="notice warn">${esc(msg)}</div>` : ''}
        <div class="form">
          <label>팀 가입코드</label>
          <input id="jc" value="${esc(jc)}" placeholder="단톡방 공지의 코드" autocapitalize="characters" autocomplete="off">
          <div class="actions"><button class="btn" id="jcGo">이름 목록 보기</button></div>
        </div>
        <div id="names"></div>
        <div class="sep">또는 개인코드로 로그인 (다른 기기·재설치)</div>
        <div class="form">
          <input id="pc" maxlength="6" placeholder="개인코드 6자리" autocapitalize="characters" autocomplete="off">
          <div class="actions"><button class="btn ghost" id="pcGo">로그인</button></div>
        </div>
      </div>`;
    const loadNames = async () => {
      const code = $('#jc').value.trim();
      if (!code) return toast('가입코드를 입력하세요');
      try {
        const r = await api('join_list', { p_code: code });
        $('#teamName').textContent = r.team + (r.staff ? ' 운영진' : '');
        $('#names').innerHTML = `<p class="meta" style="margin-top:16px">본인 이름을 누르세요</p>
          <div class="namegrid">${r.members.map((m) => `<button data-id="${m.id}" data-n="${esc(m.name)}" ${m.taken ? 'disabled' : ''}>${m.back_no != null ? `<small>${m.back_no}</small>` : ''}${esc(m.name)}</button>`).join('')}</div>
          <p class="meta" style="margin-top:10px">이름이 없거나 줄이 그어져 있으면 운영진에게 문의하세요.</p>`;
        $$('#names button').forEach((b) => b.addEventListener('click', async () => {
          if (!confirm(`${b.dataset.n}님이 맞나요?`)) return;
          try {
            const c = await api('join_claim', { p_code: code, p_member: Number(b.dataset.id) });
            await login(c.token);
          } catch (e) { toast(e.message); }
        }));
      } catch (e) { toast(e.message); }
    };
    $('#jcGo').addEventListener('click', loadNames);
    $('#pcGo').addEventListener('click', async () => {
      const v = $('#pc').value.trim().toUpperCase();
      if (v.length !== 6) return toast('6자리를 입력하세요');
      await login(v);
    });
    if (jc) loadNames();
  }

  async function login(t) {
    token = t; store.set(t);
    try { localStorage.removeItem('bamb_out'); } catch {}
    const u = new URL(location.href); u.searchParams.set('t', t); u.searchParams.delete('j'); history.replaceState(null, '', u);
    await refresh(true);
    if (state) toast(`${state.me.name}님 환영해요!`);
  }

  // ---------- 설치 안내 (아이폰·안드로이드 모두) ----------
  function installGuide(withTitle) {
    const B = (t) => `<b style="display:inline">${t}</b>`;
    const ios = `<details class="guide" ${isIOS || (!isIOS && !isAndroid) ? 'open' : ''}><summary>${ic('phone')} 아이폰</summary>
      <ol><li>${B('Safari')}로 이 페이지 열기</li>
      <li>아래쪽 ${B('공유 버튼 □↑')} → ${B('홈 화면에 추가')}</li>
      <li>홈 화면의 ${B('뱀브출석')} 아이콘으로 열고 ${B('알림 켜기')}</li></ol>
      <div class="meta">iOS 16.4 이상 · 홈 화면 아이콘으로 열어야 알림이 와요</div></details>`;
    const and = `<details class="guide" ${isAndroid ? 'open' : ''}><summary>${ic('phone')} 안드로이드</summary>
      <ol><li>${B('Chrome')}으로 이 페이지 열기</li>
      <li>${deferredPrompt ? `아래 ${B('앱 설치')} 버튼` : `오른쪽 위 ${B('⋮')} → ${B('앱 설치')} (또는 홈 화면에 추가)`}</li>
      <li>바탕화면 ${B('뱀브출석')} 아이콘으로 열고 ${B('알림 켜기')}</li></ol>
      <div class="meta">알림이 안 오면: 설정 → 애플리케이션 → Chrome → 알림 허용, 배터리 절전 앱에서 Chrome 빼기</div>
      ${deferredPrompt ? '<div class="row"><button class="btn small" id="install">앱 설치</button></div>' : ''}</details>`;
    return `<div class="notice info">${withTitle ? `<b>${ic('phone')} 앱 설치 방법</b>` : ''}${isAndroid ? and + ios : ios + and}
      ${token ? `<div class="meta" style="margin-top:8px">다시 로그인하라고 나오면 개인코드 ${B(esc(token))} 입력</div>` : ''}</div>`;
  }

  function bindInstall() {
    $$('#install').forEach((b) => b.addEventListener('click', async () => {
      if (!deferredPrompt) return;
      deferredPrompt.prompt(); await deferredPrompt.userChoice; deferredPrompt = null; render();
    }));
  }

  // ---------- 설치·알림 배너 ----------
  function renderBanner() {
    let h = '';
    if (inApp) {
      h += `<div class="notice warn"><b>카카오톡 안에서 열렸어요</b>
        앱 설치와 알림은 ${isIOS ? 'Safari' : 'Chrome'}에서만 돼요.
        ${isIOS ? '오른쪽 아래 <b style="display:inline">⋯</b> → <b style="display:inline">다른 브라우저로 열기</b>(Safari)를 눌러 주세요.' : ''}
        <div class="row"><button class="btn small" id="openExt">${isIOS ? 'Safari' : 'Chrome'}로 열기</button></div></div>`;
    } else if (!standalone && (isIOS || isAndroid)) {
      h += token
        ? `<div class="notice slim"><b>${ic('phone')} 홈 화면에 설치하면 알림을 받을 수 있어요</b><button class="linkbtn" id="goInstall">설치 방법 보기 ›</button></div>`
        : installGuide(true);
    }
  if (token && !inApp) {
      if (isIOS && !standalone) {
        // 홈 화면 앱에서만 알림 가능 — 위 안내로 충분
      } else if (!pushOK) {
        h += `<div class="notice warn"><b>이 브라우저는 알림을 지원하지 않아요</b>${isIOS ? 'iOS 16.4 이상으로 업데이트해 주세요.' : 'Chrome 최신 버전을 사용해 주세요.'}</div>`;
      } else if (Notification.permission === 'default') {
        h += `<div class="notice"><b>${ic('bell')} 알림을 켜 주세요</b>투표를 안 했을 때만 마감 전에 알려드려요.
          <div class="row"><button class="btn small" id="pushOn">알림 켜기</button></div></div>`;
      } else if (Notification.permission === 'granted' && state && !state.me.push) {
        h += `<div class="notice warn"><b>${ic('bell')} 알림 연결이 끊겼어요</b>버튼을 눌러 다시 연결해 주세요.
          <div class="row"><button class="btn small" id="pushOn">다시 연결</button></div></div>`;
      } else if (Notification.permission === 'denied') {
        h += isIOS
          ? `<div class="notice warn"><b>알림이 차단돼 있어요</b>설정 → 알림 → 뱀브출석 → 알림 허용 후 앱을 다시 열어 주세요.</div>`
          : `<div class="notice warn"><b>알림이 차단돼 있어요 (Chrome에서 풀어야 해요)</b>
             <ol class="fix"><li><b>Chrome</b> 앱 열기 → 오른쪽 위 <b>⋮</b> → <b>설정</b></li>
             <li><b>사이트 설정</b> → <b>알림</b></li>
             <li>목록에서 <b>youngmin55-del.github.io</b> 찾아 누르고 → <b>허용</b></li>
             <li>뱀브출석 앱을 완전히 껐다 다시 열기</li></ol>
             <div class="meta">휴대폰 설정의 '앱 → 알림 허용'만으로는 안 풀려요. 위 Chrome 사이트 설정까지 바꿔야 합니다.</div></div>`;
      }
    }
    $('#banner').innerHTML = h;
    $('#openExt')?.addEventListener('click', () => {
      const url = location.href;
      if (isKakao) location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(url);
      else if (isAndroid) location.href = `intent://${url.replace(/^https?:\/\//, '')}#Intent;scheme=https;package=com.android.chrome;end`;
      else shareText(url);
    });
    bindInstall();
    $('#pushOn')?.addEventListener('click', enablePush);
  }

  // ---------- 푸시 ----------
  function b64ToU8(b64) {
    const pad = '='.repeat((4 - (b64.length % 4)) % 4);
    const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
    return Uint8Array.from(raw, (c) => c.charCodeAt(0));
  }
  async function subscribe() {
    // 서비스워커가 준비 안 되면 다시 등록 (무한 대기 방지)
    const withTimeout = (p, ms, msg) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(msg)), ms))]);
    let reg = await navigator.serviceWorker.getRegistration();
    if (!reg) reg = await navigator.serviceWorker.register('sw.js');
    reg = await withTimeout(navigator.serviceWorker.ready, 10000, '앱 준비가 늦어요. 앱을 닫았다 다시 열어 주세요');
    const key = b64ToU8(C.VAPID_PUBLIC_KEY);
    let sub = await reg.pushManager.getSubscription();
    if (sub && sub.options && sub.options.applicationServerKey) {
      const cur = new Uint8Array(sub.options.applicationServerKey);
      if (cur.length !== key.length || cur.some((v, i) => v !== key[i])) { await sub.unsubscribe(); sub = null; }
    }
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    const j = sub.toJSON();
    await api('save_push', { p_token: token, p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth });
    if (state) state.me.push = Math.max(1, state.me.push);
  }
  function pushHelp() {
    const msg = isIOS
      ? '아이폰 설정 → 알림 → 뱀브출석 → 알림 허용을 켠 뒤 앱을 다시 열어 주세요.'
      : '바탕화면 BAMB 아이콘을 길게 눌러 → 앱 정보 → 알림 → 허용을 켜 주세요.\n(또는 Chrome ⋮ → 설정 → 사이트 설정 → 알림 → youngmin55-del.github.io 허용)\n그다음 앱을 다시 열면 자동으로 연결돼요.';
    alert('알림 허용 창이 뜨지 않았어요.\n\n' + msg);
  }
  let pushBusy = false;
  async function enablePush() {
    if (pushBusy) return;
    pushBusy = true;
    $$('#pushOn, #meOn').forEach((b) => { b.disabled = true; b.textContent = '연결 중…'; });
    try {
      // 권한 창이 안 뜨는 폰(조용한 알림 설정 등)은 8초 뒤 안내
      const perm = await Promise.race([Notification.requestPermission(), new Promise((r) => setTimeout(() => r('timeout'), 8000))]);
      if (perm === 'timeout') { pushHelp(); return; }
      if (perm !== 'granted') { toast('알림이 허용되지 않았어요'); reportClient(); pushHelp(); return; }
      await subscribe();
      toast('알림이 켜졌어요 🔔');
      reportClient();
      testNotification();
    } catch (e) { toast('알림 설정 실패: ' + e.message); }
    finally { pushBusy = false; renderBanner(); if (tab === 'me') render(); }
  }
  // 앱을 열 때 기기 상태를 서버에 남김 → 관리 화면 '알림 점검'에 표시
  function reportClient() {
    const info = { os: isIOS ? '아이폰' : isAndroid ? '안드로이드' : 'PC', sa: !!standalone, inapp: !!inApp,
      perm: pushOK ? Notification.permission : '지원 안 함', v: 36 };
    api('report_client', { p_token: token, p_info: info }).catch(() => {});
  }
  async function syncPush() {
    if (!pushOK || Notification.permission !== 'granted' || (isIOS && !standalone)) return;
    try { await subscribe(); } catch {}
  }
  // 테스트 알림: 폰 안에서 띄우는 게 아니라 '서버에서 실제로' 보냄 → 진짜 알림 경로 점검
  async function testNotification() {
    try {
      await syncPush();
      const r = await api('request_test_push', { p_token: token });
      if (!r.ok) { toast('이 폰이 알림에 연결돼 있지 않아요. 알림 켜기를 먼저 눌러 주세요'); return; }
      toast('서버에서 알림을 보냈어요. 20초 안에 안 오면 폰 알림 설정을 확인해 주세요', 6000);
    } catch (e) {
      // 서버 점검 기능이 아직 준비 전이면 폰 안에서만 띄워 봄
      try { const reg = await navigator.serviceWorker.ready;
        await reg.showNotification('⚾ 알림 연결 완료', { body: '투표를 안 하면 마감 전에 이렇게 알려드려요.', icon: 'icons/icon-192.png', badge: 'icons/badge-72.png', tag: 'test' });
      } catch (e2) { toast('테스트 실패: ' + e2.message); }
    }
  }

  // ---------- 화면 ----------
  function render() {
    if (!state) return;
    $('#teamName').textContent = state.team;
    document.title = state.team + ' 출석';
    $('#who').textContent = `${state.me.name}${state.me.is_admin ? ' · 운영진' : ''}`;
    $('#tabs').classList.remove('hidden');
    $$('.admin-only').forEach((b) => b.classList.toggle('hidden', !state.me.is_admin));
    if (tab === 'admin' && !state.me.is_admin) tab = 'vote';
    $$('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
    renderBanner();
    ({ vote: renderVote, rec: renderRec, me: renderMe, admin: renderAdmin })[tab]();
  }

  // ----- 투표 -----
  // 일정 종류: 경기 / 연습 / 기타(직접 입력)
  const GTYPES = [['청백전', 'vs'], ['친선경기', 'ball'], ['연습', 'run']];
  function typeOf(g) {
    const t = (g.title || '').trim();
    if (!t || t === '정기 경기' || t === '경기') return { t: '경기', e: ic('ball'), c: 'tg' };
    if (t === '청백전') return { t, e: ic('vs'), c: 'tg' };
    if (t === '친선경기') return { t, e: ic('ball'), c: 'tg' };
    if (t === '연습') return { t: '연습', e: ic('run'), c: 'tp' };
    return { t, e: ic('tag'), c: 'to' };
  }

  // ----- 출석 통계 (최근 3개월) -----
  function myStats() {
    const list = state.stats || [];
    const mine = list.find((x) => x.id === state.me.id) || { attended: 0, total: 0 };
    const total = mine.total;
    const rate = total ? Math.round((mine.attended / total) * 100) : null;
    const rates = list.filter((x) => x.total > 0).map((x) => x.attended / x.total);
    const avg = rates.length ? Math.round((rates.reduce((a, b) => a + b, 0) / rates.length) * 100) : null;
    const rank = total ? 1 + list.filter((x) => x.attended > mine.attended).length : null;
    return { attended: mine.attended, total, rate, avg, rank, n: list.length, streak: state.me.streak || 0, best: state.me.best_streak || 0 };
  }
  function grade(rate) {
    if (rate == null) return { e: ic('sprout'), t: '기록 쌓는 중', c: 'g0', msg: '경기·연습에 참석하면 출석률이 쌓여요' };
    if (rate >= 90) return { e: ic('crown'), t: '개근왕', c: 'g4', msg: '팀의 기둥! 이대로만 가요' };
    if (rate >= 70) return { e: ic('flame'), t: '주전급', c: 'g3', msg: '꾸준함이 실력입니다' };
    if (rate >= 50) return { e: ic('ball'), t: '레귤러', c: 'g2', msg: '조금만 더 나오면 주전급!' };
    return { e: ic('sprout'), t: '분발 필요', c: 'g1', msg: '다음 일정, 그라운드에서 봬요!' };
  }
  function motiveStrip() {
    const st = myStats(), gr = grade(st.rate);
    return `<button class="motive ${gr.c}" id="goRec">
      <span class="me">${gr.e}</span>
      <span class="mt"><b>${gr.t}</b>${st.rate != null ? ` · 3개월 출석률 ${st.rate}%` : ''}${st.streak >= 2 ? ` · ${ic('flame')}${st.streak}연속` : ''}</span>
      <span class="mr">기록 ›</span></button>`;
  }

  // ---------- 월간 달력 (투표 탭 맨 위) ----------
  let calYM = null;   // 'YYYY-MM'
  const kstYMD = (ms) => new Date(ms + 9 * 3600e3).toISOString().slice(0, 10);
  function monthCal() {
    const today = kstYMD(now());
    if (!calYM) calYM = today.slice(0, 7);
    const [y, m] = calYM.split('-').map(Number);
    const first = new Date(Date.UTC(y, m - 1, 1)), days = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const evs = {};
    [...(state.history || []).map((g) => ({ ...g, past: true })), ...state.games].forEach((g) => { (evs[g.game_date] = evs[g.game_date] || []).push(g); });
    let cells = '';
    for (let i = 0; i < first.getUTCDay(); i++) cells += '<div class="cd blank"></div>';
    for (let d = 1; d <= days; d++) {
      const key = `${calYM}-${String(d).padStart(2, '0')}`, dow = (first.getUTCDay() + d - 1) % 7;
      const list = evs[key] || [];
      const chips = list.map((g) => {
        const t = typeOf(g), my = splitVotes(g).my;
        return `<span class="ev ${t.c}${g.past ? ' past' : ''}${my === 'yes' ? ' me' : ''}">${g.start_time ? g.start_time.slice(0, 5) : t.t}</span>`;
      }).join('');
      cells += `<div class="cd${key === today ? ' today' : ''}${list.length ? ' has' : ''}${dow === 0 ? ' sun' : dow === 6 ? ' sat' : ''}" ${list.length ? `data-day="${key}"` : ''}><b>${d}</b>${chips}</div>`;
    }
    const cnt = Object.keys(evs).filter((k) => k.startsWith(calYM)).reduce((a, k) => a + evs[k].length, 0);
    return `<section class="card mcal">
      <div class="mhead"><button class="mnav" data-mv="-1" aria-label="이전 달">‹</button>
        <b>${y}년 ${m}월</b><span class="meta">일정 ${cnt}개</span>
        <button class="mnav" data-mv="1" aria-label="다음 달">›</button></div>
      <div class="mgrid">${W.map((w, i) => `<div class="wd${i === 0 ? ' sun' : i === 6 ? ' sat' : ''}">${w}</div>`).join('')}${cells}</div>
      <div class="mleg"><span class="ev tg">경기</span><span class="ev tp">연습</span><span class="ev to">기타</span><span class="ev tg me">내가 참석</span><span class="ev tg past">지난 일정</span></div>
    </section>`;
  }
  function bindMonthCal() {
    $$('.mnav').forEach((b) => b.addEventListener('click', () => {
      const [y, m] = calYM.split('-').map(Number), d = new Date(Date.UTC(y, m - 1 + Number(b.dataset.mv), 1));
      calYM = d.toISOString().slice(0, 7); render();
    }));
    $$('.mcal [data-day]').forEach((c) => c.addEventListener('click', () => {
      const g = state.games.find((x) => x.game_date === c.dataset.day);
      if (g) { document.getElementById('g' + g.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      else { tab = 'rec'; render(); window.scrollTo(0, 0); toast('지난 일정은 기록 탭에서 볼 수 있어요'); }
    }));
    $('#goInstall')?.addEventListener('click', () => { tab = 'me'; render(); setTimeout(() => document.querySelector('.ig, details')?.scrollIntoView({ block: 'center' }), 50); });
  }

  function renderVote() {
    const games = state.games;
    if (!games.length) {
      $('#view').innerHTML = monthCal() + motiveStrip() + `<div class="empty">예정된 일정이 없어요<br><small>${state.me.is_admin ? '관리 탭에서 투표를 올려 주세요' : '운영진이 투표를 올리면 알려드릴게요'}</small></div>`;
    } else {
      $('#view').innerHTML = monthCal() + motiveStrip() + calPrompt() + games.map((g, i) => gameCard(g, i)).join('');
      loadWeather(games);
    }
    $('#goRec')?.addEventListener('click', () => { tab = 'rec'; render(); window.scrollTo(0, 0); });
    bindMonthCal();
    bindCal();
    $$('.choice').forEach((b) => b.addEventListener('click', () => vote(Number(b.dataset.g), b.dataset.s)));
    $$('.proxy button').forEach((b) => b.addEventListener('click', () => proxyVote(Number(b.dataset.g), Number(b.dataset.m), b.dataset.s || null)));
    $$('[data-nudge]').forEach((b) => b.addEventListener('click', () => nudge(Number(b.dataset.nudge), Number(b.dataset.n), b)));
    $$('[data-goedit]').forEach((b) => b.addEventListener('click', () => { editGameId = Number(b.dataset.goedit); tab = 'admin'; render(); window.scrollTo(0, 0); }));
  }

  // ---------- 구장 날씨 (Open-Meteo, 키 없이 무료 · 16일 예보) ----------
  // 부산·양산·거제 야구장 → 가까운 지점 좌표 (날씨 예보 격자 기준이라 동네 단위면 충분)
  const SPOTS = [
    // 부산 동부
    [/드림볼|일광|기장/, 35.268, 129.226], [/정관/, 35.322, 129.180], [/철마/, 35.270, 129.150],
    [/해운대|센텀|반여|APEC|수영만|송정/, 35.170, 129.160], [/수영|광안|민락|망미/, 35.155, 129.115],
    [/대연|용호|부경대|경성대|남구|이기대/, 35.130, 129.100], [/영도|해양대/, 35.085, 129.068],
    // 부산 중·북부
    [/사직|동래|연제|아시아드|온천/, 35.194, 129.061], [/금정|구서|부곡|부산대|청룡|노포|회동/, 35.243, 129.092],
    [/개금|가야|동의대|부산진|서면|초읍|어린이대공원/, 35.160, 129.040], [/구덕|대신|동아대|송도/, 35.110, 129.018],
    // 부산 서부 낙동강변
    [/화명|금곡|구포|북구|덕천|만덕/, 35.233, 128.995], [/삼락|사상|감전|엄궁/, 35.170, 128.975],
    [/맥도|공항로/, 35.163, 128.958], [/대저|강서체육|강서구청/, 35.205, 128.970],
    [/을숙도|하단|사하|다대|신평|장림|감천/, 35.095, 128.955], [/명지|신호|에코델타|녹산|가덕|강서/, 35.095, 128.905],
    // 양산
    [/웅상|덕계|서창|소주|평산/, 35.400, 129.170], [/물금|황산|증산|범어/, 35.310, 128.990],
    [/동면|사송|석산|가산|양산종합|양산시/, 35.330, 129.050], [/양산/, 35.335, 129.035],
    // 거제
    [/하청/, 34.962, 128.655], [/옥포|아주|대우조선|한화오션/, 34.890, 128.690], [/장승포|능포|두모/, 34.870, 128.725],
    [/고현|연초|상문|수양|거제종합|거제시/, 34.885, 128.622], [/사등|둔덕|거제면|동부|남부|일운|지세포/, 34.840, 128.600],
    [/거제/, 34.885, 128.622],
    // 근교
    [/김해/, 35.230, 128.880], [/창원|마산|진해/, 35.230, 128.680], [/울산/, 35.540, 129.310],
  ];
  const spotOf = (place) => { const p = place || ''; const f = SPOTS.find(([re]) => re.test(p)); return f ? [f[1], f[2]] : [35.180, 129.075]; };
  const WMO = (c) => [ic(c === 0 ? 'sun' : c <= 2 ? 'cloudsun' : c === 3 ? 'cloud' : c <= 48 ? 'fog' : c <= 67 ? 'rain' : c <= 77 ? 'snow' : c <= 82 ? 'rain' : c <= 86 ? 'snow' : 'storm'),
    c === 0 ? '맑음' : c <= 2 ? '구름 조금' : c === 3 ? '흐림' : c <= 48 ? '안개' : c <= 57 ? '이슬비' : c <= 67 ? '비' : c <= 77 ? '눈' : c <= 82 ? '소나기' : c <= 86 ? '눈' : '뇌우'];
  const wxCache = {};
  async function wxFor(lat, lon) {
    const k = lat + ',' + lon;
    if (wxCache[k] && Date.now() - wxCache[k].t < 30 * 60e3) return wxCache[k].p;
    const p = fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&hourly=temperature_2m,precipitation_probability,weather_code,wind_speed_10m&wind_speed_unit=ms&timezone=Asia%2FSeoul&forecast_days=16`)
      .then((r) => r.ok ? r.json() : null).catch(() => null);
    wxCache[k] = { t: Date.now(), p };
    return p;
  }
  async function loadWeather(games) {
    for (const g of games) {
      const el = document.querySelector(`[data-wx="${g.id}"]`);
      if (!el) continue;
      const startMs = new Date(`${g.game_date}T${g.start_time || '12:00'}:00+09:00`).getTime();
      const days = (startMs - now()) / 864e5;
      if (days < -0.2) continue;
      if (days > 15) { el.innerHTML = `<span class="wxmuted">${ic('cloudsun')} 날씨는 경기 2주 전부터 보여요</span>`; continue; }
      const [lat, lon] = spotOf(g.place);
      const d = await wxFor(lat, lon);
      if (!d || !d.hourly) continue;
      const key = `${g.game_date}T${(g.start_time || '12:00').slice(0, 2)}:00`;
      const i = d.hourly.time.indexOf(key);
      if (i < 0) continue;
      const [ic, tx] = WMO(d.hourly.weather_code[i]);
      const t = Math.round(d.hourly.temperature_2m[i]), pp = d.hourly.precipitation_probability[i], w = d.hourly.wind_speed_10m[i];
      el.innerHTML = `${ic} ${tx} · <b>${t}°C</b>${pp != null ? ` · 비 ${pp}%` : ''}${w != null && w >= 7 ? ` · 바람 ${Math.round(w)}m/s` : ''}<span class="wxmuted"> · ${g.start_time || '낮 12시'} 예보</span>`;
    }
  }

  function splitVotes(g) {
    const vmap = Object.fromEntries(g.votes.map((v) => [v.member_id, v.status]));
    const by = { yes: [], no: [], none: [] };
    state.members.forEach((m) => {
      const v = vmap[m.id];
      by[v === 'yes' || v === 'late' ? 'yes' : v === 'no' ? 'no' : 'none'].push(m);
    });
    const myRaw = vmap[state.me.id];
    const my = myRaw === 'yes' || myRaw === 'late' ? 'yes' : myRaw === 'no' ? 'no' : null;
    return { vmap, by, my };
  }
  const chip = (m) => `<span class="chip${m.id === state.me.id ? ' me' : ''}">${m.back_no != null ? `<i>${m.back_no}</i>` : ''}${esc(m.name)}</span>`;
  const group = (by, k, label) => by[k].length ? `<div class="group"><div class="h">${label} ${by[k].length}명</div><div class="chips">${by[k].map(chip).join('')}</div></div>` : '';

  function gameCard(g, i = 0) {
    const fade = `style="--a:${[1, .62, .4, .27, .18][Math.min(i, 4)]}"`;
    const { vmap, by, my } = splitVotes(g);
    const dl = new Date(g.deadline).getTime() - now();
    const closed = dl <= 0;
    const d = new Date(g.game_date + 'T00:00:00Z');
    const proxy = state.me.is_admin ? `
      <button class="linkbtn" data-goedit="${g.id}">${ic('edit')} 이 투표 수정</button>
      <details class="names"><summary>대리 입력 (카톡·전화로 답한 사람)</summary>
        <div class="proxy">${state.members.map((m) => {
          const v = vmap[m.id] === 'late' ? 'yes' : vmap[m.id];
          return `<div class="pr"><span>${m.back_no != null ? `<span class="bno">${m.back_no}</span>` : ''}${esc(m.name)}</span><div class="pb">
            <button data-g="${g.id}" data-m="${m.id}" data-s="yes" class="${v === 'yes' ? 'on' : ''}">참석</button>
            <button data-g="${g.id}" data-m="${m.id}" data-s="no" class="${v === 'no' ? 'on' : ''}">불참</button>
            <button data-g="${g.id}" data-m="${m.id}" data-s="">${ic('x')}</button></div></div>`;
        }).join('')}</div>
      </details>` : '';
    const head = `
      <span class="gtype ${typeOf(g).c}">${typeOf(g).e} ${esc(typeOf(g).t)}</span>
      <div class="gdate">${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 <span>(${W[d.getUTCDay()]})</span></div>
      ${g.start_time ? `<div class="gtime">${esc(g.start_time)}</div>` : ''}
      ${g.place ? `<div class="gplace">${ic('pin')} ${esc(g.place)}</div>` : ''}
      <div class="gwx" data-wx="${g.id}"></div>
      ${g.note ? `<div class="gnote">${ic('mega')} ${esc(g.note).replace(/\n/g, '<br>')}</div>` : ''}`;
    if (closed) {
      // 투표 마감 → 결과 화면
      const ok = by.yes.length >= (g.min_players || 9);
      return `<section class="card game result" id="g${g.id}" ${fade}>
        <div class="rbadge">${ic('list')} 투표 결과 · 마감됨</div>
        ${head}
        <div class="rnum"><div><b>${by.yes.length}</b><span>참석</span></div><div><b>${by.no.length}</b><span>불참</span></div><div><b>${by.none.length}</b><span>미응답</span></div></div>
        <div class="rmsg ${ok ? 'ok' : 'warn'}">${ok ? `${ic('check')} ${typeOf(g).t} 확정! ${by.yes.length}명이 함께합니다` : `${ic('alert')} 최소 인원(${g.min_players || 9}명)까지 ${(g.min_players || 9) - by.yes.length}명 부족`}</div>
        <div class="mine">${my === 'yes' ? `${ic('spark')} 나는 <b>참석</b> · 그라운드에서 봬요!` : my === 'no' ? '나는 <b>불참</b> · 변경하면 운영진에게 알림이 가요' : '나는 <b>미응답</b>'}</div>
        ${group(by, 'yes', `${ic('check')} 참석 명단`)}
        <details class="names"><summary>불참 ${by.no.length} · 미응답 ${by.none.length} <u>명단</u></summary>
          ${group(by, 'no', '불참')}${group(by, 'none', '미응답')}
        </details>
        <div class="choices two small">
          <button class="choice yes ${my === 'yes' ? 'on' : ''}" data-g="${g.id}" data-s="yes">참석</button>
          <button class="choice no ${my === 'no' ? 'on' : ''}" data-g="${g.id}" data-s="no">불참</button>
        </div>
        ${proxy}
      </section>`;
    }
    return `<section class="card game" id="g${g.id}" ${fade}>
      ${head}
      <div class="dl ${dl < 864e5 ? 'urgent' : ''}">투표 마감 ${fmtDT(g.deadline)} · ${leftStr(dl)}</div>
      <div class="choices two">
        <button class="choice yes ${my === 'yes' ? 'on' : ''}" data-g="${g.id}" data-s="yes">참석</button>
        <button class="choice no ${my === 'no' ? 'on' : ''}" data-g="${g.id}" data-s="no">불참</button>
      </div>
      <div class="mine">${my ? `내 응답: <b>${my === 'yes' ? '참석' : '불참'}</b> · 다시 누르면 변경` : '아직 투표 안 했어요'}</div>
      <details class="names"><summary>참석 ${by.yes.length} · 불참 ${by.no.length} · 미응답 ${by.none.length} <u>명단</u></summary>
        ${group(by, 'yes', '참석')}${group(by, 'no', '불참')}${group(by, 'none', '미응답')}
      </details>
      ${state.me.is_admin && by.none.length ? `<button class="nudge" data-nudge="${g.id}" data-n="${by.none.length}">${ic('mega')} 미응답 ${by.none.length}명에게 투표 독려 알림</button>` : ''}
      ${proxy}
    </section>`;
  }

  async function vote(gid, s) {
    const g = state.games.find((x) => x.id === gid);
    if (!g) return;
    const prev = g.votes.find((v) => v.member_id === state.me.id);
    if (prev && (prev.status === s || (s === 'yes' && prev.status === 'late'))) return;
    if (prev) prev.status = s; else g.votes.push({ member_id: state.me.id, status: s });
    renderVote();
    try { await api('cast_vote', { p_token: token, p_game: gid, p_status: s }); toast(s === 'yes' ? ((state.me.streak || 0) >= 1 ? `🔥 ${state.me.streak + 1}연속 참석 도전!` : '🙌 참석! 경기장에서 봬요') : '불참으로 응답했어요'); }
    catch (e) { toast(e.message); }
    refresh();
  }
  // 투표 독려: 이 일정에 아직 답 안 한 사람에게만 알림 (메시지는 서버에서 재밌는 문구 중 랜덤)
  async function nudge(gid, n, btn) {
    if (!confirm(`아직 투표 안 한 ${n}명에게 투표 독려 알림을 보낼까요?`)) return;
    btn.disabled = true;
    try {
      const r = await api('admin_nudge', { p_token: token, p_game: gid });
      if (!r.ok) toast(r.reason === 'RECENT' ? '방금 보냈어요. 10분 뒤에 다시 보낼 수 있어요' : r.reason === 'CLOSED' ? '마감된 투표예요' : '보내지 못했어요');
      else toast(`${r.sent}명에게 보냈어요${r.no_device ? ` · ${r.no_device}명은 알림 미설정이라 카톡으로 알려주세요` : ''}`, 3500);
    } catch (e) { toast(e.message); }
    btn.disabled = false;
  }

  async function proxyVote(gid, mid, s) {
    try { await api('admin_set_vote', { p_token: token, p_game: gid, p_member: mid, p_status: s }); toast('대리 응답 저장'); await refresh(); }
    catch (e) { toast(e.message); }
  }

  // ----- 기록: 내 출석률 · 출석왕 · 지난 경기 결과 -----
  function renderRec() {
    const st = myStats(), gr = grade(st.rate);
    const all = (state.stats || []).filter((x) => x.total > 0);
    const cut = all.filter((x) => x.attended > 0).slice(0, 5);
    const minTop = cut.length ? cut[cut.length - 1].attended : 0;
    const top = all.filter((x) => x.attended > 0 && x.attended >= minTop).slice(0, 8);  // 공동 순위 포함
    const medal = [1, 2, 3, 4, 5].map((n) => `<span class="rk rk${n}">${n}</span>`);
    const nextGoal = st.rate == null ? null : st.rate >= 90 ? null : st.rate >= 70 ? 90 : st.rate >= 50 ? 70 : 50;
    const need = nextGoal != null && st.total ? Math.max(1, Math.ceil(((nextGoal / 100) * (st.total + 4) - st.attended))) : null;
    const hist = (state.history || []).map((g) => {
      const { by, my } = splitVotes(g);
      const d = new Date(g.game_date + 'T00:00:00Z');
      return `<details class="hist"><summary>
          <span class="hd">${d.getUTCMonth() + 1}/${d.getUTCDate()}(${W[d.getUTCDay()]})</span><span class="ht">${typeOf(g).e}</span>
          <span class="hp">${esc(g.place || '')}</span>
          <span class="hn">${ic('check')}${by.yes.length}</span>
          <span class="hm ${my || 'none'}">${my === 'yes' ? '참석' : my === 'no' ? '불참' : '미응답'}</span></summary>
        ${group(by, 'yes', '참석')}${group(by, 'no', '불참')}${group(by, 'none', '미응답')}
      </details>`;
    }).join('');
    $('#view').innerHTML = `
      <section class="card mystat ${gr.c}">
        <div class="mh">최근 3개월 내 출석</div>
        <div class="mbig">${gr.e} <b>${st.rate != null ? st.rate + '%' : '-'}</b></div>
        <div class="mgrade">${gr.t}</div>
        <div class="bar big"><i style="width:${st.rate || 0}%"></i>${st.avg != null ? `<em style="left:${st.avg}%" title="팀 평균"></em>` : ''}</div>
        <div class="mrow">
          <div><b>${st.attended}/${st.total}</b><span>참석 일정</span></div>
          <div><b>${st.avg != null ? st.avg + '%' : '-'}</b><span>팀 평균</span></div>
          <div><b>${st.rank ? st.rank + '위' : '-'}</b><span>${st.n}명 중</span></div>
          <div><b>${ic('flame')}${st.streak}</b><span>연속 참석</span></div>
        </div>
        <div class="mmsg">${gr.msg}${need ? ` · 앞으로 ${need}번 더 나오면 ${grade(nextGoal).e} ${grade(nextGoal).t}!` : ''}${st.best > st.streak ? ` · 최고 기록 ${st.best}연속` : ''}</div>
        ${st.rate != null && st.avg != null ? `<div class="cmp ${st.rate >= st.avg ? 'up' : 'down'}">${st.rate >= st.avg ? `팀 평균보다 ${st.rate - st.avg}%p 높아요 👍` : `팀 평균보다 ${st.avg - st.rate}%p 낮아요 — 다음 경기 참석으로 따라잡기!`}</div>` : ''}
      </section>

      <section class="card"><h2>${ic('trophy')} 3개월 출석왕</h2>
        ${top.length ? `<ol class="kings">${top.map((x) => { const rk = 1 + all.filter((y) => y.attended > x.attended).length; return `<li class="${x.id === state.me.id ? 'meRow' : ''}"><span class="k">${rk <= 3 ? medal[rk - 1] : rk}</span>
          <span class="kn">${x.back_no != null ? `<span class="bno">${x.back_no}</span>` : ''}${esc(x.name)}</span>
          <span class="kr">${x.attended}/${x.total} · ${Math.round((x.attended / x.total) * 100)}%</span></li>`; }).join('')}</ol>`
          : '<div class="meta" style="margin-top:8px">일정이 끝나면 출석왕이 공개돼요</div>'}
        <div class="badges">
          <span>${ic('crown')} 개근왕 90%↑</span><span>${ic('flame')} 주전급 70%↑</span><span>${ic('ball')} 레귤러 50%↑</span><span>${ic('sprout')} 분발 필요</span>
        </div>
      </section>

      <section class="card"><h2>${ic('list')} 지난 일정 결과</h2>
        ${hist || '<div class="meta" style="margin-top:8px">최근 3개월 동안 끝난 일정이 없어요</div>'}
      </section>`;
  }

  // ----- 캘린더 자동 연동 (한 번 구독하면 새 경기가 자동으로 들어감) -----
  function calButtons() {
    const ios = `<a class="btn ${isIOS || !isAndroid ? '' : 'ghost'} cal" data-cal="ios" href="${calWebcal}">${ic('cal')} 아이폰 캘린더</a>`;
    const g = `<a class="btn ${isAndroid ? '' : 'ghost'} cal" data-cal="google" href="${calGoogle}" target="_blank" rel="noopener">${ic('cal')} 구글 캘린더</a>`;
    return `<div class="calbtns">${isAndroid ? g + ios : ios + g}
      <button class="btn ghost cal" data-naver>${ic('cal')} 네이버 캘린더</button>
      <button class="btn ghost cal" data-copy="${calHttps}">${ic('link')} 주소 복사 (기타 캘린더)</button></div>
      <div class="naverbox hidden">
        <b>네이버 캘린더 연결 (처음 한 번, PC에서)</b>
        <ol><li>아래 <b>주소 복사</b>를 누르세요</li>
          <li>PC에서 <b>calendar.naver.com</b> 접속</li>
          <li>왼쪽 <b>내 캘린더</b> 옆 <b>＋</b> → <b>URL로 구독하기</b></li>
          <li>캘린더명에 <b>뱀브야구단</b>, <b>URL 추가</b> 칸에 붙여넣고 <b>저장</b></li></ol>
        <div class="meta">PC에서 한 번 연결하면 폰 네이버 캘린더 앱에도 자동으로 보여요. 구독 추가는 PC 웹에서만 돼요.</div>
        <div class="row"><button class="btn small" data-copy="${calHttps}">주소 복사</button>
          <a class="btn small ghost" href="https://calendar.naver.com" target="_blank" rel="noopener">네이버 캘린더 열기</a></div>
      </div>
      <div class="meta" style="margin-top:8px">한 번만 연결하면 운영진이 경기·연습 일정을 올릴 때마다 내 캘린더에 자동으로 들어가요.
      삼성 캘린더는 '구글 캘린더'로 연결하면 함께 보여요. (반영까지 몇 시간 걸릴 수 있어요)</div>`;
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('.themes [data-theme]'); if (!b) return;
    try { localStorage.setItem('bamb_theme', b.dataset.theme); } catch (_) {}
    location.reload();
  });
  if ((localStorage.getItem('bamb_theme') || '2') === '1') { const l = document.getElementById('brandLogo'); if (l) l.src = 'icons/classic/icon-192.png'; }
  const canTheme = () => !!(state && state.me && state.me.name === '이영민');
  function bindCal() {
    $$('[data-cal]').forEach((a) => a.addEventListener('click', () => { calState.set('done'); setTimeout(() => render(), 800); }));
    $$('.calbtns [data-copy], .naverbox [data-copy]').forEach((b) => b.addEventListener('click', () => { copyText(b.dataset.copy, b); calState.set('done'); }));
    $$('[data-naver]').forEach((b) => b.addEventListener('click', () => { b.closest('.calbtns').nextElementSibling.classList.toggle('hidden'); }));
    $('#calLater')?.addEventListener('click', () => { calState.set('later'); render(); });
  }
  function calPrompt() {
    if (calState.get()) return '';
    return `<section class="card calp"><b>${ic('cal')} 경기·연습 일정, 내 캘린더에 자동으로 넣을까요?</b>
      <div class="meta">처음 한 번만 연결하면 끝이에요.</div>${calButtons()}
      <button class="linkbtn" id="calLater">다음에 할게요 (내 정보 탭에서 언제든 가능)</button></section>`;
  }

  // ----- 내 정보 -----
  function renderMe() {
    const perm = pushOK ? Notification.permission : 'unsupported';
    const pushTxt = !pushOK ? (isIOS && !standalone ? '홈 화면 앱에서 켤 수 있어요' : '이 브라우저는 미지원')
      : perm === 'granted' ? (state.me.push ? '켜짐' : '연결 중…') : perm === 'denied' ? '차단됨' : '꺼짐';
    $('#view').innerHTML = `
      <section class="card"><h2>${esc(state.me.name)}님</h2>
        <div class="meta">다른 폰이나 재설치 후에는 아래 개인코드로 로그인하세요.</div>
        <div class="code" style="margin-top:12px">${esc(state.me.token)}</div>
      </section>
      <section class="card"><h2>${ic('cal')} 캘린더 자동 연동 ${calState.get() === 'done' ? '<span class="tag ok">연결함</span>' : ''}</h2>${calButtons()}</section>
      ${canTheme() ? `<section class="card"><h2>${ic('palette')} 화면 색상</h2>
        <div class="themes">${[['1', '클래식', '#111111', '#E8B41C'], ['2', '2027 우주', '#13203a', '#85ced1'], ['3', '2027 서프', '#fffdf8', '#3d7895']].map(([k, n, bg, ac]) =>
          `<button class="th ${(localStorage.getItem('bamb_theme') || '2') === k ? 'on' : ''}" data-theme="${k}"><i style="background:${bg};border-color:${ac}"><b style="background:${ac}"></b></i>${k}. ${n}</button>`).join('')}</div>
        <div class="meta" style="margin-top:8px">감독님 폰에서만 보이는 메뉴예요. 다른 팀원은 항상 2번으로 보여요.</div></section>` : ''}
      <section class="card"><h2>${ic('phone')} 앱 설치 방법</h2>${installGuide(false)}</section>
      <section class="card"><h2>${ic('bell')} 앱 알림</h2>
        <div class="meta">상태: ${pushTxt}</div>
        <div class="form"><div class="actions">
          ${pushOK && perm !== 'granted' && perm !== 'denied' ? '<button class="btn" id="meOn">알림 켜기</button>' : ''}
          ${pushOK && perm === 'granted' ? '<button class="btn ghost" id="meTest">테스트 알림</button><button class="btn ghost" id="meResync">다시 연결</button>' : ''}
        </div></div>
        <div class="meta" style="margin-top:10px">새 투표가 올라오면 알려드리고, 투표를 안 했으면 마감 전에 두 번 더 알려드려요. 밤에는 보내지 않아요.</div>
      </section>
      <section class="card"><button class="btn danger" id="meOut">로그아웃</button></section>`;
    $('#meOn')?.addEventListener('click', enablePush);
    bindInstall();
    bindCal();
    $('#meTest')?.addEventListener('click', testNotification);
    $('#meResync')?.addEventListener('click', async () => { try { await subscribe(); toast('다시 연결했어요'); render(); } catch (e) { toast(e.message); } });
    $('#meOut').addEventListener('click', () => { if (confirm('로그아웃할까요? 개인코드를 꼭 기억해 두세요.')) { logout(); renderLogin(); } });
  }

  // ----- 관리 -----
  function nextSat() {
    const k = new Date(now() + 9 * 3600e3);
    const add = (6 - k.getUTCDay() + 7) % 7 || 7;
    k.setUTCDate(k.getUTCDate() + add);
    return k.toISOString().slice(0, 10);
  }
  let editGameId = null;
  function localDT(iso) {  // 한국시간 datetime-local 값
    return new Date(new Date(iso).getTime() + 9 * 3600e3).toISOString().slice(0, 16);
  }
  function deadlineFor(dateStr) {
    const d = new Date(dateStr + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - 1);
    return d.toISOString().slice(0, 10) + 'T21:00';
  }

  // ----- 연간 출석 · 총회 시상 -----
  let yearSel = null;
  async function loadYear(y) {
    const k = new Date(now() + 9 * 3600e3);
    const def = k.getUTCMonth() === 0 ? k.getUTCFullYear() - 1 : k.getUTCFullYear();  // 1월엔 지난해(총회 기준)
    yearSel = y || yearSel || def;
    let r;
    try { r = await api('admin_year_stats', { p_token: token, p_year: yearSel }); } catch (e) { $('#yrBody').innerHTML = `<div class="meta">${esc(e.message)}</div>`; return; }
    if (!$('#yrSel')) return;
    const years = [...new Set([def, k.getUTCFullYear(), ...r.years])].sort((a, b) => b - a);
    $('#yrSel').innerHTML = years.map((v) => `<option value="${v}" ${v === yearSel ? 'selected' : ''}>${v}년</option>`).join('');
    $('#yrSel').onchange = () => loadYear(Number($('#yrSel').value));
    $('#yrInfo').textContent = `끝난 경기·연습 ${r.games}회 기준 (1~12월 누적)`;
    const N = r.games;
    const rows = r.rows.map((x) => ({ ...x, none: Math.max(0, N - x.responded), rate: N ? Math.round((x.attended / N) * 100) : 0 }));
    rows.forEach((x) => { x.rank = 1 + rows.filter((o) => o.attended > x.attended || (o.attended === x.attended && o.responded > x.responded)).length; });
    const award = rows.filter((x) => x.rank <= 3 && x.attended > 0);
    const medal = { 1: '🥇', 2: '🥈', 3: '🥉' };
    const tie = (x) => rows.filter((o) => o.rank === x.rank).length > 1 ? ' (공동)' : '';
    const nm = (x) => `${x.back_no != null ? `<span class="bno">${x.back_no}</span>` : ''}${esc(x.name)}`;
    if (!N) { $('#yrBody').innerHTML = `<div class="meta" style="margin-top:10px">${yearSel}년에 끝난 일정이 아직 없어요. 일정이 끝날 때마다 자동으로 누적돼요.</div>`; return; }
    $('#yrBody').innerHTML = `
      <div class="podium">${award.map((x) => `<div class="pd r${x.rank}"><div class="pm"><span class="rk rk${x.rank}">${x.rank}</span></div><div class="pn">${nm(x)}</div>
        <div class="ps">${x.rank}위${tie(x)} · ${x.attended}/${N}회 · ${x.rate}%</div></div>`).join('') || '<div class="meta">아직 수상 후보가 없어요</div>'}</div>
      <div class="meta" style="margin:8px 0 4px">순위 기준: ① 참석 횟수 ② 같으면 투표 응답 수 · 그래도 같으면 공동 수상</div>
      <div class="actions" style="display:flex;gap:8px;margin:10px 0"><button class="btn small" id="yrShare">시상 명단 공유</button><button class="btn small ghost" id="yrCsv">전체 엑셀(CSV) 저장</button></div>
      <div class="ytable"><div class="yh"><span>순위</span><span>이름</span><span>참석</span><span>불참</span><span>미응답</span><span>출석률</span></div>
      ${rows.map((x) => `<div class="yr2 ${x.rank <= 3 && x.attended > 0 ? 'win' : ''}"><span>${x.rank <= 3 && x.attended > 0 ? `<span class="rk rk${x.rank}">${x.rank}</span>` : x.rank}</span><span>${nm(x)}</span>
        <span>${x.attended}</span><span>${x.absent}</span><span>${x.none}</span><span>${x.rate}%</span></div>`).join('')}</div>`;
    $('#yrShare').onclick = () => shareText(
`🏅 ${state.team} ${yearSel}년 출석 시상
(${yearSel}년 경기·연습 ${N}회 기준)

${award.map((x) => `${medal[x.rank]} ${x.rank}위${tie(x)} ${x.back_no != null ? x.back_no + '번 ' : ''}${x.name} — ${x.attended}회 참석 (${x.rate}%)`).join('\n')}

한 해 동안 그라운드를 지켜주셔서 감사합니다! ⚾`, `${yearSel} 출석 시상`);
    $('#yrCsv').onclick = () => {
      const head = '순위,배번,이름,직책,참석,불참,미응답,출석률(%)';
      const body = rows.map((x) => [x.rank, x.back_no ?? '', x.name, x.role || '', x.attended, x.absent, x.none, x.rate].join(',')).join('\n');
      const blob = new Blob(['﻿' + head + '\n' + body], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${state.team}_${yearSel}_출석.csv`; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    };
  }

  async function renderAdmin() {
    if (!adminMembers) {
      $('#view').innerHTML = '<div class="loading">불러오는 중…</div>';
      try { adminMembers = await api('admin_members', { p_token: token }); } catch (e) { toast(e.message); return; }
    }
    const s = state.settings;
    const ms = adminMembers.filter((m) => m.active);
    const noPush = ms.filter((m) => !m.push);
    const H = { ok: ['정상', 'ok'], wait: ['확인 전', ''], fail: ['알림 실패', 'x'], deny: ['알림 차단', 'x'], off: ['알림 미설정', 'x'], none: ['미가입', ''] };
    const health = (m) => {
      const c = m.client || {};
      if (!m.claimed && !m.last_seen && !m.push) return 'none';
      if (c.perm === 'denied') return 'deny';
      if (!m.push) return 'off';
      if (m.push_fail && !m.push_ok) return 'fail';
      if (!m.push_ok) return 'wait';
      return 'ok';
    };
    const ago = (t) => { if (!t) return ''; const d = Math.floor((Date.now() - new Date(t)) / 864e5); return d <= 0 ? '오늘' : d + '일 전'; };
    const detail = (m) => {
      const c = m.client || {}, x = [];
      if (c.os) x.push(c.os + (c.os !== 'PC' ? (c.sa ? '·홈화면 앱' : c.inapp ? '·카톡 안' : '·브라우저') : ''));
      if (c.perm) x.push({ granted: '권한 허용', denied: '권한 차단', default: '권한 안 물음' }[c.perm] || c.perm);
      if (m.push) x.push(`기기 ${m.push}대${m.push_fail ? ` (실패 ${m.push_fail}${m.fail_code ? ' · ' + m.fail_code : ''})` : ''}`);
      if (m.last_ok) x.push('알림 성공 ' + ago(m.last_ok));
      if (m.last_seen) x.push('접속 ' + ago(m.last_seen));
      return x.join(' · ');
    };
    const groups = {}; ms.forEach((m) => (groups[health(m)] = groups[health(m)] || []).push(m));
    const sat = nextSat();
    const eg = editGameId ? state.games.find((g) => g.id === editGameId) : null;
    if (!eg) editGameId = null;
    $('#view').innerHTML = `
      <section class="card form ${eg ? 'editing' : ''}" id="gForm"><h2>${eg ? `${ic('edit')} 투표 수정 · ${esc(gameLabel(eg))}` : `${ic('plus')} 참석 투표 올리기`}</h2>
        <label>종류</label>
        <div class="seg seg4" id="gType">${GTYPES.map(([t, e]) => `<button type="button" data-t="${t}" class="${(eg ? typeOf(eg).t : '친선경기') === t ? 'on' : ''}">${ic(e)} ${t}</button>`).join('')}
          <input id="gTypeEtc" placeholder="기타 직접입력" value="${eg && !GTYPES.some(([t]) => t === typeOf(eg).t) ? esc(typeOf(eg).t) : ''}"></div>
        <div class="two"><div><label>날짜</label><input type="date" id="gDate" value="${eg ? eg.game_date : sat}"></div>
          <div><label>시간</label><input type="time" id="gTime" value="${eg ? (eg.start_time || '') : '08:00'}"></div></div>
        <label>장소</label><input id="gPlace" placeholder="예: 기장 드림볼파크" value="${eg ? esc(eg.place || '') : ''}">
        <label>투표 마감</label><input type="datetime-local" id="gDl" value="${eg ? localDT(eg.deadline) : deadlineFor(sat)}">
        <label>공지 <span class="meta">(선택)</span></label><textarea id="gNote" rows="3" placeholder="예: 8시 30분까지 집합, 검정 유니폼">${eg ? esc(eg.note || '') : ''}</textarea>
        <div class="actions"><button class="btn" id="gSave">${eg ? '수정 저장' : '투표 올리기'}</button>${eg ? '<button class="btn ghost" id="gCancel">취소</button>' : ''}</div>
        <div class="meta" style="margin-top:8px">${eg ? '날짜·시간·장소·마감·공지를 바꾸면 팀원 전체에게 변경 알림이 가요. 투표 기록은 그대로 유지돼요.' : '올리면 팀원 전체에게 앱 알림이 가고, 미투표자에게는 마감 24시간·3시간 전에 알림이 다시 가요.'}</div>
      </section>

      <section class="card"><h2>${ic('cal')} 예정 일정</h2>
        ${state.games.length ? state.games.map((g) => `<div class="mlist"><div class="m"><div class="l"><b>${typeOf(g).e} ${esc(gameLabel(g))} ${esc(typeOf(g).t)}</b>
          <small>${g.place ? esc(g.place) + ' · ' : ''}${g.note ? '공지 있음 · ' : ''}마감 ${fmtDT(g.deadline)} · 응답 ${g.votes.length}/${state.members.length}</small></div>
          <div class="r"><button class="btn small ghost" data-edit="${g.id}">수정</button><button class="btn small danger" data-del="${g.id}">삭제</button></div></div></div>`).join('') : '<div class="meta">없음</div>'}
      </section>

      <section class="card" id="yearSec"><h2>${ic('medal')} 연간 출석 · 총회 시상</h2>
        <div class="yr"><select id="yrSel" class="btn small ghost"></select><span class="meta" id="yrInfo"></span></div>
        <div id="yrBody"><div class="meta" style="margin-top:10px">불러오는 중…</div></div>
      </section>

      <section class="card"><h2>${ic('mega')} 단톡방 링크</h2>
        <div class="meta" style="margin-top:6px">링크를 열면 이름 목록이 나오고, 본인 이름만 누르면 가입돼요.</div>
        <div class="linkbox"><b>${ic('users')} 팀원방</b>
          <div class="cp"><span>가입코드 <b class="cd">${esc(s.join_code)}</b></span><button class="btn small ghost" data-copy="${esc(s.join_code)}">코드 복사</button></div>
          <div class="cp"><small>${esc(appUrl)}?j=${esc(s.join_code)}</small><button class="btn small ghost" data-copy="${esc(appUrl)}?j=${esc(s.join_code)}">링크 복사</button></div>
          <button class="btn small" id="shareJoin">팀원방 안내문 공유</button></div>
        <div class="linkbox"><b>${ic('sliders')} 운영진방</b>
          <div class="cp"><span>가입코드 <b class="cd">${esc(s.staff_code)}</b></span><button class="btn small ghost" data-copy="${esc(s.staff_code)}">코드 복사</button></div>
          <div class="cp"><small>${esc(appUrl)}?j=${esc(s.staff_code)}</small><button class="btn small ghost" data-copy="${esc(appUrl)}?j=${esc(s.staff_code)}">링크 복사</button></div>
          <div class="meta">운영진으로 지정된 사람 이름만 나와요</div>
          <button class="btn small ghost" id="shareStaff">운영진방 안내문 공유</button></div>
      </section>

      <section class="card"><h2>${ic('bell')} 알림 점검</h2>
        <div class="hgrid">${['ok', 'wait', 'fail', 'deny', 'off', 'none'].map((k) => `<div class="hbox ${H[k][1]}"><b>${(groups[k] || []).length}</b><span>${H[k][0]}</span></div>`).join('')}</div>
        ${['fail', 'deny', 'off', 'none'].filter((k) => (groups[k] || []).length).map((k) => `<div class="hrow"><b>${H[k][0]}</b> ${groups[k].map((m) => esc(m.name)).join(', ')}
          <div class="meta">${{ fail: '서버는 보냈는데 폰이 받지 않았어요 → 그 폰에서 앱을 열고 내 정보 → 다시 연결 → 테스트 알림',
            deny: '폰에서 알림을 막아 둔 상태 → 아이폰: 설정→알림→뱀브출석 허용 / 안드로이드: Chrome→설정→사이트 설정→알림→허용',
            off: '앱은 들어왔지만 알림 켜기를 안 했어요 → 앱 첫 화면 노란 알림 켜기',
            none: '아직 앱에 들어온 적이 없어요 → 설치 링크 다시 보내기' }[k]}</div></div>`).join('')}
        <div class="meta" style="margin-top:8px">'확인 전'은 기기는 연결됐지만 아직 이번 점검 이후 알림이 한 번도 안 간 사람이에요. 다음 투표 알림이 가면 정상/실패로 바뀌어요. 각자 앱을 열 때 상태가 갱신돼요. '알림 성공'은 서버에서 보낸 알림이 그 폰까지 전달된 마지막 날짜예요.</div>
      </section>

      <section class="card form"><h2>${ic('users')} 회원 (${ms.length}명 · 알림 켬 ${ms.length - noPush.length}명)</h2>
        ${noPush.length ? `<div class="notice warn" style="margin-top:10px"><b>알림 안 켠 회원 ${noPush.length}명</b>${noPush.map((m) => esc(m.name)).join(', ')}
          <div class="row"><button class="btn small" id="copyNoPush">독려 메시지 복사</button></div></div>` : ''}
        <label>회원 추가 (줄바꿈으로 여러 명)</label>
        <textarea id="newNames" placeholder="홍길동&#10;김철수"></textarea>
        <div class="actions"><button class="btn" id="addNames">추가</button></div>
        <div class="mlist" style="margin-top:12px">${adminMembers.map((m) => `
          <div class="m"><div class="l"><b>${m.back_no != null ? `<span class="bno">${m.back_no}</span>` : ''}${esc(m.name)}</b>${m.role ? `<span class="tag">${esc(m.role)}</span>` : ''}${m.is_admin ? '<span class="tag">운영진</span>' : ''}${!m.active ? '<span class="tag x">탈퇴</span>' : ''}
            ${m.active ? `<span class="tag ${H[health(m)][1]}">${H[health(m)][0]}</span>` : ''}
            ${m.active && detail(m) ? `<small class="hd">${esc(detail(m))}</small>` : ''}
            <small>${m.phone ? esc(m.phone.replace(/(\d{3})(\d{3,4})(\d{4})/, '$1-$2-$3')) + ' · ' : ''}코드 ${esc(m.token)}</small></div>
            <div class="r"><select class="btn small ghost" data-mid="${m.id}">
              <option value="">관리 ▾</option>
              <option value="link">개인 링크 보내기</option>
              <option value="rename">이름 변경</option>
              <option value="admin">${m.is_admin ? '운영진 해제' : '운영진 지정'}</option>
              <option value="active">${m.active ? '탈퇴 처리' : '복귀'}</option>
              <option value="reset">기기 초기화(새 코드)</option>
            </select></div></div>`).join('')}</div>
      </section>

      <section class="card form"><h2>${ic('gear')} 설정</h2>
        <label>팀 이름</label><input id="sTeam" value="${esc(s.team_name)}">
        <label>팀 가입코드</label><input id="sJoin" value="${esc(s.join_code)}" autocapitalize="characters">
        <label>미투표자 알림 시점 (마감 몇 시간 전, 쉼표로)</label><input id="sHours" value="${esc(s.remind_hours.join(','))}">
        <div class="two"><div><label>방해금지 시작(시)</label><input type="number" id="sQs" min="0" max="23" value="${s.quiet_start}"></div>
          <div><label>방해금지 끝(시)</label><input type="number" id="sQe" min="0" max="23" value="${s.quiet_end}"></div></div>
        <div class="actions"><button class="btn" id="sSave">설정 저장</button></div>
      </section>`;

    let dlEdited = !!eg;
    $$('#gType button').forEach((b) => b.addEventListener('click', () => { $$('#gType button').forEach((x) => x.classList.toggle('on', x === b)); $('#gTypeEtc').value = ''; }));
    $('#gTypeEtc').addEventListener('input', () => { if ($('#gTypeEtc').value.trim()) $$('#gType button').forEach((x) => x.classList.remove('on')); });
    $('#gCancel')?.addEventListener('click', () => { editGameId = null; renderAdmin(); });
    $$('[data-edit]').forEach((b) => b.addEventListener('click', () => { editGameId = Number(b.dataset.edit); renderAdmin(); window.scrollTo(0, 0); }));
    $('#gDl').addEventListener('input', () => { dlEdited = true; });
    $('#gDate').addEventListener('change', () => { if (!dlEdited && $('#gDate').value) $('#gDl').value = deadlineFor($('#gDate').value); });
    $('#gSave').addEventListener('click', async () => {
      const date = $('#gDate').value, dl = $('#gDl').value;
      if (!date || !dl) return toast('날짜와 마감을 입력하세요');
      try {
        await api('admin_save_game', {
          p_token: token, p_id: eg ? eg.id : null, p_date: date, p_time: $('#gTime').value, p_title: ($('#gTypeEtc').value.trim() || ($('#gType .on')?.dataset.t) || '친선경기'),
          p_place: $('#gPlace').value, p_deadline: dl + ':00+09:00', p_min: eg ? eg.min_players : 9, p_repeat: 1, p_note: $('#gNote').value,
        });
        toast(eg ? '수정했어요. 변경 내용이 팀원들에게 알림으로 가요' : '투표를 올렸어요. 팀원들에게 알림이 갑니다');
        editGameId = null; await refresh();
      } catch (e) { toast(e.message); }
    });
    $$('[data-del]').forEach((b) => b.addEventListener('click', async () => {
      if (!confirm('이 일정과 투표 기록을 삭제할까요?')) return;
      try { await api('admin_delete_game', { p_token: token, p_id: Number(b.dataset.del) }); toast('삭제했어요'); await refresh(); } catch (e) { toast(e.message); }
    }));
    $('#shareJoin').addEventListener('click', () => shareText(
`⚾ ${s.team_name} 출석 앱 오픈!
앞으로 경기·연습 참석은 앱으로 투표해 주세요. 투표 안 하면 마감 전에 폰으로 알림이 갑니다.

① 아래 링크 열기 → 본인 이름 선택
${appUrl}?j=${s.join_code}
(카톡에서 열리면 오른쪽 아래 ⋯ → 다른 브라우저로 열기)

② 앱 설치
· 아이폰: Safari 공유버튼 □↑ → '홈 화면에 추가' → 생긴 아이콘으로 실행
· 안드로이드: Chrome에서 '앱 설치' 누르기

③ 앱에서 '알림 켜기' 누르면 끝!
팀 가입코드: ${s.join_code}`, s.team_name + ' 출석 앱'));
    $('#shareStaff').addEventListener('click', () => shareText(
`🛠 ${s.team_name} 출석 앱 (운영진용)
아래 링크 열고 본인 이름 선택 → 홈 화면에 추가 → 알림 켜기
${appUrl}?j=${s.staff_code}

'관리' 탭에서 참석 투표를 올리고, 미응답자 확인·대리 입력을 할 수 있어요.`, s.team_name + ' 운영진'));
    $('#copyNoPush')?.addEventListener('click', () => shareText(
`${noPush.map((m) => m.name).join(', ')}님
${s.team_name} 출석 앱 알림이 아직 꺼져 있어요 🙏 앱 설치 후 '알림 켜기' 한 번만 눌러 주세요!
${appUrl}?j=${s.join_code}`));
    $('#addNames').addEventListener('click', async () => {
      const v = $('#newNames').value.trim(); if (!v) return;
      try { const r = await api('admin_add_members', { p_token: token, p_names: v }); toast(`${r.added}명 추가${r.updated ? ` · ${r.updated}명 번호 저장` : ''}`); adminMembers = null; await refresh(); } catch (e) { toast(e.message); }
    });
    $$('select[data-mid]').forEach((sel) => sel.addEventListener('change', async () => {
      const act = sel.value; sel.value = '';
      const m = adminMembers.find((x) => x.id === Number(sel.dataset.mid));
      if (!act || !m) return;
      const upd = (o) => api('admin_update_member', { p_token: token, p_id: m.id, p_name: null, p_active: null, p_admin: null, p_reset: false, p_phone: null, ...o });
      try {
        if (act === 'link') {
          return shareText(`${m.name}님, ${s.team_name} 출석 앱 개인 링크예요\n${appUrl}?t=${m.token}\n(개인코드 ${m.token} · 아이폰은 Safari로 열어 홈 화면에 추가)`);
        }
        if (act === 'rename') { const n = prompt('새 이름', m.name); if (!n) return; await upd({ p_name: n }); }
        if (act === 'phone') { const n = prompt('휴대폰 번호 (비우면 삭제)', m.phone || ''); if (n === null) return; await upd({ p_phone: n }); }
        if (act === 'admin') { if (!confirm(`${m.name}님을 ${m.is_admin ? '운영진 해제' : '운영진으로 지정'}할까요?`)) return; await upd({ p_admin: !m.is_admin }); }
        if (act === 'active') { if (!confirm(`${m.name}님을 ${m.active ? '탈퇴 처리' : '복귀'}할까요?`)) return; await upd({ p_active: !m.active }); }
        if (act === 'reset') { if (!confirm(`${m.name}님의 개인코드를 새로 만들고 기존 기기 연결을 끊을까요? (폰을 바꿨을 때)`)) return; await upd({ p_reset: true }); }
        toast('저장했어요'); adminMembers = null; await refresh();
      } catch (e) { toast(e.message); }
    }));
    loadYear();
    $$('[data-copy]').forEach((b) => b.addEventListener('click', () => copyText(b.dataset.copy, b)));
    $('#sSave').addEventListener('click', async () => {
      const hours = $('#sHours').value.split(/[,\s]+/).map(Number).filter((n) => n > 0 && n < 24 * 14);
      try {
        await api('admin_save_settings', { p_token: token, p_team: $('#sTeam').value, p_join_code: $('#sJoin').value,
          p_hours: hours.length ? hours : null, p_qs: Number($('#sQs').value), p_qe: Number($('#sQe').value) });
        toast('설정 저장'); await refresh();
      } catch (e) { toast(e.message); }
    });
  }

  main();
})();
