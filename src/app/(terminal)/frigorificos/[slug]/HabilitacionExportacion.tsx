/**
 * Habilitación por destino (China, Japón) de las plantas de este frigorífico.
 *
 * Cruza por número oficial de SENASA (ver `src/lib/comercio-exterior/plantas-habilitadas.ts`):
 * cada planta sale por separado con su propio estado, aunque la empresa tenga varias bajo el
 * mismo CUIT. Dice «habilitada para», nunca «exporta»: no hay fuente pública de embarques por
 * planta. Si la empresa no tiene ninguna planta en los registros, el bloque no se muestra.
 */
import {
  AVISO_HABILITADA,
  esVigenteQueFaenaVacunos,
  fechaGuion,
  lineaFuente,
  motivoPublicado,
  textoHabilitacion,
  type Habilitacion,
  type PlantaExportadora,
} from '@/lib/comercio-exterior/plantas-habilitadas'
import { titleCaseLugar } from '@/lib/frigorificos/ficha'

function FilaHabilitacion({ h }: { h: Habilitacion }) {
  const vigente = h.estado === 'vigente'
  const motivo = motivoPublicado(h)
  return (
    <li className="py-1.5">
      <span
        className={`text-xxs font-terminal px-1.5 py-0.5 border rounded-terminal ${
          vigente ? 'border-positive/30 text-positive' : 'border-negative/40 text-negative'
        }`}
      >
        {textoHabilitacion(h)}
      </span>
      {!vigente && (
        <span className="block text-xxs font-terminal text-zinc-400 mt-1 leading-relaxed">
          {h.suspendida_desde ? `Suspendida desde el ${fechaGuion(h.suspendida_desde)}. ` : ''}
          {motivo ? (
            <>
              Motivo publicado: {motivo}{' '}
              {h.fuente_suspension && (
                <a href={h.fuente_suspension} rel="nofollow noopener" target="_blank" className="text-accent hover:underline">
                  (fuente)
                </a>
              )}
            </>
          ) : (
            'Motivo no informado.'
          )}
        </span>
      )}
      <span className="block text-xxs font-terminal text-zinc-500 mt-1">
        Registro {h.registro}
        {h.vence ? ` · vence ${fechaGuion(h.vence)}` : ''} ·{' '}
        <a href={h.fuente} rel="nofollow noopener" target="_blank" className="hover:underline">
          {lineaFuente(h)}
        </a>
      </span>
    </li>
  )
}

export default function HabilitacionExportacion({
  plantas,
  nombreFicha,
}: {
  plantas: PlantaExportadora[]
  nombreFicha: string
}) {
  if (plantas.length === 0) return null
  return (
    <div className="terminal-panel" id="habilitacion-exportacion">
      <div className="terminal-panel-header flex items-center justify-between">
        <span className="text-zinc-200 text-label tracking-widest">HABILITACIÓN PARA EXPORTAR</span>
        <span className="text-xxs font-terminal text-zinc-500">China · Japón</span>
      </div>
      <div className="px-panel py-3 space-y-3">
        <p className="text-data font-terminal text-zinc-300 leading-relaxed">
          {plantas.length === 1
            ? `${nombreFicha} tiene una planta en los registros de habilitación de China o Japón.`
            : `${nombreFicha} tiene ${plantas.length} plantas en los registros de habilitación de China o Japón. Cada planta tiene su propia habilitación.`}
        </p>
        <ul className="divide-y divide-terminal-border border-y border-terminal-border">
          {plantas.map((p) => {
            const nombreDestino = p.nombre_registro_destino
            const titular = p.titular_senasa
            const mismoNombre =
              !titular || titular.toUpperCase().replace(/[^A-Z0-9]/g, '') === nombreDestino.toUpperCase().replace(/[^A-Z0-9]/g, '')
            const lugar = [p.localidad, p.provincia].filter(Boolean).map((s) => titleCaseLugar(s as string)).join(', ')
            const vacunaChina = p.habilitaciones.find((h) => h.destino === 'China' && h.especie === 'bovina')
            return (
              <li key={p.nro_oficial} className="py-2.5">
                <p className="text-data font-terminal text-zinc-100">
                  Planta Nº oficial SENASA <span className="tabular-nums">{p.nro_oficial}</span>
                  {lugar ? <span className="text-zinc-400"> · {lugar}</span> : null}
                </p>
                <p className="text-xxs font-terminal text-zinc-500 mt-0.5">
                  {p.tipo_planta.charAt(0).toUpperCase() + p.tipo_planta.slice(1)}
                  {mismoNombre ? '' : ` · en el registro del destino figura como ${nombreDestino}; en SENASA, ${titular}`}
                </p>
                {p.aclaracion && mismoNombre && (
                  <p className="text-xxs font-terminal text-zinc-500 mt-0.5">{p.aclaracion}</p>
                )}
                <ul className="mt-1">
                  {p.habilitaciones.map((h) => (
                    <FilaHabilitacion key={`${h.destino}-${h.especie}-${h.registro}`} h={h} />
                  ))}
                </ul>
                {vacunaChina?.estado === 'vigente' && !esVigenteQueFaenaVacunos(p) && (
                  <p className="text-xxs font-terminal text-zinc-400 mt-1 leading-relaxed">
                    {p.estado_rubro_faena_bovina_oct2026 === 'SUSPENDIDO'
                      ? 'No compra hacienda en pie para China: su rubro de faena bovina figuraba suspendido en SENASA el 06-10-2026.'
                      : p.faena_bovina === false
                        ? 'No figura con faena bovina en el padrón de SENASA: no es compradora de hacienda vacuna en pie.'
                        : 'Sin dato de faena bovina en el padrón de SENASA del 14-12-2026.'}
                  </p>
                )}
              </li>
            )
          })}
        </ul>
        <p className="text-xxs font-terminal text-zinc-500 leading-relaxed">
          {AVISO_HABILITADA} Fuentes: registro de la Aduana de China (CIFER) y listado del MAFF de Japón, cruzados con
          el padrón de SENASA por número oficial de planta.
        </p>
      </div>
    </div>
  )
}
