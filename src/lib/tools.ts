// Ferramentas ligadas a posts: o post ganha o card "Testa na prática".
export const TOOL_PAGES = [
  { path: 'https://rmq.racoelho.com.br', name: 'RabbitMQ Simulator', posts: ['como-funciona-rabbitmq'] },
];

export const toolForPost = (slug: string) => TOOL_PAGES.find((tool) => tool.posts.includes(slug));
