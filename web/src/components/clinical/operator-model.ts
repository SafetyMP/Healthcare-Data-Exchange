export const operatorFiles = ["a", "b", "c", "d"] as const;
export const decisions = {
  confirm: "Confirm denial",
  verify: "Request verification",
  escalate: "Flag a permitted read",
} as const;

export type OperatorRoute = {
  guide: boolean;
  packet: typeof operatorFiles[number];
  choice: keyof typeof decisions | null;
  stage: "rule" | "mirror" | "consent" | "gateway";
};

export function parseOperatorRoute(hash: string): OperatorRoute | null {
  const [section, packet, choice, stage] = hash.split("/");
  if (section !== "#operator" && section !== "#operator-guide") return null;
  return {
    guide: section === "#operator-guide",
    packet: operatorFiles.find(file => file === packet) ?? "a",
    choice: choice === "confirm" || choice === "verify" || choice === "escalate" ? choice : null,
    stage: stage === "mirror" || stage === "consent" || stage === "gateway" ? stage : "rule",
  };
}

export function operatorHref(route: OperatorRoute) {
  const parts = [route.guide ? "#operator-guide" : "#operator", route.packet, route.choice ?? "open"];
  if (route.guide) parts.push(route.stage);
  return parts.join("/");
}

type Scope = { gateway: string; team: string; patient: string; purpose: string };
// Times are UTC minutes within the same fictional shift day.
export type Shift = Scope & { withdrawn: number; cutoff: number };
export type Observation = Scope & {
  at: number;
  status: number;
  reason: string;
  fields: number;
};

const request = {
  gateway: "European record gateway",
  team: "EU visiting research team",
  patient: "patient-eu-001",
  purpose: "research",
};
export const shift: Shift = { ...request, withdrawn: 540, cutoff: 550 };
const denial = { ...request, at: 548, status: 403, reason: "consent_required", fields: 0 };
export const observations: Record<OperatorRoute["packet"], readonly Observation[]> = {
  a: [],
  b: [denial],
  c: [
    { ...denial, at: 539 },
    { ...denial, at: 543, team: "Registry team" },
    { ...denial, at: 547, reason: "jurisdiction_mismatch" },
  ],
  d: [
    { ...denial, at: 544, status: 200, reason: "allowed", fields: 3 },
    denial,
  ],
};

export function clock(minutes: number) {
  return [Math.floor(minutes / 60), minutes % 60].map(n => String(n).padStart(2, "0")).join(":");
}

function classify(scope: Shift, row: Observation) {
  const excluded = (finding: string) => ({ kind: "excluded" as const, finding });
  if (![scope.withdrawn, row.at, scope.cutoff].every(t => Number.isInteger(t) && t >= 0 && t < 1440)) {
    return excluded("Invalid time");
  }
  if (row.at <= scope.withdrawn) return excluded("No later than the withdrawal");
  if (row.at > scope.cutoff) return excluded("After the handoff cutoff");
  for (const field of ["gateway", "team", "patient", "purpose"] as const) {
    if (!scope[field]?.trim() || scope[field] !== row[field]) return excluded(`Different or missing ${field}`);
  }
  if (row.fields > 0 || row.status === 200) return { kind: "access" as const, finding: "Access indicated" };
  if (row.status !== 403 || row.reason !== "consent_required" || row.fields !== 0) {
    return excluded("No consent-specific denial with zero fields");
  }
  return { kind: "denial" as const, finding: "Consent denial" };
}

export function assessObservations(scope: Shift, rows: readonly Observation[]) {
  const checks = rows.map(row => ({ ...row, ...classify(scope, row) }));
  const denied = checks.find(check => check.kind === "denial");
  const access = checks.find(check => check.kind === "access");
  const action: keyof typeof decisions = access ? "escalate" : denied ? "confirm" : "verify";
  return { checks, action, denied, access };
}

export function operatorResult(packet: OperatorRoute["packet"], choice: NonNullable<OperatorRoute["choice"]>) {
  const result = assessObservations(shift, observations[packet]);
  if (result.access) return {
    ...result,
    report: (choice === "escalate" ? "You flagged the permitted read. " : "Flag the permitted read before giving assurance. ") +
      `The ${clock(result.access.at)} response indicates access. ` +
      (result.denied ? `The ${clock(result.denied.at)} denial does not undo that response.` : "Investigate the response."),
    owner: "The privacy officer and gateway operator should reconcile both records and follow up on the earlier response.",
    unknown: "These checks cannot tell us why the results changed or how the team handled the fields.",
  };
  if (!result.denied) return {
    ...result,
    report: (choice === "confirm" ? "That assurance goes beyond the file. " :
      choice === "escalate" ? "The file shows no matching permitted read. " : "") +
      "Leave gateway enforcement unconfirmed until a matching receiver check is available.",
    owner: "The exchange operator owns the open check. Obtain a post-withdrawal result for the same team, record and purpose at the European gateway, then update the privacy officer.",
    unknown: result.checks.length
      ? "None of these responses establishes a matching consent denial. A 403 can have another cause."
      : "This file contains no return from the gateway after the withdrawal. Its silence tells us neither that the request succeeded nor that it was denied.",
  };
  return {
    ...result,
    report: (choice === "verify" ? "The requested check is already in the file. " :
      choice === "escalate" ? "The file shows no matching permitted read. " : "") +
      `At ${clock(result.denied.at)} UTC the European gateway denied the matching research read for lack of consent.`,
    owner: "The privacy officer can give Anna the scoped answer. The exchange operator rechecks if the consent, requester, purpose, rule or gateway changes.",
    unknown: "A denial cannot identify which consent update the evaluator received. A missing consent flag also denies the read. Other gateways and later reads need their own evidence.",
  };
}
