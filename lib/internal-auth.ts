import { timingSafeEqual } from 'node:crypto';

export function configuredSecrets(envVars: string[]): string[] {
  return envVars.map((k) => process.env[k] ?? '').filter((v) => v.length > 0);
}

export function hasValidInternalBearer(request: Request, envVars: string[]): boolean {
  const supplied = Buffer.from(request.headers.get('authorization') ?? '');
  for (const secret of configuredSecrets(envVars)) {
    const expected = Buffer.from(`Bearer ${secret}`);
    if (supplied.length === expected.length && timingSafeEqual(supplied, expected)) {
      return true;
    }
  }
  return false;
}

export function authorizeInternalJob(request: Request, envVars: string[]): Response | null {
  if (!configuredSecrets(envVars).length) {
    return Response.json({ error: 'Internal job secret is not configured.' }, { status: 503 });
  }
  if (!hasValidInternalBearer(request, envVars)) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }
  return null;
}
