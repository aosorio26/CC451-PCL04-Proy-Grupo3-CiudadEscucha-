import React,{useEffect,useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {api} from './api';
import {useApp} from './context';
export function ReportActions({report}){
 const {act,refresh}=useApp(),navigate=useNavigate(),[busy,setBusy]=useState(false);
 async function change(action,label){
  if(!window.confirm(`${label}: ¿confirmas la acción? Se conservarán las fotografías, comentarios e historial.`))return;
  setBusy(true);
  await act(async()=>{await api(`/reports/${report.id}/${action}`,{method:action==='delete'?'DELETE':'POST',body:{confirmed:true}});await refresh();navigate('/mapa');},action==='delete'?'Reporte eliminado.':'Reporte archivado.');
  setBusy(false);
 }
 if(!report.permissions?.delete&&!report.permissions?.archive)return null;
 return <details className="report-actions"><summary>Acciones del reporte</summary>{report.permissions.delete&&<button disabled={busy} className="secondary" onClick={()=>change('delete','Eliminar reporte')}>Eliminar reporte</button>}{report.permissions.archive&&<button disabled={busy} className="secondary" onClick={()=>change('archive','Archivar reporte resuelto')}>Archivar reporte resuelto</button>}</details>;
}
export function RemovedReports(){
 const {act,refresh}=useApp(),[rows,setRows]=useState([]),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 async function load(){try{setRows(await api('/admin/reports/removed'));setError('');}catch(e){setError(e.message);}}
 useEffect(()=>{load();},[]);
 return <section className="panel"><h2>Reportes eliminados y archivados</h2><p>La restauración conserva sus fotografías y conversación.</p><button className="secondary" onClick={load}>Actualizar papelera</button><p role="status">{error}</p>{!rows.length&&!error&&<p>No hay reportes retirados.</p>}{rows.map(r=><article key={r.id} className="removed-report"><h3>{r.title}</h3><p>{r.deleted_at?'Eliminado':'Archivado'} · {new Date(r.deleted_at||r.archived_at).toLocaleString('es-PE')}</p><small>Responsable: {r.deleted_by||r.archived_by}</small>{!r.deleted_at&&<button className="secondary" disabled={busy} onClick={async()=>{if(!window.confirm('¿Eliminar lógicamente este reporte archivado?'))return;setBusy(true);await act(async()=>{await api(`/reports/${r.id}/delete`,{method:'DELETE',body:{confirmed:true}});await load();},'Reporte eliminado.');setBusy(false);}}>Eliminar reporte archivado</button>}<button className="secondary" disabled={busy} onClick={async()=>{if(!window.confirm('¿Restaurar este reporte y hacerlo visible de nuevo?'))return;setBusy(true);await act(async()=>{await api(`/reports/${r.id}/restore`,{method:'PUT',body:{confirmed:true}});await load();await refresh();},'Reporte restaurado.');setBusy(false);}}>Restaurar reporte</button></article>)}</section>;
}
