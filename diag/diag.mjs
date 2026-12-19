// 점검용: 이름·전화번호 없이 배번·상태만 출력 (공개 로그에 개인정보가 남지 않게)
const U = (process.env.SUPABASE_URL || '').trim().replace(/\/$/, '');
const K = (process.env.SUPABASE_SECRET_KEY || '').trim();
const H = { apikey: K, ...(K.startsWith('eyJ') ? { Authorization: 'Bearer ' + K } : {}) };
const get = (p) => fetch(`${U}/rest/v1/${p}`, { headers: H }).then((r) => r.json());
const [mem, subs, logs, bc] = await Promise.all([
  get('members?select=id,back_no,active,claimed_at,last_seen,client'),
  get('push_subs?select=member_id,endpoint,created_at,last_ok,last_fail,fail_code,fail_count'),
  get('notify_log?select=member_id,kind,sent_at&order=sent_at.desc&limit=3000'),
  get('broadcasts?select=id,member_id,created_at,sent_at&order=created_at.desc&limit=15'),
]);
const host = (e) => { try { return new URL(e).host.replace(/^.*\.(push\.apple\.com|googleapis\.com|mozilla\.com|windows\.com)$/, '$1'); } catch { return '?'; } };
const t = (x) => (x ? String(x).slice(5, 16) : '-');
console.log('최근 브로드캐스트', JSON.stringify(bc.map((b) => [b.id, b.member_id ? 'p' : 'all', t(b.created_at), t(b.sent_at)])));
const byDay = {}; for (const l of logs) { const k = `${String(l.sent_at).slice(5, 10)} ${l.kind}`; byDay[k] = (byDay[k] || 0) + 1; }
console.log('날짜별 알림', JSON.stringify(byDay));
console.log('\n[실패 상태 회원의 기기별 상세]');
for (const m of mem) {
  const s = subs.filter((x) => x.member_id === m.id);
  const ok = s.filter((x) => x.last_ok && (!x.last_fail || x.last_ok > x.last_fail)).length;
  const fail = s.filter((x) => x.last_fail && (!x.last_ok || x.last_fail > x.last_ok)).length;
  if (!(fail && !ok)) continue;
  const c = m.client || {};
  console.log(`#${m.back_no ?? '-'}(id${m.id}) ${c.os || '?'} sa=${c.sa} perm=${c.perm} v=${c.v} 접속=${t(m.last_seen)}`);
  for (const x of s) console.log(`   ${host(x.endpoint)} 생성${t(x.created_at)} ok=${t(x.last_ok)} fail=${t(x.last_fail)} code=${x.fail_code} n=${x.fail_count}`);
}
console.log('\n[전체 기기 실패코드 분포]', JSON.stringify(subs.reduce((a, x) => { if (x.last_fail) { const k = host(x.endpoint) + ':' + x.fail_code; a[k] = (a[k] || 0) + 1; } return a; }, {})));
console.log('[기기 종류]', JSON.stringify(subs.reduce((a, x) => ((a[host(x.endpoint)] = (a[host(x.endpoint)] || 0) + 1), a), {})));
