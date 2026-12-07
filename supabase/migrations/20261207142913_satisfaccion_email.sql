-- En la encuesta de satisfacción el email es obligatorio: se usa para el seguimiento.
create or replace function privado.contacto_satisfaccion(p jsonb) returns jsonb
language plpgsql stable set search_path = '' as $$
declare v_email text;
begin
  if jsonb_typeof(p) is distinct from 'object' then perform privado.error('Faltan tus datos.'); end if;
  if p -> 'consentimiento' is distinct from 'true'::jsonb then
    perform privado.error('Necesitamos tu consentimiento para continuar.', 'consentimiento');
  end if;
  v_email := lower(privado.texto(p, 'email', 120));
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then perform privado.error('Revisá el email.', 'email'); end if;
  return jsonb_build_object(
    'nombre', privado.texto(p, 'nombre', 80),
    'negocio', privado.texto(p, 'negocio', 80),
    'whatsapp', privado.normalizar_whatsapp(privado.texto(p, 'whatsapp', 30)),
    'email', v_email
  );
end $$;
