import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  assertNoPiiPayload,
  copToUsdc,
  isStellarSecretKey,
  sha256Hex,
  stripOrganizationPii,
  usdcToCop,
  validateCampaignMilestones,
} from "../privacy.ts";
import { createSeedDatabase } from "../seed.ts";

describe("validateCampaignMilestones", () => {
  it("accepts exact sum matching Ritmo Verde case ($500k + $250k + $250k = $1M)", () => {
    const res = validateCampaignMilestones(1_000_000, [
      { amountCop: 500_000 },
      { amountCop: 250_000 },
      { amountCop: 250_000 },
    ]);
    assert.equal(res.valid, true);
    assert.equal(res.sum, 1_000_000);
    assert.equal(res.diff, 0);
  });

  it("rejects mismatched sum", () => {
    const res = validateCampaignMilestones(1_000_000, [
      { amountCop: 500_000 },
      { amountCop: 200_000 },
    ]);
    assert.equal(res.valid, false);
    assert.equal(res.diff, 300_000);
  });

  it("rejects zero or negative milestones", () => {
    const res = validateCampaignMilestones(500_000, [
      { amountCop: 500_000 },
      { amountCop: 0 },
    ]);
    assert.equal(res.valid, false);
  });
});

describe("COP <-> USDC conversion", () => {
  it("converts COP to USDC and back cleanly", () => {
    assert.equal(copToUsdc(1_000_000, 4000), 250);
    assert.equal(copToUsdc(500_000, 4000), 125);
    assert.equal(copToUsdc(250_000, 4000), 62.5);
    assert.equal(usdcToCop(250, 4000), 1_000_000);
    assert.equal(usdcToCop(62.5, 4000), 250_000);
  });
});

describe("assertNoPiiPayload", () => {
  it("allows anonymous payload with Stellar keys and SHA-256 hashes", () => {
    assert.doesNotThrow(() =>
      assertNoPiiPayload({
        engagementId: "CAMP-001",
        signer: "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5",
        contractId: "CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA",
        evidence:
          "sha256:7a3f5c8e9d2b1a4068c7f1e2d3b4a596870123456789abcdef0123456789c41a",
      }),
    );
  });

  it("rejects emails, Colombian IDs, and phone numbers in values", () => {
    assert.throws(() =>
      assertNoPiiPayload({ description: "lider@colectivo.org" }),
    );
    assert.throws(() =>
      assertNoPiiPayload({ evidence: "Factura CC 1045123456" }),
    );
    assert.throws(() =>
      assertNoPiiPayload({ note: "Tel 300 456 7890" }),
    );
  });

  it("rejects forbidden PII object keys", () => {
    assert.throws(() =>
      assertNoPiiPayload({ contactEmail: "x" }),
    );
    assert.throws(() =>
      assertNoPiiPayload({ donorEmail: "y" }),
    );
    assert.throws(() =>
      assertNoPiiPayload({ child_name: "Ana" }),
    );
  });

  it("blocks Stellar secret keys (S...) in payloads and detects them cleanly", () => {
    const fakeSecret =
      "SBGWSG6BTNCKCOB3DIFBGCVMUPQFYPA2G4O34RMTB343OYPXU5DJDVMN";
    assert.equal(isStellarSecretKey(fakeSecret), true);
    assert.equal(
      isStellarSecretKey(
        "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5",
      ),
      false,
    );
    assert.throws(() => assertNoPiiPayload({ receiver: fakeSecret }));
  });
});

describe("stripOrganizationPii", () => {
  it("removes contactEmail while preserving anonymous public fields", () => {
    const seed = createSeedDatabase();
    const pub = stripOrganizationPii(seed.organizations[0]);
    assert.equal("contactEmail" in pub, false);
    assert.equal(pub.code, "RNV-2026-014");
    assert.equal(pub.renovaSeal.status, "ISSUED");
  });
});

describe("sha256Hex", () => {
  it("produces deterministic 64-char hex digest", async () => {
    const a = await sha256Hex("RNV-2026-014");
    const b = await sha256Hex("RNV-2026-014");
    const c = await sha256Hex("RNV-2026-015");
    assert.equal(a.length, 64);
    assert.equal(a, b);
    assert.notEqual(a, c);
  });
});
