import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const origin = process.env.QIFA_PREVIEW_URL || 'http://127.0.0.1:4175';
const today = process.env.QIFA_AS_OF || new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit',
}).format(new Date());
const key = value => {
  const [month, day, year] = value.split('/');
  return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
};
const browser = await chromium.launch({ headless: true });
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 1000 } });
    for (const lang of ['', '/en']) {
      await page.goto(`${origin}${lang}/upcoming/?verify=${Date.now()}`, { waitUntil: 'networkidle' });
      const cards = page.locator('main a.card-btn');
      const entries = await cards.allTextContents();
      assert.ok(entries.length > 0);
      for (const entry of entries) {
        const date = entry.match(/\d{1,2}\/\d{1,2}\/\d{4}/)?.[0];
        assert.ok(date && key(date) >= today, `Stale upcoming entry: ${entry}`);
      }
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      await page.screenshot({ path: `/tmp/qifa-upcoming-${lang ? 'en' : 'zh'}-${width}.png`, fullPage: true });
      await cards.first().click();
      assert.ok(await page.locator('main h1').isVisible());
      await page.goto(`${origin}${lang}/qifa-talk/upcoming/070.html`);
      assert.equal(await page.locator('main img').count(), 0, 'Text-only event must not show an old poster');
      await page.goto(`${origin}${lang}/`, { waitUntil: 'networkidle' });
      const featured = await page.locator('.event-card-body').allTextContents();
      assert.ok(featured.length > 0);
      for (const event of featured) {
        const date = event.match(/\d{1,2}\/\d{1,2}\/\d{4}/)?.[0];
        assert.ok(date && key(date) >= today, `Stale featured event: ${event}`);
      }
      const posters = await page.locator('.event-card-img').evaluateAll(images => images.every(image => image.complete && image.naturalWidth > 0));
      assert.ok(posters, 'Featured poster did not load');
      console.log(`PASS: ${width}px ${lang || '/zh'} upcoming=${entries.length}, current featured event, posters, and text-only fallback`);
    }
    await page.close();
  }
} finally {
  await browser.close();
}
