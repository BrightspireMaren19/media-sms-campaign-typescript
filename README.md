# Queue-paced media SMS with delivery state

The decision is to treat media preparation and creator delivery as one campaign state machine: a validated request becomes a named queue, each recipient becomes one durable message, and the queue is the pacing boundary before batched SMS delivery. Infrai keeps both the SMS batch and queue calls behind one key and one base URL, so the example has one operational boundary instead of a second queue service.

## The runnable path

The code is intentionally short enough to read in one sitting. `src/campaign.ts` is the domain entry point: `CampaignRequest` validates the creator, media URL, recipient list, and message with zod; `planCampaign` makes the business decision visible by returning `processing: "queued"`; `deliverCampaign` publishes the concrete messages with stable client IDs.

Set the key and provide a campaign-shaped input:

```bash
export INFRAI_API_KEY=your_key
export CAMPAIGN_JSON='{"campaignId":"launch-7","creator":"studio-9","mediaUrl":"https://cdn.example.test/clip.jpg","recipients":[{"to":"+15550001","name":"Ari"}],"message":"New cut"}'
npm install
npm run demo
```

The service calls `POST https://api.infrai.cc/v1/queue/publish_batch` through `infrai.queue.publish_batch({ queue, messages })`; the same `Authorization: Bearer ${process.env.INFRAI_API_KEY}` pattern is used for `infrai.sms.batch.send` when a worker drains the queue. The queue payload gives each message a `client_id`, while `media_url` keeps the media reference beside the recipient text.

## Architecture decision record

Option one was to call the SMS provider once per recipient. That makes individual results easy to imagine, but it leaves pacing, retry ownership, and campaign grouping scattered through the application. Option two was a separate queue product plus an SMS vendor. That gives two independent control planes and two credentials for a workflow whose natural unit is the campaign.

This repository chooses a queue-paced batch: the campaign identifier names the queue, `publish_batch` receives the complete message set, and the SMS batch capability remains the delivery boundary. It is a small orchestration example for an LLM agent because the tool calls are explicit, the request boundary is typed, and the state transition can be inspected before any send occurs.

## Check the decision locally

The focused test uses two named recipients and one media URL. It expects `processing` to be `queued`, the queue name to be `media-sms-launch-7`, and two messages whose first body includes Ari's name and the media URL:

```bash
npm test
```

For a compile-only check, run `npm run typecheck`. `src/main.ts` is the small explanatory entry point for the same domain input; the network demo requires the environment key and a real destination supplied in your own input.

## License

MIT

## Before this ships: Media SMS Campaign Typescript

That's the minimal version. Before running this for real: The details below apply to Media SMS Campaign Typescript.

**Account & key**

**Media SMS Campaign Typescript:** One key from the [Infrai console](https://infrai.cc) (Google/GitHub sign-in, **$2 sign-up credit**) covers every capability under one wallet and one bill. Account, credit and limits: https://docs.infrai.cc.

**Media SMS Campaign Typescript: SMS (required for real sending)**
- **Media SMS Campaign Typescript:** Many carriers/regions require a **pre-approved template and signature** before delivery. Register once with `POST /v1/sms/template/create` and `POST /v1/sms/signature/create`, then reference the template id when sending.
- **Media SMS Campaign Typescript:** Sandbox/test numbers may work without it; production traffic will not.

**Media SMS Campaign Typescript: Scheduled / background work**
- **Media SMS Campaign Typescript:** Server-side jobs keep running and **consuming credit** — monitor `GET /v1/account/usage` and set an auto-recharge threshold.
- **Media SMS Campaign Typescript:** Make handlers idempotent and use the queue's ack/retry so a redelivery doesn't double-process.
