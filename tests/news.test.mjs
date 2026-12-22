import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classify, civicLinks, chapelHillNewsLinks } from '../api/_lib/news.js';
import { loadNews } from '../api/news.js';

test('sorts official headlines into sections', () => {
  assert.deepEqual(classify('Traffic Alert: Westbound lane of Jones Ferry Road is closed'), { topics: ['around'], urgent: true });
  assert.deepEqual(classify('Wallace Deck Temporarily Closed').topics, ['around']);
  assert.deepEqual(classify('Bolin Creek Trail closed past Estes Dr.'), { topics: ['trails'], urgent: true });
  assert.deepEqual(classify('CHCCS Issues 2-Hour Delay').topics, ['schools']);
  assert.deepEqual(classify('Southern Branch Library holiday hours').topics, ['libraries']);
  assert.deepEqual(classify('Town Council Update').topics, ['council']);
  assert.deepEqual(classify('Kwanzaa 2026'), { topics: [], urgent: false });
});

test('reads CivicPlus and Chapel Hill news pages', () => {
  const civic = `<a href="/CivicAlerts.aspx?AID=3370">Traffic Alert: E. Main St. lane closure</a>
    <a href="/CivicAlerts.aspx?AID=3370">Read on...</a><a href="/CivicAlerts.aspx?AID=3369"><span>Town Council Update</span></a>`;
  const links = civicLinks(civic, 'https://www.carrboronc.gov/');
  assert.deepEqual(links.map((l) => [l.id, l.title]), [[3370, 'Traffic Alert: E. Main St. lane closure'], [3369, 'Town Council Update']]);
  assert.equal(links[0].url, 'https://www.carrboronc.gov/CivicAlerts.aspx?AID=3370');

  const ch = `<a href="/News/Wallace-Deck-Temporarily-Closed">Wallace Deck Temporarily Closed</a>
    <a href="https://www.chapelhillnc.gov/News/Council-Meeting-Highlights-Dec-9-2026">Council Meeting Highlights from December 9, 2026 Meeting</a>
    <a href="/News">News</a>`;
  assert.deepEqual(chapelHillNewsLinks(ch, 'https://www.chapelhillnc.gov/News').map((l) => l.url), [
    'https://www.chapelhillnc.gov/News/Wallace-Deck-Temporarily-Closed',
    'https://www.chapelhillnc.gov/News/Council-Meeting-Highlights-Dec-9-2026',
  ]);
});

test('one source down does not break the rest', async () => {
  const items = await loadNews({
    sources: [
      { id: 'a', label: 'Town of Carrboro', town: 'carrboro', url: 'https://a/', kind: 'civic' },
      { id: 'b', label: 'Town of Chapel Hill', town: 'chapel-hill', url: 'https://b/News', kind: 'chapelhill' },
    ],
    getText: async (url) => { if (url.startsWith('https://b')) throw new Error('down'); return '<a href="/CivicAlerts.aspx?AID=1">Parking lot closed for repaving</a>'; },
  });
  assert.equal(items.length, 1);
  assert.deepEqual(items[0].topics, ['around']);
  assert.equal(items[0].urgent, true);
  assert.equal(items[0].source, 'Town of Carrboro');
});
