// Meta description entre ~120 e 160 caracteres: o Google corta o resto na busca.
export function metaDescription(text: string | undefined | null, max = 158): string {
  const clean = (text || '')
    .replace(/[#*_`>\[\]()!]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 80 ? cut.slice(0, lastSpace) : cut).replace(/[,.;:\s]+$/, '')}…`;
}
