import test from 'node:test';
import assert from 'node:assert/strict';
import {asksForOwnReports, conciseDraftTitle} from '../server/assistant-feedback.js';
test('identifica consultas propias sin confundir consultas públicas', () => {
  for (const text of ['Busca mis reportes', 'Consulta el reporte que hice ayer', 'Ver la incidencia que envié']) assert.equal(asksForOwnReports(text), true);
  for (const text of ['Ver reportes del distrito', 'Busca los reportes de Ana']) assert.equal(asksForOwnReports(text), false);
});
test('protege títulos largos conservando detalles y títulos válidos', () => {
  const title = 'Un semáforo averiado en la avenida principal '.repeat(8);
  const draft = conciseDraftTitle({title});
  assert.ok(draft.title.length <= 120);
  assert.equal(draft.description, title.trim());
  assert.equal(conciseDraftTitle({title, description:'Detalles originales'}).description, 'Detalles originales');
  assert.equal(conciseDraftTitle({title:'Semáforo averiado'}).title, 'Semáforo averiado');
});
