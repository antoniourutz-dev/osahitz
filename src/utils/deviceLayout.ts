import { useEffect, useState } from 'react';

/** Keep this breakpoint in sync with the phone layout in index.css.
 *  Landscape touch phones are still phones, while full-size tablets keep the studio.
 */
export const PHONE_LAYOUT_QUERY = '(max-width: 767px), (max-width: 1023px) and (max-height: 500px) and (pointer: coarse)';
export function usePhoneLayout() {
  const [phone,setPhone]=useState(()=>typeof window!=='undefined'&&window.matchMedia(PHONE_LAYOUT_QUERY).matches);
  useEffect(()=>{
    const query=window.matchMedia(PHONE_LAYOUT_QUERY);
    const update=()=>setPhone(query.matches);
    update();
    query.addEventListener('change',update);
    return()=>query.removeEventListener('change',update);
  },[]);
  return phone;
}

/** Do not put a fixed tab bar above the on-screen keyboard.
 *  Only treat a shrinking visual viewport as a keyboard while editing text.
 *  Zooming or rotating without editing does not hide navigation.
 */
export function useKeyboardOpen(phone:boolean) {
  const [open,setOpen]=useState(false);
  useEffect(()=>{
    const viewport=window.visualViewport;
    if(!phone||!viewport){setOpen(false);return;}
    const update=()=>{
      const el=document.activeElement;
      const editing=el instanceof HTMLElement&&(el.isContentEditable||el.tagName==='TEXTAREA'||(el instanceof HTMLInputElement&&['text','search','email','tel','url','password','number'].includes(el.type)));
      setOpen(Boolean(editing)&&viewport.scale<=1.05&&window.innerHeight-viewport.height>120);
    };
    update();
    viewport.addEventListener('resize',update);
    window.addEventListener('resize',update);
    document.addEventListener('focusin',update);
    document.addEventListener('focusout',update);
    return()=>{
      viewport.removeEventListener('resize',update);
      window.removeEventListener('resize',update);
      document.removeEventListener('focusin',update);
      document.removeEventListener('focusout',update);
    };
  },[phone]);
  return open;
}
