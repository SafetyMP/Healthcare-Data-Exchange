import { assessRecipientFollowup, type Delivery, type RecipientReply } from "@/lib/recipient-followup";

const notice = { revision: "W-02", purpose: "research", effectiveAt: 20 };
const deliveries: readonly Delivery[] = [
  { recipient: "Study intake", packet: "PACK-R1", purpose: "research", deliveredAt: 10 },
  { recipient: "Registry team", packet: "PACK-R2", purpose: "research", deliveredAt: 12 },
];
const intake = { ...deliveries[0], revision: notice.revision, recordedAt: 24, kind: "restriction-reported" } as const;
const registry = { ...deliveries[1], revision: notice.revision, recordedAt: 25 } as const;
const received = { ...registry, kind: "notice-received" } as const;
const restricted = { ...registry, kind: "restriction-reported" } as const;
export const variants = {
  acknowledged: { label: "One team acknowledges the notice", replies: [intake, received] },
  wrong: { label: "One reply names a different packet", replies: [intake, { ...restricted, packet: "PACK-R3" }] },
  conflict: { label: "One team sends two updates", replies: [intake, restricted, { ...registry, kind: "still-in-use" }] },
  matched: { label: "Both teams send a handling report", replies: [intake, restricted] },
} as const satisfies Record<string, { label: string; replies: readonly RecipientReply[] }>;

export type Variant = keyof typeof variants;
export function recipientRows(variant: Variant) {
  return assessRecipientFollowup(notice, deliveries, variants[variant].replies);
}
