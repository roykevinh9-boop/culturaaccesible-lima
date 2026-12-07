import {openDialog} from './dialog-controller.js';
import {BusinessDraft,draftFields,validateDraft,draftText} from '../models/business-draft.js';
import {contactMessage,contactMailto} from '../models/business-contact.js';

export function startMembership() {
  let storage;try{storage=window.localStorage;}catch{}
  const draft=new BusinessDraft(storage),$=id=>document.getElementById(id);
  const form=$('business-draft-form'),status=$('business-draft-status'),error=$('business-draft-error');
  const read=()=>Object.fromEntries(draftFields.map(key=>[key,form.elements.namedItem(key).value]));
  const announce=text=>{status.textContent=text;};
  const preview=()=>{
    const data=read(),values={category:data.category||'Tu actividad cultural',title:data.title||'Nombre de tu actividad',organization:data.organization||'Tu organización o recinto',date:[data.date,data.time].filter(Boolean).join(' · ')||'Fecha y hora por definir',location:[data.district,data.address].filter(Boolean).join(' · ')||'Distrito y dirección por definir',price:data.price||'Condiciones por definir',supports:data.supports||'Describe los apoyos y su fuente de verificación.',promotion:data.promotion||'Sin promoción indicada.',source:data.source?'Fuente: '+data.source:'Fuente oficial pendiente.'};
    Object.entries(values).forEach(([key,value])=>{$('preview-'+key).textContent=value;});
  };
  const fill=data=>{draftFields.forEach(key=>{form.elements.namedItem(key).value=data[key]||'';});preview();};
  const check=()=>{
    const invalid=validateDraft(read());error.hidden=!invalid;error.textContent=invalid?.message||'';
    if(invalid){const field=form.elements.namedItem(invalid.field);field.setAttribute('aria-invalid','true');field.focus();return false;}
    return true;
  };
  for(const name of ['premium','business']) {
    const dialog=$(name+'-dialog');
    $(name+'-button').addEventListener('click',event=>{
      if(name==='business'){fill(draft.load());announce('');error.hidden=true;form.querySelectorAll('[aria-invalid]').forEach(field=>field.removeAttribute('aria-invalid'));}
      openDialog(dialog,event.currentTarget,dialog.querySelector('h2'));
    });
  }
  document.querySelectorAll('[data-close-membership]').forEach(button=>button.addEventListener('click',()=>button.closest('dialog').close()));
  form.addEventListener('input',event=>{event.target.removeAttribute('aria-invalid');error.hidden=true;preview();announce('Hay cambios sin guardar.');});
  form.addEventListener('change',preview);
  form.addEventListener('submit',event=>{
    event.preventDefault();if(!check())return;
    try{draft.save(read());announce('Borrador guardado en este navegador. No se ha enviado ni publicado.');}
    catch{announce('El navegador no permite guardar. Puedes descargar la ficha para conservarla.');}
  });
  $('business-download').addEventListener('click',()=>{
    if(!check())return;
    const url=URL.createObjectURL(new Blob([draftText(read())],{type:'text/plain;charset=utf-8'}));
    const link=document.createElement('a');link.href=url;link.download='CulturaAccesible-ficha-actividad.txt';
    document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
    announce('Ficha descargada. Todavía no se ha enviado ni publicado.');
  });
  $('business-print').addEventListener('click',()=>{if(!check())return;document.body.classList.add('printing-business');window.print();});
  window.addEventListener('afterprint',()=>document.body.classList.remove('printing-business'));
  $('business-clear').addEventListener('click',()=>{
    try{draft.clear();form.reset();preview();error.hidden=true;form.querySelectorAll('[aria-invalid]').forEach(field=>field.removeAttribute('aria-invalid'));announce('Borrador eliminado de este navegador.');}
    catch{announce('No pudimos eliminar el borrador. Revisa los permisos de almacenamiento del navegador.');}
  });
  const contact=$('business-contact-dialog'),contactForm=$('business-contact-form');
  const readContact=()=>({organization:$('contact-organization').value,email:$('contact-email').value,message:$('contact-message').value});
  document.querySelectorAll('.business-contact-open').forEach(button=>button.addEventListener('click',()=>{
    const data=$('business-dialog').open?read():draft.load();
    $('contact-organization').value=data.organization||'';$('contact-email').value=data.email||'';
    $('contact-message').value=data.title?`Quiero revisar la ficha de «${data.title}» y conocer Business.\n\nActividad: ${data.title}\nFecha: ${data.date||'Por definir'}\nFuente: ${data.source||'Por definir'}\nApoyos: ${data.supports||'Por confirmar'}`:'Quiero conocer Business y coordinar la incorporación de mi espacio cultural.';
    $('contact-error').hidden=true;$('contact-status').textContent='';openDialog(contact,button,$('business-contact-title'));
  }));
  const checkContact=()=>{
    const field=['contact-organization','contact-email','contact-message'].map($).find(el=>!el.value.trim()||!el.validity.valid);
    $('contact-error').hidden=!field;$('contact-error').textContent=field?'Completa la organización, un correo válido y el motivo de tu consulta.':'';
    if(field){field.setAttribute('aria-invalid','true');field.focus();return false;}return true;
  };
  contactForm.addEventListener('input',event=>{event.target.removeAttribute('aria-invalid');$('contact-error').hidden=true;});
  contactForm.addEventListener('submit',event=>{
    event.preventDefault();if(!checkContact())return;
    const link=document.createElement('a');link.href=contactMailto(readContact());document.body.append(link);link.click();link.remove();
    $('contact-status').textContent='Se solicitó abrir tu aplicación de correo. Revisa el mensaje y envíalo desde allí. Si no se abre, usa Copiar mensaje.';
  });
  $('contact-copy').addEventListener('click',async()=>{
    if(!checkContact())return;
    try{await navigator.clipboard.writeText(contactMessage(readContact()));$('contact-status').textContent='Mensaje copiado. Pégalo en tu correo para enviarlo al equipo.';}
    catch{$('contact-message').focus();$('contact-message').select();$('contact-status').textContent='No se pudo copiar automáticamente. Selecciona y copia el texto del mensaje.';}
  });
}
