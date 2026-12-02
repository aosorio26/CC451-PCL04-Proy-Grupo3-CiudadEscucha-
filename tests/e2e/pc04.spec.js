import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
async function login(page,email){await page.goto('/login');await page.getByLabel('Correo electrónico').fill(email);await page.getByLabel('Contraseña',{exact:true}).fill('CiudadDemo2026!');await page.getByRole('button',{name:'Entrar a Ciudad Escucha'}).click();await expect(page).not.toHaveURL(/login/);}
const headers={'X-Requested-With':'CiudadEscucha'};
test('PC04: eliminar con confirmación y restaurar desde administración',async({page,browser})=>{
 await login(page,'lucia@demo.local');
 const response=await page.request.post('/api/reports',{headers,data:{title:'Reporte para restaurar PC04',description:'Incidencia sintética para comprobar eliminación y restauración.',category:'Semáforos',district:'Los Olivos',address:'Avenida de prueba',lat:-11.991,lng:-77.071,urgency:'Media',confirmed:true}});expect(response.status()).toBe(201);const report=await response.json();
 await page.goto('/incidencias/'+report.id);await page.getByText('Acciones del reporte',{exact:true}).click();page.once('dialog',d=>d.accept());await page.getByRole('button',{name:'Eliminar reporte',exact:true}).click();await expect(page).toHaveURL(/mapa/);
 expect((await page.request.get('/api/reports/'+report.id)).status()).toBe(404);
 const admin=await browser.newPage();await login(admin,'admin@demo.local');await admin.goto('/operador');const removed=admin.locator('.removed-report').filter({hasText:report.title});await expect(removed).toBeVisible();admin.once('dialog',d=>d.accept());await removed.getByRole('button',{name:'Restaurar reporte'}).click();await expect(removed).toHaveCount(0);
 await page.goto('/incidencias/'+report.id);await expect(page.getByRole('heading',{name:report.title})).toBeVisible();await page.reload();await expect(page.getByRole('heading',{name:report.title})).toBeVisible();await admin.close();
});
test('PC04: modo oscuro, móvil, mascotas transparentes y movimiento reducido',async({page})=>{
 await login(page,'lucia@demo.local');await page.request.put('/api/preferences',{headers,data:{theme:'dark',contrast:false,reduced:true}});
 await page.setViewportSize({width:390,height:844});await page.goto('/asistente');await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
 await expect(page.locator('.chat-mascot')).toHaveCSS('animation-name','none');
 expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa']).analyze()).violations).toEqual([]);
 await page.screenshot({path:'docs/capturas/pc04-chat-oscuro.png',fullPage:true});
 for(const route of ['/mapa','/comunidad','/perfil','/ajustes']){await page.goto(route);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();}
 await page.goto('/mapa');await page.screenshot({path:'docs/capturas/pc04-mapa-oscuro.png',fullPage:true});
 await page.request.put('/api/preferences',{headers,data:{theme:'light',contrast:false,reduced:false}});
});
