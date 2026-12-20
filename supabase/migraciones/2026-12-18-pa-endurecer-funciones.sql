alter function public.pa_touch() set search_path = public;
revoke execute on function public.pa_documento_actual() from public, anon, authenticated;
revoke execute on function public.pa_touch() from public, anon, authenticated;
revoke execute on function public.puede_editar(text) from anon;
