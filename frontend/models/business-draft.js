const KEY='cal-business-draft-v1';
export const draftFields=['organization','title','category','district','address','date','time','price','source','booking','promotion','supports','email'];
const limits={organization:120,title:160,category:50,district:80,address:200,date:10,time:5,price:140,source:500,booking:500,promotion:500,supports:1200,email:254};
export function normalizeDraft(input={}) {
  return Object.fromEntries(draftFields.map(key=>[key,typeof input?.[key]==='string'?input[key].trim().slice(0,limits[key]):'']));
}
export function validateDraft(input) {
  const data=normalizeDraft(input);
  for(const [field,label] of [['organization','la organización o recinto'],['title','el nombre de la actividad'],['date','la fecha de la función'],['source','la fuente oficial'],['supports','los apoyos y sus condiciones']]) {
    if(!data[field])return {field,message:`Completa ${label}.`};
  }
  const parsed=new Date(data.date+'T12:00:00Z');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(data.date)||!Number.isFinite(parsed.valueOf())||parsed.toISOString().slice(0,10)!==data.date)return {field:'date',message:'Elige una fecha válida para la función.'};
  try {const url=new URL(data.source);if(!['https:','http:'].includes(url.protocol)||url.username||url.password)throw new Error();}
  catch {return {field:'source',message:'Escribe un enlace oficial que empiece por https:// o http://, sin contraseñas.'};}
  if(data.booking){try{const url=new URL(data.booking);if(!['https:','http:'].includes(url.protocol)||url.username||url.password)throw new Error();}catch{return {field:'booking',message:'Revisa el enlace de entradas: usa https:// o http://, sin contraseñas.'};}}
  if(data.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email))return {field:'email',message:'Revisa el correo de contacto de la organización.'};
  if(data.time&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(data.time))return {field:'time',message:'Revisa la hora de la función.'};
  return null;
}
export class BusinessDraft {
  constructor(storage){this.storage=storage;}
  load(){try{return normalizeDraft(JSON.parse(this.storage.getItem(KEY)||'{}'));}catch{return normalizeDraft();}}
  save(input){const data=normalizeDraft(input);this.storage.setItem(KEY,JSON.stringify(data));return data;}
  clear(){this.storage.removeItem(KEY);}
}
export function draftText(input) {
  const data=normalizeDraft(input);
  return `CulturaAccesible Lima · Ficha de actividad\nNo publicado · No constituye una reserva ni una contratación\n\nOrganización: ${data.organization}\nActividad: ${data.title}\nDisciplina: ${data.category||'Por definir'}\nDistrito: ${data.district||'Por definir'}\nDirección: ${data.address||'Por definir'}\nFecha: ${data.date}\nHora: ${data.time||'Por definir'}\nIngreso: ${data.price||'Por confirmar'}\nFuente oficial: ${data.source}\nEntradas o inscripción: ${data.booking||'Por confirmar'}\n\nApoyos y condiciones por revisar:\n${data.supports}\n\nPromoción y condiciones:\n${data.promotion||'Sin promoción indicada.'}\n\nContacto de la organización: ${data.email||'No indicado'}\n\nBusiness: S/ 2.000 al año. La publicación requiere revisión del equipo.\n`;
}
