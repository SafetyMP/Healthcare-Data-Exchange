// The packet is atomic: preserve field order, or hold the entire proposal.
export function projectFields(proposed: string[], allowed: string[]): string[] {
  return proposed.every(field => allowed.includes(field)) ? proposed : [];
}
