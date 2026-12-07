/** Vista MVC: presenta datos y notifica acciones; no conoce las consultas SQL. */
export const $=id=>document.getElementById(id);
export const element=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
const money=new Intl.NumberFormat('es-PE',{style:'currency',currency:'PEN'});
const formatDate=value=>new Intl.DateTimeFormat('es-PE',{day:'numeric',month:'short'}).format(new Date(`${value}T12:00:00`));
const stateText={DISPONIBLE:'Disponible',NO_DISPONIBLE:'No disponible',NO_CONFIRMADO:'No confirmado'};
const stateClass={DISPONIBLE:'available',NO_DISPONIBLE:'unavailable',NO_CONFIRMADO:'unknown'};
const art={Teatro:['teatro','◒'],Museo:['museo','▥'],'Música':['musica','♫'],Danza:['danza','〰'],Cine:['cine','◉'],'Exposición':['exposicion','◈']};

export class CatalogView {
  onOpen=()=>{};
  onSave=()=>{};
  isSaved=()=>false;
  showResults(){
    const heading=$('results-title');
    const reduced=document.documentElement.classList.contains('reduce-motion')||window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    heading.focus({preventScroll:true});
    heading.scrollIntoView({block:'start',behavior:reduced?'instant':'smooth'});
  }
  metadata(meta){
    this.today=meta.today;
    $('catalog-date-note').textContent=meta.demo?'Ejemplos ficticios del curso. No representan eventos ni reservas reales.':`Última ampliación: ${meta.consulted_at?this.date(meta.consulted_at):'consulta la ficha'}. Cada ficha conserva sus fechas y fuentes de revisión.`;
    this.supportLabels=new Map(meta.supports.map(s=>[s.code,s.label]));
    for(const [id,values] of [['district',meta.districts],['category',meta.categories]]) {$(id).replaceChildren($(id).options[0]);for(const value of values){const option=element('option','',value);option.value=value;$(id).append(option);}}
    $('support-filters').replaceChildren(...meta.supports.map(type=>{const input=element('input');input.type='checkbox';input.name='needs';input.value=type.code;return input;}));
  }
  filters(){const data=new FormData($('search-form'));return {source:data.get('source'),q:data.get('q').trim(),date:data.get('date'),district:data.get('district'),category:data.get('category'),price:data.get('price'),needs:data.getAll('needs')};}
  setFilters(filters){
    const source=filters.source||this.filters().source;
    $('search-form').reset();document.querySelector(`[name=source][value=${source}]`).checked=true;
    for(const key of ['q','date','district','category','price'])if(filters[key]!==undefined)$(key==='q'?'search':key).value=filters[key];
    document.querySelectorAll('[name=needs]').forEach(input=>input.checked=(filters.needs||[]).includes(input.value));
  }
  undoAvailable(value){$('undo-filters').hidden=!value;}
  activeFilters(filters,onRemove){
    const buttons=[];
    const add=(key,value,label)=>{
      const button=element('button','active-filter',label+' ×');button.type='button';
      button.setAttribute('aria-label','Quitar filtro: '+label);
      button.addEventListener('click',()=>{onRemove(key,value);($('active-filters').querySelector('button')||$('search')).focus();});buttons.push(button);
    };
    if(filters.q)add('q',filters.q,'Búsqueda: '+filters.q);
    for(const key of ['date','price','district','category'])if(filters[key]&&!['all'].includes(filters[key])){
      add(key,filters[key],$(key).selectedOptions[0]?.textContent||filters[key]);
    }
    for(const code of filters.needs)add('needs',code,this.supportLabels.get(code)||code);
    $('active-filters').replaceChildren(...buttons);$('active-filter-panel').hidden=!buttons.length;
    const advanced=Number(Boolean(filters.district))+Number(Boolean(filters.category));
    $('advanced-count').textContent=[advanced?`${advanced} ${advanced===1?'activo':'activos'}`:'',filters.source==='demo'?'Ejemplos ficticios':''].filter(Boolean).join(' · ');
  }
  loading(value){
    $('loading').hidden=!value;$('results').setAttribute('aria-busy',String(value));$('retry-catalog').disabled=value;
    if(value){$('catalog-error').hidden=true;$('empty').hidden=true;$('result-count').textContent='Buscando en el catálogo…';}
  }
  error(message){
    $('catalog-error-message').textContent=message;$('catalog-error').hidden=false;
    $('retry-catalog').disabled=false;$('result-count').textContent='No se pudo completar la consulta.';
    $('results').replaceChildren();$('empty').hidden=true;
  }
  results(data){
    const items=[...data.items].sort((a,b)=>Number(a.date<this.today)-Number(b.date<this.today)||(a.date<this.today?b.date.localeCompare(a.date):a.date.localeCompare(b.date))||a.id-b.id);
    $('results-title').textContent=this.filters().date==='past'?'Archivo de funciones':this.filters().date==='upcoming'?'Próximas funciones':'Resultados del catálogo';
    $('results').replaceChildren(...items.map(item=>this.card(item)));
    $('empty').hidden=data.total!==0;
    $('result-count').textContent=`${data.total} ${data.total===1?'función encontrada':'funciones encontradas'} · ${data.demo?'ejemplos ficticios':'cartelera cultural con fuentes'}`;
    $('empty-message').textContent=data.base_count>0?'Hay funciones para tu búsqueda, pero ninguna reúne todos los apoyos seleccionados. Puedes quitar un apoyo para ampliar los resultados.':'No encontramos funciones con esta combinación de fecha, texto y filtros. Prueba ampliar las fechas o restablecer la búsqueda.';
    const suggestions=$('empty-suggestions');suggestions.replaceChildren();
    for(const item of data.relaxations||[]){const label=this.supportLabels.get(item.code)||item.code;const button=element('button','secondary-button',`Quitar ${label} · ${item.total} ${item.total===1?'función':'funciones'}`);button.type='button';button.addEventListener('click',()=>this.onRelax(item.code));suggestions.append(button);}
    if(!data.total&&this.filters().date!=='all'){const button=element('button','secondary-button','Incluir todas las fechas y el archivo');button.type='button';button.addEventListener('click',()=>this.onAllDates());suggestions.append(button);}
  }
  card(item){
    const card=element('article','event-card');
    const image=this.photo(item);if(item.demo)image.append(element('span','demo-tag','EJEMPLO FICTICIO'));
    const body=element('div','event-body');const meta=element('div','event-meta');meta.append(element('span','event-category',item.category),element('span','',`${formatDate(item.date)} · ${item.time?item.time.slice(0,5):'Horario por confirmar'}`));
    const title=element('h3','',item.title);const available=item.conditions.filter(c=>c.state==='DISPONIBLE');
    const supports=element('div','support-summary');available.slice(0,2).forEach(c=>supports.append(element('span','',c.label)));if(available.length>2)supports.append(element('span','',`+${available.length-2} ${available.length===3?'apoyo':'apoyos'}`));if(!available.length)supports.append(element('span','pending-summary','Revisar condiciones pendientes'));
    const button=element('button','card-button','Ver ficha y accesibilidad');button.type='button';button.setAttribute('aria-label',`Ver ficha y accesibilidad de ${item.title}, ${formatDate(item.date)}`);button.append(element('span','','↗'));button.addEventListener('click',()=>this.onOpen(item.id,button));
    body.append(meta,title);
    if(item.date<this.today)body.append(element('span','past-date','Fecha pasada · archivo del catálogo'));
    const actions=element('div','event-actions');actions.append(button,this.saveButton(item));
    body.append(element('p','event-venue',`${item.district} · ${item.venue.replace(' · recinto ficticio','')}`),element('div','event-price',this.price(item)),element('p','event-summary',available.length?'Apoyos documentados':'Accesibilidad por confirmar'),supports,actions);card.append(image,body);return card;
  }
  detail(item,{estimate,report,share}){
    $('detail-category').textContent=`${item.category} · ${item.district}`;
    const root=$('detail-content');root.replaceChildren();
    const title=element('h2','detail-heading',item.title);title.id='detail-title';title.tabIndex=-1;
    const hero=element('div','detail-hero');
    if(item.image_url)hero.append(this.photo(item));
    const intro=element('div','detail-intro');
    intro.append(title,element('p','detail-venue',item.venue),element('p','detail-address',`${item.district}${item.address?' · '+item.address:''}`));
    const facts=element('dl','detail-facts');
    for(const [label,value] of [['Fecha',this.date(item.date)],['Hora',item.time?item.time.slice(0,5):'Por confirmar'],['Entrada',this.price(item)]]){
      const fact=element('div');fact.append(element('dt','',label),element('dd','',value));facts.append(fact);
    }
    intro.append(facts,element('p','detail-description',item.description));
    const heroActions=element('div','detail-main-actions');
    const past=item.date<this.today;
    const official=this.link(item.official_url,past?'Ver fuente del evento':'Ver evento y entradas');
    if(official){official.className='primary-button official-link';heroActions.append(official);}
    heroActions.append(this.saveButton(item));intro.append(heroActions);hero.append(intro);root.append(hero);
    root.append(element('p','detail-source-note',item.demo?'Ejemplo ficticio del curso. No existe una reserva real.':`Consulta de esta ficha: ${item.consulted_at?this.date(item.consulted_at):'fecha no informada'}. Confirma cambios y disponibilidad con el organizador.`));
    if(item.date<this.today)root.append(element('p','notice','La fecha de esta función ya pasó. Se conserva como parte del archivo del catálogo.'));
    const overview=element('div','condition-overview');
    const available=item.conditions.filter(c=>c.state==='DISPONIBLE').length;
    const pending=item.conditions.filter(c=>!['DISPONIBLE','NO_DISPONIBLE'].includes(c.state)).length;
    overview.append(element('strong','',`${available} ${available===1?'apoyo documentado':'apoyos documentados'}`),element('span','',`${pending} por confirmar`),element('p','','Abre cada apoyo para revisar su alcance y evidencia.'));
    root.append(overview);
    const conditions=element('section','detail-section');conditions.append(element('h3','','Condiciones para tu visita'));const grid=element('div','condition-groups');
    for(const [name,codes] of [['Acceso y comodidad',['silla_ruedas','sin_escalones','bano_adaptado']],['Comunicación y experiencia',['lsp','subtitulos','audiodescripcion','tactil']]]){
      const group=element('section','condition-group');group.append(element('h4','',name));
      for(const c of item.conditions.filter(c=>codes.includes(c.code))){const disclosure=element('details','condition-disclosure');const head=element('summary','condition-summary');
      const label=element('span','condition-label');label.append(element('strong','',c.label),element('small','',c.scope==='RECINTO'?'En el recinto':'En esta función'));
      head.append(label,element('span',`state ${stateClass[c.state]||'unknown'}`,stateText[c.state]||'No confirmado'));
      disclosure.append(head);const box=element('div','condition-evidence');
      if(c.scope==='RECINTO')box.append(element('p','condition-scope','Información del recinto. No garantiza cupo ni operación en tiempo real.'));
      if(c.note)box.append(element('p','',c.note));if(c.verification_note)box.append(element('p','',c.verification_note));
      box.append(element('small','',c.source?`Fuente: ${c.source}`:'Fuente: pendiente de documentar'),element('small','',c.reviewed_at?`Revisión: ${c.reviewed_at}${c.valid_until?` · Vigencia: ${c.valid_until}`:''}`:'Fecha de revisión: no informada'));
      if(c.source_url){try{const url=new URL(c.source_url);if(['https:','http:'].includes(url.protocol)){const a=element('a','','Consultar evidencia');a.href=url.href;a.target='_blank';a.rel='noopener noreferrer';box.append(a);}}catch{}}
      if(c.id){
        const flag=element('button','text-button condition-report','Reportar este apoyo');flag.type='button';
        flag.setAttribute('aria-label','Reportar información sobre '+c.label);
        flag.addEventListener('click',()=>{$('report-panel').open=true;$('report-condition').value=String(c.id);$('report-comment').focus();});
        box.append(flag);
      }
      disclosure.append(box);group.append(disclosure);
      }grid.append(group);
    }conditions.append(grid);root.append(conditions);
    const pricing=element('section','detail-section');pricing.append(element('h3','','Precio y orientación de presupuesto'));
    if(item.official_price!==null){pricing.append(element('p','',`${this.price(item)}.`),element('p','notice','Consulta la tarifa aplicable, los descuentos y la disponibilidad de entradas en la fuente oficial.'));}
    else if(!item.demo){pricing.append(element('p','notice','Precio por confirmar. Consulta al organizador en el enlace oficial.'));}
    else {
      pricing.append(element('p','detail-description','Este escenario no tiene precio publicado. Puedes consultar una estimación de demostración con datos sintéticos.'));
      if(!['Miraflores','Cercado de Lima'].includes(item.district)){pricing.append(element('p','notice','Este distrito no está cubierto por el modelo académico. Puedes seguir revisando la ficha.'));}
      else {const form=element('form','estimate-form');const label=element('label','','Mes de referencia');const select=element('select');select.setAttribute('aria-label','Mes de referencia para estimar precio');const months=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];months.forEach((month,index)=>{const o=element('option','',month);o.value=index+1;select.append(o);});select.value=Number(item.date.slice(5,7));label.append(select);const button=element('button','secondary-button','Consultar precio orientativo');button.type='submit';const output=element('div');output.setAttribute('role','status');output.setAttribute('aria-live','polite');form.append(label,button);form.addEventListener('submit',async event=>{event.preventDefault();button.disabled=true;output.replaceChildren(element('p','','Consultando la estimación…'));try{const value=await estimate({category:item.category,district:item.district,month:Number(select.value)});const result=element('div','price-result');result.append(element('strong','',money.format(value.estimated_price)),element('p','',`Clasificación independiente: ${value.predicted_range}`),element('p','',value.message),element('small','',`Modelo: ${value.model}. El rango es una clase estimada, no un intervalo de confianza.`));if(value.models_disagree)result.append(element('p','notice','Los dos modelos discrepan en el umbral de S/ 40. Esta demostración no permite confirmar tu presupuesto; consulta el precio oficial.'));output.replaceChildren(result);}catch(error){output.replaceChildren(element('p','notice error',error.message));}finally{button.disabled=false;}});pricing.append(form,output);}
    }root.append(pricing);
    if(!item.demo&&!past){
      const entry=element('section','entry-route');
      entry.append(element('h3','','Tu entrada, con el organizador'),element('p','',item.official_price===0?'Aunque el ingreso sea gratuito, puede requerir inscripción o invitación. Confirma el acceso en la fuente oficial.':'Revisa las condiciones y continúa en la fuente oficial para consultar entradas o reservas. El organizador confirma el cupo y cualquier pago.'));
      const access=this.link(item.official_url,'Consultar acceso y disponibilidad');
      if(access){access.className='secondary-button';entry.append(access);}else entry.append(element('p','','Esta ficha todavía no tiene un enlace oficial para gestionar el acceso.'));
      entry.append(element('p','','Guardar en Mi visita conserva la información; no confirma una reserva.'));
      root.append(entry);
    }
    const actionSection=element('section','detail-section');actionSection.append(element('h3','','Comparte el plan, conserva la información'));const actions=element('div','detail-actions');const copy=element('button','secondary-button','Copiar enlace de esta ficha');copy.type='button';const shareBox=element('div');copy.addEventListener('click',()=>share(item.id,shareBox));actions.append(copy);actionSection.append(actions,shareBox);root.append(actionSection);
    const reporting=element('details','detail-section report-panel');reporting.id='report-panel';reporting.append(element('summary','','¿Encontraste información para revisar?'));
    const form=element('form','report-form');form.noValidate=true;
    const conditionLabel=element('label','','¿Qué información quieres reportar?');conditionLabel.htmlFor='report-condition';
    const conditionSelect=element('select');conditionSelect.id='report-condition';
    const general=element('option','','Información general de la función');general.value='';conditionSelect.append(general);
    for(const condition of item.conditions.filter(c=>c.id)){const option=element('option','',condition.label);option.value=String(condition.id);conditionSelect.append(option);}
    const label=element('label','','Describe qué dato necesita revisión');label.htmlFor='report-comment';
    const textarea=element('textarea');textarea.id='report-comment';textarea.required=true;textarea.minLength=10;textarea.maxLength=1000;textarea.rows=3;
    textarea.setAttribute('aria-describedby','report-hint report-error');
    textarea.placeholder='Por ejemplo: la fuente de esta condición parece desactualizada.';
    const hint=element('p','','Escribe de 10 a 1000 caracteres. No incluyas datos personales. El reporte queda pendiente de revisión.');hint.id='report-hint';
    const errorBox=element('p','field-error');errorBox.id='report-error';errorBox.hidden=true;errorBox.setAttribute('role','alert');
    const button=element('button','secondary-button',item.demo?'Enviar reporte de prueba':'Enviar reporte para revisión');button.type='submit';
    const status=element('div','report-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');status.tabIndex=-1;
    const invalid=message=>{errorBox.textContent=message;errorBox.hidden=false;textarea.setAttribute('aria-invalid','true');textarea.focus();};
    textarea.addEventListener('input',()=>{errorBox.hidden=true;textarea.removeAttribute('aria-invalid');});
    form.append(conditionLabel,conditionSelect,label,textarea,hint,errorBox,button,status);
    form.addEventListener('submit',async event=>{
      event.preventDefault();const comment=textarea.value.trim();
      if(comment.length<10||comment.length>1000){invalid('Escribe entre 10 y 1000 caracteres para explicar qué dato revisar.');return;}
      button.disabled=true;textarea.disabled=true;conditionSelect.disabled=true;status.textContent='Guardando reporte…';errorBox.hidden=true;textarea.removeAttribute('aria-invalid');
      try{const value=await report({function_id:item.id,condition_id:conditionSelect.value?Number(conditionSelect.value):null,comment});status.textContent=`Reporte CAL-${value.id}: ${value.message}`;form.reset();}
      catch(error){if(error.fields?.comment){status.textContent='';invalid(error.fields.comment);}else status.textContent=error.message;}
      finally{
        button.disabled=false;textarea.disabled=false;conditionSelect.disabled=false;
        if(textarea.getAttribute('aria-invalid')==='true')textarea.focus();
        else if($('detail-dialog').open&&document.activeElement===document.body)status.focus();
      }
    });
    reporting.append(form);root.append(reporting);

  }
  saveButton(item){
    const saved=this.isSaved(item.id);const button=element('button','save-visit',saved?'Guardada en mi visita':'Guardar en mi visita');
    button.type='button';button.dataset.saveId=String(item.id);button.dataset.saveTitle=item.title;
    button.setAttribute('aria-pressed',String(saved));button.setAttribute('aria-label',(saved?'Quitar de mi visita ':'Guardar en mi visita ')+item.title);
    button.addEventListener('click',()=>this.onSave(item.id));return button;
  }
  date(value){return new Intl.DateTimeFormat('es-PE',{day:'numeric',month:'short',year:'numeric'}).format(new Date(value+'T12:00:00'));}
  state(value){return {label:stateText[value]||'No confirmado',className:stateClass[value]||'unknown'};}
  price(item){return item.official_price===null?'Precio por confirmar':Number(item.official_price)===0?'Ingreso gratuito'+(item.demo?' · ejemplo':'')+(/solo con invitación/iu.test(item.description||'')?' · requiere invitación':''):`${item.price_from?'Desde ':''}${money.format(item.official_price)}${item.demo?' · precio ficticio':''}`;}
  link(value,text){try{const url=new URL(value);if(!['https:','http:'].includes(url.protocol))return null;const a=element('a','secondary-button official-link',text);a.href=url.href;a.target='_blank';a.rel='noopener noreferrer';return a;}catch{return null;}}
  photo(item){const figure=element('figure','event-photo');if(item.image_url){try{const url=new URL(item.image_url);if(url.protocol!=='https:')throw Error();const img=element('img');img.src=url.href;img.alt=item.image_alt||`Afiche de ${item.title}`;img.loading='lazy';img.decoding='async';img.addEventListener('error',()=>{img.hidden=true;figure.prepend(element('div','photo-fallback',`Imagen no disponible · ${item.title}`));},{once:true});figure.append(img,element('figcaption','',`Imagen: ${item.image_credit||'organizador'}`));}catch{figure.append(element('div','photo-fallback',item.title));}}else{const [cls,symbol]=art[item.category]||['museo','◈'];figure.classList.add('event-art',cls);const mark=element('span','category-art',symbol);mark.setAttribute('aria-hidden','true');figure.append(mark);}return figure;}
  toast(message){$('toast').textContent=message;$('toast').hidden=false;clearTimeout(this.toastTimer);this.toastTimer=setTimeout(()=>$('toast').hidden=true,6000);}
}
