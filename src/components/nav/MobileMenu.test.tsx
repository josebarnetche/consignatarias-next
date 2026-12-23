import { describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'

vi.mock('next/navigation', () => ({ usePathname: () => '/' }))

import MobileMenu from './MobileMenu'

const GROUPS = [
  { label: 'Mercado', match: '/mercado', href: '/mercado', items: [{ label: 'Precios', href: '/precios' }] },
  { label: 'Remates', match: '/remates', href: '/remates', items: [] },
]

describe('menú móvil cerrado', () => {
  const html = renderToStaticMarkup(<MobileMenu groups={GROUPS} />)
  const panel = html.slice(html.indexOf('id="menu-movil"') - 5)

  it('el panel cerrado es inert: sus enlaces no reciben el foco del teclado', () => {
    // React 19: `inert` es booleano. Con el viejo `inert=""` el atributo no llegaba al HTML.
    expect(panel.slice(0, panel.indexOf('>'))).toMatch(/\binert=""/)
  })

  it('los enlaces siguen en el HTML aunque el panel esté cerrado (SEO mobile-first)', () => {
    expect(panel).toContain('href="/precios"')
    expect(panel).toContain('href="/remates"')
  })
})
