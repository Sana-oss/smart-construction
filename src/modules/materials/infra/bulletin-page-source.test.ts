import { describe, expect, it } from 'vitest';
import { parseBulletinPage, robotsAllows } from './bulletin-page-source';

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
