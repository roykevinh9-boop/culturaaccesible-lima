import { $ } from '../views/catalog-view.js';
import { openDialog } from './dialog-controller.js';

export class AccountController {
  constructor(account,view){this.account=account;this.view=view;this.mode='login';}
  start(){
    $('account-button').addEventListener('click',()=>{this.render();openDialog($('account-dialog'),$('account-button'),$('account-title'));});
    $('close-account').addEventListener('click',()=>$('account-dialog').close());
    $('account-continue').addEventListener('click',()=>$('account-dialog').close());
    for(const mode of ['login','register']){
      $('account-'+mode+'-tab').addEventListener('click',()=>{this.mode=mode;this.render();$(mode+'-email').focus();});
      $(mode+'-form').addEventListener('submit',event=>{event.preventDefault();this.submit(mode);});
      $('toggle-'+mode+'-password').addEventListener('click',()=>{
        const input=$(mode+'-password');const visible=input.type==='password';input.type=visible?'text':'password';
        $('toggle-'+mode+'-password').textContent=visible?'Ocultar contraseña':'Mostrar contraseña';
        $('toggle-'+mode+'-password').setAttribute('aria-pressed',String(visible));
      });
      $(mode+'-form').addEventListener('input',event=>{event.target.removeAttribute('aria-invalid');this.message('');});
    }
    $('account-dialog').addEventListener('close',()=>{
      this.message('');$('account-progress').textContent='';
      for(const id of ['login-password','register-password','register-confirm']){$(id).value='';$(id).type='password';}
      for(const mode of ['login','register']){$('toggle-'+mode+'-password').textContent='Mostrar contraseña';$('toggle-'+mode+'-password').setAttribute('aria-pressed','false');}
    });
    $('account-logout').addEventListener('click',async()=>{
      this.busy(true);
      try {await this.account.logout();this.mode='login';this.announce();$('account-dialog').close();this.view.toast('Cerraste sesión. Tu visita de la cuenta sigue guardada.');}
      catch(error){this.message(error.message);}
      finally{this.busy(false);}
    });
    $('account-retry').addEventListener('click',()=>this.refresh());
    this.account.addEventListener('change',()=>this.render());
    window.addEventListener('focus',()=>this.refresh(false));
    window.addEventListener('storage',event=>{if(event.key==='cal-account-refresh')this.refresh(false);});
    this.refresh(false);
  }
  async refresh(showError=true){
    try{await this.account.refresh();$('account-retry').hidden=true;}
    catch(error){$('account-retry').hidden=false;if(showError)this.message('No pudimos comprobar la sesión. Vuelve a intentarlo.');}
  }
  render(){
    const active=Boolean(this.account.user);
    $('account-profile').hidden=!active;$('account-entry').hidden=active;
    $('account-button').setAttribute('aria-label',active?'Mi cuenta, sesión iniciada':'Mi cuenta, iniciar sesión o registrarme');
    $('account-session-dot').hidden=!active;
    if(active){$('account-name').textContent=this.account.user.name;$('account-email').textContent=this.account.user.email;const count=this.account.ids.length;$('account-saved-count').textContent=count+(count===1?' función guardada':' funciones guardadas')+' en tu cuenta.';}
    for(const mode of ['login','register']){$(mode+'-form').hidden=this.mode!==mode;$('account-'+mode+'-tab').setAttribute('aria-pressed',String(this.mode===mode));}
  }
  message(text){$('account-message').textContent=text;$('account-message').hidden=!text;}
  busy(value){
    $('account-dialog').setAttribute('aria-busy',String(value));
    for(const id of ['login-submit','register-submit','account-login-tab','account-register-tab','account-logout'])$(id).disabled=value;
  }
  invalid(input,message){input.setAttribute('aria-invalid','true');this.message(message);input.focus();}
  async submit(mode){
    this.message('');
    const email=$(mode+'-email'),password=$(mode+'-password');
    if(mode==='register'&&$('register-name').value.trim().length<2)return this.invalid($('register-name'),'Escribe tu nombre, de 2 a 80 caracteres.');
    email.value=email.value.trim();
    if(!email.value||!email.validity.valid)return this.invalid(email,'Escribe un correo válido.');
    if(!password.value||password.value.length>128||(mode==='register'&&password.value.length<15))return this.invalid(password,mode==='register'?'Usa una contraseña de 15 a 128 caracteres. Puedes escribir una frase.':'Escribe tu contraseña.');
    if(mode==='register'&&$('register-confirm').value!==password.value)return this.invalid($('register-confirm'),'Las contraseñas no coinciden.');
    const input={email:email.value,password:password.value};if(mode==='register')input.name=$('register-name').value.trim();
    this.busy(true);$('account-progress').textContent=mode==='register'?'Creando tu cuenta…':'Comprobando tus datos…';
    try {
      await this.account.authenticate(mode,input);
      $(mode+'-form').reset();this.announce();this.render();
      $('account-progress').textContent=mode==='register'?'Tu cuenta está creada. Ya puedes guardar visitas en ella.':'Sesión iniciada. Tu visita de la cuenta está disponible.';
      if($('account-dialog').open)$('account-name').focus();
    } catch(error){
      $('account-progress').textContent='';
      const message=mode==='register'&&(!error.status||error.status===408)?'No pudimos confirmar el registro. Prueba iniciar sesión antes de crear la cuenta otra vez.':error.message;
      this.message(message);if($('account-dialog').open)$('account-message').focus();
    } finally{this.busy(false);}
  }
  announce(){try{localStorage.setItem('cal-account-refresh',String(Date.now()));}catch{}}
}
