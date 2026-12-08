import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
const code=readFileSync(new URL('../../src/photo.js',import.meta.url),'utf8').replace('export async function','async function');
test('foto móvil sin MIME y mayor a 5 MB se convierte y reduce antes de subir',async({page})=>{
 await page.setContent('<html><body></body></html>');
 const result=await page.evaluate(async(code)=>{
  const prepare=new Function(code+';return preparePhoto;')();
  const canvas=document.createElement('canvas');canvas.width=2000;canvas.height=1000;
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  const file=new File([blob,new Uint8Array(6*1024*1024)],'foto.png',{type:''});
  const data=await prepare(file);const image=new Image();image.src=data;await image.decode();
  let error='';try{await prepare(new File(['invalid'],'foto.heic',{type:'image/heic'}));}catch(e){error=e.message;}
  return {data:data.slice(0,23),width:image.width,height:image.height,length:data.length,error};
 },code);
 expect(result.data).toBe('data:image/jpeg;base64,');expect(result.width).toBe(1600);expect(result.height).toBe(800);expect(result.length).toBeLessThan(7000000);expect(result.error).toContain('HEIC/HEIF');
});
