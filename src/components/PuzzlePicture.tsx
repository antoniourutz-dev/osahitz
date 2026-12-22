import {useRef,useState} from 'react';
import {X,ZoomIn} from 'lucide-react';

export function PuzzlePicture({src,alt,compact=false,onReady}:{src:string;alt:string;compact?:boolean;onReady?:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null);
  const [failed,fail]=useState(false);
  const [retry,again]=useState(0);
  return <div className="riddle-image" data-compact={compact}>
    {failed?<div role="alert">{alt} <button type="button" className="q-link"
      onClick={()=>{again(n=>n+1);fail(false);}}>Irudia berriz kargatu</button></div>:
    <button className="puzzle-zoom" type="button" onClick={()=>dialog.current?.showModal()}>
      <img key={retry} onLoad={onReady} src={src} onError={()=>fail(true)} alt={alt} decoding="async"/>
      <span className="sr-only">Irudia handitu</span><ZoomIn size={17} aria-hidden="true"/>
    </button>}
    <dialog aria-label="Irudia handituta" ref={dialog} className="puzzle-dialog" onClick={()=>dialog.current?.close()}>
      <button type="button" aria-label="Itxi"><X size={22}/></button>
      {!failed&&<img src={src} alt={alt}/>}
    </dialog>
  </div>;
}
