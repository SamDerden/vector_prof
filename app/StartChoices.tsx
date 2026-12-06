"use client";
import Image from "next/image";
import {imageSize} from "@/lib/image-sizes";
import "./start.css";

const entries = [
  {id:"questionnaire",title:"Пройти анкету",lead:"Узнай свои интересы и найди подходящие направления.",art:"/assets/mascots/snegurochka/snegurochka_sit_notebook.png",action:"Начать анкету"},
  {id:"demo",title:"Посмотреть демо",lead:"Пройди путь на готовом примере.",art:"/assets/mascots/leshii/leshii_telescope_left.png",action:"Открыть демо"},
  {id:"import",title:"Загрузить результаты",lead:"Уже проходил «Билет в будущее»? Продолжи с готовыми результатами.",art:"/assets/mascots/leshii/leshii_checklist.png",action:"Загрузить PDF"},
] as const;
export default function StartChoices({grade,onGradeChange,onStart,onDemo,onImport}:{grade:number;onGradeChange:(grade:number)=>void;onStart:()=>void;onDemo:()=>void;onImport:()=>void}){
  const valid=Number.isInteger(grade)&&grade>=1&&grade<=11;
  return <section className="start-screen" aria-labelledby="start-title">
    <header className="start-head"><div><h1 id="start-title">Как хочешь начать?</h1></div></header>
    <div className="start-entries">{entries.map(entry=><article className="start-entry" key={entry.id}>
      <Image className="start-entry-art" src={entry.art} alt="" {...imageSize(entry.art)} sizes="(max-width: 700px) 60vw, 240px"/>
      <h2>{entry.title}</h2><p className="start-lead">{entry.lead}</p>
      {entry.id==="questionnaire"&&<label className="start-grade"><span>Твой класс</span><select id="start-grade" value={grade} onChange={event=>onGradeChange(Number(event.target.value))}>{Array.from({length:11},(_,i)=><option key={i+1} value={i+1}>{i+1} класс</option>)}</select></label>}
      <div className="start-entry-actions"><button type="button" className={entry.id==="questionnaire"?"pill primary small":"pill outline small"} disabled={entry.id==="questionnaire"&&!valid} onClick={entry.id==="questionnaire"?onStart:entry.id==="demo"?onDemo:onImport}>{entry.action} →</button></div>
    </article>)}</div>
    <p className="start-footnote">Войди в аккаунт, чтобы сохранить свой путь.</p>
  </section>;
}
