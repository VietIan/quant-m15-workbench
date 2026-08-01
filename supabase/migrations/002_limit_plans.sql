-- ============================================================
-- MIGRATION 002: Bảng kế hoạch lệnh chờ và sự kiện vòng đời
-- ============================================================
-- Ghi chú:
--   - Mọi trạng thái đều dựa trên dữ liệu tham chiếu Twelve Data.
--   - Không phản ánh execution thực tế tại XM.
--   - Không phá dữ liệu cũ.
-- ============================================================

-- Bảng lưu kế hoạch lệnh chờ (snapshot từ quant engine)
create table if not exists public.limit_plans (
    id bigint generated always as identity primary key,

    symbol text not null default 'XAU/USD',
    timeframe text not null default '15min',
    model_version text not null,

    -- Thời điểm nến cuối cùng được dùng để tạo plan
    generated_bar_time timestamptz not null,

    side text not null,

    -- Trạng thái vòng đời tham chiếu
    state text not null default 'observe',

    entry numeric(20, 8) not null,
    zone_low numeric(20, 8) not null,
    zone_high numeric(20, 8) not null,
    stop_loss numeric(20, 8) not null,
    target numeric(20, 8) not null,
    reward_risk numeric(10, 4) not null,

    zone_quality_score numeric(6, 2) not null,
    fill_score numeric(6, 2) not null,
    adverse_selection_score numeric(6, 2) not null,

    regime text,
    evidence jsonb default '[]'::jsonb,
    risks jsonb default '[]'::jsonb,
    invalid_reasons jsonb default '[]'::jsonb,

    -- Hết hạn sau 24 giờ kể từ generated
    expires_at timestamptz,

    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),

    -- Không nhân bản plan cùng nến + cùng phía
    constraint limit_plans_unique
        unique (symbol, timeframe, model_version, generated_bar_time, side),

    constraint limit_plans_side_check
        check (side in ('buy-limit', 'sell-limit')),

    constraint limit_plans_state_check
        check (state in (
            'observe',
            'armed',
            'waiting',
            'reference_touched',
            'reference_stop_hit',
            'reference_target_hit',
            'invalidated',
            'expired'
        ))
);

create index if not exists limit_plans_bar_time_idx
    on public.limit_plans (generated_bar_time desc);

create index if not exists limit_plans_symbol_state_idx
    on public.limit_plans (symbol, state, generated_bar_time desc);


-- Bảng sự kiện vòng đời
create table if not exists public.plan_events (
    id bigint generated always as identity primary key,

    plan_id bigint not null references public.limit_plans(id) on delete cascade,

    -- Loại sự kiện
    event_type text not null,

    -- Thời điểm nến được dùng để phát hiện sự kiện
    bar_time timestamptz not null,

    -- Giá tham chiếu tại thời điểm sự kiện (composite mid, không phải XM)
    reference_price numeric(20, 8),

    -- Metadata bổ sung dạng JSON
    metadata jsonb default '{}'::jsonb,

    created_at timestamptz not null default now(),

    constraint plan_events_type_check
        check (event_type in (
            'observed',
            'armed',
            'waiting',
            'reference_touched',
            'reference_stop_hit',
            'reference_target_hit',
            'invalidated',
            'expired'
        ))
);

create index if not exists plan_events_plan_idx
    on public.plan_events (plan_id, bar_time desc);


-- Row Level Security
alter table public.limit_plans
    enable row level security;

alter table public.plan_events
    enable row level security;

-- Public chỉ được đọc
revoke insert, update, delete
    on public.limit_plans
    from anon, authenticated;

revoke insert, update, delete
    on public.plan_events
    from anon, authenticated;

grant select
    on public.limit_plans
    to anon, authenticated;

grant select
    on public.plan_events
    to anon, authenticated;

drop policy if exists limit_plans_read_policy
    on public.limit_plans;

create policy limit_plans_read_policy
    on public.limit_plans
    for select
    to anon, authenticated
    using (true);

drop policy if exists plan_events_read_policy
    on public.plan_events;

create policy plan_events_read_policy
    on public.plan_events
    for select
    to anon, authenticated
    using (true);
