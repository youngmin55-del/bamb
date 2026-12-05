// 뱀브야구단 출석 — 자동 알림 발송기 (GitHub Actions에서 30분마다 실행)
// · 앱 푸시 알림: 새 투표, 마감 전 리마인드, 마감 결과
// · 문자(솔라피): 마감 전 미투표자 리마인드 2회 + 개인 링크
import * as wp from 'web-push';
import crypto from 'crypto';
const webpush = wp.default ?? wp;

const env = (k, req = true) => {
  const v = (process.env[k] || '').trim();
  if (req && !v) { console.error(`❌ GitHub Secret ${k} 가 비어 있어요`); process.exit(1); }
  return v;
};
const SUPABASE_URL = env('SUPABASE_URL').replace(/\/$/, '');
const SECRET = env('SUPABASE_SECRET_KEY');
const APP_URL = env('APP_URL').replace(/\/?$/, '/');
webpush.setVapidDetails(env('VAPID_SUBJECT', false) || APP_URL, env('VAPID_PUBLIC_KEY'), env('VAPID_PRIVATE_KEY'));

const SOLAPI_KEY = env('SOLAPI_API_KEY', false);
const SOLAPI_SECRET = env('SOLAPI_API_SECRET', false);
const SMS_FROM = env('SMS_FROM', false).replace(/[^0-9]/g, '');
const SMS_ON = !!(SOLAPI_KEY && SOLAPI_SECRET && SMS_FROM);
console.log(SMS_ON ? '문자 발송: 켜짐' : '문자 발송: 꺼짐 (솔라피 설정 전)');

const headers = { 'Content-Type': 'application/json', apikey: SECRET };
if (SECRET.startsWith('eyJ')) headers.Authorization = 'Bearer ' + SECRET;

async function rest(path, init = {}) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { ...init, headers: { ...headers, ...(init.headers || {}) } });
  const t = await r.text();
  if (!r.ok) throw new Error(`${r.status} ${t}`);
  return t ? JSON.parse(t) : null;
}

const rows = await rest('rpc/claim_notifications', { method: 'POST', body: JSON.stringify({ p_sms: SMS_ON }) });
const pushes = rows.filter((r) => r.channel !== 'sms');
const smss = rows.filter((r) => r.channel === 'sms');
console.log(`앱 알림 ${pushes.length}건 · 문자 ${smss.length}건`);

// ---------- 앱 푸시 ----------
let ok = 0, gone = 0, fail = 0;
for (const n of pushes) {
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
      await rest(`push_subs?endpoint=eq.${encodeURIComponent(n.endpoint)}`, { method: 'DELETE' }).catch(() => {});
      gone++;
    } else {
      fail++;
      console.error('푸시 실패', e.statusCode, (e.body || e.message || '').toString().slice(0, 200));
    }
  }
}
console.log(`📱 푸시 성공 ${ok} · 만료 정리 ${gone} · 실패 ${fail}`);

// ---------- 문자 (솔라피) ----------
if (smss.length) {
  const date = new Date().toISOString();
  const salt = crypto.randomBytes(16).toString('hex');
  const signature = crypto.createHmac('sha256', SOLAPI_SECRET).update(date + salt).digest('hex');
  const messages = smss.map((n) => ({ to: n.phone, from: SMS_FROM, text: `${n.body}${APP_URL}?t=${n.token}` }));
  const r = await fetch(`${process.env.SOLAPI_BASE || 'https://api.solapi.com'}/messages/v4/send-many/detail`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `HMAC-SHA256 apiKey=${SOLAPI_KEY}, date=${date}, salt=${salt}, signature=${signature}`,
    },
    body: JSON.stringify({ messages }),
  });
  const t = await r.text();
  if (!r.ok) console.error('❌ 문자 발송 실패', r.status, t.slice(0, 300));
  else {
    let j = {}; try { j = JSON.parse(t); } catch {}
    const failed = (j.failedMessageList || []).length;
    console.log(`💬 문자 접수 ${messages.length - failed} · 실패 ${failed}`);
    if (failed) console.error(JSON.stringify(j.failedMessageList).slice(0, 300));
  }
}
