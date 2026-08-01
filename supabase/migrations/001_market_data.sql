-- ============================================================
-- DỮ LIỆU THỊ TRƯỜNG XAU/USD M15
-- ============================================================

create table if not exists public.market_bars (
    id bigint generated always as identity primary key,

    provider text not null,
    symbol text not null,
    timeframe text not null,

    bar_time timestamptz not null,

    open_price numeric(20, 8) not null,
    high_price numeric(20, 8) not null,
    low_price numeric(20, 8) not null,
    close_price numeric(20, 8) not null,

    price_type text not null default 'composite-mid',
    execution_venue text not null default 'not-xm',

    is_closed boolean not null default true,
    is_tradable_session boolean not null default false,

    quality_status text not null default 'warning',
    source_received_at timestamptz not null,
    ingested_at timestamptz not null default now(),

    constraint market_bars_unique
        unique (provider, symbol, timeframe, bar_time),

    constraint market_bars_quality_status_check
        check (quality_status in ('pass', 'warning', 'fail')),

    constraint market_bars_positive_prices_check
        check (
            open_price > 0
            and high_price > 0
            and low_price > 0
            and close_price > 0
        ),

    constraint market_bars_high_check
        check (
            high_price >= open_price
            and high_price >= close_price
            and high_price >= low_price
        ),

    constraint market_bars_low_check
        check (
            low_price <= open_price
            and low_price <= close_price
            and low_price <= high_price
        )
);

create index if not exists market_bars_lookup_idx
    on public.market_bars (
        symbol,
        timeframe,
        bar_time desc
    );

create index if not exists market_bars_tradable_idx
    on public.market_bars (
        symbol,
        timeframe,
        is_tradable_session,
        bar_time desc
    );


-- ============================================================
-- NHẬT KÝ MỖI LẦN COLLECTOR CHẠY
-- ============================================================

create table if not exists public.market_ingestion_runs (
    id bigint generated always as identity primary key,

    provider text not null,
    symbol text not null,
    timeframe text not null,

    status text not null default 'running',
    quality_status text,

    requested_count integer not null default 0,
    stored_count integer not null default 0,
    excluded_count integer not null default 0,

    error_message text,

    started_at timestamptz not null default now(),
    completed_at timestamptz,

    constraint market_ingestion_status_check
        check (
            status in (
                'running',
                'success',
                'skipped',
                'failed'
            )
        ),

    constraint market_ingestion_quality_check
        check (
            quality_status is null
            or quality_status in (
                'pass',
                'warning',
                'fail'
            )
        )
);

create index if not exists market_ingestion_runs_time_idx
    on public.market_ingestion_runs (started_at desc);


-- ============================================================
-- ROW LEVEL SECURITY
-- Trình duyệt chỉ được đọc.
-- Secret key phía server mới được ghi.
-- ============================================================

alter table public.market_bars
    enable row level security;

alter table public.market_ingestion_runs
    enable row level security;

revoke insert, update, delete
    on public.market_bars
    from anon, authenticated;

revoke insert, update, delete
    on public.market_ingestion_runs
    from anon, authenticated;

grant select
    on public.market_bars
    to anon, authenticated;

grant select
    on public.market_ingestion_runs
    to anon, authenticated;

drop policy if exists market_bars_read_policy
    on public.market_bars;

create policy market_bars_read_policy
    on public.market_bars
    for select
    to anon, authenticated
    using (true);

drop policy if exists market_ingestion_runs_read_policy
    on public.market_ingestion_runs;

create policy market_ingestion_runs_read_policy
    on public.market_ingestion_runs
    for select
    to anon, authenticated
    using (true);