import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
test('búsqueda rápida móvil, tildes y tarjetas del kit',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/mapa');
 await page.getByRole('button',{name:'Resueltos',exact:true}).click();
 await expect(page.locator('.report-card').first()).toBeVisible();
 await expect(page.locator('.report-card .badge').first()).toHaveText('Resuelto');
 await page.getByLabel('Buscar en tu ciudad').fill('luminaria');
 await expect(page.locator('.report-card').first()).toBeVisible();
 await page.screenshot({path:'docs/capturas/18-busqueda-railway.png',fullPage:true});
 await page.locator('.report-card .report-title').first().click();
 await expect(page.locator('.status-art')).toBeVisible();
 expect(await page.locator('.status-art').evaluate(img=>img.complete && img.naturalWidth>0)).toBeTruthy();
 expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa']).analyze()).violations).toEqual([]);
});
test('demostración real sin claves: aviso, revisión y publicación persistente',async({page})=>{
 await page.goto('/login');await page.getByLabel('Correo electrónico').fill('lucia@demo.local');await page.getByLabel('Contraseña',{exact:true}).fill('CiudadDemo2026!');await page.getByRole('button',{name:'Entrar a Ciudad Escucha'}).click();await expect(page).not.toHaveURL(/login/);
 await page.goto('/asistente');await page.getByLabel('Autorizo enviar mi texto').check();await page.getByLabel('Mensaje o transcripción editable').fill('Hay basura acumulada en avenida Perú 123 en Los Olivos');await page.getByRole('button',{name:'Enviar',exact:true}).click();
 await expect(page.getByText('Demostración: respuesta simulada.',{exact:false})).toBeVisible();
 await expect(page.getByRole('button',{name:'Confirmar y publicar reporte'})).toBeDisabled();await page.getByLabel('Revisé el borrador').check();
 await page.screenshot({path:'docs/capturas/19-demo-explicita.png',fullPage:true});
 await page.getByRole('button',{name:'Confirmar y publicar reporte'}).click();await expect(page).toHaveURL(/incidencias\//);await page.reload();await expect(page.getByRole('heading',{name:'Hay basura acumulada en avenida Perú 123 en Los Olivos'})).toBeVisible();
});
