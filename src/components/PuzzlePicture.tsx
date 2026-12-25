import {useRef} from 'react';
import {X,ZoomIn} from 'lucide-react';
import {PictureStatus,usePictures} from './Pictures';

export function PuzzlePicture({src,alt,compact=false,onReady,eu=true,alternate,resolved}:{
  src:string;alt:string;compact?:boolean;onReady?:()=>void;eu?:boolean;alternate?:()=>void;resolved?:string;
}){
  const dialog=useRef<HTMLDialogElement>(null);
  const pictures=usePictures(resolved?[]:[src]);
  const url=resolved||pictures.urls.get(src);
  if(!url)return <PictureStatus pictures={pictures} eu={eu} alternate={alternate}/>;
  return <div className="riddle-image" data-compact={compact}>
    <button className="puzzle-zoom" type="button" onClick={()=>dialog.current?.showModal()}>
      <img onLoad={onReady} src={url} alt={alt} decoding="async"/>
      <span className="sr-only">{eu?'Irudia handitu':'Ampliar imagen'}</span><ZoomIn size={17} aria-hidden="true"/>
    </button>
    <dialog aria-label={eu?'Irudia handituta':'Imagen ampliada'} ref={dialog} className="puzzle-dialog" onClick={()=>dialog.current?.close()}>
      <button type="button" aria-label={eu?'Itxi':'Cerrar'}><X size={22}/></button>
      <img src={url} alt={alt}/>
    </dialog>
  </div>;
}
