-- La autoría la registra el servidor; el cliente ya no la envía
create function public.pa_autor_documento() returns trigger
language plpgsql set search_path = public as $$
begin
  if auth.uid() is not null then
    new.subido_por = auth.uid();
    new.subido_correo = auth.jwt() ->> 'email';
  end if;
  return new;
end $$;
create trigger pa_documentos_autor before insert on public.pa_documentos
  for each row execute function public.pa_autor_documento();

create function public.pa_autor_revision() returns trigger
language plpgsql set search_path = public as $$
begin
  if auth.uid() is not null then
    new.actualizado_correo = auth.jwt() ->> 'email';
  end if;
  return new;
end $$;
create trigger pa_revisiones_autor before insert or update on public.pa_revisiones
  for each row execute function public.pa_autor_revision();

-- Solo quien puede editar ve quién subió cada documento
create function public.pa_autores() returns table (documento bigint, correo text)
language sql stable security definer set search_path = public as $$
  select id, subido_correo from public.pa_documentos where public.puede_editar('asignaturas');
$$;

revoke execute on function public.pa_autor_documento() from public, anon, authenticated;
revoke execute on function public.pa_autor_revision() from public, anon, authenticated;
revoke execute on function public.pa_autores() from public, anon;
grant execute on function public.pa_autores() to authenticated;
