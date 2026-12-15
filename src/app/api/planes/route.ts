import { NextResponse } from 'next/server';
import { FICHA_GRATUITA, PRO_CONSIGNATARIA, VENTA_ONLINE_PRO_CONSIGNATARIA, enlaceMuestraPro } from '@/lib/pro-consignataria'

export const dynamic = 'force-static';
export const revalidate = false // Cost optimization: static at build time

const PLANS = {
  gratuito: {
    id: 'gratuito',
    name: 'Gratuito',
    price: 0,
    currency: 'ARS',
    billing: 'monthly',
    description: 'La ficha de la firma en el directorio y su panel, sin costo.',
    features: [...FICHA_GRATUITA],
    limits: {
      api_access: true,
      api_rate_limit: '1 req/min',
      priority_support: false,
    },
    cta: null,
  },
  pro: {
    id: 'pro',
    name: PRO_CONSIGNATARIA.nombre,
    price: PRO_CONSIGNATARIA.precioArs,
    currency: PRO_CONSIGNATARIA.moneda,
    price_includes_vat: false,
    minimum_term: null,
    online_checkout: VENTA_ONLINE_PRO_CONSIGNATARIA,
    billing: 'monthly',
    description: PRO_CONSIGNATARIA.resumen,
    features: [...PRO_CONSIGNATARIA.incluye],
    not_included: [...PRO_CONSIGNATARIA.noIncluye],
    cta: {
      text: 'Ver una muestra',
      url: enlaceMuestraPro(),
    },
  },
  enterprise: {
    id: 'enterprise',
    name: 'Enterprise',
    price: null, // Contact for pricing
    currency: 'ARS',
    billing: 'custom',
    description: 'Soluciones a medida para grandes operadores del mercado ganadero.',
    features: [
      'Dashboard personalizado',
      'API de datos de mercado completa',
      'Integración con sistemas propios',
      'Soporte dedicado con SLA',
      'Remates ilimitados',
      'Webhooks en tiempo real',
    ],
    limits: {
      remates_per_month: -1, // unlimited
      logo: true,
      analytics: true,
      api_access: true,
      api_rate_limit: 'unlimited',
      priority_support: true,
      webhooks: true,
      custom_integration: true,
    },
    cta: {
      text: 'Contactar ventas',
      url: 'mailto:agro@memola.com.ar?subject=Consulta%20Plan%20Enterprise',
    },
  },
};

export async function GET() {
  return NextResponse.json({
    success: true,
    plans: Object.values(PLANS),
    metadata: {
      default_currency: 'ARS',
      payment_provider: 'Rebill (planes de API; PRO Consignataria se pide por correo)',
      contact_email: 'agro@memola.com.ar',
      updated_at: new Date().toISOString(),
    },
  }, {
    headers: {
      'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=3600',
    },
  });
}

export async function OPTIONS() {
  return NextResponse.json({
    endpoints: {
      'GET /api/planes': {
        description: 'Lista todos los planes de suscripción disponibles',
        response: {
          plans: 'Array de planes con precios, features y límites',
          metadata: 'Información del proveedor de pagos y moneda',
        },
      },
    },
  });
}
