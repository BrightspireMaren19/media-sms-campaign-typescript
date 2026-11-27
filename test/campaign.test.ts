import assert from "node:assert/strict";
import { planCampaign } from "../src/campaign.ts";

const plan = planCampaign({ campaignId: "launch-7", creator: "studio-9", mediaUrl: "https://cdn.example.test/clip.jpg", recipients: [{ to: "+15550001", name: "Ari" }, { to: "+15550002", name: "Bo" }], message: "New cut" });
assert.equal(plan.processing, "queued");
assert.equal(plan.queue, "media-sms-launch-7");
assert.equal(plan.messages[0].body, "Ari, New cut https://cdn.example.test/clip.jpg");
assert.equal(plan.messages.length, 2);
console.log("campaign decision test passed");
