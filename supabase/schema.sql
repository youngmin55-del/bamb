-- =====================================================================
--  뱀브야구단 출석 앱 — Supabase 데이터베이스 설정
--  Supabase 대시보드 > SQL Editor 에 이 파일 전체를 붙여넣고 [Run]
--  (여러 번 실행해도 안전합니다)
-- =====================================================================

-- 이전 버전 함수 정리 (매개변수가 바뀐 함수)
drop function if exists claim_notifications(timestamptz);
drop function if exists admin_save_game(text, bigint, date, text, text, text, timestamptz, int, int);
drop function if exists join_claim(text, bigint);
drop function if exists admin_update_member(text, bigint, text, boolean, boolean, boolean);

-- ---------- 공통: 6자리 개인 코드 생성 ----------
create or replace function gen_code() returns text
language plpgsql volatile set search_path = public as $$
declare
  chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';  -- 헷갈리는 0,O,1,I 제외
  r text := '';
begin
  for i in 1..6 loop
    r := r || substr(chars, 1 + floor(random() * 32)::int, 1);
  end loop;
  return r;
end $$;

-- ---------- 테이블 ----------
create table if not exists settings (
  id           int primary key default 1 check (id = 1),
  team_name    text not null default '뱀브야구단',
  join_code    text not null default gen_code(),     -- 단톡방 공용 가입코드
  remind_hours int[] not null default '{24,3}',   -- 마감 몇 시간 전에 미투표자 알림
  quiet_start  int not null default 23,              -- 방해금지 시작(시)
  quiet_end    int not null default 8                -- 방해금지 끝(시)
);
insert into settings (id) values (1) on conflict do nothing;
update settings set remind_hours = '{24,3}' where remind_hours = '{48,24,3}';
alter table settings add column if not exists staff_code text not null default gen_code();

create table if not exists members (
  id         bigint generated always as identity primary key,
  name       text not null,
  token      text not null unique default gen_code(),
  is_admin   boolean not null default false,
  active     boolean not null default true,
  claimed_at timestamptz,                             -- 본인이 앱에서 이름을 선택한 시각
  phone      text,                                    -- 문자 알림 받을 번호(숫자만)
  created_at timestamptz not null default now()
);

alter table members add column if not exists phone text;
alter table members add column if not exists back_no int;
alter table members add column if not exists role text;

create or replace function _phone(p text) returns text
language sql immutable as $$
  select case when regexp_replace(coalesce(p, ''), '[^0-9]', '', 'g') ~ '^01[016789][0-9]{7,8}$'
              then regexp_replace(p, '[^0-9]', '', 'g') end
$$;

create table if not exists games (
  id          bigint generated always as identity primary key,
  game_date   date not null,
  start_time  time,
  title       text not null default '정기 경기',
  place       text,
  deadline    timestamptz not null,
  min_players int not null default 9,
  created_at  timestamptz not null default now()
);
alter table games add column if not exists note text;   -- 일정별 공지

create table if not exists votes (
  game_id    bigint not null references games(id) on delete cascade,
  member_id  bigint not null references members(id) on delete cascade,
  status     text not null check (status in ('yes','late','no','maybe')),
  updated_at timestamptz not null default now(),
  primary key (game_id, member_id)
);

create table if not exists push_subs (
  id         bigint generated always as identity primary key,
  member_id  bigint not null references members(id) on delete cascade,
  endpoint   text not null unique,
  p256dh     text not null,
  auth       text not null,
  created_at timestamptz not null default now()
);

create table if not exists notify_log (
  game_id   bigint not null references games(id) on delete cascade,
  member_id bigint not null references members(id) on delete cascade,
  kind      text not null,
  sent_at   timestamptz not null default now(),
  primary key (game_id, member_id, kind)
);

create table if not exists admin_alerts (
  id         bigint generated always as identity primary key,
  game_id    bigint references games(id) on delete cascade,
  body       text not null,
  created_at timestamptz not null default now(),
  sent_at    timestamptz
);

-- 앱(공개 키)에서는 테이블을 직접 못 읽게 막고, 아래 함수로만 접근
create table if not exists broadcasts (
  id         bigint generated always as identity primary key,
  game_id    bigint references games(id) on delete cascade,
  title      text not null,
  body       text not null,
  created_at timestamptz not null default now(),
  sent_at    timestamptz
);
alter table broadcasts add column if not exists member_id bigint references members(id) on delete cascade;  -- 있으면 그 사람에게만(알림 점검)
-- 점검용: 마지막 접속·기기 상태 / 기기별 발송 결과
alter table members   add column if not exists last_seen timestamptz;
alter table members   add column if not exists client jsonb;
alter table push_subs add column if not exists last_ok timestamptz;
alter table push_subs add column if not exists last_fail timestamptz;
alter table push_subs add column if not exists fail_code int;
alter table push_subs add column if not exists fail_count int not null default 0;
alter table broadcasts enable row level security;
alter table settings     enable row level security;
alter table members      enable row level security;
alter table games        enable row level security;
alter table votes        enable row level security;
alter table push_subs    enable row level security;
alter table notify_log   enable row level security;
alter table admin_alerts enable row level security;

-- ---------- 내부 도우미 ----------
create or replace function _me(p_token text) returns members
language plpgsql security definer set search_path = public as $$
declare m members;
begin
  select * into m from members where token = upper(trim(p_token)) and active;
  if not found then raise exception 'INVALID_TOKEN'; end if;
  return m;
end $$;

create or replace function _admin(p_token text) returns members
language plpgsql security definer set search_path = public as $$
declare m members;
begin
  m := _me(p_token);
  if not m.is_admin then raise exception 'NOT_ADMIN'; end if;
  return m;
end $$;

create or replace function _game_label(g games) returns text
language sql immutable as $$
  select to_char(g.game_date, 'FMMM/FMDD') || '(' ||
         (array['일','월','화','수','목','금','토'])[extract(dow from g.game_date)::int + 1] || ')' ||
         coalesce(' ' || to_char(g.start_time, 'HH24:MI'), '')
$$;

create or replace function _status_kr(s text) returns text
language sql immutable as $$
  select case s when 'yes' then '참석' when 'late' then '늦참' when 'no' then '불참'
                when 'maybe' then '미정' else '미응답' end
$$;

-- ---------- 가입: 공용코드 + 이름 선택 ----------
create or replace function join_list(p_code text) returns json
language plpgsql security definer set search_path = public as $$
declare s settings;
begin
  select * into s from settings where id = 1;
  if upper(trim(p_code)) not in (s.join_code, s.staff_code) then raise exception 'BAD_JOIN_CODE'; end if;
  return json_build_object(
    'team', s.team_name, 'staff', upper(trim(p_code)) = s.staff_code,
    'members', (select coalesce(json_agg(json_build_object(
                   'id', id, 'name', name, 'back_no', back_no,
                   'taken', claimed_at is not null and claimed_at < now() - interval '2 hours')
                 order by back_no nulls last, name), '[]')
                from members where active
                 and (upper(trim(p_code)) <> s.staff_code or is_admin)));
end $$;

create or replace function join_claim(p_code text, p_member bigint, p_phone text default null) returns json
language plpgsql security definer set search_path = public as $$
declare s settings; m members;
begin
  select * into s from settings where id = 1;
  if upper(trim(p_code)) not in (s.join_code, s.staff_code) then raise exception 'BAD_JOIN_CODE'; end if;
  select * into m from members where id = p_member and active;
  if not found then raise exception 'NO_MEMBER'; end if;
  if upper(trim(p_code)) = s.staff_code and not m.is_admin then raise exception 'NOT_ADMIN'; end if;
  -- 처음 선택 후 2시간 동안은 같은 이름 재선택 허용(아이폰 홈 화면 앱 재로그인용)
  if m.claimed_at is not null and m.claimed_at < now() - interval '2 hours' then
    raise exception 'ALREADY_TAKEN';
  end if;
  update members set claimed_at = coalesce(claimed_at, now()), phone = coalesce(_phone(p_phone), phone) where id = m.id;
  return json_build_object('token', m.token);
end $$;

-- ---------- 앱 메인 데이터 ----------
create or replace function app_state(p_token text) returns json
language plpgsql security definer set search_path = public as $$
declare
  m members; s settings;
  today date := (now() at time zone 'Asia/Seoul')::date;
  win_start date := (now() at time zone 'Asia/Seoul')::date - 90;   -- 최근 3개월
  streak int := 0; best int := 0; cur int := 0; r record;
begin
  m := _me(p_token);
  select * into s from settings where id = 1;
  -- 연속 참석(최근 경기부터 거꾸로) · 최고 연속 기록
  for r in select (select v.status from votes v where v.game_id = ga.id and v.member_id = m.id) as st
             from games ga where ga.game_date < today order by ga.game_date desc, ga.start_time desc nulls last loop
    exit when r.st is null or r.st not in ('yes', 'late');
    streak := streak + 1;
  end loop;
  for r in select (select v.status from votes v where v.game_id = ga.id and v.member_id = m.id) as st
             from games ga where ga.game_date < today order by ga.game_date, ga.start_time nulls first loop
    if r.st in ('yes', 'late') then cur := cur + 1; best := greatest(best, cur); else cur := 0; end if;
  end loop;
  return json_build_object(
    'me', json_build_object('id', m.id, 'name', m.name, 'is_admin', m.is_admin, 'token', m.token, 'phone', m.phone, 'back_no', m.back_no, 'role', m.role,
                            'push', (select count(*) from push_subs where member_id = m.id),
                            'streak', streak, 'best_streak', best),
    'team', s.team_name,
    'now', now(),
    'settings', case when m.is_admin then json_build_object(
                  'team_name', s.team_name, 'join_code', s.join_code, 'staff_code', s.staff_code, 'remind_hours', s.remind_hours,
                  'quiet_start', s.quiet_start, 'quiet_end', s.quiet_end) end,
    'members', (select coalesce(json_agg(json_build_object('id', id, 'name', name, 'back_no', back_no, 'role', role) order by back_no nulls last, name), '[]')
                from members where active),
    'games', (select coalesce(json_agg(x order by x.game_date, x.start_time nulls first), '[]') from (
                select ga.id, ga.game_date, to_char(ga.start_time, 'HH24:MI') as start_time,
                       ga.title, ga.place, ga.deadline, ga.min_players, ga.note,
                       (select coalesce(json_agg(json_build_object('member_id', v.member_id, 'status', v.status)), '[]')
                          from votes v join members mm on mm.id = v.member_id and mm.active
                         where v.game_id = ga.id) as votes
                  from games ga
                 where ga.game_date >= today
                 order by ga.game_date, ga.start_time nulls first
                 limit 12) x),
    'history', (select coalesce(json_agg(x order by x.game_date desc, x.start_time desc nulls last), '[]') from (
                select ga.id, ga.game_date, to_char(ga.start_time, 'HH24:MI') as start_time, ga.place,
                       (select coalesce(json_agg(json_build_object('member_id', v.member_id, 'status', v.status)), '[]')
                          from votes v join members mm on mm.id = v.member_id and mm.active
                         where v.game_id = ga.id) as votes
                  from games ga
                 where ga.game_date < today and ga.game_date >= win_start) x),
    'window_days', 90,
    'stats', (select coalesce(json_agg(x order by x.attended desc, x.back_no nulls last, x.name), '[]') from (
                select mm.id, mm.name, mm.back_no,
                  (select count(*) from votes v join games ga on ga.id = v.game_id
                    where v.member_id = mm.id and v.status in ('yes','late')
                      and ga.game_date < today and ga.game_date >= win_start) as attended,
                  (select count(*) from games ga where ga.game_date < today and ga.game_date >= win_start) as total
                from members mm where mm.active) x)
  );
end $$;

-- ---------- 투표 ----------
create or replace function _set_vote(m members, p_game bigint, p_member bigint, p_status text, by_admin boolean)
returns json language plpgsql security definer set search_path = public as $$
declare g games; old text; who text;
begin
  select * into g from games where id = p_game;
  if not found then raise exception 'NO_GAME'; end if;
  if g.game_date < (now() at time zone 'Asia/Seoul')::date and not m.is_admin then
    raise exception 'GAME_OVER';
  end if;
  if p_status is not null and p_status not in ('yes','late','no','maybe') then
    raise exception 'BAD_STATUS';
  end if;
  select status into old from votes where game_id = p_game and member_id = p_member;
  if p_status is null then
    delete from votes where game_id = p_game and member_id = p_member;
  else
    insert into votes (game_id, member_id, status) values (p_game, p_member, p_status)
    on conflict (game_id, member_id) do update set status = excluded.status, updated_at = now();
  end if;
  -- 마감 이후 본인 변경은 운영진에게 알림
  if now() >= g.deadline and not by_admin and coalesce(old, '') <> coalesce(p_status, '') then
    select name into who from members where id = p_member;
    insert into admin_alerts (game_id, body)
    values (g.id, who || ': ' || _status_kr(old) || ' → ' || _status_kr(p_status) ||
                  ' (' || _game_label(g) || ' 마감 후 변경)');
  end if;
  return json_build_object('ok', true);
end $$;

create or replace function cast_vote(p_token text, p_game bigint, p_status text) returns json
language plpgsql security definer set search_path = public as $$
declare m members;
begin
  m := _me(p_token);
  return _set_vote(m, p_game, m.id, p_status, false);
end $$;

-- ---------- 푸시 구독 저장 ----------
create or replace function save_push(p_token text, p_endpoint text, p_p256dh text, p_auth text) returns json
language plpgsql security definer set search_path = public as $$
declare m members;
begin
  m := _me(p_token);
  insert into push_subs (member_id, endpoint, p256dh, auth) values (m.id, p_endpoint, p_p256dh, p_auth)
  on conflict (endpoint) do update
    set member_id = excluded.member_id, p256dh = excluded.p256dh, auth = excluded.auth;
  return json_build_object('ok', true);
end $$;

create or replace function set_my_phone(p_token text, p_phone text) returns json
language plpgsql security definer set search_path = public as $$
declare m members; ph text := _phone(p_phone);
begin
  m := _me(p_token);
  if coalesce(trim(p_phone), '') <> '' and ph is null then raise exception 'BAD_PHONE'; end if;
  update members set phone = ph where id = m.id;
  return json_build_object('ok', true, 'phone', ph);
end $$;

-- ---------- 운영진(관리자) 기능 ----------
create or replace function admin_members(p_token text) returns json
language plpgsql security definer set search_path = public as $$
begin
  perform _admin(p_token);
  return (select coalesce(json_agg(json_build_object(
            'id', mm.id, 'name', mm.name, 'token', mm.token, 'is_admin', mm.is_admin,
            'active', mm.active, 'claimed', mm.claimed_at is not null, 'phone', mm.phone, 'back_no', mm.back_no, 'role', mm.role,
            'push', (select count(*) from push_subs ps where ps.member_id = mm.id),
            'push_ok', (select count(*) from push_subs ps where ps.member_id = mm.id and ps.last_ok is not null
                          and (ps.last_fail is null or ps.last_ok > ps.last_fail)),
            'push_fail', (select count(*) from push_subs ps where ps.member_id = mm.id and ps.last_fail is not null
                          and (ps.last_ok is null or ps.last_fail > ps.last_ok)),
            'last_ok', (select max(ps.last_ok) from push_subs ps where ps.member_id = mm.id),
            'fail_code', (select ps.fail_code from push_subs ps where ps.member_id = mm.id and ps.last_fail is not null order by ps.last_fail desc limit 1),
            'last_seen', mm.last_seen, 'client', mm.client)
          order by mm.active desc, mm.back_no nulls last, mm.name), '[]') from members mm);
end $$;

-- 앱을 열 때마다: 마지막 접속·기기 상태 기록 (개인코드로 들어온 사람도 '가입'으로 처리)
create or replace function report_client(p_token text, p_info jsonb) returns json
language plpgsql security definer set search_path = public as $$
declare m members;
begin
  m := _me(p_token);
  update members set last_seen = now(), client = p_info, claimed_at = coalesce(claimed_at, now()) where id = m.id;
  return json_build_object('ok', true);
end $$;

-- 내 폰으로 '서버에서' 실제 알림 보내 보기 (기기 상태 점검)
create or replace function request_test_push(p_token text) returns json
language plpgsql security definer set search_path = public as $$
declare m members;
begin
  m := _me(p_token);
  if not exists (select 1 from push_subs where member_id = m.id) then
    return json_build_object('ok', false, 'reason', 'NO_DEVICE');
  end if;
  if exists (select 1 from broadcasts where member_id = m.id and created_at > now() - interval '20 seconds') then
    return json_build_object('ok', true, 'again', true);
  end if;
  insert into broadcasts (game_id, title, body, member_id)
  values (null, '🔔 알림 점검', '이 알림이 보이면 정상이에요. 투표 알림도 이렇게 옵니다.', m.id);
  perform _kick_notify();
  return json_build_object('ok', true);
end $$;


-- 투표 독려: 운영진이 버튼을 누르면 그 일정에 아직 답하지 않은 사람에게만 알림 (메시지는 랜덤)
create or replace function admin_nudge(p_token text, p_game bigint) returns json
language plpgsql security definer set search_path = public as $$
declare g games; lbl text; msgs text[][]; k int; n int := 0; nodev int := 0; tot int := 0; r record;
begin
  perform _admin(p_token);
  select * into g from games where id = p_game;
  if not found then raise exception 'NO_GAME'; end if;
  if now() >= g.deadline then return json_build_object('ok', false, 'reason', 'CLOSED'); end if;
  if exists (select 1 from broadcasts where game_id = g.id and member_id is not null
               and title like '⚾%' and created_at > now() - interval '10 minutes') then
    return json_build_object('ok', false, 'reason', 'RECENT');
  end if;
  lbl := _game_label(g) || ' ' || case when g.title in ('정기 경기', '경기') then '경기' else g.title end;
  msgs := array[
    ['⚾ 감독님 사인 나왔습니다!', lbl || E' 투표가 아직 비어 있어요.\n참석·불참 한 번만 눌러주세요 🙏'],
    ['⚾ 투 스트라이크! 이제 투표할 차례', lbl || E' — 삼진 당하기 전에 투표 한 방 부탁드려요!'],
    ['⚾ 라인업 카드에 빈칸이 있어요', lbl || E' 오시나요? 감독님이 연필 들고 기다리는 중 ✏️'],
    ['⚾ 덕아웃에서 찾고 있어요', lbl || E' 투표 아직이시죠? 불참이어도 괜찮아요, 미응답만 아니면 OK!'],
    ['⚾ 타임! 투표하고 가실게요', lbl || E' — 10초면 끝나요. 알림에서 바로 참석/불참 누르세요'],
    ['⚾ 마지막 타석, 투표 부탁드려요', lbl || E' 인원 맞춰야 경기가 됩니다. 꾹 눌러주세요 💪']
  ];
  for r in select m.id, exists (select 1 from push_subs ps where ps.member_id = m.id) as dev
             from members m
            where m.active
              and not exists (select 1 from votes v where v.game_id = g.id and v.member_id = m.id and v.status <> 'maybe')
  loop
    tot := tot + 1;
    if not r.dev then nodev := nodev + 1; continue; end if;
    k := 1 + floor(random() * array_length(msgs, 1))::int;
    insert into broadcasts (game_id, title, body, member_id) values (g.id, msgs[k][1], msgs[k][2], r.id);
    n := n + 1;
  end loop;
  if n > 0 then perform _kick_notify(); end if;
  return json_build_object('ok', true, 'sent', n, 'total', tot, 'no_device', nodev);
end $$;

create or replace function admin_add_members(p_token text, p_names text) returns json
language plpgsql security definer set search_path = public as $$
declare item text; n text; ph text; added int := 0; updated int := 0;
begin
  perform _admin(p_token);
  foreach item in array regexp_split_to_array(coalesce(p_names, ''), '[\n,]+') loop
    ph := _phone(substring(item from '01[0-9][-. ]?[0-9]{3,4}[-. ]?[0-9]{4}'));
    n := regexp_replace(regexp_replace(item, '01[0-9][-. ]?[0-9]{3,4}[-. ]?[0-9]{4}', ''), '^\s+|\s+$', '', 'g');
    continue when n = '';
    if exists (select 1 from members where name = n and active) then
      if ph is not null then update members set phone = ph where name = n and active; updated := updated + 1; end if;
    else
      insert into members (name, phone) values (n, ph);
      added := added + 1;
    end if;
  end loop;
  return json_build_object('added', added, 'updated', updated);
end $$;

create or replace function admin_update_member(p_token text, p_id bigint, p_name text,
                                               p_active boolean, p_admin boolean, p_reset boolean default false, p_phone text default null)
returns json language plpgsql security definer set search_path = public as $$
declare me members;
begin
  me := _admin(p_token);
  if p_id = me.id and (p_admin = false or p_active = false) then
    raise exception 'CANNOT_DEMOTE_SELF';
  end if;
  update members set
    name = coalesce(nullif(trim(p_name), ''), name),
    active = coalesce(p_active, active),
    is_admin = coalesce(p_admin, is_admin),
    phone = case when p_phone is null then phone when trim(p_phone) = '' then null else coalesce(_phone(p_phone), phone) end,
    claimed_at = case when p_reset then null else claimed_at end,
    token = case when p_reset then gen_code() else token end
  where id = p_id;
  if p_reset then delete from push_subs where member_id = p_id; end if;
  return json_build_object('ok', true);
end $$;

create or replace function admin_save_game(p_token text, p_id bigint, p_date date, p_time text,
    p_title text, p_place text, p_deadline timestamptz, p_min int, p_repeat int default 1, p_note text default null)
returns json language plpgsql security definer set search_path = public as $$
declare old games; nw games; chg text := '';
begin
  perform _admin(p_token);
  if p_id is null then
    for i in 0 .. greatest(coalesce(p_repeat, 1), 1) - 1 loop
      insert into games (game_date, start_time, title, place, deadline, min_players, note)
      values (p_date + i * 7, nullif(p_time, '')::time, coalesce(nullif(trim(p_title), ''), '정기 경기'),
              nullif(trim(p_place), ''), p_deadline + make_interval(days => i * 7), coalesce(p_min, 9), nullif(trim(p_note), ''));
    end loop;
  else
    select * into old from games where id = p_id;
    if not found then raise exception 'NO_GAME'; end if;
    update games set game_date = p_date, start_time = nullif(p_time, '')::time,
           title = coalesce(nullif(trim(p_title), ''), old.title), place = nullif(trim(p_place), ''),
           deadline = p_deadline, min_players = coalesce(p_min, old.min_players, 9), note = nullif(trim(p_note), '')
     where id = p_id returning * into nw;
    -- 바뀐 내용 정리 → 팀원 전체에게 변경 알림
    if old.game_date <> nw.game_date or old.start_time is distinct from nw.start_time then
      chg := chg || E'\n일정: ' || _game_label(old) || ' → ' || _game_label(nw);
    end if;
    if old.title is distinct from nw.title then
      chg := chg || E'\n종류: ' || old.title || ' → ' || nw.title;
    end if;
    if old.place is distinct from nw.place then
      chg := chg || E'\n장소: ' || coalesce(old.place, '-') || ' → ' || coalesce(nw.place, '-');
    end if;
    if old.note is distinct from nw.note and nw.note is not null then
      chg := chg || E'\n📢 공지: ' || nw.note;
    end if;
    if old.deadline <> nw.deadline then
      chg := chg || E'\n투표 마감: ' || to_char(nw.deadline at time zone 'Asia/Seoul', 'FMMM/FMDD HH24:MI');
      -- 새 마감 기준으로 리마인드·결과 알림을 다시 보내도록 초기화
      delete from notify_log where game_id = p_id and kind <> 'open';
    end if;
    if chg <> '' then
      insert into broadcasts (game_id, title, body) values (p_id, '📢 일정 변경', _game_label(nw) || coalesce(' · ' || nw.place, '') || chg);
    end if;
  end if;
  return json_build_object('ok', true);
end $$;

create or replace function admin_delete_game(p_token text, p_id bigint) returns json
language plpgsql security definer set search_path = public as $$
begin
  perform _admin(p_token);
  delete from games where id = p_id;
  return json_build_object('ok', true);
end $$;

create or replace function admin_set_vote(p_token text, p_game bigint, p_member bigint, p_status text) returns json
language plpgsql security definer set search_path = public as $$
declare m members;
begin
  m := _admin(p_token);
  return _set_vote(m, p_game, p_member, p_status, true);
end $$;

create or replace function admin_year_stats(p_token text, p_year int) returns json
language plpgsql security definer set search_path = public as $$
declare
  today date := (now() at time zone 'Asia/Seoul')::date;
  y0 date := make_date(p_year, 1, 1); y1 date := make_date(p_year + 1, 1, 1);
begin
  perform _admin(p_token);
  return json_build_object(
    'year', p_year,
    'years', (select coalesce(json_agg(distinct extract(year from game_date)::int), '[]') from games where game_date < today),
    'games', (select count(*) from games where game_date >= y0 and game_date < y1 and game_date < today),
    'rows', (select coalesce(json_agg(x order by x.attended desc, x.responded desc, x.back_no nulls last, x.name), '[]') from (
      select mm.id, mm.name, mm.back_no, mm.role,
        count(v.*) filter (where v.status in ('yes','late')) as attended,
        count(v.*) filter (where v.status = 'no') as absent,
        count(v.*) filter (where v.status in ('yes','late','no')) as responded
      from members mm
      left join votes v on v.member_id = mm.id
        and v.game_id in (select id from games where game_date >= y0 and game_date < y1 and game_date < today)
      where mm.active
      group by mm.id) x)
  );
end $$;

create or replace function admin_save_settings(p_token text, p_team text, p_join_code text,
    p_hours int[], p_qs int, p_qe int) returns json
language plpgsql security definer set search_path = public as $$
begin
  perform _admin(p_token);
  update settings set
    team_name = coalesce(nullif(trim(p_team), ''), team_name),
    join_code = coalesce(nullif(upper(trim(p_join_code)), ''), join_code),
    remind_hours = coalesce(p_hours, remind_hours),
    quiet_start = coalesce(p_qs, quiet_start),
    quiet_end = coalesce(p_qe, quiet_end)
  where id = 1;
  return json_build_object('ok', true);
end $$;

-- ---------- 알림 대상 뽑기 (자동 발송기 전용) ----------
create or replace function claim_notifications(p_now timestamptz default now(), p_sms boolean default false)
returns table (token text, endpoint text, p256dh text, auth text,
               title text, body text, tag text, game_id bigint, vote_actions boolean,
               channel text, phone text)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare
  s settings; g games; m members; v_status text;
  hr int := extract(hour from (p_now at time zone 'Asia/Seoul'))::int;
  today date := (p_now at time zone 'Asia/Seoul')::date;
  h int; kinds text[]; newk text[]; lbl text; dl text; left_s text; lft interval;
  ttl text; msg text; cnt_yes int; cnt_late int; cnt_no int; cnt_maybe int; cnt_none int;
  none_names text; last_h int; a admin_alerts; b broadcasts;
begin
  select * into s from settings where id = 1;

  -- (0) 본인이 요청한 점검 알림 → 그 사람에게만, 시간 상관없이 바로
  for b in select * from broadcasts where sent_at is null and member_id is not null order by id loop
    update broadcasts set sent_at = p_now where id = b.id;
    return query select mm.token, ps.endpoint, ps.p256dh, ps.auth, b.title, b.body,
                        case when b.game_id is null then 'test-' else 'nudge-' end || b.id,
                        b.game_id, b.game_id is not null, 'push', null::text
                   from members mm join push_subs ps on ps.member_id = mm.id
                  where mm.id = b.member_id;
  end loop;

  -- 방해금지 시간에는 아무것도 보내지 않음 (끝나면 밀린 알림이 나감)
  if (s.quiet_start > s.quiet_end and (hr >= s.quiet_start or hr < s.quiet_end))
     or (s.quiet_start < s.quiet_end and hr >= s.quiet_start and hr < s.quiet_end) then
    return;
  end if;

  select min(x) into last_h from unnest(s.remind_hours) x;

  for g in select * from games ga where ga.game_date >= today and ga.created_at <= p_now
           order by ga.deadline loop
    lbl := _game_label(g) || ' ' || case when g.title in ('정기 경기', '경기') then '경기' else g.title end || coalesce(' · ' || g.place, '');
    dl  := to_char(g.deadline at time zone 'Asia/Seoul', 'FMMM/FMDD HH24:MI');

    select count(*) filter (where vv.status = 'yes'), count(*) filter (where vv.status = 'late'),
           count(*) filter (where vv.status = 'no'),  count(*) filter (where vv.status = 'maybe')
      into cnt_yes, cnt_late, cnt_no, cnt_maybe
      from votes vv join members mm on mm.id = vv.member_id and mm.active where vv.game_id = g.id;

    if p_now < g.deadline - interval '7 days' then
      continue;  -- 한 달치를 미리 만들어도, 마감 7일 전부터 알림 시작
    elsif p_now < g.deadline then
      -- (1) 미투표자·미정 리마인드
      for m in select mm.* from members mm
                where mm.active
                  and (exists (select 1 from push_subs ps where ps.member_id = mm.id)
                       or (p_sms and mm.phone is not null))
                  and not exists (select 1 from votes vv where vv.game_id = g.id and vv.member_id = mm.id
                                   and vv.status <> 'maybe') loop
        select vv.status into v_status from votes vv where vv.game_id = g.id and vv.member_id = m.id;
        kinds := case when v_status = 'maybe' then '{}'::text[] else array['open'] end;
        foreach h in array s.remind_hours loop
          if p_now >= g.deadline - make_interval(hours => h) then kinds := kinds || ('r' || h); end if;
        end loop;
        select array_agg(k) into newk from unnest(kinds) k
         where not exists (select 1 from notify_log l where l.game_id = g.id and l.member_id = m.id and l.kind = k);
        continue when newk is null;
        insert into notify_log (game_id, member_id, kind) select g.id, m.id, k from unnest(newk) k;

        if newk = array['open'] then
          ttl := '⚾ ' || s.team_name || ' 참석 투표';
          msg := lbl || E'\n참석 여부를 알려주세요 (마감 ' || dl || ')' || coalesce(E'\n📢 ' || g.note, '');
        else
          lft := g.deadline - p_now;
          left_s := case when lft >= interval '1 day'
                           then extract(day from lft)::int || '일 ' || extract(hour from lft)::int || '시간'
                         when lft >= interval '1 hour' then extract(hour from lft)::int || '시간'
                         else greatest(extract(minute from lft)::int, 1) || '분' end;
          ttl := case when v_status = 'maybe' then '🤔 미정 → 확정해 주세요' else '⏰ 아직 투표 안 하셨어요' end;
          msg := lbl || E'\n마감까지 ' || left_s || ' 남음 (' || dl || ')';
        end if;
        return query select m.token, ps.endpoint, ps.p256dh, ps.auth, ttl, msg,
                            'game-' || g.id, g.id, true, 'push', null::text
                       from push_subs ps where ps.member_id = m.id;
        -- 마감 전 리마인드는 문자로도 (링크는 발송기가 붙임)
        if p_sms and m.phone is not null and exists (select 1 from unnest(newk) k where k like 'r%') then
          return query select m.token, null::text, null::text, null::text, ttl,
                              json_build_object('team', s.team_name, 'name', m.name, 'when', _game_label(g),
                                                'place', coalesce(g.place, '미정'), 'deadline', dl)::text,
                              'game-' || g.id, g.id, false, 'sms', m.phone;
        end if;
      end loop;

      -- (2) 마지막 리마인드 시점에 인원 부족이면 운영진에게 경보
      if last_h is not null and p_now >= g.deadline - make_interval(hours => last_h)
         and cnt_yes + cnt_late < g.min_players then
        for m in select mm.* from members mm where mm.active and mm.is_admin
                  and not exists (select 1 from notify_log l where l.game_id = g.id and l.member_id = mm.id and l.kind = 'short') loop
          insert into notify_log (game_id, member_id, kind) values (g.id, m.id, 'short');
          return query select m.token, ps.endpoint, ps.p256dh, ps.auth,
                              '⚠️ 인원 부족 경보',
                              lbl || E'\n현재 참석 ' || (cnt_yes + cnt_late) || '명 / 최소 ' || g.min_players || '명 (마감 ' || dl || ')',
                              'short-' || g.id, g.id, false, 'push', null::text
                         from push_subs ps where ps.member_id = m.id;
        end loop;
      end if;

    else
      -- (3) 마감: 운영진에게 결과 요약, 참석자에게 확정 안내
      select count(*), string_agg(mm.name, ', ' order by mm.back_no nulls last, mm.name) into cnt_none, none_names
        from members mm where mm.active
         and not exists (select 1 from votes vv where vv.game_id = g.id and vv.member_id = mm.id);

      for m in select mm.* from members mm where mm.active
                and not exists (select 1 from notify_log l where l.game_id = g.id and l.member_id = mm.id and l.kind = 'final') loop
        insert into notify_log (game_id, member_id, kind) values (g.id, m.id, 'final');
        select vv.status into v_status from votes vv where vv.game_id = g.id and vv.member_id = m.id;
        if m.is_admin then
          ttl := case when cnt_yes + cnt_late < g.min_players then '⚠️ 투표 마감 · 인원 부족' else '📋 투표 마감 결과' end;
          msg := lbl || E'\n참석 ' || (cnt_yes + cnt_late) || ' · 불참 ' || cnt_no ||
                 ' · 미응답 ' || (cnt_none + cnt_maybe) ||
                 coalesce(E'\n미응답: ' || none_names, '');
        elsif v_status in ('yes', 'late') then
          ttl := '✅ ' || case when g.title in ('정기 경기', '경기') then '경기' else g.title end || ' 확정';
          msg := lbl || E'\n참석 ' || (cnt_yes + cnt_late) || '명으로 마감됐어요. 경기장에서 봬요!';
        else
          continue;
        end if;
        return query select m.token, ps.endpoint, ps.p256dh, ps.auth, ttl, msg,
                            'final-' || g.id, g.id, false, 'push', null::text
                       from push_subs ps where ps.member_id = m.id;
      end loop;
    end if;
  end loop;

  -- (3-2) 경기 정보 변경 → 팀원 전체
  for b in select * from broadcasts where sent_at is null and member_id is null order by id loop
    update broadcasts set sent_at = p_now where id = b.id;
    return query select mm.token, ps.endpoint, ps.p256dh, ps.auth, b.title, b.body,
                        'chg-' || b.id, b.game_id, false, 'push', null::text
                   from members mm join push_subs ps on ps.member_id = mm.id
                  where mm.active;
  end loop;

  -- (4) 마감 후 변경 알림 → 운영진
  for a in select * from admin_alerts where sent_at is null order by id loop
    update admin_alerts set sent_at = p_now where id = a.id;
    return query select mm.token, ps.endpoint, ps.p256dh, ps.auth, '🔄 마감 후 변경', a.body,
                        'alert-' || a.id, a.game_id, false, 'push', null::text
                   from members mm join push_subs ps on ps.member_id = mm.id
                  where mm.active and mm.is_admin;
  end loop;
end $$;

-- ---------- 알림 자동 실행 (5분마다 + 새 경기 올리는 즉시) ----------
alter table settings add column if not exists notify_url text;
alter table settings add column if not exists cron_secret text not null default md5(random()::text || clock_timestamp()::text);
create extension if not exists pg_net;
create extension if not exists pg_cron;

create or replace function _kick_notify() returns void
language plpgsql security definer set search_path = public as $$
declare s settings;
begin
  select * into s from settings where id = 1;
  if s.notify_url is null then return; end if;
  perform net.http_post(url := s.notify_url,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', s.cron_secret),
    body := '{}'::jsonb,
    timeout_milliseconds := 55000);
end $$;

create or replace function _games_kick() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform _kick_notify();
  return null;
end $$;
drop trigger if exists games_kick on games;
create trigger games_kick after insert or update on games for each statement execute function _games_kick();

select cron.unschedule(jobid) from cron.job where jobname = 'bamb-notify';
select cron.schedule('bamb-notify', '*/5 * * * *', 'select public._kick_notify()');

-- ---------- 권한: 앱(anon)은 아래 함수만 호출 가능 ----------
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function join_list(text), join_claim(text, bigint, text), app_state(text), set_my_phone(text, text),
  cast_vote(text, bigint, text), save_push(text, text, text, text),
  admin_members(text), admin_add_members(text, text),
  admin_update_member(text, bigint, text, boolean, boolean, boolean, text),
  admin_save_game(text, bigint, date, text, text, text, timestamptz, int, int, text),
  admin_delete_game(text, bigint), admin_set_vote(text, bigint, bigint, text),
  report_client(text, jsonb), request_test_push(text), admin_nudge(text, bigint),
  admin_save_settings(text, text, text, int[], int, int), admin_year_stats(text, int)
to anon, authenticated;
grant execute on function claim_notifications(timestamptz, boolean) to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;

-- ---------- 첫 운영진 계정 (이름은 바꿔도 됩니다) ----------
insert into members (name, is_admin)
select '이영민', true
where not exists (select 1 from members where is_admin);

-- 실행 후 아래 결과의 token(6자리)이 운영진 개인 코드입니다
select name, token as "운영진 개인코드", (select join_code from settings) as "팀 가입코드"
from members where is_admin;
