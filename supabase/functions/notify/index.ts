// 뱀브야구단 출석 — 알림 발송 (Supabase Edge Function)
// · 데이터베이스가 5분마다, 그리고 새 경기를 올리는 순간 이 함수를 부릅니다.
// · 보낼 알림(새 투표, 마감 전 리마인드, 결과)을 골라 각자 폰으로 푸시합니다.
import webpush from 'npm:web-push@3.6.7';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || (() => {
  try { const k = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}'); return k.default || Object.values(k)[0]; } catch { return ''; }
})() as string;
const APP_URL = (Deno.env.get('APP_URL') || '').replace(/\/?$/, '/');
webpush.setVapidDetails(Deno.env.get('VAPID_SUBJECT') || APP_URL,
  Deno.env.get('VAPID_PUBLIC_KEY')!, Deno.env.get('VAPID_PRIVATE_KEY')!);

const H: Record<string, string> = { 'Content-Type': 'application/json', apikey: KEY };
if (KEY.startsWith('eyJ')) H.Authorization = 'Bearer ' + KEY;
async function rest(path: string, init: RequestInit = {}) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { ...init, headers: { ...H, ...(init.headers || {}) } });
  const t = await r.text();
  if (!r.ok) throw new Error(`${r.status} ${t}`);
  return t ? JSON.parse(t) : null;
}

type Sub = { endpoint: string; p256dh: string; auth: string };
// 기기별 발송 결과 기록 (관리 화면 '알림 상태' 점검용)
const mark = (endpoint: string, patch: Record<string, unknown>) =>
  rest(`push_subs?endpoint=eq.${encodeURIComponent(endpoint)}`, { method: 'PATCH', body: JSON.stringify(patch) }).catch(() => {});
// Topic 헤더: 애플은 base64url로 '디코딩 가능한' 값만 받음 (길이 4k+1, 예: 'chg-9'는 BadWebPushTopic 400).
// 태그를 SHA-256 → base64url 32자(4의 배수)로 바꿔 항상 유효하게.
async function topicOf(tag: string) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(tag)));
  return btoa(String.fromCharCode(...h)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '').slice(0, 32);
}
async function push(sub: Sub, payload: unknown, tag: string) {
  try {
    await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
      JSON.stringify(payload), { TTL: 60 * 60 * 12, urgency: 'high', topic: await topicOf(tag) });
    await mark(sub.endpoint, { last_ok: new Date().toISOString(), fail_count: 0 });
    return 'ok';
  } catch (e) {
    const code = (e as { statusCode?: number }).statusCode;
    if (code === 404 || code === 410) {
      await rest(`push_subs?endpoint=eq.${encodeURIComponent(sub.endpoint)}`, { method: 'DELETE' }).catch(() => {});
      return 'gone';
    }
    console.error('push fail', code, String((e as { body?: string }).body || e).slice(0, 200));
    await mark(sub.endpoint, { last_fail: new Date().toISOString(), fail_code: code || 0 });
    return 'fail';
  }
}

// ---------- 암호화 백업 (GET …/notify/backup.enc) ----------
// 감독님만 가진 복원키(개인키)로만 열 수 있도록 공개키로 잠가서 내보냅니다.
// 비공개 저장소 bamb-backup 의 GitHub Actions가 매일 받아 보관합니다.
const BACKUP_PUB = 'MIICIjANBgkqhkiG9w0BAQEFAAOCAg8AMIICCgKCAgEAv3eR7dST0hZktu0zGFPY0N0liufOAM8sw57mcAPLlUpXiEeg1tj3U2emPGmNb5FxU/dQEQGS5m4cfujsinTabxErtibMlTn+cSGvkbgWNTcShb9F1r466ZXjaNrAymWgoXpbJP4bwP4k9XgtLrUgznRE21qoao+lgbvSdp1H84ozqeJyJqyl3LrRsAihw/L8MtVLpjIR6ZUi+OQ1pDUtxOQepnzGgLTkZW5BFQj0EgEZCVnctqi8T2JjikIfDUeGokI0yYyg/j/fzNItFBtNnLWWLjVhHijUxlV45zbs2RTG7EJPlDu8Lbflq8wn9qr+h5I4d2V6Qaw+TwT/ddFsGwcNEgrocrlVExSQdZGTX8oGNGh6mk4o+3HtXBcI190dCLnlt11HMtsZjrKuWiRKS6MIkezaRyx5NfeOweEZzTfJVFFM3ePoDUxtMkKrtXrzDn1WcMV5EuX2o/3d4eVBdgUuIF7MNp/KpZEeL4vDDFa466kwfQoTrDiLCvQyNNJxz0nUkR6JlBcHWjWN1uI5S0e9uYJ1BjgjHfilxwB9kkkGGazT66ZNi2u2UlQMc6mkfKVLaXz75m76M8xBlFlvoj4MdCzXyY5cRWdtv3R9VdV81AUWVcvgDw+thSY1VMmOlyzF34+CGbI9xeqzz4Y4dRGcn1zNgzFcs1kNBEsMC+sCAwEAAQ==';
const b64 = (u: Uint8Array) => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };
async function backup() {
  const tables = ['settings', 'members', 'games', 'votes', 'push_subs', 'notify_log', 'admin_alerts', 'broadcasts'];
  const data: Record<string, unknown[]> = {};
  for (const t of tables) {
    const rows: unknown[] = [];
    for (let off = 0; ; off += 1000) {
      const page = await rest(`${t}?select=*&limit=1000&offset=${off}`);
      rows.push(...page);
      if (page.length < 1000) break;
    }
    data[t] = rows;
  }
  const time = new Date().toISOString();
  const raw = new TextEncoder().encode(JSON.stringify({ time, data }));
  const gz = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
  const aes = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const enc = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aes, gz));
  const der = Uint8Array.from(atob(BACKUP_PUB), (c) => c.charCodeAt(0));
  const pub = await crypto.subtle.importKey('spki', der, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']);
  const wrapped = new Uint8Array(await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, pub, new Uint8Array(await crypto.subtle.exportKey('raw', aes))));
  const counts = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v.length]));
  return new Response(JSON.stringify({ v: 1, time, counts, key: b64(wrapped), iv: b64(iv), data: b64(enc) }),
    { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
}

// ---------- 캘린더 구독 피드 (GET …/notify/bamb.ics) ----------
async function calendar() {
  const since = new Date(Date.now() - 180 * 864e5).toISOString().slice(0, 10);
  const games = await rest(`games?select=id,game_date,start_time,title,place,deadline&game_date=gte.${since}&order=game_date`);
  const [st] = await rest('settings?select=team_name');
  const team = st?.team_name || '뱀브야구단';
  const esc = (s: string) => String(s ?? '').replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  const utc = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const enc = new TextEncoder();
  const fold = (line: string) => { const out = []; let s = line; while (enc.encode(s).length > 74) { let i = 74; while (enc.encode(s.slice(0, i)).length > 74) i--; out.push(s.slice(0, i)); s = ' ' + s.slice(i); } out.push(s); return out.join('\r\n'); };
  const kst = (iso: string) => { const k = new Date(new Date(iso).getTime() + 9 * 3600e3); return `${k.getUTCMonth() + 1}/${k.getUTCDate()} ${String(k.getUTCHours()).padStart(2, '0')}:${String(k.getUTCMinutes()).padStart(2, '0')}`; };
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//BAMB//Attendance//KO', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    `X-WR-CALNAME:⚾ ${team}`, 'X-WR-TIMEZONE:Asia/Seoul', 'REFRESH-INTERVAL;VALUE=DURATION:PT1H', 'X-PUBLISHED-TTL:PT1H'];
  for (const g of games) {
    const ty = !g.title || g.title === '정기 경기' ? '경기' : g.title;
    const title = `${ty === '경기' || ty === '친선경기' ? '⚾' : ty === '청백전' ? '🆚' : ty === '연습' ? '🏃' : '📌'} ${team} ${ty}`;
    L.push('BEGIN:VEVENT', `UID:bamb-game-${g.id}@bamb`, `DTSTAMP:${utc(new Date())}`);
    if (g.start_time) {
      const start = new Date(`${g.game_date}T${g.start_time.slice(0, 5)}:00+09:00`);
      L.push(`DTSTART:${utc(start)}`, `DTEND:${utc(new Date(start.getTime() + 3 * 3600e3))}`);
    } else {
      const next = new Date(g.game_date + 'T00:00:00Z'); next.setUTCDate(next.getUTCDate() + 1);
      L.push(`DTSTART;VALUE=DATE:${g.game_date.replace(/-/g, '')}`, `DTEND;VALUE=DATE:${next.toISOString().slice(0, 10).replace(/-/g, '')}`);
    }
    L.push(fold(`SUMMARY:${esc(title)}`));
    if (g.place) L.push(fold(`LOCATION:${esc(g.place)}`));
    L.push(fold(`DESCRIPTION:${esc(`참석 투표 마감: ${kst(g.deadline)}\n투표하기: ${APP_URL}`)}`), fold(`URL:${APP_URL}`), 'END:VEVENT');
  }
  L.push('END:VCALENDAR');
  return new Response(L.join('\r\n') + '\r\n', { headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Cache-Control': 'public, max-age=300' } });
}

Deno.serve(async (req) => {
  if (req.method === 'GET' && new URL(req.url).pathname.endsWith('.ics')) return calendar();
  if (req.method === 'GET' && new URL(req.url).pathname.endsWith('/backup.enc')) return backup();
  // 데이터베이스(예약 실행)에서 온 요청만 처리
  if (req.headers.get('x-cron-secret') !== Deno.env.get('CRON_SECRET')) return new Response('unauthorized', { status: 401 });
  let body: { test_name?: string } = {};
  try { body = await req.json(); } catch { /* 빈 요청 */ }
  const res = { ok: 0, gone: 0, fail: 0, total: 0 };

  if (body.test_name) {
    // 테스트: 해당 회원 기기 전부에 샘플 리마인드 발송
    const [m] = await rest(`members?select=id,name,token&active=eq.true&name=eq.${encodeURIComponent(body.test_name)}`);
    if (!m) return Response.json({ error: 'NO_MEMBER' }, { status: 404 });
    const subs: Sub[] = await rest(`push_subs?select=endpoint,p256dh,auth&member_id=eq.${m.id}`);
    for (const s of subs) {
      res.total++;
      res[await push(s, { title: '⏰ 아직 투표 안 하셨어요 (테스트)', body: '알림 테스트입니다. 누르면 앱이 열려요.',
        tag: 'test', url: `${APP_URL}?t=${m.token}`, token: m.token, game: null, actions: false }, 'test') as 'ok']++;
    }
    return Response.json({ test: m.name, ...res });
  }

  const rows = await rest('rpc/claim_notifications', { method: 'POST', body: JSON.stringify({ p_sms: false }) });
  for (const n of rows) {
    if (n.channel === 'sms' || !n.endpoint) continue;
    res.total++;
    res[await push(n, { title: n.title, body: n.body, tag: n.tag, url: `${APP_URL}?t=${n.token}`,
      token: n.token, game: n.game_id, actions: n.vote_actions }, n.tag) as 'ok']++;
  }
  console.log(JSON.stringify(res));
  return Response.json(res);
});
