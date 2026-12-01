const origins = new WeakMap();

/** Abre cada ventana desde un control identificable y coloca el foco en su contenido. */
export function openDialog(dialog, origin, focusTarget) {
  origins.set(dialog, origin || document.activeElement);
  dialog.returnValue = '';
  dialog.showModal();
  (focusTarget || dialog.querySelector('h2') || dialog).focus();
  dialog.dispatchEvent(new CustomEvent('cal:dialog-opened'));
}

export function dialogOrigin(dialog) {
  return origins.get(dialog);
}

/** Mantiene el teclado dentro de la ventana y restituye el foco al cerrarla. */
export function bindDialogKeyboard(dialog){
  const title=dialog.querySelector('h2');
  if(title)title.tabIndex=-1;
  dialog.addEventListener('close',()=>{
    queueMicrotask(()=>{
      if(dialog.returnValue==='browse'||document.querySelector('dialog[open]'))return;
      const origin=origins.get(dialog);
      if(origin?.isConnected&&origin.getClientRects().length&&!origin.disabled)origin.focus();
      else document.getElementById('search')?.focus();
    });
  });
  dialog.addEventListener('keydown',event=>{
    if(event.key!=='Tab')return;
    const controls=[...dialog.querySelectorAll('a[href],button,input,select,textarea,summary,[tabindex]')]
      .filter(node=>!node.disabled&&node.tabIndex>=0&&node.getClientRects().length>0&&getComputedStyle(node).visibility!=='hidden');
    if(!controls.length){event.preventDefault();dialog.focus();return;}
    const first=controls[0],last=controls.at(-1),active=document.activeElement;
    if(!controls.includes(active)){event.preventDefault();(event.shiftKey?last:first).focus();}
    else if(event.shiftKey&&active===first){event.preventDefault();last.focus();}
    else if(!event.shiftKey&&active===last){event.preventDefault();first.focus();}
  });
}
