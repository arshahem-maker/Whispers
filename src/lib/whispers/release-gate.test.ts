import { describe, it, expect } from "vitest";
import { releaseReviewKinds, neonInvitationCommandSchema } from "./staff-invitations";

describe("release review kinds", () => {
  it("lists the four human review areas required before real intake", () => {
    expect([...releaseReviewKinds]).toEqual(["security", "legal", "safeguarding", "operations"]);
  });

  it("refuses a translation review record, since machine translation needs no human review", () => {
    const parsed = neonInvitationCommandSchema.safeParse({
      action: "release_review",
      kind: "translation",
      reference: "reference text long enough",
      completed: true,
    });
    expect(parsed.success).toBe(false);
  });

  it("accepts each required review kind", () => {
    for (const kind of releaseReviewKinds) {
      const parsed = neonInvitationCommandSchema.safeParse({
        action: "release_review",
        kind,
        reference: "reference text long enough",
        completed: true,
      });
      expect(parsed.success).toBe(true);
    }
  });
});
