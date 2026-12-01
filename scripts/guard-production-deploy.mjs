// Refuses to run a production Worker deploy unless the operator explicitly
// acknowledges the target. The production Worker name is the same name as the
// legacy public Worker that still serves the fictional demo, so deploying here
// replaces that live Worker. Do not bypass this guard in scripts or CI.
const requiredAck = "whispers-neon-pilot:replace-legacy-public-worker";

if (process.env.WHISPERS_PRODUCTION_DEPLOY_ACK !== requiredAck) {
  console.error(
    [
      "Production deploy blocked.",
      "This deploy replaces the live Worker named whispers-neon-pilot.",
      `Set WHISPERS_PRODUCTION_DEPLOY_ACK=${requiredAck} only after the production release review is complete.`,
    ].join("\n"),
  );
  process.exit(1);
}
