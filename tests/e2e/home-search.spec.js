import {test,expect} from '@playwright/test';
test('Inicio busca en backend y ofrece acceso a reportes recientes en móvil',async({page})=>{
 await page.setViewportSize({width:360,height:800});
 await page.goto('/login');await page.getByLabel('Correo electrónico').fill('lucia@demo.local');await page.getByLabel('Contraseña',{exact:true}).fill('CiudadDemo2026!');await page.getByRole('button',{name:'Entrar a Ciudad Escucha'}).click();await expect(page).not.toHaveURL(/login/);
 await page.goto('/');
 await page.getByLabel('¿Qué buscas en tu barrio?').fill('Vereda');
 const response=page.waitForResponse(r=>r.url().includes('/api/reports?')&&new URL(r.url()).searchParams.get('q')==='Vereda');
 await page.getByRole('button',{name:'Buscar',exact:true}).click();expect((await response).ok()).toBeTruthy();await expect(page).toHaveURL(/mapa\?q=Vereda/);
 await expect(page.locator('input[type="search"]')).toHaveValue('Vereda');
 await page.goto('/');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();
 const recent=page.waitForResponse(r=>r.url().includes('/api/reports?')&&new URL(r.url()).searchParams.get('recent')==='true');
 await page.getByRole('navigation',{name:'Búsquedas rápidas'}).getByRole('link',{name:'Recientes',exact:true}).click();expect((await recent).ok()).toBeTruthy();
});
