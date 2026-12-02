export type AgentChannel = 'markdown' | 'mcp' | 'rest_api' | 'html_ai_bot' | 'llms_txt';
export type AgentFamily =
  | 'openai'
  | 'anthropic'
  | 'perplexity'
  | 'google_ai'
  | 'mcp_client'
  | 'other_ai'
  | 'api_client';
export type AgentIntent = 'direct_read' | 'search_match' | 'leaderboard_hit' | 'crawler_index';
export type AgentIntentClass =
  | 'live_retriever'
  | 'crawler_index'
  | 'mcp_client'
  | 'api_client'
  | 'human_or_unknown';

export interface UserAgentClassification {
  isAiOrMachine: boolean;
  isInternal: boolean;
  family: AgentFamily;
  intentClass: AgentIntentClass;
  botName: string | null;
}

const LIVE_RETRIEVER_PATTERNS: [RegExp, AgentFamily, string][] = [
  [/OAI-SearchBot/i, 'openai', 'OAI-SearchBot'],
  [/ChatGPT-User/i, 'openai', 'ChatGPT-User'],
  [/Claude-User/i, 'anthropic', 'Claude-User'],
  [/Claude-SearchBot/i, 'anthropic', 'Claude-SearchBot'],
  [/Perplexity-User/i, 'perplexity', 'Perplexity-User'],
  [/Gemini-Deep-Research/i, 'google_ai', 'Gemini-Deep-Research'],
  [/MistralAI-User/i, 'other_ai', 'MistralAI-User'],
  [/DuckAssistBot/i, 'other_ai', 'DuckAssistBot'],
];

const CRAWLER_INDEX_PATTERNS: [RegExp, AgentFamily, string][] = [
  [/GPTBot/i, 'openai', 'GPTBot'],
  [/ClaudeBot|Claude-Web|anthropic-ai/i, 'anthropic', 'ClaudeBot'],
  [/PerplexityBot/i, 'perplexity', 'PerplexityBot'],
  [/Google-Extended/i, 'google_ai', 'Google-Extended'],
  [/Applebot-Extended/i, 'other_ai', 'Applebot-Extended'],
  [/meta-externalagent|Meta-ExternalFetcher/i, 'other_ai', 'Meta-ExternalAgent'],
  [/Amazonbot/i, 'other_ai', 'Amazonbot'],
  [/YouBot/i, 'other_ai', 'YouBot'],
  [/Bytespider/i, 'other_ai', 'Bytespider'],
  [/CCBot/i, 'other_ai', 'CCBot'],
];

export function classifyUserAgent(
  userAgent: string | null | undefined,
  acceptHeader?: string | null,
): UserAgentClassification {
  const ua = (userAgent ?? '').trim();
  if (/LaunchboardTools\//i.test(ua)) {
    return {
      isAiOrMachine: false,
      isInternal: true,
      family: 'api_client',
      intentClass: 'human_or_unknown',
      botName: 'LaunchboardTools',
    };
  }

  for (const [pattern, family, botName] of LIVE_RETRIEVER_PATTERNS) {
    if (pattern.test(ua)) {
      return {
        isAiOrMachine: true,
        isInternal: false,
        family,
        intentClass: 'live_retriever',
        botName,
      };
    }
  }

  for (const [pattern, family, botName] of CRAWLER_INDEX_PATTERNS) {
    if (pattern.test(ua)) {
      return {
        isAiOrMachine: true,
        isInternal: false,
        family,
        intentClass: 'crawler_index',
        botName,
      };
    }
  }

  const accept = (acceptHeader ?? '').toLowerCase();
  if (accept.includes('text/markdown') && !accept.includes('text/html')) {
    return {
      isAiOrMachine: true,
      isInternal: false,
      family: 'other_ai',
      intentClass: 'live_retriever',
      botName: 'markdown-accept',
    };
  }

  return {
    isAiOrMachine: false,
    isInternal: false,
    family: 'api_client',
    intentClass: 'human_or_unknown',
    botName: null,
  };
}

export function classifyMachineEndpoint(
  channel: AgentChannel,
  userAgent: string | null | undefined,
  acceptHeader?: string | null,
): { skip: boolean; family: AgentFamily; intentClass: AgentIntentClass } {
  const ua = classifyUserAgent(userAgent, acceptHeader);
  if (ua.isInternal) {
    return { skip: true, family: 'api_client', intentClass: 'human_or_unknown' };
  }
  if (ua.isAiOrMachine) {
    return { skip: false, family: ua.family, intentClass: ua.intentClass };
  }
  if (channel === 'mcp') {
    return { skip: false, family: 'mcp_client', intentClass: 'mcp_client' };
  }
  return { skip: false, family: 'api_client', intentClass: 'api_client' };
}

export function sanitizeAgentQuery(value: unknown): string {
  if (typeof value !== 'string') return '';
  const cleaned = value
    .replace(/https?:\/\/\S+/gi, ' ')
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, ' ')
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
    .slice(0, 80)
    .trim();
  return cleaned.length >= 2 ? cleaned : '';
}

const burstWindow = new Map<string, number>();

export function shouldRecordBurst(key: string, now = Date.now(), windowMs = 60_000): boolean {
  if (burstWindow.size >= 2000) {
    for (const [k, at] of burstWindow) {
      if (now - at > windowMs) burstWindow.delete(k);
    }
    if (burstWindow.size >= 2000) {
      const oldest = burstWindow.keys().next().value;
      if (oldest) burstWindow.delete(oldest);
    }
  }
  const previous = burstWindow.get(key);
  if (previous !== undefined && now - previous < windowMs) {
    return false;
  }
  burstWindow.set(key, now);
  return true;
}

export const AGENT_FAMILY_LABELS: Record<AgentFamily, string> = {
  openai: 'OpenAI (ChatGPT / OAI)',
  anthropic: 'Anthropic (Claude)',
  perplexity: 'Perplexity',
  google_ai: 'Google AI',
  mcp_client: 'MCP Clients',
  other_ai: 'Other AI Agents',
  api_client: 'REST / Markdown Clients',
};

export const AGENT_CHANNEL_LABELS: Record<AgentChannel, string> = {
  markdown: 'Markdown Twin (/api/md)',
  mcp: 'MCP Server (/api/mcp)',
  rest_api: 'REST Catalog (/api/v1)',
  html_ai_bot: 'HTML AI Crawler',
  llms_txt: 'llms.txt Discovery',
};
