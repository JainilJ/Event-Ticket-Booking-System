export function isPostgresUniqueViolation(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false;
  }

  const pgError = error as { code?: string; cause?: { code?: string } };
  return pgError.code === '23505' || pgError.cause?.code === '23505';
}
