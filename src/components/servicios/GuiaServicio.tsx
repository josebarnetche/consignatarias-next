import type { ReactNode } from 'react'
import { FAQPageSchema } from '@/components/seo/JsonLd'
import { jsonLd } from '@/lib/seo/json-ld'
import type { PedidoServicio } from '@/lib/pedido-servicio'
import { PedirServicio } from './PedirServicio'

type Guia = {
  servicio: PedidoServicio['servicio']
  title: string
  description: string
  url: string
  preguntas: { question: string; answer: string }[]
  children: ReactNode
}

export function GuiaServicio({ servicio, title, description, url, preguntas, children }: Guia) {
  const article = {
    '@context': 'https://schema.org', '@type': 'Article',
    headline: title, description, mainEntityOfPage: url, inLanguage: 'es-AR',
    author: { '@type': 'Organization', name: 'Consignatarias.com.ar' },
  }
  return (
    <article className="mx-auto max-w-3xl space-y-5 px-4 py-8 text-base leading-relaxed text-zinc-300 [&_a]:text-accent [&_a]:underline [&_h2]:mb-3 [&_h2]:pt-2 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-zinc-100 [&_li]:mb-3 [&_ul]:list-disc [&_ul]:pl-5">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(article) }} />
      <FAQPageSchema items={preguntas} />
      <h1 className="text-3xl font-bold leading-tight text-zinc-100">{title}</h1>
      <p>{description}</p>
      <a className="inline-block" href="#pedido">Pedir una {servicio === 'mensura' ? 'mensura' : 'perforación'}</a>
      {children}
      <PedirServicio servicio={servicio} />
      <section>
        <h2>Preguntas frecuentes</h2>
        <dl>
          {preguntas.map(({ question, answer }) => (
            <div key={question} className="mb-4">
              <dt className="font-semibold text-zinc-100">{question}</dt>
              <dd>{answer}</dd>
            </div>
          ))}
        </dl>
      </section>
    </article>
  )
}
