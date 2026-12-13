import { useState } from 'react';
import { AnimalArt } from '../assets/characters';
import { Blossom, Butterfly } from '../assets/Village';
import { PlayArt } from '../assets/play';
import { ANIMALS, type AnimalId } from '../game/data';
import { PLAY_EVENTS, type PlayId } from '../game/playEvents';
import { sound, stopVoice } from '../audio/audioEngine';

const labels: Record<PlayId, string> = {
  bubbles: '비눗방울', pet: '쓰담쓰담', hop: '폴짝폴짝', clap: '짝짝짝', roll: '데굴데굴',
  peek: '까꿍', wash: '세수', balloons: '풍선', bedtime: '낮잠', gift: '선물'
};

export function Playground({ friend, select, launch }: {
  friend: AnimalId; select: (id: AnimalId) => void; launch: (id: PlayId) => void;
}) {
  return <section className="playground">
    <div className="buddies">
      {(['rabbit','monkey','panda'] as const).map(id => <button key={id} aria-pressed={friend === id} onClick={() => select(id)}>
        <AnimalArt id={id}/><span>{ANIMALS[id].name}</span>
      </button>)}
    </div>
    <div className="play-menu">
      <h2>{ANIMALS[friend].name}랑 뭐 할까?</h2>
      <div className="games">
        {PLAY_EVENTS.filter(game => !game.animals || game.animals.includes(friend)).map(game =>
          <button key={game.id} onClick={() => launch(game.id)}><PlayArt id={game.id}/><span>{labels[game.id]}</span></button>)}
      </div>
    </div>
  </section>;
}

export const GARDEN_KEY = 'seyeon-village-garden-v1';
export function readGarden(): number[] {
  try {
    const data = JSON.parse(localStorage.getItem(GARDEN_KEY) ?? 'null');
    if (Array.isArray(data) && data.length === 3 && data.every(n => Number.isInteger(n) && n >= 0 && n <= 3)) return data;
  } catch { /* Storage is optional. */ }
  return [0,0,0];
}

export function Pot({ level, index }: { level: number; index: number }) {
  return <svg viewBox="0 0 120 204" aria-hidden="true">
    <ellipse cx="60" cy="190" rx="51" ry="10" fill="#417b394d"/>
    <g stroke="#45864a" strokeWidth="4" strokeLinejoin="round" fill="#8dda50">
      {level === 0 && <path d="M60 116C12 116 60 60 60 60S108 116 60 116" fill="#43c5fa" stroke="#fff"/>}
      {level > 0 && <g key={level} className="shoot">
        <path d={`M60 149V${131-level*28}`} strokeWidth="7"/>
        <path d="M60 134Q20 140 13 99Q57 98 60 134M59 123Q60 78 108 83Q99 121 59 123"/>
        <path d="M26 109l19 14m50-30-18 14" stroke="#ddf579" strokeLinecap="round"/>
        {level === 2 && <path d="M60 85Q17 62 60 30Q103 62 60 85" fill={['#ff778c','#ffc04b','#b491ff'][index]}/>}
        {level === 3 && <g transform="translate(60 49) scale(3)" stroke="none"><Blossom color={['#ff748e','#fff6e2','#bb8ffa'][index]}/></g>}
      </g>}
    </g>
    <g stroke="#985336" strokeWidth="4">
      <path d="M15 148L24 179Q27 196 92 187L105 145" fill="#ed8051"/>
      <path d="M16 131H104Q117 132 112 153Q58 164 8 153Q3 132 16 131" fill="#ffb66b"/>
    </g>
    <path d="M17 140h23" stroke="#ffe7a1" strokeWidth="6" strokeLinecap="round"/>
    <path d="M60 183Q32 165 53 164L60 169Q84 157 68 178Z" fill="#fff4cf"/>
  </svg>;
}

export function Garden({ levels, change, muted }: { levels: number[]; change: (next: number[]) => void; muted: boolean }) {
  const [last, setLast] = useState<{ index: number; beat: number } | null>(null);
  const full = levels.every(n => n === 3);
  function grow(i: number) {
    setLast(prev => ({ index: i, beat: (prev?.beat ?? 0) + 1 }));
    if (levels[i] === 3) {
      stopVoice();
      sound((['do','mi','sol'] as const)[i], muted);
      return;
    }
    const next = levels.map((n,j) => j === i ? Math.min(n+1,3) : n);
    change(next);
    sound(next[i] === 3 ? 'joy' : 'bubbles', muted);
  }
  return <section className="garden">
    <h2>{full ? '꽃을 톡! 연주해 봐' : '화분을 톡! 물을 줘요'}</h2>
    <div className="pots">
      {levels.map((level,i) => <button key={i} onClick={() => grow(i)} aria-label={`${i+1}번 화분 ${level===3?'꽃 연주':'물 주기'}`}>
        {level === 3 && <span className="visitor"><Butterfly/></span>}
        {last?.index === i && (level === 3
          ? <span key={last.beat} className="flower-note" aria-hidden="true">♪</span>
          : <span key={last.beat} className="drops" aria-hidden="true"><i/><i/><i/></span>)}
        <Pot level={level} index={i}/>
      </button>)}
    </div>
    {full && <button className="replant" onClick={() => { setLast(null); change([0,0,0]); sound('tap', muted); }}>또 심기</button>}
  </section>;
}
