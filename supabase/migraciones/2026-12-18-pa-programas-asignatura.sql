-- Plataforma "asignaturas": programas de asignatura de los planes de estudio de postgrado FAHU
alter table public.accesos drop constraint accesos_plataforma_check;
alter table public.accesos add constraint accesos_plataforma_check
  check (plataforma = any (array['normativa','cursos','trayectorias','grupos','comisiones','asignaturas']));
alter table public.invit_accesos drop constraint invit_accesos_plataforma_check;
alter table public.invit_accesos add constraint invit_accesos_plataforma_check
  check (plataforma = any (array['normativa','cursos','trayectorias','grupos','comisiones','asignaturas']));

create table public.pa_asignaturas (
  id bigint generated always as identity primary key,
  programa bigint not null references public.cf_programas(id) on delete cascade,
  semestre text not null default '',
  orden int not null default 0,
  nombre text not null check (length(trim(nombre)) > 0),
  codigo text,
  caracter text not null default 'obligatoria' check (caracter in ('obligatoria','electiva','optativa')),
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now()
);
create index on public.pa_asignaturas(programa, orden);

create table public.pa_documentos (
  id bigint generated always as identity primary key,
  asignatura bigint not null references public.pa_asignaturas(id) on delete cascade,
  version_anio int not null check (version_anio between 1990 and 2100),
  ruta text not null,
  archivo text not null,
  tamano bigint,
  actual boolean not null default true,
  nota text,
  subido_por uuid default auth.uid(),
  subido_correo text default (auth.jwt() ->> 'email'),
  subido_en timestamptz not null default now()
);
create index on public.pa_documentos(asignatura);
create unique index pa_documentos_un_actual on public.pa_documentos(asignatura) where actual;

create table public.pa_revisiones (
  asignatura bigint not null references public.pa_asignaturas(id) on delete cascade,
  anio int not null check (anio between 1990 and 2100),
  estado text not null check (estado in ('vigente','por_confirmar','falta')),
  nota text,
  actualizado_correo text default (auth.jwt() ->> 'email'),
  actualizado timestamptz not null default now(),
  primary key (asignatura, anio)
);

-- Al marcar un documento como actual, los anteriores dejan de serlo (historial de versiones)
create or replace function public.pa_documento_actual() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.actual then
    update public.pa_documentos set actual = false
      where asignatura = new.asignatura and id <> new.id and actual;
  end if;
  return new;
end $$;
create trigger pa_documento_actual before insert or update of actual on public.pa_documentos
  for each row execute function public.pa_documento_actual();

create or replace function public.pa_touch() returns trigger language plpgsql as $$
begin new.actualizado = now(); return new; end $$;
create trigger pa_asignaturas_touch before update on public.pa_asignaturas for each row execute function public.pa_touch();
create trigger pa_revisiones_touch before update on public.pa_revisiones for each row execute function public.pa_touch();

alter table public.pa_asignaturas enable row level security;
alter table public.pa_documentos enable row level security;
alter table public.pa_revisiones enable row level security;

create policy "pa_asignaturas lectura" on public.pa_asignaturas for select to anon, authenticated using (true);
create policy "pa_asignaturas edicion" on public.pa_asignaturas for all to authenticated
  using (public.puede_editar('asignaturas')) with check (public.puede_editar('asignaturas'));
create policy "pa_documentos lectura" on public.pa_documentos for select to anon, authenticated using (true);
create policy "pa_documentos edicion" on public.pa_documentos for all to authenticated
  using (public.puede_editar('asignaturas')) with check (public.puede_editar('asignaturas'));
create policy "pa_revisiones lectura" on public.pa_revisiones for select to anon, authenticated using (true);
create policy "pa_revisiones edicion" on public.pa_revisiones for all to authenticated
  using (public.puede_editar('asignaturas')) with check (public.puede_editar('asignaturas'));

-- Archivos: bucket público de lectura, escritura solo editores
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('asignaturas', 'asignaturas', true, 20971520,
        array['application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict (id) do nothing;

create policy "asignaturas lectura publica" on storage.objects for select to anon, authenticated
  using (bucket_id = 'asignaturas');
create policy "asignaturas editores suben" on storage.objects for insert to authenticated
  with check (bucket_id = 'asignaturas' and public.puede_editar('asignaturas'));
create policy "asignaturas editores actualizan" on storage.objects for update to authenticated
  using (bucket_id = 'asignaturas' and public.puede_editar('asignaturas'));
create policy "asignaturas editores eliminan" on storage.objects for delete to authenticated
  using (bucket_id = 'asignaturas' and public.puede_editar('asignaturas'));

-- Función para saber, desde el cliente, si el usuario puede editar
grant execute on function public.puede_editar(text) to anon, authenticated;
