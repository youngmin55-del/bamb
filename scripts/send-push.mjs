// 뱀브야구단 출석 — 자동 알림 발송기 (GitHub Actions에서 30분마다 실행)
import * as wp from 'web-push';
const webpush = wp.default ?? wp;

const env = (k, req = true) => {
  const v = (process.env[k] || '').trim();
  if (req && !v) { console.error(`❌ GitHub Secret ${k} 가 비어 있어요`); process.exit(1); }
  return v;
};
const SUPABASE_URL = env('SUPABASE_URL').replace(/\/$/, '');
const SECRET = env('SUPABASE_SECRET_KEY');
const APP_URL = env('APP_URL').replace(/\/?$/, '/');
webpush.setVapidDetails(
  env('VAPID_SUBJECT', false) || APP_URL,
  env('VAPID_PUBLIC_KEY'),
  env('VAPID_PRIVATE_KEY'),
);

const headers = { 'Content-Type': 'application/json', apikey: SECRET };
if (SECRET.startsWith('eyJ')) headers.Authorization = 'Bearer ' + SECRET;

async function rest(path, init = {}) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { ...init, headers: { ...headers, ...(init.headers || {}) } });
  const t = await r.text();
  if (!r.ok) throw new Error(`${r.status} ${t}`);
  return t ? JSON.parse(t) : null;
}

const rows = await rest('rpc/claim_notifications', { method: 'POST', body: '{}' });
console.log(`보낼 알림 ${rows.length}건`);

let ok = 0, gone = 0, fail = 0;
for (const n of rows) {
  const payload = JSON.stringify({
    title: n.title, body: n.body, tag: n.tag,
    url: `${APP_URL}?t=${n.token}`, token: n.token, game: n.game_id, actions: n.vote_actions,
  });
  try {
    await webpush.sendNotification(
      { endpoint: n.endpoint, keys: { p256dh: n.p256dh, auth: n.auth } },
      payload,
      { TTL: 60 * 60 * 12, urgency: 'high', topic: n.tag.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 32) },
    );
    ok++;
  } catch (e) {
    if (e.statusCode === 404 || e.statusCode === 410) {
      // 앱 삭제·알림 해제된 기기 → 정리
      await rest(`push_subs?endpoint=eq.${encodeURIComponent(n.endpoint)}`, { method: 'DELETE' }).catch(() => {});
      gone++;
    } else {
      fail++;
      console.error('발송 실패', e.statusCode, (e.body || e.message || '').toString().slice(0, 200));
    }
  }
}
console.log(`✅ 성공 ${ok} · 🗑 만료 정리 ${gone} · ❌ 실패 ${fail}`);
