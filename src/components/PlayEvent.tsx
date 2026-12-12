import { PLAY_BY_ID, type PlayState } from '../game/playEvents';
import { useEffect, useState, type CSSProperties } from 'react';
import { BubbleArt, PeekGarden, PlayArt, Quilt } from '../assets/play';
import { MusicMark } from './Decor';
import { StickerArt } from './StickerBook';
import type { StickerGift } from '../game/stickers';

function BalloonArt({ color }: { color: number }) {
  const colors = [['#ff7999', '#b63b62'], ['#68cfff', '#3684b3'], ['#96e672', '#418350']][color];
  return <svg className="balloon-art" viewBox="10 0 80 120" aria-hidden="true" fill="none" stroke={colors[1]} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M50 72c0 18 7 26 0 41m0-41-5 6 5 4 5-4Z" fill={colors[0]} /><path d="M50 70C30 55 17 40 22 23 29 2 71 2 78 23c5 17-8 32-28 47Z" fill={colors[0]} /><path d="M32 22c3-8 9-10 15-10" stroke="#fffdf7" strokeWidth="6" /><path d="M37 33v4m25-4v4m-18 7q6 7 12 0" stroke="#653842" strokeWidth="4"/></svg>;
}

function OpenGiftArt() {
  return <svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="#bd8491" strokeWidth="2.5" strokeLinejoin="round"><path d="M9 32h46v25H9z" fill="#efb8c5"/><path d="M8 27h48v10H8z" fill="#f4ccd4"/><path d="M32 27v30M31 26c-17-1-19-15-10-15 7 0 10 15 10 15Zm2 0c17-1 19-15 10-15-7 0-10 15-10 15Z" fill="#f5d987"/><path d="m11 15 3-5m36 6 4-5M30 7l2-5" stroke="#d3ad65" strokeLinecap="round"/></svg>;
}

export function PlayEvent({ state, onTap, onClose, onAlbum, gift, returnToMenu }: {
  state: PlayState;
  onTap: () => void;
  onClose: () => void;
  onAlbum: () => void;
  returnToMenu: boolean;
  gift: StickerGift | null;
}) {
  const [popped, setPopped] = useState<number[]>([]);
  const [burst, setBurst] = useState({ x: 50, y: 65 });
  useEffect(() => { if (state.mode === 'idle') setPopped([]); }, [state.mode]);
  if (state.mode === 'idle' || !state.id) return null;
  const game = PLAY_BY_ID[state.id];
  function reactAt(button: HTMLButtonElement, bubble?: number) {
    const area = button.closest('.mini-event')!.getBoundingClientRect();
    const bounds = button.getBoundingClientRect();
    setBurst({ x: (bounds.left + bounds.width / 2 - area.left) / area.width * 100, y: (bounds.top + bounds.height / 2 - area.top) / area.height * 100 });
    if (bubble !== undefined) setPopped(previous => [...previous, bubble]);
    onTap();
  }
  return <div className={`mini-event mini-event-${state.id} mini-mode-${state.mode}`} data-play-event={state.id} data-play-mode={state.mode} data-play-step={state.steps}>
    <div className="mini-caption" aria-live="polite">
      <PlayArt id={state.id} />
      <strong>{state.mode === 'reward' ? '우와! 최고야!' : state.id === 'bedtime' && state.steps ? '톡! 깨워 주세요' : game.prompt}</strong>
      {state.mode === 'active' && <span aria-label={`${state.steps}번 완료, 목표 ${game.taps}번`}>{Array.from({ length: game.taps }, (_, i) => <i key={i} className={i < state.steps ? 'done' : ''}>✿</i>)}</span>}
    </div>
    <button className="mini-close" type="button" aria-label={returnToMenu ? '놀이터로 돌아가기' : '놀이 그만하고 밥 주기'} onClick={onClose}>✕</button>
    {state.mode === 'active' && (
      state.id === 'bubbles'
        ? <div className="mini-bubbles">{Array.from({ length: game.taps }, (_, i) => !popped.includes(i) &&
          <button type="button" className={`mini-bubble bubble-${i}`} key={i} aria-label="비눗방울 터뜨리기" onClick={event => reactAt(event.currentTarget, i)}><BubbleArt /></button>)}</div>
        : state.id === 'balloons' ? <div className="mini-balloons">{[0, 1, 2].map(i => !popped.includes(i) && <button type="button" key={i} className={`mini-balloon balloon-slot-${i}`} aria-label={`풍선 ${i + 1} 띄우기`} onClick={event => reactAt(event.currentTarget, i)}><BalloonArt color={i} /></button>)}</div>
        : state.id === 'wash' ? null
        : state.id === 'peek' ? null
        : <button type="button" className={`mini-target target-${state.id}`} aria-label={game.button} onClick={event => reactAt(event.currentTarget)}>
          {state.id !== 'bedtime' && <PlayArt id={state.id} />}
          {state.id === 'bedtime' ? <>{state.steps === 0 && <svg className="blanket-art" viewBox="0 0 320 128" aria-hidden="true"><Quilt/></svg>}<strong>{state.steps === 0 ? '이불 덮기' : '기지개 켜기'}</strong></> : <strong>{state.id === 'pet' ? '쓰담쓰담' : state.id === 'hop' ? '폴짝!' : state.id === 'clap' ? '짝짝!' : state.id === 'gift' ? (state.steps === 0 ? '톡!' : '열어 봐!') : '데굴!'}</strong>}
        </button>
    )}
    {state.id === 'peek' && <button type="button" className="mini-target target-peek" aria-label={game.button} disabled={state.mode !== 'active'} onClick={event => reactAt(event.currentTarget)}>
      <PeekGarden /><strong>{state.mode === 'reward' ? '까꿍!' : '여기 숨어요'}</strong>
    </button>}
    {state.steps > 0 && <div key={state.steps} className={`play-burst burst-${state.id}`} aria-hidden="true" style={{ left: `${burst.x}%`, top: `${burst.y}%` }}>
      {Array.from({ length: 7 }, (_, i) => <i key={i} style={{ '--dx': `${Math.cos(i * Math.PI * 2 / 7) * 65}px`, '--dy': `${Math.sin(i * Math.PI * 2 / 7) * 52 - 16}px`, '--turn': `${i * 51}deg` } as CSSProperties}>{game.id === 'clap' ? <MusicMark muted={false} /> : <PlayArt id={game.id === 'bubbles' ? 'peek' : game.id} />}</i>)}
    </div>}
    {state.mode === 'reward' && <div className="mini-reward" role="status" aria-label={`${game.title} 완료`}>
      {state.id === 'gift' && gift ? <div className="gift-reward"><OpenGiftArt /><StickerArt id={gift.sticker} /><strong>{gift.isNew ? '새 스티커야!' : '또 만나 반가워!'}</strong><button type="button" onClick={onAlbum}>앨범 보기</button></div> : <><span aria-hidden="true"><PlayArt id="pet" /><PlayArt id="peek" /><PlayArt id="pet" /></span><strong>{state.id === 'peek' ? '까꿍!' : state.id === 'wash' ? '반짝반짝 깨끗해!' : state.id === 'bedtime' ? '잘 자고 일어났어요!' : state.id === 'balloons' ? '손 흔들며 안녕!' : '야호!'}</strong></>}
    </div>}
  </div>;
}
