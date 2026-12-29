-- Si la hacienda de la consulta es propia o de terceros (comisionista, consignatario,
-- encargado). Lo indica quien llena el formulario de hacienda, que desde el 29-12-2026
-- ya no exige razón social. Nulo = la consulta no lo pregunta (formulario corto,
-- campos, planta). Pedido de José del 29-12-2026.
alter table public.producer_leads
  add column if not exists titularidad text
  check (titularidad in ('propia', 'terceros'));
