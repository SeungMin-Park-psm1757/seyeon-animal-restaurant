import { useEffect, useReducer, useRef, useState, type CSSProperties } from 'react';
import { registerSW } from 'virtual:pwa-register';
import { Village } from '../assets/Village';
import { Playground, Garden, Pot, readGarden, GARDEN_KEY } from '../components/Outings';
import { AnimalArt } from '../assets/characters';
import { FoodArt } from '../assets/foods';
import { PlayArt } from '../assets/play';
import { LeafMark, MusicMark, PlayMark, ProgressFlowers, SoundMark } from '../components/Decor';
import { PlayEvent } from '../components/PlayEvent';
import { StickerBook, StickerButton } from '../components/StickerBook';
import { MOTIONS, nextIdleMotion, type IdleMotion } from '../game/idleMotions';
import { PLAY_BY_ID, initialPlayState, playReducer, type PlayId } from '../game/playEvents';
import { ANIMALS, FOOD_NAMES, PHASE_MS, ROUNDS, makeLayouts, type AnimalId, type FoodId } from '../game/data';
import { initialState, reducer } from '../game/reducer';
import { useFeedingGesture } from '../game/useFeedingGesture';
import { readMuted, readMusicMuted, saveMuted, saveMusicMuted, sound, speak, stopVoice, unlockAudio } from '../audio/audioEngine';
import { giveSticker, readStickerBook, type StickerGift } from '../game/stickers';

type Flight = { food: FoodId; fromX: number; fromY: number; toX: number; toY: number };
export function App() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [play, playDispatch] = useReducer(playReducer, initialPlayState);
  const [idleMotion, setIdleMotion] = useState<IdleMotion | null>(null);
  const previousMotion = useRef<IdleMotion | null>(null);
  const [layouts, setLayouts] = useState(makeLayouts);
  const [muted, setMuted] = useState(readMuted);
  const [musicMuted, setMusicMuted] = useState(readMusicMuted);
  const [stickers, setStickers] = useState(readStickerBook);
  const [albumOpen, setAlbumOpen] = useState(false);
  const [lastGift, setLastGift] = useState<StickerGift | null>(null);
  const [flight, setFlight] = useState<Flight | null>(null);
  const [offlineReady, setOfflineReady] = useState(false);
  const [updatePending, setUpdatePending] = useState(false);
  const [reloadPending, setReloadPending] = useState(false);
  const updateWorker = useRef<((reload?: boolean) => Promise<void>) | undefined>(undefined);
  const zone = useRef<HTMLDivElement>(null);
  const music = useRef<HTMLAudioElement>(null);
  const heard = useRef(new Set<string>());
  const order = useRef({ round: -1, hinted: false });
  const feedbackStarted = useRef(0);
  const lastInteractionAt = useRef(Date.now());
  const [place, setPlace] = useState<'home' | 'meal' | 'games' | 'garden'>('home');
  const [friend, setFriend] = useState<AnimalId>('rabbit');
  const [levels, setLevels] = useState(readGarden);
  const animalId = place === 'games' ? friend : ROUNDS[state.roundIndex];
  const meal = place === 'meal';
  const atTable = meal && !albumOpen;
  const animal = ANIMALS[animalId];
  const hint = meal && (state.mistakesInRound >= 2 || state.idleHint);
  const playing = (meal && state.phase !== 'finished') || play.mode !== 'idle';
  const locked = !atTable || !['ready', 'dragging'].includes(state.phase) || play.mode !== 'idle';

  useEffect(() => {
    function silence() { if (document.hidden) stopVoice(); }
    document.addEventListener('visibilitychange', silence);
    return () => { document.removeEventListener('visibilitychange', silence); stopVoice(); };
  }, []);

  useEffect(() => {
    if (!atTable || play.mode !== 'idle' || muted) return;
    const round = state.roundIndex;
    if (state.phase === 'ready' && order.current.round !== round) {
      order.current = { round, hinted: false };
      void speak(`meal-${animalId}${round >= 3 ? '-again' : ''}`, muted);
    } else if (state.phase === 'ready' && hint && !order.current.hinted) {
      order.current.hinted = true;
      void speak(`hint-${animal.food}`, muted);
    } else if (state.phase === 'feeding') {
      if (round < 3) void speak(`yum-${animalId}`, muted);
      else stopVoice();
    } else if (state.phase === 'transitioning') stopVoice();
  }, [atTable, state.phase, state.roundIndex, hint, play.mode, muted, animalId, animal.food]);

  useEffect(() => {
    if (!albumOpen || muted) return;
    void speak(stickers.ids.length ? 'album-open' : 'album-empty', muted);
    return stopVoice;
  }, [albumOpen, muted, stickers.ids.length]);

  useEffect(() => {
    if (muted || albumOpen) return;
    const id = play.id;
    if (!id) return;
    if (play.mode === 'reward') {
      if (id === 'gift' && lastGift) void speak(lastGift.isNew ? 'sticker-new' : 'sticker-again', muted);
      else if (id === 'peek') void speak('peek-found', muted);
      else stopVoice();
      return;
    }
    const cue = play.steps === 0 ? `play-${id}` : id === 'bedtime' ? 'bedtime-wake' : id === 'gift' ? 'gift-open' : null;
    if (!cue) return;
    if (!play.steps && !heard.current.has(cue)) {
      heard.current.add(cue);
      void speak(cue, muted);
      return;
    }
    stopVoice();
    if (document.hidden) return;
    const timer = setTimeout(() => void speak(cue, muted), 1500);
    function onHide() { if (document.hidden) clearTimeout(timer); }
    document.addEventListener('visibilitychange', onHide);
    return () => { document.removeEventListener('visibilitychange', onHide); clearTimeout(timer); };
  }, [play.id, play.mode, play.steps, muted, albumOpen, lastGift]);

  useEffect(() => {
    // Tapping another bubble should not cut off the first instruction.
    if (play.id && !albumOpen) return stopVoice;
  }, [play.id, albumOpen]);

  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
    updateWorker.current = registerSW({
      onOfflineReady: () => setOfflineReady(true),
      onNeedRefresh: () => setUpdatePending(true),
      onNeedReload: () => setReloadPending(true),
      onRegisterError: () => {} // Online play still works if caching is unavailable.
    });
  }, []);
  useEffect(() => {
    if (reloadPending && (state.phase === 'welcome' || state.phase === 'finished')) {
      window.location.reload();
    } else if (updatePending && (state.phase === 'welcome' || state.phase === 'finished')) {
      void updateWorker.current?.(true).catch(() => {});
    }
  }, [state.phase, updatePending, reloadPending]);
  useEffect(() => {
    if (play.mode !== 'reward') return;
    const timer = setTimeout(() => playDispatch({ type: 'close' }), 1200);
    return () => clearTimeout(timer);
  }, [play.mode, play.id]);
  useEffect(() => {
    if (!atTable || state.phase !== 'ready' || play.mode !== 'idle') return;
    let active = true;
    let motionTimer: ReturnType<typeof setTimeout>;
    let restTimer: ReturnType<typeof setTimeout>;
    function schedule() {
      motionTimer = setTimeout(() => {
        if (!active) return;
        const next = nextIdleMotion(animalId, previousMotion.current, Math.random());
        previousMotion.current = next;
        setIdleMotion(next);
        restTimer = setTimeout(() => {
          if (!active) return;
          setIdleMotion(null);
          schedule();
        }, 1000);
      }, 5200 + Math.random() * 5500);
    }
    schedule();
    return () => { active = false; clearTimeout(motionTimer); clearTimeout(restTimer); };
  }, [animalId, state.phase, play.mode, atTable]);
  useEffect(() => {
    // Invite after 20 seconds without real input, not 20 seconds after entering ready.
    // A child may be touching a wrong food repeatedly; that is still active play.
    if (!atTable || state.phase !== 'ready' || play.mode !== 'idle') return;
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      const remaining = Math.max(1, 20000 - (Date.now() - lastInteractionAt.current));
      timer = setTimeout(() => {
        if (document.hidden) return; // Foreground handler restarts the clock.
        if (Date.now() - lastInteractionAt.current < 20000) { schedule(); return; }
        setIdleMotion(null);
        dispatch({ type: 'activity' });
        playDispatch({ type: 'open', animal: animalId, roll: Math.random() });
      }, remaining);
    };
    const onVisibility = () => {
      clearTimeout(timer);
      if (!document.hidden) { lastInteractionAt.current = Date.now(); schedule(); }
    };
    document.addEventListener('visibilitychange', onVisibility);
    if (!document.hidden) schedule();
    return () => { clearTimeout(timer); document.removeEventListener('visibilitychange', onVisibility); };
  }, [animalId, state.phase, play.mode, atTable]);
  useEffect(() => {
    if (state.phase === 'ready' && (!atTable || play.mode !== 'idle')) return;
    if (state.phase === 'ready') {
      const timer = setTimeout(() => { if (!document.hidden) dispatch({ type: 'idle' }); }, 8000);
      return () => clearTimeout(timer);
    }
    const duration = PHASE_MS[state.phase as keyof typeof PHASE_MS];
    if (!duration) return;
    const action = state.phase === 'feeding' ? 'chewed' : state.phase === 'celebrating' ? 'next' : 'arrived';
    const timer = setTimeout(() => dispatch({ type: action }), duration);
    return () => clearTimeout(timer);
  }, [state.phase, state.roundIndex, state.mistakesInRound, play.mode, atTable]);
  useEffect(() => {
    if (state.phase === 'feeding') { feedbackStarted.current = performance.now(); sound('success', muted); }
    if (state.phase === 'celebrating') sound('joy', muted);
    if (state.phase === 'finished') {
      sound('finish', muted);
      if (!albumOpen) void speak('meal-finish', muted);
    }
    if (meal && state.phase === 'ready' && state.mistakesInRound === 0) sound('enter', muted);
  }, [state.phase, state.roundIndex]);

  function choose(food: FoodId, x: number, y: number) {
    if (locked) return false;
    sound('tap', muted);
    if (food === animal.food) {
      const mouth = zone.current?.querySelector('[data-mouth]')?.getBoundingClientRect();
      if (mouth) setFlight({ food, fromX: x, fromY: y, toX: mouth.left + mouth.width / 2, toY: mouth.top + mouth.height / 2 });
    } else if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      zone.current?.closest('main')?.querySelector(`[data-food="${food}"]`)?.animate([
        { transform: 'translateY(0)' }, { transform: 'translateY(-7px)' }, { transform: 'translateY(0)' }
      ], { duration: 300, easing: 'ease-out' });
    }
    dispatch({ type: 'choose', food });
    return food === animal.food;
  }
  const gesture = useFeedingGesture({ phase: atTable && play.mode === 'idle' ? state.phase : 'celebrating', zone, choose,
    dragging: () => dispatch({ type: 'drag' }), cancel: () => dispatch({ type: 'cancel' }), unlock: unlockAudio });

  function openPlay() {
    if (!atTable || state.phase !== 'ready' || play.mode !== 'idle') return;
    lastInteractionAt.current = Date.now();
    dispatch({ type: 'activity' });
    unlockAudio();
    setIdleMotion(null);
    playDispatch({ type: 'open', animal: animalId, roll: Math.random() });
    sound('tap', muted);
  }
  function tapPlay() {
    if (play.mode !== 'active' || !play.id) return;
    lastInteractionAt.current = Date.now();
    sound(play.id, muted);
    if (play.steps + 1 >= PLAY_BY_ID[play.id].taps) {
      sound('joy', muted);
      if (play.id === 'gift') {
        const gift = giveSticker();
        setLastGift(gift); setStickers(gift.book);
      }
    }
    playDispatch({ type: 'tap' });
  }
  function openAlbum() {
    if (!muted) unlockAudio(music.current);
    lastInteractionAt.current = Date.now();
    setIdleMotion(null);
    setAlbumOpen(true);
  }
  function visit(next: typeof place) {
    if (play.mode !== 'idle') return;
    stopVoice();
    lastInteractionAt.current = Date.now();
    setIdleMotion(null);
    if (state.phase === 'finished') restart(true);
    else dispatch({ type: 'activity' });
    if (next === 'home' && meal) setFriend(animalId);
    if (state.phase === 'welcome' && next !== 'home') {
      unlockAudio(music.current);
      if (!muted && !musicMuted) void music.current?.play().catch(() => {});
      dispatch({ type: 'start' });
    }
    const cue = next === 'home' ? 'village-return' : next === 'games' ? 'play-choose' : null;
    if (!muted && cue && !heard.current.has(cue)) {
      heard.current.add(cue);
      void speak(cue, muted);
    }
    if (next === 'garden') void speak(levels.every(n => n === 3) ? 'garden-music' : 'garden-water', muted);
    setPlace(next);
    sound('tap', muted);
  }
  function pick(id: PlayId) {
    if (place !== 'games') return;
    playDispatch({ type: 'pick', id, animal: friend });
    sound('tap', muted);
  }
  function saveGarden(next: number[]) {
    if (next.every(n => n === 0)) void speak('garden-replant', muted);
    else if (next.every(n => n === 3)) void speak('garden-music', muted);
    else if (!levels.includes(3) && next.includes(3)) void speak('garden-bloom', muted);
    else if (levels.every(n => n === 0)) void speak('garden-sprout', muted);
    setLevels(next);
    try { localStorage.setItem(GARDEN_KEY, JSON.stringify(next)); } catch { /* Keep the garden in memory. */ }
  }
  function restart(continuePlay = false) {
    stopVoice();
    order.current = { round: -1, hinted: false };
    lastInteractionAt.current = Date.now();
    setPlace('meal');
    setFlight(null); setLayouts(makeLayouts()); setIdleMotion(null);
    if (!continuePlay) { playDispatch({ type: 'reset' }); previousMotion.current = null; }
    dispatch({ type: 'restart' });
  }
  function toggleSound() {
    lastInteractionAt.current = Date.now();
    unlockAudio(music.current);
    const next = !muted;
    if (next) stopVoice();
    saveMuted(next); setMuted(next);
    if (next || musicMuted) music.current?.pause();
    else void music.current?.play().catch(() => {});
  }
  function toggleMusic() {
    lastInteractionAt.current = Date.now();
    unlockAudio(music.current);
    const next = !musicMuted;
    saveMusicMuted(next); setMusicMuted(next);
    if (next || muted) music.current?.pause();
    else void music.current?.play().catch(() => {});
  }
  function skipFeedback() {
    if (performance.now() - feedbackStarted.current < 350) return;
    if (state.phase === 'feeding') dispatch({ type: 'chewed' });
    if (state.phase === 'feeding' || state.phase === 'celebrating') dispatch({ type: 'next' });
  }
  const mood = state.phase === 'feeding' ? 'chewing' : state.phase === 'celebrating' ? 'delighted' : hint ? 'curious' : 'idle';
  const playMotion = play.mode !== 'idle' ? play.id : null;

  return <main className={`restaurant screen-${state.phase}`} data-place={place} data-phase={state.phase} data-round={state.roundIndex} onPointerDown={() => { lastInteractionAt.current = Date.now(); skipFeedback(); }} onKeyDown={() => { lastInteractionAt.current = Date.now(); }}>
    <Village/>
    <header className="topbar">
      <div className="brand">{place === 'home' ? <><LeafMark/><strong>세연이의 마을</strong></> :
        <button type="button" className="go-home" aria-label="마을로" disabled={play.mode !== 'idle' || !['ready','finished'].includes(state.phase)} onClick={() => visit('home')}>
          <svg viewBox="0 0 48 48" aria-hidden="true" stroke="#854f39" strokeWidth="3" strokeLinejoin="round"><path d="M8 22h32v20H8Z" fill="#ffdb7c"/><path d="M2 22 24 3l22 19H2" fill="#ff7862"/><path d="M18 42V30h12v12" fill="#fffada"/></svg>
          마을
        </button>}</div>
      <div className="sound-controls" role="group" aria-label="소리 설정">
        <StickerButton count={stickers.ids.length} onClick={openAlbum} />
        <button className="sound-button" aria-label={muted ? '목소리, 효과음과 배경음악 켜기' : '목소리, 효과음과 배경음악 끄기'} aria-pressed={muted} title="목소리, 효과음과 배경음악" onPointerDown={event => event.stopPropagation()} onClick={toggleSound}><SoundMark muted={muted} /></button>
        <button className="sound-button music-button" aria-label={musicMuted ? '배경음악 켜기' : '배경음악 끄기'} aria-pressed={musicMuted} title="배경음악만" onPointerDown={event => event.stopPropagation()} onClick={toggleMusic}><MusicMark muted={musicMuted} /></button>
      </div>
    </header>

    {place === 'home' && <section className="welcome">
      <div className="welcome-copy">
        <h1><span>냠냠</span><br/>동물마을</h1>
      </div>
      <div className="welcome-art">
        <AnimalArt id="monkey" mood="delighted"/><AnimalArt id="panda"/><AnimalArt id="rabbit"/>
      </div>
      <div className="welcome-action">
        <button className="primary-button" aria-label="놀이 시작" onClick={() => visit('meal')}>
          <PlayMark/>{state.progressFlowers ? '이어서 밥 주기' : '밥 주기'}
        </button>
        <div className="destinations">
          <button onClick={() => visit('games')}><PlayArt id="balloons"/>놀이터</button>
          <button onClick={() => visit('garden')}><Pot level={3} index={0}/>꽃밭</button>
        </div>
      </div>
      {offlineReady && <span className="sr-only" role="status">인터넷 없이도 놀 수 있어요</span>}
    </section>}
    {place === 'games' && play.mode === 'idle' && <Playground friend={friend} select={id => {
      setFriend(id); sound('enter', muted); void speak(`friend-${id}`, muted);
    }} launch={pick}/>}
    {place === 'garden' && <Garden levels={levels} change={saveGarden} muted={muted}/>}
    {playing && <section className={`play-screen ${play.mode !== 'idle' ? 'has-event' : ''}`}>
      <div className={`order-area ${state.idleHint ? 'idle-hint' : ''}`}>
        <div className="friend-caption"><span>{animal.species}</span><span>{animal.name}</span></div>
        <div className={`order-bubble ${state.mistakesInRound > 0 ? 'nudge' : ''}`} key={`${state.roundIndex}-${state.mistakesInRound}`} aria-label={`${animal.name}는 ${FOOD_NAMES[animal.food]}을 먹고 싶어요`}><FoodArt id={animal.food} /><span>{state.phase === 'celebrating' ? '고마워!' : FOOD_NAMES[animal.food] + ' 주세요'}</span></div>
        {meal && <button type="button" className={`play-launch ${state.roundIndex > 0 ? 'suggest' : ''}`} aria-label="동물과 놀기" onClick={openPlay} disabled={state.phase !== 'ready' || play.mode !== 'idle'}>
          <span className="play-launch-icon" aria-hidden="true"><PlayArt id="bubbles" /></span><strong>놀자!</strong>
        </button>}
      </div>
      <div className={`stage ${state.phase === 'transitioning' ? 'entering' : ''}`}>

        <div className={`animal-zone ${state.phase === 'dragging' ? 'drop-active' : ''}`} data-testid="drop-zone" ref={zone} aria-label={`${animal.name}에게 밥 주는 곳`}>
          <AnimalArt key={`${animalId}-${play.id}-${play.steps}-${idleMotion ?? ''}`} id={animalId} mood={play.mode === 'idle' ? mood : play.id === 'bedtime' && play.steps === 1 ? 'sleepy' : play.id === 'wash' && play.mode === 'reward' ? 'delighted' : 'idle'} motion={state.phase === 'ready' && play.mode === 'idle' && idleMotion && MOTIONS[animalId].includes(idleMotion) ? idleMotion : null} play={playMotion} playStep={play.steps} onFaceWash={tapPlay} />
          {state.phase === 'celebrating' && <div className="joy-sparkles" aria-hidden="true"><span>✦</span><span>✧</span><span>✦</span></div>}
        </div>
        {state.phase === 'ready' && <PlayEvent state={play} onTap={tapPlay} onClose={() => playDispatch({ type: 'close' })} onAlbum={openAlbum} returnToMenu={!meal} gift={lastGift} />}

      </div>
      {meal && <ProgressFlowers count={state.progressFlowers} />}
      {meal ? <div className="food-tray">
        <div className="tray-caption">{state.phase === 'celebrating' ? '맛있게 먹었어요' : play.mode === 'idle' ? '먹고 싶은 걸 골라 줘!' : '같이 놀자!'}</div>
        <div className="food-cards">
          {layouts[state.roundIndex].map(food => <button key={food} data-food={food} className={`food-card ${hint && food === animal.food ? 'hint' : ''} ${gesture.ghost?.food === food && !gesture.ghost.returning ? 'lifted' : ''}`} aria-label={`${FOOD_NAMES[food]} 주기`} disabled={locked} {...gesture.handlers(food)}>
            <FoodArt id={food} /><span>{FOOD_NAMES[food]}</span>
          </button>)}
        </div>
      </div> : <button className="back-games" onClick={() => playDispatch({ type: 'close' })}>다른 놀이 고르기</button>}
      {meal && <p className="sr-only" role="status">{state.phase === 'celebrating' ? `${animal.name}가 맛있게 먹었어요. 꽃 ${state.progressFlowers}송이!` : hint ? `${FOOD_NAMES[animal.food]}을 주세요` : `${animal.name}에게 밥을 주세요`}</p>}
    </section>}

    {state.phase === 'finished' && <section className="finished">
      <div className="finish-copy"><span className="eyebrow">꽃 여섯 송이가 활짝!</span><h1>모두 배불러요!</h1><p>세연아, 고마워!</p></div>
      <div className="confetti" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <i key={i} style={{ '--i': i } as CSSProperties} />)}</div>
      <div className="friends-together">{(['rabbit', 'monkey', 'panda'] as const).map(id => <div key={id}><AnimalArt id={id} mood="delighted" /><span>{ANIMALS[id].name}</span></div>)}</div>
      <ProgressFlowers count={6} />
      <div className="finish-action"><div className="finish-buttons">
        <button className="primary-button continue-play" aria-label="계속 놀기" onClick={() => restart(true)}><PlayMark />계속 놀기</button>
        <button className="primary-button" aria-label="다시 놀기" onClick={() => restart()}><PlayMark restart />다시 놀기</button>
      </div><p>또 놀아요!</p></div>
    </section>}

    {gesture.ghost && <div className={`drag-ghost ${gesture.ghost.returning ? 'returning' : ''}`} style={{ left: gesture.ghost.x, top: gesture.ghost.y - 42 }} aria-hidden="true"><FoodArt id={gesture.ghost.food} /></div>}
    {flight && state.phase === 'feeding' && <div className="flying-food" key={`${state.roundIndex}-${flight.food}`} style={{ '--from-x': `${flight.fromX}px`, '--from-y': `${flight.fromY}px`, '--to-x': `${flight.toX}px`, '--to-y': `${flight.toY}px` } as CSSProperties} aria-hidden="true"><FoodArt id={flight.food} /></div>}
    <audio ref={music} src={`${import.meta.env.BASE_URL}audio/kickoff-bounce.mp3`} loop preload="none" aria-hidden="true" />
    {albumOpen && <StickerBook ids={stickers.ids} onClose={() => setAlbumOpen(false)} />}
    <div className="rotate-overlay" role="status"><div className="rotate-phone" aria-hidden="true" /><strong>세로로 세워 주세요</strong><span>친구들이 기다리고 있어요</span></div>
  </main>;
}
