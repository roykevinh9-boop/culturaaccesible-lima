import {ReaderController} from '../../controllers/reader-controller.js';
import {startMembership} from '../../controllers/membership-controller.js';
import {startAccessibility} from '../../controllers/accessibility-controller.js';
import {bindDialogKeyboard,openDialog} from '../../controllers/dialog-controller.js';

document.querySelectorAll('dialog').forEach(bindDialogKeyboard);
startAccessibility();
new ReaderController().start();
startMembership();
const access=document.getElementById('access-dialog');
document.getElementById('access-button').addEventListener('click',event=>openDialog(access,event.currentTarget));
document.getElementById('close-access').addEventListener('click',()=>access.close());
const tabs=[...document.querySelectorAll('[data-plan-tab]')];
function choose(name,{focus=false,historyMode='replace'}={}){
  name=name==='business'?'business':'personas';
  tabs.forEach(tab=>{
    const selected=tab.dataset.planTab===name;
    tab.setAttribute('aria-selected',String(selected));tab.tabIndex=selected?0:-1;
    document.getElementById(tab.getAttribute('aria-controls')).hidden=!selected;
    if(selected&&focus)tab.focus();
  });
  if(historyMode==='push')history.pushState(null,'','#'+name);
  else if(historyMode==='replace')history.replaceState(null,'','#'+name);
}
tabs.forEach((tab,i)=>{
  tab.addEventListener('click',()=>choose(tab.dataset.planTab,{historyMode:'push'}));
  tab.addEventListener('keydown',event=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
    event.preventDefault();const index=event.key==='Home'?0:event.key==='End'?tabs.length-1:(i+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
    choose(tabs[index].dataset.planTab,{focus:true,historyMode:'push'});
  });
});
document.querySelectorAll('[data-business-link]').forEach(link=>link.addEventListener('click',event=>{event.preventDefault();choose('business',{focus:true,historyMode:'push'});}));
const route=()=>choose(['#business','#organizaciones'].includes(location.hash)?'business':'personas',{historyMode:'none'});
window.addEventListener('popstate',route);window.addEventListener('hashchange',route);route();
