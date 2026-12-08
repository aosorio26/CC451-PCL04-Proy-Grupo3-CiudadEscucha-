import {test} from 'node:test';
import assert from 'node:assert/strict';
import {decodeAddress} from '../server/geocoding.js';
test('dirección cartográfica usa distrito reconocido y no adivina un suburbio desconocido',()=>{assert.deepEqual(decodeAddress({address:{road:'Avenida Perú',house_number:'20',suburb:'Los Olivos',city:'Lima'}}),{address:'Avenida Perú 20',district:'Los Olivos',source:'OpenStreetMap',attribution:'© OpenStreetMap contributors'});assert.equal(decodeAddress({address:{suburb:'Desconocido',city:'Lima'}}).district,null);assert.equal(decodeAddress({address:{suburb:'Santiago de Surco'}}).district,'Surco');});

test('búsqueda de dirección acota Lima, devuelve coordenadas y reutiliza caché',async()=>{
 const {searchAddress}=await import('../server/geocoding.js');const original=globalThis.fetch;let calls=0;
 try{globalThis.fetch=async url=>{calls++;assert.equal(url.searchParams.get('bounded'),'1');return {ok:true,json:async()=>[{lat:'-12.12',lon:'-77.03',display_name:'Parque Kennedy, Miraflores',address:{road:'Parque Kennedy',suburb:'Miraflores'}}]};};
 const rows=await searchAddress('Parque Kennedy test');assert.equal(rows[0].district,'Miraflores');assert.equal(rows[0].lat,-12.12);await searchAddress('Parque Kennedy test');assert.equal(calls,1);
 }finally{globalThis.fetch=original;}
});
