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
console.log(SMS_ON ? '카톡/문자 발송: 켜짐' : '카톡/문자 발송: 꺼짐 (솔라피 설정 전)');

const headers = { 'Content-Type': 'application/json', apikey: SECRET };
if (SECRET.startsWith('eyJ')) headers.Authorization = 'Bearer ' + SECRET;

async function rest(path, init = {}) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { ...init, headers: { ...headers, ...(init.headers || {}) } });
  const t = await r.text();
  if (!r.ok) throw new Error(`${r.status} ${t}`);
  return t ? JSON.parse(t) : null;
}

// ---------- 테스트 발송 (Actions에서 이름을 넣고 실행) ----------
const TEST_NAME = env('TEST_NAME', false);
if (TEST_NAME) {
  const [m] = await rest(`members?select=id,name,token&active=eq.true&name=eq.${encodeURIComponent(TEST_NAME)}`);
  if (!m) { console.error(`❌ '${TEST_NAME}' 회원이 없어요`); process.exit(1); }
  const subs = await rest(`push_subs?select=endpoint,p256dh,auth&member_id=eq.${m.id}`);
  const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  const [g] = await rest(`games?select=id,game_date,start_time,place,deadline&game_date=gte.${today}&order=deadline.asc&limit=1`);
  const W = ['일', '월', '화', '수', '목', '금', '토'];
  let body = '예정된 경기 참석 여부를 알려주세요';
  if (g) {
    const d = new Date(g.game_date + 'T00:00:00Z');
    const k = new Date(new Date(g.deadline).getTime() + 9 * 3600e3);
    const left = Math.max(0, new Date(g.deadline).getTime() - Date.now());
    const h = Math.floor(left / 3600e3);
    body = `${d.getUTCMonth() + 1}/${d.getUTCDate()}(${W[d.getUTCDay()]})${g.start_time ? ' ' + g.start_time.slice(0, 5) : ''}${g.place ? ' · ' + g.place : ''}\n` +
      `마감까지 ${h >= 24 ? Math.floor(h / 24) + '일 ' + (h % 24) + '시간' : h + '시간'} 남음 (${k.getUTCMonth() + 1}/${k.getUTCDate()} ${String(k.getUTCHours()).padStart(2, '0')}:${String(k.getUTCMinutes()).padStart(2, '0')})`;
  }
  console.log(`🧪 테스트: ${m.name} · 기기 ${subs.length}대`);
  for (const sub of subs) {
    try {
      await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
        JSON.stringify({ title: '⏰ 아직 투표 안 하셨어요 (테스트)', body, tag: 'test-' + Date.now(),
          url: `${APP_URL}?t=${m.token}`, token: m.token, game: g ? g.id : null, actions: !!g }),
        { TTL: 3600, urgency: 'high' });
      console.log('  ✅', new URL(sub.endpoint).host);
    } catch (e) { console.error('  ❌', new URL(sub.endpoint).host, e.statusCode, (e.body || '').toString().slice(0, 150)); }
  }
  process.exit(0);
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

// ---------- 카카오 알림톡 (솔라피) · 카톡 실패 시 문자 자동 대체 ----------
const KAKAO_PFID = env('KAKAO_PFID', false);
const KAKAO_TEMPLATE_ID = env('KAKAO_TEMPLATE_ID', false);
const KAKAO_ON = !!(KAKAO_PFID && KAKAO_TEMPLATE_ID);
if (smss.length) {
  const date = new Date().toISOString();
  const salt = crypto.randomBytes(16).toString('hex');
  const signature = crypto.createHmac('sha256', SOLAPI_SECRET).update(date + salt).digest('hex');
  const messages = smss.map((n) => {
    const d = JSON.parse(n.body);
    const link = `${APP_URL}?t=${n.token}`;
    const fallback = `[${d.team}] ${d.name}님 참석투표 미응답\n${d.when} ${d.place}\n마감 ${d.deadline}\n${link}`;
    const m = { to: n.phone, from: SMS_FROM, text: fallback };
    if (KAKAO_ON) {
      m.kakaoOptions = {
        pfId: KAKAO_PFID,
        templateId: KAKAO_TEMPLATE_ID,
        variables: { '#{팀명}': d.team, '#{이름}': d.name, '#{일정}': d.when, '#{장소}': d.place, '#{마감}': d.deadline, '#{코드}': n.token },
        disableSms: false, // 카톡 수신 불가 시 위 문자로 자동 대체
      };
    }
    return m;
  });
  const r = await fetch(`${process.env.SOLAPI_BASE || 'https://api.solapi.com'}/messages/v4/send-many/detail`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `HMAC-SHA256 apiKey=${SOLAPI_KEY}, date=${date}, salt=${salt}, signature=${signature}`,
    },
    body: JSON.stringify({ messages }),
  });
  const t = await r.text();
  const kind = KAKAO_ON ? '카카오톡' : '문자';
  if (!r.ok) console.error(`❌ ${kind} 발송 실패`, r.status, t.slice(0, 300));
  else {
    let j = {}; try { j = JSON.parse(t); } catch {}
    const failed = (j.failedMessageList || []).length;
    console.log(`💬 ${kind} 접수 ${messages.length - failed} · 실패 ${failed}`);
    if (failed) console.error(JSON.stringify(j.failedMessageList).slice(0, 300));
  }
}
