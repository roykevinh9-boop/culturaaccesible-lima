import {test} from 'node:test';
import assert from 'node:assert/strict';
import {AccountModel} from '../frontend/models/account-model.js';

const signed=(ids=[])=>({authenticated:true,user:{id:1,name:'Ejemplo',email:'example@example.test'},saved_ids:ids,csrf_token:'csrf-example'});
test('una lista de invitado no se convierte en una sesión de cuenta',()=>{
  const model=new AccountModel({});model.apply({authenticated:false,saved_ids:[99]});assert.equal(model.user,null);assert.deepEqual(model.ids,[]);assert.equal(model.csrf,'');
});
test('una respuesta de sesión antigua no reemplaza un inicio de sesión nuevo',async()=>{
  let finish;const model=new AccountModel({request:async path=>path==='/account'?new Promise(resolve=>finish=resolve):signed([3])});
  const checking=model.refresh();await model.authenticate('login',{email:'example@example.test',password:'una frase de prueba'});finish({authenticated:false});await checking;
  assert.equal(model.user.id,1);assert.deepEqual(model.ids,[3]);
});
test('los guardados en cuenta se envían en orden con la protección CSRF',async()=>{
  const calls=[];let ids=[];
  const model=new AccountModel({request:async(path,options)=>{calls.push({path,options});ids=[...ids,Number(path.split('/').at(-1))];return signed(ids);}});
  model.apply(signed());await Promise.all([model.setSaved(3,true),model.setSaved(4,true)]);
  assert.deepEqual(model.ids,[3,4]);assert.equal(calls[0].options.headers['X-CSRF-Token'],'csrf-example');assert.equal(calls[1].options.method,'PUT');
});
test('una caída del servicio no confirma un guardado ni borra la sesión',async()=>{
  const model=new AccountModel({request:async()=>{throw Object.assign(new Error('Sin conexión'),{status:503});}});model.apply(signed([2]));
  await assert.rejects(model.setSaved(3,true));assert.deepEqual(model.ids,[2]);assert.equal(model.user.id,1);
});
test('una sesión vencida regresa al modo invitado',async()=>{
  const model=new AccountModel({request:async()=>{throw Object.assign(new Error('Sesión vencida'),{status:401});}});model.apply(signed([2]));
  await assert.rejects(model.setSaved(3,true));assert.equal(model.user,null);assert.deepEqual(model.ids,[]);assert.equal(model.csrf,'');
});
test('cerrar sesión se confirma con el servidor',async()=>{
  let call;const model=new AccountModel({request:async(path,options)=>{call={path,options};return {authenticated:false};}});model.apply(signed([2]));
  await model.logout();assert.equal(call.path,'/account/logout');assert.equal(call.options.method,'POST');assert.equal(model.user,null);
});
