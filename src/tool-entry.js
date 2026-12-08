export function initialTool(entry, hash) {
  if (hash === '#editor' || hash.startsWith('#s=')) return 'editor';
  return hash === '#diff' || entry === 'diff' ? 'diff' : 'editor';
}
