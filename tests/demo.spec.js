// Браузерные проверки демо: что видит человек после таких-то нажатий.
// Ответы нажимаются по тексту, а не по месту: порядок ответов случайный.
const { test, expect } = require('@playwright/test');

// Узнаваемый кусок текста каждого ответа (тексты — из spec.md).
const ANSWER = {
  '1А': 'Хорошо, определяйтесь',
  '1Б': 'Могу сделать скидку',
  '1В': 'Что-то конкретное смущает',
  '2А': 'у других клей',
  '2Б': 'выбор непростой',
  '2В': 'Это же премиум',
  '3А': 'рассрочку',
  '3Б': 'запишу ваш номер',
  '3В': 'не буду давить',
};

test.use({ reducedMotion: 'reduce' });

async function start(page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Начать разговор' }).click();
}

async function choose(page, key) {
  await page.getByRole('button', { name: ANSWER[key] }).click();
}

async function play(page, path) {
  await start(page);
  for (const key of path) await choose(page, key);
}

const review = (page) => page.getByRole('region', { name: 'Разбор' });

test('вводная объясняет роль, разговор начинается по кнопке', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Вы менеджер салона. Покупатель выбрал матрас, дошёл до оформления и говорит…')).toBeVisible();
  await expect(page.getByRole('button', { name: ANSWER['1А'] })).toHaveCount(0);
  await page.getByRole('button', { name: 'Начать разговор' }).click();
  await expect(page.getByRole('region', { name: 'Разговор' })).toContainText('Дороговато. Пойду подумаю');
  await expect(page.getByRole('button', { name: ANSWER['1А'] })).toBeVisible();
});

test('1А: покупатель уходит, разговор обрывается, 0 из 4', async ({ page }) => {
  await play(page, ['1А']);
  await expect(review(page)).toContainText('0 из 4');
  await expect(review(page)).toContainText('Клиент ушёл, сделка потеряна');
});

// Все 19 путей. Ожидания выписаны вручную по spec.md, порядок букв в разборе: П, У, С, К.
const STAY = 'Клиент остался и оформляет покупку';
const COMPARE = 'Клиент ушёл с пунктами для сравнения, вы позвоните';
const GONE = 'Клиент ушёл без пунктов для сравнения и без контакта';
const LOST = 'Клиент ушёл, сделка потеряна';
const PATHS = [
  // путь                  итог статус   оговорка  П У С К
  [['1Б', '2А', '3А'], 2, STAY,    true,  '✓✗✗✓'],
  [['1Б', '2А', '3Б'], 2, COMPARE, true,  '✓✗✗✓'],
  [['1Б', '2А', '3В'], 1, GONE,    false, '✓✗✗✗'],
  [['1Б', '2Б', '3А'], 3, STAY,    false, '✓✗✓✓'],
  [['1Б', '2Б', '3Б'], 3, COMPARE, false, '✓✗✓✓'],
  [['1Б', '2Б', '3В'], 2, GONE,    false, '✓✗✓✗'],
  [['1Б', '2В', '3А'], 1, STAY,    true,  '✗✗✗✓'],
  [['1Б', '2В', '3Б'], 1, COMPARE, true,  '✗✗✗✓'],
  [['1Б', '2В', '3В'], 0, GONE,    false, '✗✗✗✗'],
  [['1В', '2А', '3А'], 3, STAY,    false, '✓✓✗✓'],
  [['1В', '2А', '3Б'], 3, COMPARE, false, '✓✓✗✓'],
  [['1В', '2А', '3В'], 2, GONE,    false, '✓✓✗✗'],
  [['1В', '2Б', '3А'], 4, STAY,    false, '✓✓✓✓'],
  [['1В', '2Б', '3Б'], 4, COMPARE, false, '✓✓✓✓'],
  [['1В', '2Б', '3В'], 3, GONE,    false, '✓✓✓✗'],
  [['1В', '2В', '3А'], 2, STAY,    true,  '✗✓✗✓'],
  [['1В', '2В', '3Б'], 2, COMPARE, true,  '✗✓✗✓'],
  [['1В', '2В', '3В'], 1, GONE,    false, '✗✓✗✗'],
  [['1А'],             0, LOST,    false, '—✗——'],
];

for (const [path, total, status, caveat, marks] of PATHS) {
  test(`путь ${path.join('→')}: ${total} из 4, ${status}${caveat ? ', с оговоркой' : ''}`, async ({ page }) => {
    await play(page, path);
    const r = review(page);
    await expect(r).toContainText(`${total} из 4`);
    await expect(r).toContainText(status);
    if (caveat) await expect(r.getByText('стандарт ПУСК нарушен')).toBeVisible();
    else await expect(r.getByText('стандарт ПУСК нарушен')).toBeHidden();

    const rows = r.getByRole('listitem');
    await expect(rows).toHaveCount(4);
    const letters = ['П', 'У', 'С', 'К'];
    for (let i = 0; i < 4; i++) {
      const row = rows.nth(i);
      const text = (await row.innerText()).trim();
      expect(text.startsWith(marks[i]), `строка ${i + 1}: ${text}`).toBe(true);
      expect(text).toContain(`${letters[i]} — `);
      // Под каждой ✗ есть пример правильной фразы, под ✓ и «—» его нет.
      if (marks[i] === '✗') expect(text).toContain('Можно было так');
      else expect(text).not.toContain('Можно было так');
      if (marks[i] === '—') expect(text.toLowerCase()).toContain('до этого разговор не дошёл');
    }
  });
}

test('С ✗ и преимущество только в конце: разбор говорит, что к нему вернулись поздно', async ({ page }) => {
  const late = 'к нему вернулись только в конце';
  await play(page, ['1В', '2А', '3Б']);
  await expect(review(page).getByRole('listitem').nth(2)).toContainText(late);
  await page.getByRole('button', { name: 'Пройти ещё раз' }).click();
  await play(page, ['1В', '2В', '3В']);
  await expect(review(page)).not.toContainText(late);
});

const answerButtons = (page) => page.getByRole('group', { name: 'Ваш ответ' }).getByRole('button');
const answerOrder = (page) => answerButtons(page).allInnerTexts();

test('«Пройти ещё раз» возвращает к вводной без перезагрузки, ответы перемешиваются заново', async ({ page }) => {
  await start(page);
  await page.evaluate(() => { window.__noReload = true; });
  const orders = new Set();
  for (let run = 0; run < 8; run++) {
    if (run > 0) await page.getByRole('button', { name: 'Начать разговор' }).click();
    await expect(page.getByRole('button', { name: ANSWER['1А'] })).toBeVisible();
    orders.add((await answerOrder(page)).join('|'));
    await choose(page, '1А');
    await page.getByRole('button', { name: 'Пройти ещё раз' }).click();
    await expect(page.getByText('Вы менеджер салона.')).toBeVisible();
    await expect(review(page)).toBeHidden();
  }
  expect(await page.evaluate(() => window.__noReload)).toBe(true);
  expect(orders.size, 'порядок ответов хотя бы раз изменился').toBeGreaterThan(1);
});

test('ответы в одном прохождении не стоят на одном месте от хода к ходу', async ({ page }) => {
  // Правильный ответ (1В, 2Б, 3А/3Б) не должен всегда быть, например, вторым.
  const places = new Set();
  for (let run = 0; run < 6; run++) {
    await start(page);
    const o1 = await answerOrder(page);
    places.add(o1.findIndex((t) => t.includes(ANSWER['1В'])));
    await choose(page, '1В');
    await expect(page.getByRole('button', { name: ANSWER['2Б'] })).toBeVisible();
    const o2 = await answerOrder(page);
    places.add(o2.findIndex((t) => t.includes(ANSWER['2Б'])));
  }
  expect(places.size).toBeGreaterThan(1);
});

test('«Обсудить пилот» открывает блок пилота на лендинге в той же вкладке', async ({ page, context }) => {
  await context.route('https://sahonova-droid.github.io/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<p id="pilot">пилот</p>' }));
  await play(page, ['1В', '2Б', '3А']);
  await page.getByRole('link', { name: 'Обсудить пилот' }).click();
  await expect(page).toHaveURL('https://sahonova-droid.github.io/trudny-pokupatel/#pilot');
  expect(context.pages()).toHaveLength(1);
});

test('страница не делает запросов на другие адреса', async ({ page, baseURL }) => {
  const foreign = [];
  page.on('request', (req) => { if (!req.url().startsWith(baseURL)) foreign.push(req.url()); });
  await play(page, ['1В', '2А', '3Б']);
  await page.getByRole('button', { name: 'Пройти ещё раз' }).click();
  await play(page, ['1А']);
  expect(foreign).toEqual([]);
});

test.describe('на телефоне 360 px', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  const noHorizontalScroll = async (page) =>
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);

  test('нет горизонтальной прокрутки, кнопки ответов не ниже 44 px', async ({ page }) => {
    await page.goto('/');
    await noHorizontalScroll(page);
    await page.getByRole('button', { name: 'Начать разговор' }).click();
    for (const key of ['1В', '2Б', '3Б']) {
      const buttons = answerButtons(page);
      await expect(buttons).toHaveCount(3);
      for (const b of await buttons.all()) expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44);
      await noHorizontalScroll(page);
      await choose(page, key);
    }
    await expect(review(page)).toBeVisible();
    await noHorizontalScroll(page);
  });
});

test.describe('без JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('видна строка про JavaScript и ссылка на лендинг', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Для примера нужен включённый JavaScript')).toBeVisible();
    await expect(page.getByRole('link', { name: /страницу тренажёра/ }))
      .toHaveAttribute('href', 'https://sahonova-droid.github.io/trudny-pokupatel/');
    await expect(page.getByRole('button', { name: 'Начать разговор' })).toBeHidden();
  });

  test('подпись «Учебный сценарий» видна', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Учебный сценарий. Это пример, не готовое приложение и не настоящая оценка.')).toBeVisible();
  });
});

test.describe('анимация', () => {
  const bubbles = (page) => page.getByRole('region', { name: 'Разговор' }).locator('.bubble');

  test.describe('обычный режим', () => {
    test.use({ reducedMotion: 'no-preference' });

    test('реплики появляются по одной, ответы — после реплик', async ({ page }) => {
      await start(page);
      await expect(page.getByRole('button', { name: ANSWER['1В'] })).toBeVisible();
      await choose(page, '1В');
      // Сразу после выбора видно меньше трёх новых реплик (ответ, реакция, вопрос), кнопок нет.
      expect(await bubbles(page).count()).toBeLessThan(4);
      await expect(page.getByRole('button', { name: ANSWER['2Б'] })).toBeHidden();
      await expect(bubbles(page)).toHaveCount(4);
      await expect(page.getByRole('button', { name: ANSWER['2Б'] })).toBeVisible();
    });
  });

  test('при «уменьшении движения» реплики появляются сразу', async ({ page }) => {
    await start(page);
    await choose(page, '1В');
    expect(await bubbles(page).count()).toBe(4);
    await expect(page.getByRole('button', { name: ANSWER['2Б'] })).toBeVisible({ timeout: 100 });
  });
});
