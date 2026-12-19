-- 「다회 일정」 갱신 기록: 관리자가 「지금 갱신」을 누르면 requested 행이 생기고,
-- 맥에서 10분마다 도는 scripts/dahoe-runner.mts 가 집어 가서 /dahoe 를 실행합니다.
-- 월·수·금 오전 자동 갱신도 여기에 남습니다.
create table if not exists public.dahoe_runs (
  id uuid primary key default gen_random_uuid(),
  trigger text not null default 'manual' check (trigger in ('manual', 'schedule')),
  status text not null default 'requested' check (status in ('requested', 'running', 'done', 'failed')),
  requested_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz,
  message text not null default ''
);

create index if not exists dahoe_runs_requested_at on public.dahoe_runs (requested_at desc);

-- 서버(service role)만 읽고 씁니다
alter table public.dahoe_runs enable row level security;
