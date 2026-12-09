import { randomUUID } from "node:crypto";
import { all, one, run, transaction } from "./db.js";
import { reportSchema, defaults } from "./domain.js";
export const now = () => new Date().toISOString();
export async function notify(userId, body, reportId = null) {
  const u = await one("SELECT prefs FROM users WHERE id=?", userId);
  if (u && JSON.parse(u.prefs).notifications !== false) await run("INSERT INTO notifications(id,user_id,report_id,body,created) VALUES(?,?,?,?,?)", randomUUID(), userId, reportId, body, now());
}
export async function publicUser(u) {
  const prefs = {
    ...defaults,
    ...JSON.parse(u.prefs)
  };
  const stats = {
    reports: (await one("SELECT COUNT(*) n FROM active_reports WHERE user_id=?", u.id)).n,
    supports: (await one("SELECT COUNT(*) n FROM supports WHERE report_id IN (SELECT id FROM active_reports) AND user_id=?", u.id)).n,
    following: (await one("SELECT COUNT(*) n FROM follows WHERE report_id IN (SELECT id FROM active_reports) AND user_id=?", u.id)).n,
    resolved: (await one("SELECT COUNT(*) n FROM active_reports WHERE user_id=? AND status='Resuelto'", u.id)).n
  };
  const validated = (await one("SELECT COUNT(*) n FROM active_reports WHERE user_id=? AND status IN ('En atención','Resuelto')", u.id)).n;
  return {
    id: u.id,
    name: prefs.publicProfile ? u.name : "Vecino",
    bio: prefs.publicProfile ? u.bio : "",
    avatar: prefs.publicProfile ? u.avatar || null : null,
    role: u.role,
    stats,
    points: prefs.achievements ? validated * 10 + stats.supports * 2 + stats.resolved * 5 : null,
    publicProfile: prefs.publicProfile
  };
}
export async function reportView(r, user) {
  return {
    ...r,
    permissions: reportPermissions(r,user),
    author: await publicUser(await one("SELECT * FROM users WHERE id=?", r.user_id)),
    supports: (await one("SELECT COUNT(*) n FROM supports WHERE report_id=?", r.id)).n,
    comments: (await one("SELECT COUNT(*) n FROM comments WHERE report_id=? AND hidden=0", r.id)).n,
    supported: !!(await one("SELECT 1 FROM supports WHERE report_id=? AND user_id=?", r.id, user?.id || "")),
    following: !!(await one("SELECT 1 FROM follows WHERE report_id=? AND user_id=?", r.id, user?.id || ""))
  };
}
export async function listReports(user, filters = {}) {
  const where=[], args=[];
  if(filters.q){
    const normalized=String(filters.q).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
    where.push("strpos(translate(lower(concat_ws(' ',title,description,category,address,district,id)), 'áéíóúüñ', 'aeiouun'), ?) > 0");args.push(normalized);
  }
  for(const key of ['status','category','district','urgency']) if(filters[key]){where.push(key+'=?');args.push(filters[key]);}
  if(filters.from){where.push('created>=?');args.push(filters.from);}
  if(filters.recent==='true'){where.push('created>=?');args.push(new Date(Date.now()-7*86400000).toISOString());}
  if(filters.scope==='mine'){where.push('user_id=?');args.push(user?.id || '');}
  if(filters.scope==='following'){where.push('id IN (SELECT report_id FROM follows WHERE report_id IN (SELECT id FROM active_reports) AND user_id=?)');args.push(user?.id || '');}
  const clause=where.length?' WHERE '+where.join(' AND '):'';
  // Batch the list: avoid ten network round-trips per report on a cloud database.
  const [reports,users,supports,follows,comments,statistics] = await Promise.all([
    all("SELECT * FROM active_reports"+clause+" ORDER BY created DESC",...args),all("SELECT id,name,prefs,bio,avatar,role FROM users"),all("SELECT * FROM supports WHERE report_id IN (SELECT id FROM active_reports)"),all("SELECT * FROM follows WHERE report_id IN (SELECT id FROM active_reports)"),all("SELECT report_id FROM comments WHERE hidden=0"),all("SELECT user_id,status FROM active_reports")
  ]);
  const count=(rows,key)=>{const m=new Map();for(const r of rows)m.set(r[key],(m.get(r[key])||0)+1);return m;};
  const created=count(statistics,'user_id'), backed=count(supports,'user_id'), followed=count(follows,'user_id'), resolved=count(statistics.filter(r=>r.status==='Resuelto'),'user_id'), validated=count(statistics.filter(r=>['En atención','Resuelto'].includes(r.status)),'user_id');
  const authors=new Map(users.map(u=>{const p={...defaults,...JSON.parse(u.prefs)};return [u.id,{id:u.id,name:p.publicProfile?u.name:'Vecino',bio:p.publicProfile?u.bio:'',avatar:p.publicProfile?u.avatar:null,role:u.role,publicProfile:p.publicProfile,stats:{reports:created.get(u.id)||0,supports:backed.get(u.id)||0,following:followed.get(u.id)||0,resolved:resolved.get(u.id)||0},points:p.achievements?(validated.get(u.id)||0)*10+(backed.get(u.id)||0)*2+(resolved.get(u.id)||0)*5:null}];}));
  const supportCounts=count(supports,'report_id'), commentCounts=count(comments,'report_id'), mine=new Set(supports.filter(s=>s.user_id===user?.id).map(s=>s.report_id)), watching=new Set(follows.filter(s=>s.user_id===user?.id).map(s=>s.report_id));
  return reports.map(r=>({...r,author:authors.get(r.user_id),supports:supportCounts.get(r.id)||0,comments:commentCounts.get(r.id)||0,supported:mine.has(r.id),following:watching.has(r.id)}));
}
export async function duplicates(draft) {
  return (await all("SELECT id,title,district,status,lat,lng FROM active_reports WHERE category=? AND district=? AND status NOT IN ('Rechazado','Resuelto')", draft.category, draft.district)).filter(r => Math.hypot((r.lat - draft.lat) * 111, (r.lng - draft.lng) * 109) < 0.7);
}
export async function createReport(user, payload) {
  const d = reportSchema.parse(payload);
  return await transaction(async () => {
    await one("SELECT id FROM users WHERE id=? FOR UPDATE", user.id);
    if (d.request_key) {
      const existing = await one("SELECT * FROM reports WHERE user_id=? AND request_key=?", user.id, d.request_key);
      if (existing) {if(existing.deleted_at || existing.archived_at)throw Object.assign(new Error('Este reporte ya fue retirado.'),{status:409});return existing;}
    }
    const id = randomUUID();
    await run("INSERT INTO reports(id,user_id,title,description,category,district,address,lat,lng,urgency,photo,photo_alt,created,request_key,status) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)", id, user.id, d.title, d.description, d.category, d.district, d.address, d.lat, d.lng, d.urgency, d.photo || null, d.photo_alt, now(), d.request_key || null, "En revisión");
    await run("INSERT INTO history(report_id,user_id,status,note,created) VALUES(?,?,?,?,?)", id, user.id, "En revisión", "Publicado por el vecino", now());
    await run("INSERT INTO follows VALUES(?,?)", user.id, id);
    return await one("SELECT * FROM active_reports WHERE id=?", id);
  });
}
export async function updateStatus(user, id, status, note, assigned) {
  return await transaction(async () => {
    const r = await one("SELECT * FROM active_reports WHERE id=? FOR UPDATE", id);
    if (!r) throw Object.assign(new Error("Incidencia no encontrada."), {
      status: 404
    });
    assigned = assigned === undefined ? r.assigned : assigned;
    if (assigned && !(await one("SELECT id FROM users WHERE id=? AND role IN ('operador','administrador')", assigned))) throw Object.assign(new Error("Operador no válido."), {
      status: 400
    });
    await run("UPDATE reports SET operator_intervened=TRUE,status=?,assigned=? WHERE id=?", status, assigned || null, id);
    if(assigned && assigned !== r.assigned) await notify(assigned, `Nueva asignación: ${r.title}. Revisa Mis reportes asignados en Gestión.`, id);
    await run("INSERT INTO history(report_id,user_id,status,note,created) VALUES(?,?,?,?,?)", id, user.id, status, note, now());
    for (const f of await all("SELECT user_id FROM follows WHERE report_id=? UNION SELECT user_id FROM active_reports WHERE id=?", id, id)) {
      if (f.user_id !== user.id) await notify(f.user_id, `${r.title}: ${status}. Actualización del equipo de demostración.`, id);
    }
    return await one("SELECT * FROM active_reports WHERE id=?", id);
  });
}

export function reportPermissions(r,user){
 const active=!r.deleted_at&&!r.archived_at;
 return {delete:!!user&&!r.deleted_at&&(user.role==='administrador'||(active&&user.role==='ciudadano'&&r.user_id===user.id&&['Reportado','En revisión'].includes(r.status)&&!r.operator_intervened&&!r.assigned)),archive:!!user&&active&&['operador','administrador'].includes(user.role)&&r.status==='Resuelto',restore:user?.role==='administrador'&&!!(r.deleted_at||r.archived_at)};
}
export async function changeLifecycle(user,id,action){
 return transaction(async()=>{
  const r=await one('SELECT * FROM reports WHERE id=? FOR UPDATE',id);
  if(!r)throw Object.assign(new Error('No encontramos esa incidencia.'),{status:404});
  if(!reportPermissions(r,user)[action])throw Object.assign(new Error('Tu cuenta no puede realizar esta acción en el estado actual.'),{status:403});
  const timestamp=now();
  if(action==='delete')await run('UPDATE reports SET deleted_at=?,deleted_by=? WHERE id=?',timestamp,user.id,id);
  else if(action==='archive')await run('UPDATE reports SET archived_at=?,archived_by=? WHERE id=?',timestamp,user.id,id);
  else await run('UPDATE reports SET deleted_at=NULL,deleted_by=NULL,archived_at=NULL,archived_by=NULL WHERE id=?',id);
  await run('INSERT INTO history(report_id,user_id,status,note,created) VALUES(?,?,?,?,?)',id,user.id,r.status,({delete:'Reporte eliminado de forma lógica',archive:'Reporte resuelto archivado',restore:'Reporte restaurado'})[action],timestamp);
  return {ok:true};
 });
}
