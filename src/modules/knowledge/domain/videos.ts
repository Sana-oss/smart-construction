// Learning videos (knowledge module; owner's decisions of 30 Nov 2026; migration 0046). Pure: which videos a phase or a check item
// shows, in which order, and the YouTube address of each. A video is shown even before an engineer approves it, labelled as not
// reviewed; it is reviewed only when it names who reviewed it and when (CLAUDE.md: engineering content).

export interface VideoRecord {
  youtubeId: string;
  title: string;
  channel: string;
  status: 'unreviewed' | 'approved';
  reviewedBy: string | null;
  reviewedOn: string | null;
}

/** Where a video is shown: a phase (its template position) or one item of a checklist template (weak references). */
export interface VideoLink {
  phasePosition: number | null;
  templateId: string | null;
  itemPosition: number | null;
  position: number;
  video: VideoRecord;
}

export interface LearningVideo {
  youtubeId: string;
  title: string;
  channel: string;
  url: string;
  reviewed: boolean;
  reviewedBy: string | null;
  reviewedOn: string | null;
}

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;

/** The address the page links to. Built here from the id alone, so a stored value can never send the owner to another site. */
export function youtubeWatchUrl(youtubeId: string): string | null {
  return YOUTUBE_ID.test(youtubeId) ? `https://www.youtube.com/watch?v=${youtubeId}` : null;
}

function toVideos(links: VideoLink[]): LearningVideo[] {
  return [...links]
    .sort((a, b) => a.position - b.position)
    .flatMap(({ video }) => {
      const url = youtubeWatchUrl(video.youtubeId);
      if (!url) return [];
      const reviewed = video.status === 'approved' && video.reviewedBy !== null && video.reviewedOn !== null;
      return [{
        youtubeId: video.youtubeId,
        title: video.title,
        channel: video.channel,
        url,
        reviewed,
        reviewedBy: reviewed ? video.reviewedBy : null,
        reviewedOn: reviewed ? video.reviewedOn : null,
      }];
    });
}

export function phaseVideos(links: VideoLink[], phasePosition: number): LearningVideo[] {
  return toVideos(links.filter((l) => l.phasePosition === phasePosition));
}

/** A project's item is a copy of the template item at the same position (0025, 0045), so it shows that item's videos. */
export function itemVideos(links: VideoLink[], templateId: string | null, itemPosition: number): LearningVideo[] {
  if (!templateId) return [];
  return toVideos(links.filter((l) => l.templateId === templateId && l.itemPosition === itemPosition));
}
