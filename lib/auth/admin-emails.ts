export function adminEmails(): string[] {
  return [...new Set((process.env.ADMIN_EMAILS ?? '').split(',').map(value => value.trim().toLowerCase()).filter(Boolean))];
}
