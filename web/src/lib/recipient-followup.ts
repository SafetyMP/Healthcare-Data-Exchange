import { recipientStatuses } from './recipient-followup.generated.ts';

export type Notice = { revision: string; purpose: string; effectiveAt: number };
export type Delivery = { recipient: string; packet: string; purpose: string; deliveredAt: number };
export type RecipientReply = Pick<Delivery, 'recipient' | 'packet' | 'purpose'> & {
  revision: string;
  recordedAt: number;
  kind: 'notice-received' | 'restriction-reported' | 'still-in-use';
};

/** Compare simulated receipt facts. This does not authenticate senders or inspect copies. */
export function assessRecipientFollowup(notice: Notice, deliveries: readonly Delivery[], replies: readonly RecipientReply[]) {
  return deliveries.filter(copy => copy.purpose === notice.purpose && Number.isSafeInteger(copy.deliveredAt) && copy.deliveredAt < notice.effectiveAt).map(copy => {
    const matching = new Set(replies.filter(reply => reply.recipient === copy.recipient && reply.packet === copy.packet &&
      reply.purpose === notice.purpose && reply.revision === notice.revision &&
      Number.isSafeInteger(reply.recordedAt) && reply.recordedAt >= notice.effectiveAt).map(reply => reply.kind));
    const status = recipientStatuses[matching.has('notice-received') ? 1 : 0]
      [matching.has('restriction-reported') ? 1 : 0][matching.has('still-in-use') ? 1 : 0];
    return {
      recipient: copy.recipient,
      packet: copy.packet,
      status,
      next: status === 'conflicting' || status === 'still-in-use' ? 'reconcile-use' :
        status === 'restriction-reported' ? 'review-retention' : 'request-disposition',
    } as const;
  });
}
