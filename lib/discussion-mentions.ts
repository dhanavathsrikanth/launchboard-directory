export type DiscussionPerson = { username: string; name: string };

export function mentionTokens(body: string) {
  return Array.from(body.matchAll(/(^|[\s([{])@([a-z0-9][a-z0-9-]{2,39})(?![\p{L}\p{N}_-])/giu), match => ({
    username: match[2].toLowerCase(), start: match.index! + match[1].length,
    end: match.index! + match[0].length,
  }));
}

export function discussionRecipients(actorId: string, recipients: (string | null | undefined)[]) {
  return [...new Set(recipients.filter((id): id is string => Boolean(id) && id !== actorId))];
}

export function mentionedHandles(body: string) {
  return [...new Set(mentionTokens(body).map(token => token.username))];
}

export function activeMention(body: string, caret: number) {
  const match = body.slice(0, caret).match(/(^|[\s([{])@([a-z0-9-]{0,40})$/i);
  if (!match) return null;
  return { query: match[2].toLowerCase(), start: caret - match[2].length - 1,
    end: caret + (body.slice(caret).match(/^[a-z0-9-]*/i)?.[0].length ?? 0) };
}

export function insertMention(body: string, range: { start: number; end: number }, username: string) {
  const prefix = body.slice(0, range.start) + '@' + username + ' ';
  const suffix = body.slice(range.end);
  return { body: prefix + (suffix.startsWith(' ') ? suffix.slice(1) : suffix), caret: prefix.length };
}
