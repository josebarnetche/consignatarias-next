import type { Metadata } from 'next'
import { FAQPageSchema } from '@/components/seo/JsonLd'
import { FaqList } from '@/components/seo/FaqList'
import { FAQ_PRO } from '@/components/pro/CorredorConMarca'
import ParaConsignatarias from '@/components/pro/ParaConsignatarias'
import { CONDICION_PRO_CONSIGNATARIA, PRO_CONSIGNATARIA } from '@/lib/pro-consignataria'

export const metadata: Metadata = {
  title: 'Para consignatarias: un informe mensual con tu marca',
  description: `${PRO_CONSIGNATARIA.resumen} ${CONDICION_PRO_CONSIGNATARIA}.`,
  alternates: { canonical: 'https://www.consignatarias.com.ar/para-consignatarias' },
}

export default function ParaConsignatariasPage() {
  return (
    <ParaConsignatarias
      faq={
        <>
          <FAQPageSchema items={FAQ_PRO} />
          <FaqList items={FAQ_PRO} />
        </>
      }
    />
  )
}
