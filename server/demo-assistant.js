import {asksForOwnReports} from "./assistant-feedback.js";
import {categories, districts} from './domain.js';
const clean = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
/** Explicit local simulation. No external model, no writes and no invented results. */
export function simulatedSuggestion(message, context = {}) {
  const text = clean(message), draft = {...context.draft};
  const district = Object.keys(districts).sort((a,b)=>b.length-a.length).find(d => text.includes(clean(d)));
  if (/consult|ver |buscar|recientes|resuelt|solucionad|mis reportes/.test(text) && !/crear|reportar|modificar|cambiar/.test(text)) {
    return {intent:'query', reply:'Consulto los reportes guardados.', query:{scope:asksForOwnReports(message)?'mine':'district', ...(district?{district}:{}), ...(/resuelt|solucionad/.test(text)?{status:'Resuelto'}:{})}};
  }
  if (/ayuda|que puedes|hola/.test(text)) return {intent:'help',reply:'Puedo simular crear, modificar o consultar reportes. ¿Qué deseas hacer?'};
  if (district) draft.district = district;
  const rules = [ [/bache|pista/,0], [/semaforo/,1], [/luz|poste|luminaria|alumbrado/,2], [/basura|residuo/,3], [/fuga|agua/,4], [/desague/,5], [/vereda|rampa/,6], [/senal/,7], [/arbol/,8], [/parque|espacio publico/,9], [/barrera|accesibilidad/,10] ];
  const category = rules.find(([re])=>re.test(text));
  if (category) draft.category=categories[category[1]];
  const address = message.match(/(?:direcci[oó]n\s*(?:es|:)?\s*|(?:en\s+)?(?=(?:avenida|av\.|calle|jir[oó]n|jr\.|parque|cruce)\b))((?:avenida|av\.|calle|jir[oó]n|jr\.|parque|cruce)?[^;\n]+)/i);
  if (address) draft.address=address[1].trim().slice(0,250);
  const field = message.match(/(?:cambia|cambiar|modifica|modificar)?\s*(t[ií]tulo|descripci[oó]n|direcci[oó]n|referencia)\s*(?:a |por |es |: )(.+)/i);
  if (field) draft[/t.tulo/i.test(field[1])?'title':/descrip/i.test(field[1])?'description':'address']=field[2].trim().slice(0,/t.tulo/i.test(field[1])?120:/descrip/i.test(field[1])?2000:250);
  if (/urgencia.*alta|urgente/.test(text)) draft.urgency='Alta';
  else if (/urgencia.*baja/.test(text)) draft.urgency='Baja';
  else draft.urgency ||= 'Media';
  if (!draft.description && message.length >= 15 && !/^(crear|quiero crear|modificar) (un )?reporte[.!]?$/i.test(message.trim())) {
    draft.description=message.slice(0,2000);
    draft.title ||= message.slice(0,110);
  }
  // Short follow-up to the most recent question can supply missing address/category.
  if (!draft.address && context.draft?.district && !district && !field && message.length>=5) draft.address=message.slice(0,250);
  draft.category ||= categories.find(c=>clean(c)===text);
  return {intent:'draft', reply:'Revisemos juntos el borrador.', ...draft};
}
