import { describe, expect, it } from 'vitest';
import type { VideoLink } from '../domain/videos';
import { getItemVideos, getPhaseVideos, type VideoStore } from './videos';

const TEMPLATE = '11111111-1111-4111-8111-111111111111';
const link = (over: Partial<VideoLink>): VideoLink => ({
  phasePosition: null,
  templateId: null,
  itemPosition: null,
  position: 1,
  video: { youtubeId: 'TVpb4DTIVh4', title: 'عنوان', channel: 'قناة', status: 'unreviewed', reviewedBy: null, reviewedOn: null },
  ...over,
});

const store: VideoStore = {
  listForPhase: async (p) => [link({ phasePosition: p })],
  listForItem: async (t, i) => [link({ templateId: t, itemPosition: i })],
};
const broken: VideoStore = {
  listForPhase: async () => Promise.reject(new Error('down')),
  listForItem: async () => Promise.reject(new Error('down')),
};

describe('learning video use cases', () => {
  it('reads the videos of a phase and of an item', async () => {
    expect(await getPhaseVideos(store, 1)).toHaveLength(1);
    expect(await getItemVideos(store, TEMPLATE, 4)).toHaveLength(1);
  });

  it('shows nothing for a list without a template, without asking the store', async () => {
    expect(await getItemVideos(broken, null, 4)).toEqual([]);
  });

  it('shows nothing when the read fails', async () => {
    expect(await getPhaseVideos(broken, 1)).toEqual([]);
    expect(await getItemVideos(broken, TEMPLATE, 4)).toEqual([]);
  });
});
