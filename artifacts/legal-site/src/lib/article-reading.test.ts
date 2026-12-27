import assert from 'node:assert/strict';
import test from 'node:test';
import { prepareArticleHtml, readingSearchKey } from './article-reading';

test('editorial publication, update and review dates retain their Gregorian day in both languages', async (t) => {
  const previous = process.env.TZ;
  t.after(() => {
    if (previous === undefined) delete process.env.TZ;
    else process.env.TZ = previous;
  });
  for (const zone of ['UTC', 'America/New_York', 'Asia/Riyadh', 'Pacific/Kiritimati']) {
    process.env.TZ = zone;
    // Construct the Intl formatters after setting this simulated server or browser zone.
    const { formatArticleDate } = await import(new URL(`./article-reading.ts?zone=${encodeURIComponent(zone)}`, import.meta.url).href);
    for (const value of ['2026-11-23', '2026-11-23T23:23:33.661Z', '2026-11-24T02:23:33+03:00', '2026-11-23T23:23:33']) {
      assert.equal(formatArticleDate(value, 'en'), '23 November 2026', zone);
      assert.equal(formatArticleDate(value, 'ar'), '٢٣ نوفمبر ٢٠٢٦', zone);
    }
    assert.equal(formatArticleDate('not recorded', 'en'), 'not recorded');
  }
});
test('reading cleanup removes only repeated title and empty paragraphs', () => {
  const analysis = '<p>Notice may be required, subject to exceptions.</p><h2>Exceptions</h2><p><a href="https://example.com/source">Source</a></p><table><tr><td>Rule</td></tr></table><p><img src="/evidence.png" /></p>';
  assert.equal(prepareArticleHtml('<p><br></p><h2><span>Article title</span></h2>' + analysis, 'Article title').replace(/ id="article-section-\d+"/g, ''), analysis);
  assert.equal(prepareArticleHtml('<h2>A different legal question</h2>' + analysis, 'Article title').replace(/ id="article-section-\d+"/g, ''), '<h2>A different legal question</h2>' + analysis);
  assert.equal(prepareArticleHtml('<p><strong><em>Title</em></strong></p><p>Credit</p>', 'Title'), '<p>Credit</p>');
  const linked = '<p><a href="#source">Title</a></p>';
  assert.equal(prepareArticleHtml(linked, 'Title'), linked);
  assert.equal(prepareArticleHtml(undefined, 'Title'), '');
});
test('Arabic search accepts vowels and alef variants without changing displayed copy', () => {
  assert.equal(readingSearchKey('الأَمَانَة'), readingSearchKey('الامانة'));
});

test('heading targets survive rerenders, preserve existing IDs and avoid collisions', () => {
  const html = '<h2 id="article-section-1">Existing</h2><h3>Notice</h3><p>Analysis.</p>';
  const once = prepareArticleHtml(html, 'Title');
  assert.match(once, /id="article-section-2"/);
  assert.equal(prepareArticleHtml(once, 'Title'), once);
});
