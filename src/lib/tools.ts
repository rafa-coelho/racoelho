// Ferramentas do site: aparecem no índice, no sitemap e nos posts ligados a cada uma.
export const RMQ_SIMULATOR_URL = 'https://rmq.racoelho.com.br';

export const TOOL_PAGES = [
  { path: '/ferramentas/load-balancer', name: 'Load balancer simulator', posts: ['como-funciona-um-load-balancer'] },
  { path: '/ferramentas/fila-com-retry', name: 'Simulador de fila com retry', posts: ['da-pra-fazer-fila-sem-rabbitmq-protokol', 'background-jobs-como-escalar-seu-sistema'] },
  { path: '/ferramentas/websocket-reconexao', name: 'Simulador de reconexão WebSocket', posts: ['o-dificil-de-websocket-nao-e-mandar-mensagem', 'real-time-polling-sse-ou-websocket'] },
  { path: '/ferramentas/jwt', name: 'Decodificador de JWT', posts: ['voce-realmente-sabe-como-o-jwt-funciona'] },
  { path: RMQ_SIMULATOR_URL, name: 'RabbitMQ Simulator', posts: ['como-funciona-rabbitmq'] },
];

export const toolForPost = (slug: string) => TOOL_PAGES.find((tool) => tool.posts.includes(slug));
