export const WEBHOOK_EVENTS = [
  {
    key: 'review.created',
    label: 'New reviews',
    description: 'When someone leaves or updates a rating and review on your product.',
  },
  {
    key: 'comment.created',
    label: 'Discussion replies',
    description: 'When someone posts a comment, reply, or mention on your product.',
  },
  {
    key: 'ai.spike',
    label: 'AI visibility spike',
    description: 'When live AI retrievals & MCP/API reads cross 5+ in a UTC day.',
  },
  {
    key: 'launch.rank_finalized',
    label: 'Weekly rank finalized',
    description: 'When your launch week closes and your badge & Launch Kit are ready.',
  },
  {
    key: 'deliverable.live',
    label: 'Live backlinks',
    description: 'When a directory deliverable is verified live or imported live.',
  },
  {
    key: 'digest.weekly',
    label: 'Weekly ROI digest',
    description: 'Monday morning UTC summary of human clicks, AI discovery, and links.',
  },
] as const;

export type WebhookEventKey = (typeof WEBHOOK_EVENTS)[number]['key'];
export type WebhookDeliverableEvent = WebhookEventKey | 'webhook.test';
export type WebhookKind = 'json' | 'slack' | 'discord';
