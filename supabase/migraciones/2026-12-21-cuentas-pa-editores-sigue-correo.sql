-- Cuentas (21-12-2026): las asignaciones de programas de Asignaturas (pa_editores) se guardan por correo.
-- Antes, si una cuenta cambiaba su correo desde «Mi cuenta», perdía sus programas sin aviso.
-- Ahora la asignación sigue a la cuenta. APLICADO en el proyecto normativa-postgrados.
-- Respaldo previo (esquema no expuesto `respaldos`): perfiles, invitaciones, accesos, invit_accesos,
-- cf_asignaciones, cf_invit_programas y pa_editores con sufijo _20261221 (pa_editores: _20261221c).

create or replace function public.pa_editores_sigue_correo()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if lower(new.correo) is distinct from lower(old.correo) then
    delete from public.pa_editores d
      where d.correo = lower(old.correo)
        and exists (select 1 from public.pa_editores x where x.correo = lower(new.correo) and x.programa = d.programa);
    update public.pa_editores set correo = lower(new.correo) where correo = lower(old.correo);
  end if;
  return new;
end $$;
revoke all on function public.pa_editores_sigue_correo() from public, anon, authenticated;
drop trigger if exists pa_editores_sigue_correo on public.perfiles;
create trigger pa_editores_sigue_correo after update of correo on public.perfiles
  for each row execute function public.pa_editores_sigue_correo();

-- Prueba hecha (transacción revertida): al cambiar el correo de una cuenta con programas, la asignación pasó al correo nuevo.
-- REVERSA: drop trigger pa_editores_sigue_correo on public.perfiles; drop function public.pa_editores_sigue_correo();
