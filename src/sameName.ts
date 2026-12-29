/** Ignores capital letters, and spaces around the name. */
export function sameName(a: string, b: string) {
  return a.trim().toLowerCase() === b.trim().toLowerCase()
}
