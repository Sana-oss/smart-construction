import { describe, expect, it } from 'vitest';
import { parseBulletinPage, parsePriceListPage, robotsAllows } from './bulletin-page-source';

describe('robotsAllows', () => {
  const robots = ['User-agent: *', 'Disallow: /search/', 'Disallow: /*/cities$', 'Disallow: /login/', '', 'User-agent: BadBot', 'Disallow: /'].join(
    '\n',
  );

  it('allows a page no rule of «*» names, and refuses one that is', () => {
    expect(robotsAllows(robots, '/LY/Tripoli/123/page')).toBe(true);
    expect(robotsAllows(robots, '/search/anything')).toBe(false);
    expect(robotsAllows(robots, '/LY/cities')).toBe(false);
    expect(robotsAllows(robots, '/LY/cities/more')).toBe(true); // «$» ends the rule
  });

  it('a rule for another robot does not count; «Disallow: /» for every robot refuses all; a longer Allow wins', () => {
    expect(robotsAllows('User-agent: *\nDisallow: /', '/LY/page')).toBe(false);
    expect(robotsAllows('User-agent: *\nDisallow: /LY/\nAllow: /LY/Tripoli/', '/LY/Tripoli/1')).toBe(true);
    expect(robotsAllows('', '/anything')).toBe(true);
  });
});

describe('parseBulletinPage', () => {
  // The shape of hardware1000.com's page, with made-up text (test fixture, not market data).
  const html = `
    <div><p dir="auto">وصف الصفحة<br />للطلب</p></div>
    <article class="post"><img alt="x"><div class="g-pa-20">
      <h5 class="d-block"> 26/11/2026 </h5>
      <p class="g-color" dir="auto"> اسعار اليوم<br />
      حديد 12 مصراتة = 111<br />
      قزة &amp; شرشور 44 &#1583;&#1610;&#1606;&#1575;&#1585;</p></div></article>
    <article class="post"><div><p>منشور بلا تاريخ</p></div></article>
    <article class="post"><h5>03/12/2026</h5><p>حديد 14 مصراتة = 222</p></article>`;

  it('gives each dated post its ISO date and its lines, entities decoded; an undated post is left out', () => {
    const posts = parseBulletinPage(html);
    expect(posts.map((p) => p.date)).toEqual(['2026-11-26', '2026-12-03']);
    const lines = posts[0]!.text.split('\n').map((l) => l.trim()).filter(Boolean);
    expect(lines).toEqual(['اسعار اليوم', 'حديد 12 مصراتة = 111', 'قزة & شرشور 44 دينار']);
  });
});

describe('parsePriceListPage', () => {
  // The shape of a trader's «أسعار اليوم» page (alqmati.com): one table, a heading row per group, then name | unit | price.
  // Made-up rows (test fixture, not market data).
  const html = `
    <table class="table price-table"><thead><tr><th>اسم المنتج</th><th>الوحدة</th><th>السعر</th></tr></thead>
    <tbody>
      <tr class="cat-row"><th colspan="3">حديد</th></tr>
      <tr class=" "><td class="c-num">حديد 12 مصراتة</td><td>قنطار</td><td class="c-price">111 د.ل</td></tr>
      <tr class="alt is-unavailable"><td>حديد 25 مصراتة</td><td>—</td><td><span class="badge-na">غير متوفر</span></td></tr>
      <tr><td>اسمنت &amp; ابيض</td><td>كيس</td><td>62 د.ل</td></tr>
    </tbody></table>
    <table class="calc-table"><tr><td>المنتج</td><td>الكمية</td><td>0 د.ل</td></tr></table>`;

  it('reads the price table as one list dated the day it is read, a line per product with its unit; headings and other tables left out', () => {
    expect(parsePriceListPage(html, '2026-12-05')).toEqual([
      { date: '2026-12-05', text: ['حديد 12 مصراتة | قنطار | 111 د.ل', 'حديد 25 مصراتة | — | غير متوفر', 'اسمنت & ابيض | كيس | 62 د.ل'].join('\n') },
    ]);
  });

  it('a page with no price table gives no list', () => {
    expect(parsePriceListPage('<p>صيانة</p>', '2026-12-05')).toEqual([]);
  });
});
