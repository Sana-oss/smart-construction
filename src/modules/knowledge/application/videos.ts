// Use cases: the learning videos of a phase and of one check item (migration 0046). The store reads with the signed-in user's
// session (RLS: signed-in users read the videos); the domain orders them and builds each link.

import { itemVideos, phaseVideos, type LearningVideo, type VideoLink } from '../domain/videos';

export interface VideoStore {
  listForPhase(phasePosition: number): Promise<VideoLink[]>;
  listForItem(templateId: string, itemPosition: number): Promise<VideoLink[]>;
}

/** A failed read shows no video: the page still works without them. */
export async function getPhaseVideos(store: VideoStore, phasePosition: number): Promise<LearningVideo[]> {
  try {
    return phaseVideos(await store.listForPhase(phasePosition), phasePosition);
  } catch {
    return [];
  }
}

export async function getItemVideos(store: VideoStore, templateId: string | null, itemPosition: number): Promise<LearningVideo[]> {
  if (!templateId) return [];
  try {
    return itemVideos(await store.listForItem(templateId, itemPosition), templateId, itemPosition);
  } catch {
    return [];
  }
}
