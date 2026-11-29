const { chromium } = require('playwright');
const fs = require('fs'),
  assert = require('assert/strict');
(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  try {
    const p = await b.newPage({ viewport: { width: 375, height: 667 } });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    let mode = 'fail',
      attempts = 0;
    await p.route('**/api?server=tencent**', (route) => {
      attempts++;
      if (mode === 'fail' || (mode === 'retry' && attempts === 1))
        return route.fulfill({ status: 503, body: 'busy' });
      return route.fulfill({
        json:
          mode === 'empty'
            ? []
            : [
                { title: '=1+1', author: '<b>歌手</b>', songmid: 'abc' },
                { title: '另一首', author: 'constructor', songmid: 'abc' },
                { title: '未知', author: '第三人' },
              ],
      });
    });
    await p.route('https://u.y.qq.com/**', (r) =>
      r.fulfill({
        contentType: 'application/javascript',
        body: 'receiveYears({song0:{data:{track_info:{mid:"abc",time_public:"2010-01-01"}}}})',
      }),
    );
    const base = process.env.TEST_BASE_URL || 'http://127.0.0.1:8000';
    await p.goto(base + '/#id=12345');
    await p.locator('#err:visible').waitFor();
    assert.equal(attempts, 2);
    mode = 'empty';
    await p.locator('.inputbar button').click();
    await p.waitForFunction(() =>
      document.querySelector('#err').textContent.includes('歌单为空'),
    );
    assert(!(await p.locator('#secExport').isVisible()));
    mode = 'retry';
    attempts = 0;
    await p.locator('.inputbar button').click();
    await p.waitForFunction(() =>
      document.querySelector('#yearNote').textContent.includes('已识别 2/3'),
    );
    assert.equal(attempts, 2);
    assert.equal(await p.locator('#chartArtist span b').count(), 0);
    assert(
      await p
        .locator('#chartArtist')
        .getByText('<b>歌手</b>', { exact: true })
        .isVisible(),
    );
    for (const fn of ['exportCsv', 'exportJson', 'exportTxt', 'downloadMd']) {
      const ev = p.waitForEvent('download');
      await p.evaluate((fn) => window[fn](), fn);
      const file = await (await ev).path();
      const text = fs.readFileSync(file, 'utf8');
      if (fn === 'exportCsv') assert(text.includes("'=1+1"));
      if (fn === 'exportJson') assert.equal(JSON.parse(text)[1].year, 2010);
      if (fn === 'downloadMd') assert(text.includes('已识别 2/3'));
    }
    await p.locator('.mix-legend button').last().click();
    assert.equal(await p.locator('.mix-legend button:last-child').getAttribute('aria-pressed'), 'true');
    await p.locator('#poster .foot button').first().click();
    assert(await p.locator('dialog:modal').isVisible());
    assert.equal(await p.evaluate(() => getComputedStyle(document.body).position), 'fixed');
    await p.waitForFunction(() => !document.querySelector('.modal-actions button').disabled);
    const poster = p.waitForEvent('download');
    await p.locator('.modal-actions button').first().click();
    assert((await poster).suggestedFilename().endsWith('.png'));
    await p.keyboard.press('Escape');
    assert(!(await p.locator('#shareModal').isVisible()));
    assert(!(await p.evaluate(() => document.documentElement.classList.contains('share-open'))));
    const codes = await p.evaluate(() => Object.keys(TYPES).sort());
    await p.goto(base + '/llm/');
    assert.deepEqual((await p.locator('.types code').allTextContents()).sort(), codes);
    await p.goto(base + '/download/#id=12345');
    await p.locator('#list:visible').waitFor();
    assert((await p.locator('#list').innerText()).includes('另一首'));
    mode = 'fail';
    await p.fill('#input', '67890');
    await p.locator('.inputbar button').click();
    await p.locator('#err:visible').waitFor();
    assert(!(await p.locator('#actions').isVisible()));
    await p.goto(base + '/skill/');
    assert.equal(
      await p.evaluate(() => document.documentElement.scrollWidth),
      375,
    );
    assert.deepEqual(errors, []);
    const bulk = await p.goto(base).then(() =>
      p.evaluate(async () => {
        const songs = Array.from({ length: 300 }, (_, i) => ({
          title: '歌曲' + i,
          artist: '歌手',
          songmid: 'test' + (i % 100),
        }));
        let batches = 0;
        window.yearBatch = async (mids) => {
          batches++;
          return mids.map(() => 2009);
        };
        await enrichYears(
          songs,
          () => true,
          () => {},
        );
        await enrichYears(
          songs.map(({ year, ...song }) => song),
          () => true,
          () => {},
        );
        const a = analyze(songs);
        return [batches, a.yearKnown, a.decadeCount['2000s']];
      }),
    );
    assert.deepEqual(bulk, [10, 300, 300]);
    console.log(
      'PASS empty, error/retry, automatic hash, duplicate dates, missing ID, untrusted text, four exports, TXT page and errors, skill mobile layout',
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
