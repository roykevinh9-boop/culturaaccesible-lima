/** La cookie de sesión es HttpOnly. JavaScript conserva solo la vista pública y el token CSRF. */
export class AccountModel extends EventTarget {
  constructor(api) { super();this.api=api;this.user=null;this.ids=[];this.csrf='';this.ready=false;this.version=0;this.queue=Promise.resolve(); }
  apply(data) {
    this.user=data.authenticated?data.user:null;
    this.ids=this.user?[...new Set((data.saved_ids||[]).filter(id=>Number.isSafeInteger(id)&&id>0))]:[];
    this.csrf=this.user?data.csrf_token:'';this.ready=true;
    this.dispatchEvent(new Event('change'));
    return data;
  }
  async refresh() {
    if(this.authenticating)return;
    const version=++this.version;
    try { const data=await this.api.request('/account',{credentials:'same-origin'});if(version===this.version)this.apply(data); }
    catch(error) { if(version===this.version){this.ready=true;this.dispatchEvent(new Event('change'));}throw error; }
  }
  async authenticate(mode,input) {
    const version=++this.version;
    this.authenticating=true;
    try{
      const data=await this.api.request('/account/'+mode,{method:'POST',credentials:'same-origin',headers:{'X-CAL-Request':'account-v1'},body:JSON.stringify(input)});
      if(version===this.version)this.apply(data);
      return data;
    }finally{this.authenticating=false;}
  }
  mutation(path,options) {
    const owner=this.user?.id;
    const operation=this.queue.then(async()=>{
      if(!owner||this.user?.id!==owner)throw new Error('Inicia sesión para guardar en tu cuenta.');
      try {
        const data=await this.api.request('/account'+path,{...options,credentials:'same-origin',headers:{'X-CAL-Request':'account-v1','X-CSRF-Token':this.csrf}});
        if(this.user?.id===owner){this.version++;this.apply(data);}
        return data;
      } catch(error) { if(error.status===401){this.version++;this.apply({authenticated:false});}throw error; }
    });
    this.queue=operation.catch(()=>{});return operation;
  }
  setSaved(id,saved) { return this.mutation('/visits/'+encodeURIComponent(id),{method:saved?'PUT':'DELETE'}); }
  merge(ids) { return this.mutation('/visits/import',{method:'POST',body:JSON.stringify({ids})}); }
  logout() { return this.mutation('/logout',{method:'POST'}); }
}
