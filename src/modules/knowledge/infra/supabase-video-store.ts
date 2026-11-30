import type { SupabaseClient } from '@supabase/supabase-js';
import type { VideoStore } from '../application/videos';
import type { VideoLink } from '../domain/videos';

// Supabase adapter for the learning videos (kb_videos, kb_video_links; 0046). Always used with the signed-in user's client.

interface LinkRow {
  phase_position: number | null;
  checklist_template_id: string | null;
  item_position: number | null;
  position: number;
  kb_videos: {
    youtube_id: string;
    title: string;
    channel: string;
    status: 'unreviewed' | 'approved';
    reviewed_by: string | null;
    reviewed_on: string | null;
  } | null;
}

const COLUMNS = 'phase_position, checklist_template_id, item_position, position, kb_videos(youtube_id, title, channel, status, reviewed_by, reviewed_on)';

const toLinks = (rows: LinkRow[]): VideoLink[] =>
  rows.flatMap((r) =>
    r.kb_videos
      ? [{
          phasePosition: r.phase_position,
          templateId: r.checklist_template_id,
          itemPosition: r.item_position,
          position: r.position,
          video: {
            youtubeId: r.kb_videos.youtube_id,
            title: r.kb_videos.title,
            channel: r.kb_videos.channel,
            status: r.kb_videos.status,
            reviewedBy: r.kb_videos.reviewed_by,
            reviewedOn: r.kb_videos.reviewed_on,
          },
        }]
      : [],
  );

export function supabaseVideoStore(client: SupabaseClient): VideoStore {
  return {
    async listForPhase(phasePosition) {
      const { data, error } = await client.from('kb_video_links').select(COLUMNS).eq('phase_position', phasePosition).returns<LinkRow[]>();
      if (error) throw new Error('kb_video_links read failed');
      return toLinks(data ?? []);
    },
    async listForItem(templateId, itemPosition) {
      const { data, error } = await client
        .from('kb_video_links')
        .select(COLUMNS)
        .eq('checklist_template_id', templateId)
        .eq('item_position', itemPosition)
        .returns<LinkRow[]>();
      if (error) throw new Error('kb_video_links read failed');
      return toLinks(data ?? []);
    },
  };
}
