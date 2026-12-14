-- 「다회 일정」 탭에서 다회 공지를 모으는 인스타그램 계정
create table if not exists public.dahoe_accounts (
  id text primary key,                -- 인스타그램 계정 (@ 없이, 소문자)
  name text not null default '',      -- 보여 줄 이름 (가게·팽주)
  note text not null default '',      -- 위치·주력 차 등 한 줄
  created_at timestamptz not null default now()
);

alter table public.dahoe_accounts enable row level security;
drop policy if exists "dahoe accounts are readable by everyone" on public.dahoe_accounts;
create policy "dahoe accounts are readable by everyone" on public.dahoe_accounts for select using (true);

-- 처음 살펴보던 계정들
insert into public.dahoe_accounts (id, name, note, created_at) values
  ('donggak_', '동각', '용산 · 무이암차·자사호 · 다회 신청은 네이버 예약', '2026-12-14T00:00:00Z'),
  ('lamgaheun', '람가헌', '보이차 · 차그램 수업(목·토)', '2026-12-14T00:00:01Z'),
  ('tea_hojin', '호진', '', '2026-12-14T00:00:02Z'),
  ('tea_mate_diary', '티메이트', '입문자 퇴근茶다회', '2026-12-14T00:00:03Z'),
  ('laoshanghai_official', '라오상하이', '논현·신촌 · 수요 아침茶 다회, 특별다회, 차산지 여행', '2026-12-14T00:00:04Z'),
  ('soon_saem', '순샘', '여주 다루 · 매달 초 일정표 고정 게시물', '2026-12-14T00:00:05Z')
on conflict (id) do nothing;
