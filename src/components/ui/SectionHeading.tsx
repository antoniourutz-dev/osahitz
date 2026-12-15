import type {ReactNode} from 'react';
import {ArrowLeft, BookOpen, ChartNoAxesColumn, Grid3X3, Images, Printer, Trophy, ScanSearch, Image, SpellCheck} from 'lucide-react';

interface Props{
  title:string;
  description?:ReactNode;
  section:'catalog'|'dictionary'|'visual'|'atlas'|'progress'|'studio'|'league'|'soup'|'rebus'|'word';
  onBack?:()=>void;
  backLabel?:string;
  children?:ReactNode;
}

/** One compact landmark per destination. The shapes echo the four daily tiles. */
export function SectionHeading({title,description,section,onBack,backLabel,children}:Props){
  const Icon={catalog:Grid3X3,dictionary:BookOpen,visual:Images,atlas:Images,progress:ChartNoAxesColumn,studio:Printer,league:Trophy,soup:ScanSearch,rebus:Image,word:SpellCheck}[section];
  return <header className="section-heading" data-topic={section}>
    {onBack&&<button type="button" className="section-back" onClick={onBack} aria-label={backLabel}><ArrowLeft size={20}/></button>}
    <span className="topic-tile" aria-hidden="true">
      {section==='atlas'?<img src="/iruditegia/healthicons/outline/body/heart-organ.svg" width="36" height="36" alt=""/>:<Icon strokeWidth={2}/>}
    </span>
    <div className="topic-label">
      <h1 className="font-display">{title}</h1>
      {description&&<p>{description}</p>}
    </div>
    {children&&<div className="topic-actions">{children}</div>}
  </header>;
}
