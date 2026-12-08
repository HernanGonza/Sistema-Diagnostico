-- El consentimiento informa cómo pedir ver, corregir o borrar los datos (Ley 25.326, art. 6).
update public.contenidos set updated_at = now(),
  valor = jsonb_set(valor, '{consentimiento}', to_jsonb((valor->>'consentimiento') || ' Puedo pedir ver, corregir o borrar mis datos escribiendo a hola@tacuara.com.ar.'))
where clave = 'textos' and valor ? 'consentimiento' and valor->>'consentimiento' not like '%hola@tacuara.com.ar%';
