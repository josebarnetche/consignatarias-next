import type { ReactNode } from 'react'
import { MemolaBridge } from '@/components/MemolaBridge'
import { mesDeEdicion } from '@/lib/el-corredor-mes'
import corredorManifest from '../../../public/el-corredor/manifest.json'
import {
  ContactoMuestra,
  FichaGratuita,
  HeroCorredorMarca,
  QueRecibeTuCliente,
  QuienHaceCadaCosa,
} from './CorredorConMarca'

const EDICION = mesDeEdicion(corredorManifest.current.edition_label)

/** Página de producto de PRO Consignataria, genérica o a nombre de una firma. */
export default function ParaConsignatarias({ firma, faq }: { firma?: string; faq?: ReactNode }) {
  return (
    <div className="font-sans text-zinc-300">
      <HeroCorredorMarca mes={EDICION.largo} firma={firma} />
      <QueRecibeTuCliente mes={EDICION.largo} mesCorto={EDICION.mes} />
      <QuienHaceCadaCosa />
      <FichaGratuita />
      {faq && <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">{faq}</section>}
      <ContactoMuestra firma={firma} />
      {/* Puente a MEMOLA, debajo del contacto de PRO y sin montos de la agencia. */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <MemolaBridge placement="para_consignatarias" variant="bloque" titulo="¿Tu firma necesita algo más?" cta="Hablemos con MEMOLA →">
          Consignatarias.com.ar la creamos y la operamos en MEMOLA. Para consignatarias también hacemos el sitio propio,
          el catálogo y el video del remate, y la difusión en redes.
        </MemolaBridge>
      </section>
    </div>
  )
}
