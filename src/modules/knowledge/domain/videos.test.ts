import { describe, expect, it } from 'vitest';
import { itemVideos, phaseVideos, youtubeWatchUrl, type VideoLink } from './videos';

const video = (youtubeId: string, status: 'unreviewed' | 'approved' = 'unreviewed') => ({
  youtubeId,
  title: `عنوان ${youtubeId}`,
  channel: 'قناة',
  status,
  reviewedBy: status === 'approved' ? 'م. مراجع' : null,
  reviewedOn: status === 'approved' ? '2026-12-01' : null,
});

const TEMPLATE = '11111111-1111-4111-8111-111111111111';
const OTHER = '22222222-2222-4222-8222-222222222222';

const links: VideoLink[] = [
  { phasePosition: 2, templateId: null, itemPosition: null, position: 2, video: video('BBBBBBBBBBB') },
  { phasePosition: 2, templateId: null, itemPosition: null, position: 1, video: video('AAAAAAAAAAA', 'approved') },
  { phasePosition: 3, templateId: null, itemPosition: null, position: 1, video: video('CCCCCCCCCCC') },
  { phasePosition: null, templateId: TEMPLATE, itemPosition: 4, position: 2, video: video('DDDDDDDDDDD') },
  { phasePosition: null, templateId: TEMPLATE, itemPosition: 4, position: 1, video: video('EEEEEEEEEEE') },
  { phasePosition: null, templateId: OTHER, itemPosition: 4, position: 1, video: video('FFFFFFFFFFF') },
  { phasePosition: null, templateId: TEMPLATE, itemPosition: 1, position: 1, video: video('not-an-id') },
];

describe('youtubeWatchUrl', () => {
  it('builds the YouTube address from an 11-character id only', () => {
    expect(youtubeWatchUrl('TVpb4DTIVh4')).toBe('https://www.youtube.com/watch?v=TVpb4DTIVh4');
    expect(youtubeWatchUrl('-2AZqFMaVhY')).toBe('https://www.youtube.com/watch?v=-2AZqFMaVhY');
    expect(youtubeWatchUrl('https://evil.example/x')).toBeNull();
    expect(youtubeWatchUrl('short')).toBeNull();
    expect(youtubeWatchUrl('AAAAAAAAAAA&x')).toBeNull();
  });
});

describe('phaseVideos', () => {
  it('keeps the videos of the phase, in their order, each with its link and review state', () => {
    const result = phaseVideos(links, 2);
    expect(result.map((v) => v.youtubeId)).toEqual(['AAAAAAAAAAA', 'BBBBBBBBBBB']);
    expect(result[0]).toMatchObject({ url: 'https://www.youtube.com/watch?v=AAAAAAAAAAA', reviewed: true, reviewedBy: 'م. مراجع' });
    expect(result[1]).toMatchObject({ reviewed: false, reviewedBy: null });
    expect(phaseVideos(links, 9)).toEqual([]);
  });
});

describe('itemVideos', () => {
  it('keeps the videos of one item of one template, in their order', () => {
    expect(itemVideos(links, TEMPLATE, 4).map((v) => v.youtubeId)).toEqual(['EEEEEEEEEEE', 'DDDDDDDDDDD']);
    expect(itemVideos(links, OTHER, 4).map((v) => v.youtubeId)).toEqual(['FFFFFFFFFFF']);
  });

  it('gives nothing for a list without a template, an item without videos, or a video without a valid id', () => {
    expect(itemVideos(links, null, 4)).toEqual([]);
    expect(itemVideos(links, TEMPLATE, 2)).toEqual([]);
    expect(itemVideos(links, TEMPLATE, 1)).toEqual([]);
  });

  it('treats an approved video without its reviewer as unreviewed', () => {
    const odd: VideoLink[] = [{ phasePosition: 1, templateId: null, itemPosition: null, position: 1, video: { ...video('AAAAAAAAAAA'), status: 'approved' } }];
    expect(phaseVideos(odd, 1)[0].reviewed).toBe(false);
  });
});
