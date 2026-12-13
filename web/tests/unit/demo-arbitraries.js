import fc from "fast-check";

// Include values that stringify like a valid input, plus arbitrary nested JSON.
export const invalidConsent = fc.oneof(
  fc.constantFrom(undefined, "true", "false", 1, 0),
  fc.array(fc.boolean(), { minLength: 1, maxLength: 3 }),
  fc.jsonValue({ maxDepth: 3 }).filter((value) => typeof value !== "boolean"),
);

export function invalidRequester(teams) {
  return fc.oneof(
    fc.array(fc.constantFrom(...teams), { minLength: 1, maxLength: 3 }),
    fc.tuple(fc.constantFrom(...teams), fc.string({ unit: "binary", minLength: 1, maxLength: 30 }))
      .map(([team, suffix]) => team + suffix),
  );
}

export function consentHistory(ids, purposes) {
  return fc.array(fc.record({
    id: fc.constantFrom(...ids),
    purpose: fc.constantFrom(...purposes),
    granted: fc.boolean(),
  }), { minLength: 1, maxLength: 48, size: "medium" });
}
