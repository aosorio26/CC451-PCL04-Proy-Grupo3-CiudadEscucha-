import {spawnSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import path from 'node:path';
if(!process.env.DATABASE_URL) throw Error('Configura DATABASE_URL.');
const destination=path.resolve(process.argv[2] || 'backups/ciudad-'+Date.now()+'.dump');
mkdirSync(path.dirname(destination),{recursive:true});
// Connection string stays in child environment, never in process arguments or logs.
const result=spawnSync('pg_dump',['--format=custom','--schema=ciudad_escucha','--file',destination],{env:{...process.env,PGDATABASE:process.env.DATABASE_URL},stdio:['ignore','ignore','pipe']});
if(result.error || result.status!==0) throw Error('No se pudo crear la copia. Verifica pg_dump y la conexión PostgreSQL.');
console.log('Copia creada en '+destination+'. Contiene datos privados; guárdala fuera de Git.');
