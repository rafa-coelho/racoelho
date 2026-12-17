/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    domains: ['images.unsplash.com'],
  },
  experimental: {
    serverActions: true,
  },
  // Staging nunca é indexado
  async headers() {
    if (process.env.NEXT_PUBLIC_SITE_ENV !== 'staging') return [];
    return [{ source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }];
  },
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'www.racoelho.com.br' }],
        destination: 'https://racoelho.com.br/:path*',
        permanent: true,
      },
      // O amigo secreto antigo virou o Sorteia lá
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'secret-santa.racoelho.com.br' }],
        destination: 'https://sorteiala.com.br/amigo-secreto',
        permanent: true,
      },
      // Simuladores tirados do ar até ficarem no nível do RMQ Simulator (temporário: 307)
      ...['load-balancer', 'fila-com-retry', 'websocket-reconexao', 'jwt'].map((slug) => ({
        source: `/ferramentas/${slug}`,
        destination: '/projetos',
        permanent: false,
      })),
      { source: '/ferramentas', destination: '/ferramentas/clt-x-pj', permanent: false },
      // URLs antigas que o Google ainda tenta
      { source: '/blog', destination: '/posts', permanent: true },
      { source: '/blog/:slug', destination: '/posts/:slug', permanent: true },
      // /ebooks/* redirecionava por JavaScript; agora é 308 de verdade
      { source: '/ebooks/:slug', destination: '/venda/:slug', permanent: true },
    ]
  },
};

module.exports = nextConfig; 