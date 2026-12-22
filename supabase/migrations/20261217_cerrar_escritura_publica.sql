-- Aplicada el 17-12-2026 (23:44, hora argentina) con OK de José.
--
-- El bucket consignataria-assets tenía INSERT y UPDATE para {public}: con la clave
--    pública del sitio alcanzaba para subir o reemplazar archivos. Todas las cargas
--    legítimas (logo, flyer) pasan por la API con service_role, que no usa políticas.
--    La lectura pública sigue igual.
drop policy if exists "Service role upload" on storage.objects;
drop policy if exists "Service role update" on storage.objects;

-- Volver atrás:
--   create policy "Service role upload" on storage.objects for insert with check (bucket_id = 'consignataria-assets');
--   create policy "Service role update" on storage.objects for update using (bucket_id = 'consignataria-assets');
