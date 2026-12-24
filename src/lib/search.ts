/** Makes %, _ and * match literally in an ILIKE pattern. */
export function escapeLike(text: string): string {
  return text.replace(/\*/g, '').replace(/[\\%_]/g, '\\$&');
}

/**
 * A quoted "contains" pattern for PostgREST's .or() filter. Quoting keeps commas,
 * dots and brackets in the search text from being read as filter syntax.
 */
export function likePattern(text: string): string {
  return `"%${escapeLike(text).replace(/[\\"]/g, '\\$&')}%"`;
}
