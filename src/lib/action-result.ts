export interface ActionResult {
  error?: string;
  success?: true;
  id?: string;
}

/**
 * Database functions raise "CODE_WORD: explanation". The explanation is written
 * for staff to read; anything else is logged and hidden.
 */
export function dbError(error: { message: string }): string {
  const match = /^[A-Z_]+: (.+)$/.exec(error.message);
  if (match) return match[1].charAt(0).toUpperCase() + match[1].slice(1) + '.';
  console.error('Database error:', error.message);
  return 'Something went wrong. Please try again.';
}
