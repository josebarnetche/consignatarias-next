-- La API (src/app/api/producer-leads/route.ts) acepta intent='contactar_frigorifico' desde
-- FrigorificoConsultaGeneral, pero la regla de la base no lo admitía: cada «Consulta comercial
-- a la planta» fallaba al guardarse y no quedaba en ningún tablero (20 aperturas, 0 guardadas).
-- Aplicada vía MCP el 2026-12-23 con OK de José; este archivo la deja versionada.
alter table public.producer_leads drop constraint producer_leads_intent_check;
alter table public.producer_leads add constraint producer_leads_intent_check
  check (intent in ('vender','comprar','arrendar','consignar','tasar','arrendar_ofrezco','arrendar_busco','contactar_frigorifico'));
