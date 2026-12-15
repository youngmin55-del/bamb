// 점검용: 이름·전화번호 없이 배번·상태만 출력 (공개 로그에 개인정보가 남지 않게)
const U = (process.env.SUPABASE_URL || '').trim().replace(/\/$/, '');
const K = (process.env.SUPABASE_SECRET_KEY || '').trim();
const H = { apikey: K, ...(K.startsWith('eyJ') ? { Authorization: 'Bearer ' + K } : {}) };
const get = (p) => fetch(`${U}/rest/v1/${p}`, { headers: H }).then((r) => r.json());
const [mem, subs, logs, games, votes, settings] = await Promise.all([
  get('members?select=id,back_no,active,role,claimed_at,created_at'),
  get('push_subs?select=member_id,endpoint,created_at'),
  get('notify_log?select=member_id,game_id,kind,sent_at&order=sent_at.desc&limit=2000'),
  get('games?select=id,game_date,start_time,title,deadline,created_at&order=game_date'),
  get('votes?select=*'),
  get('settings?select=remind_hours,quiet_start,quiet_end,notify_url'),
]);
const host = (e) => { try { return new URL(e).host.replace(/^.*\.(push\.apple\.com|googleapis\.com|mozilla\.com|windows\.com)$/, '$1'); } catch { return '?'; } };
console.log('설정', JSON.stringify(settings).replace(/"notify_url":"[^"]*"/, '"notify_url":"(있음)"'));
console.log('일정', games.map((g) => `${g.id}:${g.game_date} ${g.start_time || ''} ${g.title} 마감${g.deadline}`).join(' | '));
console.log('\n배번 | 활성 | 가입 | 기기수(종류) | 최근 알림기록 | 최근 투표');
for (const m of mem.sort((a, b) => (a.back_no ?? 999) - (b.back_no ?? 999))) {
  const s = subs.filter((x) => x.member_id === m.id);
  const l = logs.filter((x) => x.member_id === m.id);
  const v = votes.filter((x) => x.member_id === m.id).sort((a, b) => String(b.updated_at).localeCompare(a.updated_at));
  console.log([`#${m.back_no ?? '-'}(id${m.id})`, m.active ? 'O' : 'X', m.claimed_at ? m.claimed_at.slice(0, 16) : '미가입',
    `${s.length}(${s.map((x) => host(x.endpoint) + '@' + String(x.created_at).slice(5, 16)).join(',')})`,
    l[0] ? `${l.length}건 마지막 ${l[0].kind} ${String(l[0].sent_at).slice(5, 16)}` : '없음',
    v[0] ? `${v.length}건 마지막 ${String(v[0].updated_at).slice(5, 16)}` : '없음'].join(' | '));
}
const byKind = {};
for (const l of logs) { const k = `${String(l.sent_at).slice(0, 10)} ${l.kind}`; byKind[k] = (byKind[k] || 0) + 1; }
console.log('\n날짜별 알림 기록:', JSON.stringify(byKind, null, 0));
console.log('\n구독 엔드포인트 종류:', JSON.stringify(subs.reduce((a, x) => ((a[host(x.endpoint)] = (a[host(x.endpoint)] || 0) + 1), a), {})));
