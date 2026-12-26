create table if not exists accounts(
 id bigserial primary key, email text unique not null, display_name text not null,
 password_hash text not null, is_admin boolean not null default false
);
create table if not exists sessions(
 token_hash text primary key, owner_id bigint references accounts on delete cascade,
 expires timestamptz not null
);
create table if not exists notebooks(
 owner_id bigint primary key references accounts on delete cascade,
 revision bigint not null default 0, problems jsonb not null default '[]'
);
