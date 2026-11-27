import { z } from "zod";
import { infrai } from "./infrai.ts";

export const CampaignRequest = z.object({
  campaignId: z.string().min(1), creator: z.string().min(1), mediaUrl: z.string().url(),
  recipients: z.array(z.object({ to: z.string().min(1), name: z.string().min(1) })).min(1),
  message: z.string().min(1)
});
export type CampaignRequest = z.infer<typeof CampaignRequest>;

export type CampaignPlan = { campaignId: string; processing: "queued"; queue: string; messages: Array<{ to: string; body: string; media_url: string }> };

export function planCampaign(input: unknown): CampaignPlan {
  const request = CampaignRequest.parse(input);
  const queue = `media-sms-${request.campaignId}`;
  return { campaignId: request.campaignId, processing: "queued", queue, messages: request.recipients.map((recipient) => ({ to: recipient.to, body: `${recipient.name}, ${request.message} ${request.mediaUrl}`, media_url: request.mediaUrl })) };
}

export async function deliverCampaign(input: unknown) {
  const plan = planCampaign(input);
  const messages = plan.messages.map((message, index) => ({ ...message, client_id: `${plan.campaignId}-${index}` }));
  await infrai.queue.publish_batch({ queue: plan.queue, messages }, plan.campaignId);
  return { campaignId: plan.campaignId, processing: plan.processing, queuedMessages: messages.length, queue: plan.queue };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const raw = process.env.CAMPAIGN_JSON;
  if (!raw) throw new Error("CAMPAIGN_JSON is required");
  console.log(await deliverCampaign(JSON.parse(raw)));
}
