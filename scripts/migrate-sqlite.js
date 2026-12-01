import { DatabaseSync } from 'node:sqlite';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { all, one, run, transaction, db } from '../server/db.js';
const tables=['users','sessions','reports','history','supports','follows','comments','flags','neighbors','notifications','conversations','drafts','migrations'];
export async function migrateSQLite(file, commit=false) {
  if (!file || !existsSync(file)) throw Error('Indica un archivo SQLite existente.');
  const source=new DatabaseSync(path.resolve(file),{readOnly:true});
  try {
    source.exec('BEGIN');
    if(source.prepare('PRAGMA foreign_key_check').all().length) throw Error('La fuente contiene referencias inválidas. Revisa SQLite antes de importar.');
    const existing=new Set(source.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(r=>r.name));
    const records=Object.fromEntries(tables.filter(t=>existing.has(t)).map(t=>[t,source.prepare(`SELECT * FROM "${t}"`).all()]));
    if(!records.users || !records.reports) throw Error('No parece una base de Ciudad Escucha.');
    const media=[];
    for(const url of new Set([...records.users.map(u=>u.avatar),...records.reports.map(r=>r.photo)].filter(Boolean))){
      if(!url.startsWith('/uploads/')) continue;
      const id=url.slice(9);
      if(!/^[a-zA-Z0-9_-]+\.webp$/.test(id)) throw Error('Nombre de imagen no válido en la base.');
      const image=path.join(path.dirname(path.resolve(file)),'uploads',id);
      if(!existsSync(image)) throw Error('Falta una imagen referenciada: '+id+'. Copia también uploads junto a SQLite.');
      media.push({id,content:readFileSync(image)});
    }
    const digest=createHash('sha256').update(JSON.stringify(records));
    for(const m of media) digest.update(m.id).update(m.content);
    const fingerprint=digest.digest('hex');
    const counts=Object.fromEntries(Object.entries(records).map(([t,r])=>[t,r.length]));counts.media=media.length;
    if(!commit) return {mode:'preview',counts};
    return await transaction(async()=>{
      await run('LOCK TABLE users IN ACCESS EXCLUSIVE MODE');
      await run('CREATE TABLE IF NOT EXISTS sqlite_imports(fingerprint TEXT PRIMARY KEY,created TEXT NOT NULL)');
      if(await one('SELECT 1 FROM sqlite_imports WHERE fingerprint=?',fingerprint)) return {mode:'already-imported',counts};
      for(const t of [...tables.filter(t=>t!=='migrations'),'media']) if((await one(`SELECT COUNT(*) n FROM "${t}"`)).n) throw Error('El destino contiene datos. Importa en una base nueva; no se sobrescribió nada.');
      for(const [table,rows] of Object.entries(records)){
        const columns=new Set((await all('SELECT column_name FROM information_schema.columns WHERE table_schema=? AND table_name=?','ciudad_escucha',table)).map(c=>c.column_name));
        for(const row of rows){
          const keys=Object.keys(row).filter(k=>columns.has(k));
          await run(`INSERT INTO "${table}" (${keys.map(k=>'"'+k+'"').join(',')}) VALUES(${keys.map(()=>'?').join(',')})${table==='migrations'?' ON CONFLICT DO NOTHING':''}`, ...keys.map(k=>row[k]));
        }
      }
      for(const m of media) await run('INSERT INTO media(id,content) VALUES(?,?)',m.id,m.content);
      for(const t of ['history','conversations']) await one(`SELECT setval(pg_get_serial_sequence('${t}','id'), COALESCE(MAX(id),1), MAX(id) IS NOT NULL) FROM "${t}"`);
      await run('INSERT INTO sqlite_imports VALUES(?,?)',fingerprint,new Date().toISOString());
      return {mode:'imported',counts};
    });
  } finally {source.close();}
}
if(process.argv[1] && import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
  try {console.log(JSON.stringify(await migrateSQLite(process.argv[2],process.argv.includes('--commit')),null,2));}
  catch(error){console.error('Migración no completada:',error.message);process.exitCode=1;}
  finally{await db.close();}
}
