// Isolated, disposable browser fixtures. Never reads .env or connects to a remote DB.
import {mkdtempSync} from 'node:fs';import {tmpdir} from 'node:os';import path from 'node:path';
process.env.APP_ORIGIN='http://127.0.0.1:3024';process.env.NODE_ENV='test';process.env.DATABASE_URL='pglite://test';process.env.DATA_DIR=mkdtempSync(path.join(tmpdir(),'ce-pc04-browser-'));process.env.AI_DEMO_MODE='true';process.env.API_RATE_LIMIT='2000';
for(const k of ['OPENAI_API_KEY','GROQ_API_KEY','GEMINI_API_KEY','LLM_API_KEY'])delete process.env[k];
const {app}=await import('../server/index.js');const {run,db}=await import('../server/db.js');const {hashPassword}=await import('../server/auth.js');const {defaults}=await import('../server/domain.js');
for(const [name,email,role] of [['Lucía','lucia','ciudadano'],['Julio','julio','ciudadano'],['Elena','elena','ciudadano'],['Ana','ana','ciudadano'],['Karina','karina','operador'],['Arturo','admin','administrador']]){
 await run('INSERT INTO users(id,name,email,password,role,prefs,created) VALUES(?,?,?,?,?,?,?)',email,name,email+'@demo.local',hashPassword('CiudadDemo2026!'),role,JSON.stringify({...defaults,onboardingCompleted:true}),new Date().toISOString());
}
for(let i=0;i<8;i++)await run('INSERT INTO reports(id,user_id,title,description,category,district,address,lat,lng,urgency,status,created,demo) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,1)','fixture-'+i,'lucia',i%2?'Luminaria reparada · ejemplo':'Vereda deteriorada · ejemplo','Registro ficticio exclusivamente para pruebas automatizadas.',i%2?'Alumbrado público':'Veredas y rampas','Los Olivos','Parque central',-11.991+i/10000,-77.071,'Media',i%2?'Resuelto':'Reportado',new Date().toISOString());
const server=app.listen(3024,'127.0.0.1',()=>console.log('PC04 test server http://127.0.0.1:3024 (isolated PGlite)'));
process.on('SIGINT',()=>server.close(async()=>{await db.close();process.exit(0);}));
