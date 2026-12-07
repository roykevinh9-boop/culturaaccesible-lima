import {bindDialogKeyboard,openDialog} from './dialog-controller.js';
import {BusinessDraft,draftFields,validateDraft,draftText} from '../models/business-draft.js';

export function startMembership() {
  let storage;try{storage=window.localStorage;}catch{}
  const draft=new BusinessDraft(storage);
  const form=document.getElementById('business-draft-form');
  const status=document.getElementById('business-draft-status');
  const error=document.getElementById('business-draft-error');
  const read=()=>Object.fromEntries(draftFields.map(key=>[key,form.elements.namedItem(key).value]));
  const fill=data=>draftFields.forEach(key=>{form.elements.namedItem(key).value=data[key]||'';});
  const announce=text=>{status.textContent=text;};
  const check=()=>{
    const invalid=validateDraft(read());error.hidden=!invalid;error.textContent=invalid?.message||'';
    if(invalid){const field=form.elements.namedItem(invalid.field);field.setAttribute('aria-invalid','true');field.focus();return false;}
    return true;
  };
  for(const name of ['premium','business']) {
    const dialog=document.getElementById(name+'-dialog');
    // CatalogController owns shared dialog keyboard bindings.
    if(!document.getElementById('search-form'))bindDialogKeyboard(dialog);
    document.getElementById(name+'-button').addEventListener('click',event=>{
      if(name==='business'){fill(draft.load());announce('');error.hidden=true;form.querySelectorAll('[aria-invalid]').forEach(field=>field.removeAttribute('aria-invalid'));}
      openDialog(dialog,event.currentTarget,dialog.querySelector('h2'));
    });
    dialog.querySelectorAll('[data-close-membership]').forEach(button=>button.addEventListener('click',()=>dialog.close()));
  }
  form.addEventListener('input',event=>{
    event.target.removeAttribute('aria-invalid');error.hidden=true;
    announce('Hay cambios sin guardar en este borrador.');
  });
  form.addEventListener('submit',event=>{
    event.preventDefault();if(!check())return;
    try{draft.save(read());announce('Borrador guardado en este navegador. No se ha enviado ni publicado.');}
    catch{announce('El navegador no permite guardar. Puedes descargar la ficha para conservarla.');}
  });
  document.getElementById('business-download').addEventListener('click',()=>{
    if(!check())return;
    const url=URL.createObjectURL(new Blob([draftText(read())],{type:'text/plain;charset=utf-8'}));
    const link=document.createElement('a');link.href=url;link.download='CulturaAccesible-borrador-actividad.txt';
    document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
    announce('Ficha descargada. El borrador no se ha enviado ni publicado.');
  });
  document.getElementById('business-clear').addEventListener('click',()=>{
    try{draft.clear();form.reset();error.hidden=true;form.querySelectorAll('[aria-invalid]').forEach(field=>field.removeAttribute('aria-invalid'));announce('Borrador eliminado de este navegador.');}
    catch{announce('No pudimos eliminar el borrador. Revisa los permisos de almacenamiento del navegador.');}
  });
}
