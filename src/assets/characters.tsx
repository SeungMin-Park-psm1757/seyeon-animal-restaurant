import { useId } from 'react';
import { Quilt } from './play';
import { Blossom } from './Village';
import type { AnimalId } from '../game/data';
import type { IdleMotion } from '../game/idleMotions';
import type { PlayId } from '../game/playEvents';

export function AnimalArt({ id, mood = 'idle', motion, play, playStep = 0, onFaceWash }: {
  id: AnimalId;
  mood?: 'idle' | 'curious' | 'chewing' | 'delighted' | 'sleepy';
  motion?: IdleMotion | null;
  play?: PlayId | null;
  playStep?: number;
  onFaceWash?: () => void;
}) {
  const rabbit = id === 'rabbit';
  const monkey = id === 'monkey';
  const uid = useId();
  const panda = id === 'panda';
  const ink = monkey ? '#793f34' : '#704137';
  const coat = monkey ? '#b36a3d' : '#ffe1c9';
  const fur = `url(#${uid}fur)`;
  const paw = panda ? '#44394b' : fur;
  const trim = rabbit ? '#169d89' : monkey ? '#9762ce' : '#ef8f2e';
  const happy = mood === 'delighted' || play === 'pet';
  return <svg className={`animal-art animal-${id} mood-${mood}${motion ? ` motion-${motion}` : ''}${play ? ` play-${play}` : ''}`} data-animal={id} data-play-step={playStep} viewBox="0 0 512 512" aria-hidden="true" fill="none" stroke={ink} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
    <defs>
      <radialGradient id={uid+'fur'} cx=".42" cy=".32" r=".7"><stop stopColor={monkey ? '#ffc279' : '#fff'}/><stop offset=".74" stopColor={monkey ? '#ed9554' : '#fff9eb'}/><stop offset="1" stopColor={coat}/></radialGradient>
      <radialGradient id={uid+'blush'}><stop stopColor="#ff7679"/><stop offset="1" stopColor="#ff9191" stopOpacity="0"/></radialGradient>
      <linearGradient id={uid+'bib'} x2=".25" y2="1"><stop stopColor={rabbit?'#a0ffe1':monkey?'#e0c6ff':'#fff898'}/><stop offset="1" stopColor={trim}/></linearGradient>
    </defs>
    <ellipse className="animal-shadow" cx="256" cy="464" rx="139" ry="18" fill="#4c7436" opacity=".22" stroke="none" />
    <g className="animal-body">
      {monkey && <g className="tail"><path d="M338 412c122 24 144-96 86-94-30 1-27 33-15 35" strokeWidth="38"/><path d="M338 412c122 24 144-96 86-94-30 1-27 33-15 35" stroke="#e6955a" strokeWidth="26"/></g>}
      <ellipse className="belly" cx="256" cy="373" rx="111" ry="94" fill={paw} />
      <path className="apron" d="M181 317H331Q367 363 351 435Q258 481 161 435Q145 363 181 317" fill={`url(#${uid}bib)`} />
      <path d="M174 421Q256 461 338 421" stroke="white" strokeWidth="4" strokeDasharray="7 10"/>
      <path d="M219 376h74v25c-3 36-72 36-74 0Z" fill="#fff9df" strokeWidth="4"/>
      <path d="M256 417C210 391 249 382 256 396C263 382 302 391 256 417" fill="#ff716d" stroke="none"/>
      {[-1,1].map(side=><g key={side} transform={`translate(${256+side*85} 440) rotate(${side*16})`}>
        <ellipse rx="48" ry="32" fill={paw}/>
        <ellipse rx="20" ry="13" cy="6" stroke="none" fill="#ffaaa1"/>
        <path d="M-14-11v2m14-6v2m14 2v2" stroke="#ffaaa1" strokeWidth="8"/>
      </g>)}
      {[-1,1].map(side => <g key={side} className={side===-1?'hand hand-left':'hand hand-right'}>
        <g transform={`translate(${256+side*104} 356) rotate(${-side*32})`}>
          <ellipse rx="34" ry="50" fill={paw}/><path d="M-12 36v8m19-8v9" strokeWidth="4" opacity=".6"/>
        </g>
      </g>)}
      <g className="animal-head">
        {rabbit ? <>
          {[-1,1].map(i=><g key={i} className={i===-1?'ear ear-left':'ear ear-right'}><g transform={i===1?'translate(512) scale(-1 1)':''}>
            <path d="M147 179C88 76 119 3 159 20Q213 36 217 154" fill={fur}/>
            <path d="M160 154C129 102 125 42 150 51Q182 62 189 145" fill="#ff9da9" stroke="none"/>
            <path d="M139 87q-6-31 6-32" stroke="#ffcede" strokeWidth="8"/>
          </g></g>)}
          <path d="M105 219C104 149 166 107 256 111C346 107 408 149 407 219C458 317 351 347 256 347S54 317 105 219Z" fill={fur}/>
          <path d="M224 123Q228 100 248 96L246 111Q263 94 279 105L283 120" fill="#fffdf5"/>
          <g transform="translate(355 134) rotate(18)" stroke="none"><path d="M0 0Q21-51 41-41Q36-7 0 0M0 0Q36-24 56-4Q30 16 0 0" fill="#49b477"/><g transform="scale(2.05)"><Blossom color="#ff8298"/></g></g>
        </> : monkey ? <>
          {[108,404].map(x=><g key={x}><circle cx={x} cy="223" r="57" fill={fur}/><circle cx={x} cy="223" r="34" fill="#ffb09a" stroke="#ba6346" strokeWidth="5"/></g>)}
          <path d="M102 211C97 125 155 61 256 66C357 61 415 125 410 211C429 298 360 348 256 348S83 298 102 211" fill={fur}/>
          <path d="M137 226C104 130 201 105 256 157C311 105 408 130 375 226C440 312 321 337 256 337S72 312 137 226" fill="#ffdfac" stroke="#db8047" strokeWidth="4"/>
          <path d="M205 82C189 55 222 28 233 57C225 20 282 16 287 53Q309 45 320 77" fill={fur}/>
          <path d="M247 52q7-13 22-5" stroke="#ffdb8f" strokeWidth="8"/>
        </> : <>
          {[139,373].map(x=><g key={x}><circle cx={x} cy="127" r="57" fill="#403749"/><circle cx={x} cy="127" r="35" fill="#766171" stroke="none"/></g>)}
          <path d="M93 213C98 126 166 83 256 87C346 83 414 126 419 213C453 314 352 350 256 350S59 314 93 213" fill={fur}/>
          {[193,319].map(x=><ellipse key={x} cx={x} cy="227" rx="43" ry="55" transform={`rotate(${x<256?32:-32} ${x} 227)`} fill="#483b47" stroke="none"/>)}
          <path d="M256 92Q235 49 192 51Q207 93 256 92M256 92Q263 36 321 33Q317 83 256 92" fill="#84cd57" stroke="#558844" strokeWidth="5"/>
        </>}
        {[154,358].map(x => <g className={x===154?'cheek cheek-left':'cheek cheek-right'} key={x} transform={`translate(${x} 270)`}>
          <g><ellipse rx="42" ry="27" fill={`url(#${uid}blush)`} stroke="none"/><path d="M-10 0l3-5m9 5 3-5" stroke="#fff3cd" strokeWidth="4"/></g>
        </g>)}
        <g className="eyes">
          {[196,316].map(x => <g key={x} transform={`translate(${x} 231)`}>
            {happy || mood==='sleepy' || (play==='bedtime' && playStep===0) ? <path d={happy?'M-20 3Q0-25 20 3':'M-18 0Q0 17 18 0'} stroke={panda?'white':'#492b28'} strokeWidth="9"/> :
              <g stroke="none"><ellipse rx="19" ry="24" fill="#372329" stroke={panda?'#fff4db':'#613728'} strokeWidth={panda?4:2}/>
                <ellipse cy="13" rx="12" ry="7" fill="#9b5734"/><circle cx="-6" cy="-9" r="7.5" fill="#fff"/><circle cx="7" cy="7" r="3.8" fill="#fff"/></g>}
          </g>)}
        </g>
        <path className="nose" d="M245 251q11-8 22 0q-1 10-11 11q-10-1-11-11" fill={rabbit?'#ff8791':'#422b29'} strokeWidth="3"/>
        <g className="mouth"><path d={happy?'M231 275Q256 284 281 275C275 313 237 313 231 275Z':'M231 275Q244 293 256 276Q268 293 281 275'} fill={happy?'#ff8083':'none'} strokeWidth="6"/><ellipse className="chew-mouth" cx="256" cy="283" rx="15" ry="12" fill="#bc5963" strokeWidth="4" /></g>
        <circle data-mouth="true" cx="256" cy="281" r="1" stroke="none" />
        {play === 'wash' && playStep < 2 && <>
          {playStep < 1 && <path className="food-stain stain-left" d="M137 269q7-22 20-6q27 5 6 20q-27 11-26-14" fill="#d99855" stroke="#ba7c4c" strokeWidth="2" />}
          <path className="food-stain stain-right" d="M341 269q3-19 18-9q26 13 5 24q-28 5-23-15" fill="#db9a58" stroke="#ba7c4c" strokeWidth="2" />
          <path className="face-wash-hit-area" d="M100 220Q100 120 256 120T412 220V300Q256 395 100 300Z" fill="transparent" stroke="none" pointerEvents="all" onPointerDown={event => { event.stopPropagation(); onFaceWash?.(); }} />
        </>}
      </g>
      <g transform="translate(256 351)" strokeWidth="4">
        <path d="M0 0Q-73-46-49 16Q-43 32 0 6Q43 32 49 16Q73-46 0 0" fill={rabbit?'#ff7d80':monkey?'#ffc134':'#8cd963'}/>
        <circle r="12" fill="#fff1b0"/>
      </g>
    </g>
    {play === 'bedtime' && playStep === 1 && <g className={`animal-blanket blanket-${id}`}>
      <g transform="translate(96 337)"><Quilt/></g>
    </g>}
    {id === 'panda' && <g className="panda-hearts" fill="#e9a2b4" stroke="none"><path d="M115 168c-26-30-55 7 0 37 55-30 26-67 0-37Z" /><path d="M395 208c-23-27-48 6 0 32 48-26 23-59 0-32Z" /></g>}
  </svg>;
}
