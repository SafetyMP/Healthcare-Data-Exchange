import { assessRecipientFollowup, type Delivery, type RecipientReply } from "../../lib/recipient-followup.ts";
import { assessObservations, clock, observations, shift } from "./operator-model.ts";

// One closed fictional case. Only the gateway observations are shared with operator file D.
const notice = { revision: "W-17", purpose: shift.purpose, effectiveAt: shift.withdrawn };
const deliveries: Delivery[] = [
  { recipient: "North study office", packet: "N-24", purpose: notice.purpose, deliveredAt: 512 },
  { recipient: "South study office", packet: "S-31", purpose: notice.purpose, deliveredAt: 527 },
];
const replies: RecipientReply[] = [
  { ...deliveries[0], revision: notice.revision, recordedAt: 542, kind: "notice-received" },
  { ...deliveries[1], revision: notice.revision, recordedAt: 543, kind: "restriction-reported" },
  { ...deliveries[1], revision: notice.revision, recordedAt: 547, kind: "still-in-use" },
];
const messages = {
  "notice-received": "We received the withdrawal notice.",
  "restriction-reported": "Our coordinator reports that use of this copy stopped.",
  "still-in-use": "Our analyst reports that this copy is still in use.",
};
export const handoffTimes = [543, 550] as const;
export type HandoffTime = typeof handoffTimes[number];
const gatewayOptions = {
  verify: "Request a gateway check",
  confirm: "Report only the denial",
  escalate: "Flag a permitted read",
};
const copyOptions = {
  "request-disposition": "Ask how the copy is being handled",
  "reconcile-use": "Resolve conflicting use reports",
  "review-retention": "Review retention after reported restriction",
};
const copyActions = {
  "request-disposition": "The office acknowledged the notice. Its study coordinator must say what happened to this copy.",
  "reconcile-use": "The office sent conflicting accounts. Its privacy lead must reconcile both reports with the analyst.",
  "review-retention": "The office reports a restriction. Its privacy lead should review retention. Deletion remains unverified.",
};

export function briefAt(cutoff: HandoffTime) {
  const gateway = assessObservations({ ...shift, cutoff }, observations.d.filter(row => row.at <= cutoff));
  const available = replies.filter(reply => reply.recordedAt <= cutoff);
  const copies = assessRecipientFollowup(notice, deliveries, available);
  const access = gateway.access;
  const denial = gateway.denied;
  const gatewayNote = access
    ? "The gateway operator must investigate the " + clock(access.at) + " read with the privacy lead." +
      (denial ? " The " + clock(denial.at) + " denial applies only to that later request." : "")
    : "The gateway operator must obtain a matching response. An empty log cannot establish a denial.";
  const items = [
    {
      title: "European gateway",
      question: "What can you report about new access?",
      events: [
        { at: notice.effectiveAt, text: "Anna withdrew research permission." },
        ...gateway.checks.map(row => ({ at: row.at, text: row.kind === "access"
          ? "The EU visiting team received " + row.fields + " fields."
          : "The gateway denied the team’s read for lack of consent." })),
      ],
      empty: gateway.checks.length === 0 ? "No matching gateway response on file." : "",
      options: gatewayOptions, expected: gateway.action, action: gatewayOptions[gateway.action], note: gatewayNote,
    },
    ...copies.map((copy, i) => ({
      title: copy.recipient + " · " + copy.packet,
      question: "What follow-up does " + copy.packet + " need?",
      events: [
        { at: deliveries[i].deliveredAt, text: "The office received research copy " + copy.packet + "." },
        ...available.filter(row => row.packet === copy.packet && row.recipient === copy.recipient)
          .map(row => ({ at: row.recordedAt, text: messages[row.kind] })),
      ],
      empty: "", options: copyOptions, expected: copy.next, action: copyOptions[copy.next], note: copyActions[copy.next],
    })),
  ];
  const title = notice.revision + " · Research withdrawal at " + clock(shift.withdrawn) + " · Through " + clock(cutoff) + " UTC";
  const limit = "This file covers one gateway and two known copies. It cannot establish deletion, the reason access changed or what happened elsewhere.";
  const text = [
    "Synthetic privacy handoff · " + title, "Anna · EU visiting research team · European gateway.",
    ...items.map(item => [item.title, ...item.events.map(e => clock(e.at) + "  " + e.text),
      item.empty, item.action, item.note].filter(Boolean).join("\n")), limit,
  ].join("\n\n");
  return { title, items, limit, text, copies };
}
