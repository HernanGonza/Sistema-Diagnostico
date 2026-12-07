-- Los 79 municipios de Misiones (IPEC, Censo 2022, más Fracrán y Dos Hermanas).
update public.contenidos set updated_at = now(), valor = to_jsonb(array[
  '25 de Mayo','9 de Julio','Alba Posse','Almafuerte','Apóstoles','Aristóbulo del Valle','Arroyo del Medio','Azara',
  'Bernardo de Irigoyen','Bonpland','Caá Yarí','Campo Grande','Campo Ramón','Campo Viera','Candelaria','Capioví',
  'Caraguatay','Cerro Azul','Cerro Corá','Colonia Alberdi','Colonia Aurora','Colonia Delicia','Colonia Polana',
  'Colonia Victoria','Colonia Wanda','Comandante Andresito','Concepción de la Sierra','Corpus Christi','Dos Arroyos',
  'Dos de Mayo','Dos Hermanas','El Alcázar','El Soberbio','Eldorado','Fachinal','Florentino Ameghino','Fracrán',
  'Garuhapé','Garupá','General Alvear','General Urquiza','Gobernador López','Gobernador Roca','Guaraní',
  'Hipólito Yrigoyen','Itacaruaré','Jardín América','Leandro N. Alem','Loreto','Los Helechos','Mártires',
  'Mojón Grande','Montecarlo','Oberá','Olegario Víctor Andrade','Panambí','Posadas','Pozo Azul','Profundidad',
  'Puerto Esperanza','Puerto Iguazú','Puerto Leoni','Puerto Libertad','Puerto Piray','Puerto Rico','Ruiz de Montoya',
  'Salto Encantado','San Antonio','San Ignacio','San Javier','San José','San Martín','San Pedro','San Vicente',
  'Santa Ana','Santa María','Santiago de Liniers','Santo Pipó','Tres Capones'])
where actividad = 'diagnostico' and clave = 'localidades';

create function privado.sin_tildes(t text) returns text
language sql immutable set search_path = '' as
$$ select translate(lower(t), 'áéíóúüñ', 'aeiouun') $$;

-- Devuelve el nombre oficial si coincide con un municipio; si no, lo escrito por la persona.
create function privado.localidad_oficial(entrada text) returns text
language sql stable set search_path = '' as $$
  select coalesce(
    (select m from public.contenidos c, jsonb_array_elements_text(c.valor) m
     where c.actividad = 'diagnostico' and c.clave = 'localidades'
       and privado.sin_tildes(m) = privado.sin_tildes(entrada) limit 1),
    entrada)
$$;

create or replace function privado.contacto_diagnostico(p jsonb) returns jsonb
language plpgsql stable set search_path = '' as $$
declare
  v_rubro text;
  v_empleados text;
  v_email text;
begin
  if jsonb_typeof(p) is distinct from 'object' then
    perform privado.error('Faltan tus datos.');
  end if;
  v_rubro := privado.texto(p, 'rubro', 60);
  v_empleados := privado.texto(p, 'empleados', 40);
  v_email := privado.texto(p, 'email', 120, false);

  if not exists (select 1 from public.contenidos c, jsonb_array_elements(c.valor) o
                 where c.actividad = 'diagnostico' and c.clave = 'rubros' and o ->> 'valor' = v_rubro) then
    perform privado.error('Elegí un rubro de la lista.', 'rubro');
  end if;
  if not exists (select 1 from public.contenidos c, jsonb_array_elements(c.valor) o
                 where c.actividad = 'diagnostico' and c.clave = 'empleados' and o ->> 'valor' = v_empleados) then
    perform privado.error('Elegí una opción de la lista.', 'empleados');
  end if;
  if v_email is not null and v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    perform privado.error('Revisá el email.', 'email');
  end if;
  if p -> 'consentimiento' is distinct from 'true'::jsonb then
    perform privado.error('Necesitamos tu consentimiento para continuar.', 'consentimiento');
  end if;

  return jsonb_build_object(
    'nombre', privado.texto(p, 'nombre', 80),
    'negocio', privado.texto(p, 'negocio', 80),
    'rubro', v_rubro,
    'empleados', v_empleados,
    'localidad', privado.localidad_oficial(regexp_replace(privado.texto(p, 'localidad', 60), '\s+', ' ', 'g')),
    'whatsapp', privado.normalizar_whatsapp(privado.texto(p, 'whatsapp', 30)),
    'email', v_email
  );
end $$;
