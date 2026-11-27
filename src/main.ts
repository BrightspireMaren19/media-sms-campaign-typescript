import { deliverCampaign } from "./campaign.ts";

const input = { campaignId: "creator-preview", creator: "studio-9", mediaUrl: "https://cdn.example.test/preview.jpg", recipients: [{ to: "+15550001", name: "Ari" }], message: "Your preview is ready" };
console.log(await deliverCampaign(input));
