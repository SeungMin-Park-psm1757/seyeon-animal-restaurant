import { test, expect } from '@playwright/test';

for (const [width, height] of [[320,568],[360,800],[390,844],[412,915],[800,1280],[1280,900]]) {
  test(`village outings and meal resume at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({width, height});
    await page.goto('/');
    const tap = (name: string) => page.getByRole('button', { name, exact:true }).tap();
    await tap('놀이 시작');
    await tap('당근 주기');
    await expect(page.locator('main')).toHaveAttribute('data-round','1');
    await tap('마을로');
    await tap('놀이터');
    await expect(page.locator('.games button')).toHaveCount(8);
    await expect(page.getByRole('button',{name:'몽몽'})).toHaveAttribute('aria-pressed','true');
    await page.screenshot({path:`qa/v3/${width}-playground.png`});
    await tap('팡팡');
    await tap('데굴데굴');
    await expect(page.locator('.animal-panda')).toHaveClass(/play-roll/);
    await tap('데굴데굴');
    await tap('데굴데굴');
    await expect(page.locator('.games')).toBeVisible();
    await tap('토토');
    await tap('폴짝폴짝');
    await tap('놀이터로 돌아가기');
    await tap('마을로');
    await tap('꽃밭');
    for(let i=1; i<=3; i++) for(let n=0; n<3; n++) await tap(`${i}번 화분 물 주기`);
    await expect(page.locator('.visitor')).toHaveCount(3);
    await page.waitForTimeout(700);
    await page.screenshot({path:`qa/v3/${width}-garden.png`});
    await tap('마을로');
    await tap('놀이 시작');
    await expect(page.locator('.progress-flowers')).toHaveAttribute('data-count','1');
    await expect(page.locator('.animal-monkey')).toBeVisible();
    await tap('바나나 주기');
    await expect(page.locator('.progress-flowers')).toHaveAttribute('data-count','2');
  });
}

test('garden persists offline, can replant and recovers from invalid data', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    localStorage.setItem('seyeon-village-garden-v1','[500,3,-1]');
  });
  await page.reload();
  await page.getByText('꽃밭',{exact:true}).tap();
  await expect(page.locator('.shoot')).toHaveCount(0);
  for(let i=0;i<9;i++) await page.locator('.pots button').nth(i%3).tap();
  await context.setOffline(true);
  await page.reload();
  await page.getByText('꽃밭',{exact:true}).tap();
  await expect(page.locator('.visitor')).toHaveCount(3);
  const flower = page.getByRole('button', {name:'2번 화분 꽃 연주'});
  await flower.tap();
  await expect(page.locator('.flower-note')).toBeVisible();
  await flower.tap();
  await expect(page.locator('.flower-note')).toHaveCount(1);
  await page.getByText('또 심기').tap();
  await expect(page.locator('.shoot')).toHaveCount(0);
  expect(await page.evaluate(async () => (await document.fonts.load('20px Jua','꽃')).length)).toBeGreaterThan(0);
});

test('no idle takeover during garden and playground with storage denied', async ({page}) => {
  await page.clock.install();
  await page.addInitScript(() => Object.defineProperty(window,'localStorage',{get(){ throw new Error('blocked'); }}));
  await page.goto('/');
  await page.getByText('꽃밭',{exact:true}).tap();
  await page.locator('.pots button').first().tap();
  await page.clock.fastForward(25000);
  await expect(page.locator('.shoot')).toHaveCount(1);
  await page.getByRole('button',{name:'마을로'}).tap();
  await page.getByText('놀이터',{exact:true}).tap();
  await page.clock.fastForward(25000);
  await expect(page.locator('.games')).toBeVisible();
  await expect(page.locator('[data-play-event]')).toHaveCount(0);
});

test('leaving with a held food releases the pointer for the next meal', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button',{name:'놀이 시작'}).tap();
  // The right card shares its screen position with the garden shortcut.
  const bounds = (await page.locator('.food-card').last().boundingBox())!;
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{ x:bounds.x+30, y:bounds.y+30, id:1 }]});
  await page.getByRole('button',{name:'마을로'}).focus();
  await page.keyboard.press('Enter');
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await page.getByRole('button',{name:'놀이 시작'}).tap();
  await expect(page.locator('.progress-flowers')).toHaveAttribute('data-count','0');
  await page.locator('[data-food="carrot"]').tap();
  await expect(page.locator('.progress-flowers')).toHaveAttribute('data-count','1');
});
