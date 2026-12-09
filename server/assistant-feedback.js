/** Shared safeguards for real providers and the explicitly labelled demo. */
export function asksForOwnReports(message) {
  const text = message.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  return /\b(mis? reportes?|mis? incidencias?|mios?|mias?)\b/.test(text)
    || /\b(?:reporte|incidencia)s?\b.*\b(?:hice|cree|envie|registre|reporte|publique)\b/.test(text);
}
export function conciseDraftTitle(draft) {
  if (!draft.title || draft.title.length <= 120) return draft;
  const original = draft.title.trim();
  const prefix = original.slice(0, 117);
  const boundary = prefix.lastIndexOf(' ');
  return {...draft, title: (boundary > 40 ? prefix.slice(0, boundary) : prefix) + '…', description: draft.description || original};
}
