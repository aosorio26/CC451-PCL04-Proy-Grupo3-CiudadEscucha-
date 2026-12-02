import React from 'react';
import {useLocation} from 'react-router-dom';
import {useApp} from './context';
import {useMascot} from './Mascots';
export function PetPose({pose='welcome',className='',pet:chosen}){
 const current=useMascot(),pet=chosen||current;
 const positions={welcome:'0% 0%',listen:'50% 0%',speak:'100% 0%',think:'0% 100%',celebrate:'50% 100%',guide:'100% 100%'};
 return <span role="img" aria-label={pet.name} className={`pet-pose pet-${pose} ${className}`} style={{backgroundImage:`url('/kit/mascotas/${pet.id==='rabbit2'?'cuy':'conejo'}_poses.png')`,backgroundPosition:positions[pose]||positions.welcome}}/>;
}
export function RouteCompanion(){
 const {pathname}=useLocation();
 const {prefs}=useApp();
 if(prefs.mascot===false)return null;
 if(['/asistente','voz','rapido'].some(p=>pathname.includes(p)))return null;
 const [pose,message]=pathname.includes('operador')?['guide','Cada solución empieza con una buena atención.']:pathname.includes('comunidad')?['celebrate','Un barrio mejor se construye en equipo.']:pathname.includes('perfil')||pathname.includes('vecinos')?['celebrate','Tu participación deja huella.']:pathname.includes('ajustes')?['listen','A tu ritmo, a tu manera.']:pathname.includes('mapa')?['guide','Encuentra lo que pasa cerca de ti.']:pathname.includes('login')||pathname.includes('registro')?['welcome','Tu voz tiene un lugar aquí.']:['welcome','Pequeñas acciones, una ciudad mejor.'];
 return <aside className="route-companion"><PetPose pose={pose}/><p>{message}</p></aside>;
}
