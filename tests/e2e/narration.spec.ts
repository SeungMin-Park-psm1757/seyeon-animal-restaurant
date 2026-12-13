import { test, expect, type Page } from '@playwright/test';
import { readdirSync } from 'node:fs';

function controls(page: Page) {
  const tap = (name: string) => page.getByRole('button', { name, exact: true }).tap();
  const audit = () => page.evaluate(() => (window as any).voiceAudit as {
    starts: string[]; stops: number; gain: number[];
  });
  const hear = async (cue: string) => {
    await expect.poll(async () => (await audit()).starts.at(-1), { intervals: [25, 50, 100] }).toBe(cue);
  };
  return { tap, audit, hear };
}

test.beforeEach(async ({ page }) => {
  // Observe actual Web Audio starts, not service-worker precache requests.
  await page.addInitScript(() => {
    const audit = { starts: [] as string[], stops: 0, gain: [] as number[] };
    Object.assign(window, { voiceAudit: audit });
    let cue = '';
    const nativeFetch = window.fetch.bind(window);
    window.fetch = (input, init) => {
      const match = String(input).match(/voice\/ko\/([a-z-]+)\.mp3/);
      if (match) cue = match[1];
      return nativeFetch(input, init);
    };
    window.AudioContext = class extends window.AudioContext {
      createBufferSource() {
        const node = super.createBufferSource();
        const start = node.start.bind(node);
        const stop = node.stop.bind(node);
        node.start = (...args) => { start(...args); audit.starts.push(cue); };
        node.stop = (...args) => { stop(...args); audit.stops++; };
        return node;
      }
      createGain() {
        const node = super.createGain();
        const target = node.gain.setTargetAtTime.bind(node.gain);
        node.gain.setTargetAtTime = (...args) => { audit.gain.push(args[0]); return target(...args); };
        return node;
      }
    };
  });
  await page.goto('/');
});

test('offline narration decodes all 40 clips, follows the six meals and only hints once per round', async ({ page, context }) => {
  const { tap, hear, audit } = controls(page);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) await new Promise<void>(resolve =>
      navigator.serviceWorker.addEventListener('controllerchange', () => resolve(), { once: true }));
  });
  await context.setOffline(true);
  await page.reload();
  const files = readdirSync('public/audio/voice/ko');
  expect(files).toHaveLength(40);
  await page.evaluate(async names => {
    const ctx = new AudioContext();
    for (const file of names) {
      const res = await fetch('./audio/voice/ko/' + file);
      const audio = await ctx.decodeAudioData(await res.arrayBuffer());
      if (!res.ok || audio.numberOfChannels !== 1 || audio.duration < .4) throw Error(file);
    }
    await ctx.close();
  }, files);
  expect((await audit()).starts).toEqual([]);
  await tap('놀이 시작');
  const rounds = [['rabbit','carrot'], ['monkey','banana'], ['panda','bamboo']];
  for (const [i,[id, food]] of [...rounds, ...rounds].entries()) {
    await hear('meal-' + id + (i < 3 ? '' : '-again'));
    if (i < 3) {
      const wrong = page.locator('[data-food="' + rounds[(i+1)%3][1] + '"]');
      await wrong.tap(); await wrong.tap(); await hear('hint-' + food); await wrong.tap();
    }
    // The hint deliberately pulses until the child touches it.
    const card = page.locator('[data-food="' + food + '"]');
    await expect(card).toBeEnabled();
    const box = (await card.boundingBox())!;
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    if (i < 3) await hear('yum-' + id);
  }
  await hear('meal-finish');
  expect((await audit()).starts.filter(x => x.startsWith('hint-'))).toEqual(['hint-carrot','hint-banana','hint-bamboo']);
  await tap('다시 놀기'); await hear('meal-rabbit');
});

test('music ducks and recovers, mute interrupts speech, playing a flower leaves only the notes', async ({ page }) => {
  const { tap, hear, audit } = controls(page);
  await tap('꽃밭'); await hear('garden-water');
  expect((await audit()).gain.at(-1)).toBe(.12);
  await expect.poll(async () => (await audit()).gain.at(-1)).toBe(.55);
  await tap('배경음악 끄기');
  await tap('1번 화분 물 주기'); await hear('garden-sprout');
  await tap('목소리, 효과음과 배경음악 끄기');
  expect((await audit()).gain.at(-1)).toBe(.55);
  expect((await audit()).stops).toBe(2);
  await tap('마을로'); await tap('꽃밭');
  await tap('목소리, 효과음과 배경음악 켜기');
  await tap('1번 화분 물 주기'); await tap('1번 화분 물 주기'); await hear('garden-bloom');
  for (const n of [2,3]) for (let i=0; i<3; i++) await tap(n+'번 화분 물 주기');
  await hear('garden-music');
  await tap('2번 화분 꽃 연주');
  expect((await audit()).gain.at(-1)).toBe(.55);
  await tap('또 심기'); await hear('garden-replant');
  await tap('마을로'); await hear('village-return');
  expect((await audit()).starts).toEqual(['garden-water','garden-sprout','garden-bloom','garden-music','garden-replant','village-return']);
});

test('friends and all ten activities use their own cues, cancelling stops the wake prompt', async ({ page }) => {
  const { tap, hear, audit } = controls(page);
  await tap('놀이터'); await hear('play-choose');
  for (const [friend, id, game, cue] of [['몽몽','monkey','짝짝짝','clap'],['팡팡','panda','데굴데굴','roll'],['토토','rabbit','폴짝폴짝','hop']]) {
    await tap(friend); await hear('friend-' + id);
    await tap(game); await hear('play-' + cue); await tap('놀이터로 돌아가기');
  }
  for (const [game, cue] of [['비눗방울','bubbles'],['쓰담쓰담','pet'],['세수','wash'],['풍선','balloons']]) {
    await tap(game); await hear('play-' + cue); await tap('놀이터로 돌아가기');
  }
  await tap('까꿍'); await hear('play-peek'); await tap('꽃 뒤의 친구 찾기'); await hear('peek-found');
  await tap('낮잠'); await hear('play-bedtime'); await tap('이불 덮고 깨우기');
  await hear('bedtime-wake'); await tap('이불 덮고 깨우기');
  await tap('낮잠'); await tap('이불 덮고 깨우기'); await tap('놀이터로 돌아가기');
  await tap('선물'); await hear('play-gift'); await tap('선물상자 열기'); await hear('gift-open');
  expect((await audit()).starts.filter(c => c === 'bedtime-wake')).toHaveLength(1);
});

test('gift reward hands speech to the album and distinguishes repeat stickers', async ({ page }) => {
  const { tap, hear, audit } = controls(page);
  await page.locator('.sticker-book-button').tap(); await hear('album-empty'); await tap('앨범 닫기');
  await tap('놀이터'); await tap('선물'); await tap('선물상자 열기'); await tap('선물상자 열기');
  await hear('sticker-new'); await tap('앨범 보기'); await hear('album-open');
  await expect(page.locator('[data-play-event]')).toHaveCount(0);
  expect((await audit()).gain.at(-1)).toBe(.12);
  await tap('앨범 닫기');
  await page.evaluate(() => localStorage.setItem('seyeon-animal-village-stickers-v1',
    JSON.stringify({ids:['rabbit','monkey','panda','flower','star','heart'], gifts:6})));
  await tap('선물'); await tap('선물상자 열기'); await tap('선물상자 열기');
  await hear('sticker-again');
  expect((await audit()).starts).not.toContain('gift-open');
});

test('hiding the app cancels pending speech and changing places does not repeat an order', async ({ page }) => {
  const { tap, hear, audit } = controls(page);
  await tap('놀이 시작'); await hear('meal-rabbit');
  await tap('마을로'); await tap('놀이터'); await tap('선물'); await hear('play-gift');
  await tap('선물상자 열기');
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
    Reflect.deleteProperty(document, 'hidden');
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForTimeout(1800);
  expect((await audit()).starts).not.toContain('gift-open');
  await tap('놀이터로 돌아가기'); await tap('마을로'); await tap('놀이 시작');
  await page.locator('[data-food="banana"]').tap();
  await page.locator('[data-food="banana"]').tap();
  await hear('hint-carrot');
  expect((await audit()).starts.filter(c => c === 'meal-rabbit')).toHaveLength(1);
});
