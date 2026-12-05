// 뱀브야구단 경기 일정 캘린더 피드(docs/bamb.ics) 생성
// 아이폰·구글·삼성 캘린더에서 구독하면 경기 일정이 자동으로 들어갑니다. (개인정보 없음)
import fs from 'fs';

const SUPABASE_URL = (process.env.SUPABASE_URL || '').trim().replace(/\/$/, '');
const SECRET = (process.env.SUPABASE_SECRET_KEY || '').trim();
const APP_URL = (process.env.APP_URL || '').trim().replace(/\/?$/, '/');
const OUT = process.env.ICS_OUT || 'docs/bamb.ics';

const headers = { apikey: SECRET };
if (SECRET.startsWith('eyJ')) headers.Authorization = 'Bearer ' + SECRET;

const since = new Date(Date.now() - 180 * 864e5).toISOString().slice(0, 10);
const r = await fetch(`${SUPABASE_URL}/rest/v1/games?select=id,game_date,start_time,title,place,deadline&game_date=gte.${since}&order=game_date`, { headers });
if (!r.ok) { console.error('일정 조회 실패', r.status, await r.text()); process.exit(1); }
const games = await r.json();
const [{ team_name: team } = { team_name: '뱀브야구단' }] = await fetch(`${SUPABASE_URL}/rest/v1/settings?select=team_name`, { headers }).then((x) => x.json()).catch(() => []);

const esc = (s) => String(s ?? '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
const utc = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const fold = (line) => { const out = []; let s = line; while (Buffer.byteLength(s) > 74) { let i = 74; while (Buffer.byteLength(s.slice(0, i)) > 74) i--; out.push(s.slice(0, i)); s = ' ' + s.slice(i); } out.push(s); return out.join('\r\n'); };
const kstDeadline = (iso) => { const k = new Date(new Date(iso).getTime() + 9 * 3600e3); return `${k.getUTCMonth() + 1}/${k.getUTCDate()} ${String(k.getUTCHours()).padStart(2, '0')}:${String(k.getUTCMinutes()).padStart(2, '0')}`; };

const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//BAMB//Attendance//KO', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
  `X-WR-CALNAME:⚾ ${team}`, 'X-WR-TIMEZONE:Asia/Seoul', 'REFRESH-INTERVAL;VALUE=DURATION:PT3H', 'X-PUBLISHED-TTL:PT3H'];
for (const g of games) {
  const title = `⚾ ${team}${g.title && g.title !== '정기 경기' ? ' ' + g.title : ' 경기'}`;
  const desc = `참석 투표 마감: ${kstDeadline(g.deadline)}\n투표하기: ${APP_URL}`;
  L.push('BEGIN:VEVENT', `UID:bamb-game-${g.id}@bamb`, `DTSTAMP:${utc(new Date())}`);
  if (g.start_time) {
    const start = new Date(`${g.game_date}T${g.start_time.slice(0, 5)}:00+09:00`);
    L.push(`DTSTART:${utc(start)}`, `DTEND:${utc(new Date(start.getTime() + 3 * 3600e3))}`);
  } else {
    const d = g.game_date.replace(/-/g, '');
    const next = new Date(g.game_date + 'T00:00:00Z'); next.setUTCDate(next.getUTCDate() + 1);
    L.push(`DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${next.toISOString().slice(0, 10).replace(/-/g, '')}`);
  }
  L.push(fold(`SUMMARY:${esc(title)}`));
  if (g.place) L.push(fold(`LOCATION:${esc(g.place)}`));
  L.push(fold(`DESCRIPTION:${esc(desc)}`), fold(`URL:${APP_URL}`), 'END:VEVENT');
}
L.push('END:VCALENDAR');
const ics = L.join('\r\n') + '\r\n';
const prev = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
const strip = (s) => s.replace(/^DTSTAMP:.*$/gm, '');
if (strip(prev) === strip(ics)) { console.log(`📅 일정 변경 없음 (${games.length}경기)`); process.exit(0); }
fs.writeFileSync(OUT, ics);
console.log(`📅 캘린더 갱신: ${games.length}경기`);
