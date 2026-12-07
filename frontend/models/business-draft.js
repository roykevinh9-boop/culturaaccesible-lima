const KEY='cal-business-draft-v1';
export const draftFields=['organization','title','date','source','supports'];
const limits={organization:120,title:160,date:10,source:500,supports:1200};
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
  return `CulturaAccesible Lima · Borrador de actividad\nNo publicado · No constituye una reserva ni una contratación\n\nOrganización: ${data.organization}\nActividad: ${data.title}\nFecha: ${data.date}\nFuente oficial: ${data.source}\n\nApoyos y condiciones por revisar:\n${data.supports}\n\nPlan Business propuesto: S/ 2.000 al año. La publicación requiere revisión del equipo.\n`;
}
