import test from "node:test";
import assert from "node:assert/strict";
import {
  buildApproveMilestonePayload,
  buildChangeMilestoneStatusPayload,
  buildFundEscrowPayload,
  buildMultiReleaseDeployPayload,
  buildReleaseMilestonePayload,
  trustlessWorkFetch,
  USDC_TESTNET_TRUSTLINE,
} from "../trustlessWork.ts";

const VALID_SIGNER = "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5";
const VALID_RECEIVER = "GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN";
const VALID_CONTRACT = "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC";

test("buildMultiReleaseDeployPayload enforces V1 schema, numeric amounts, and testnet USDC issuer", () => {
  const payload = buildMultiReleaseDeployPayload({
    signer: VALID_SIGNER,
    engagementId: "RENOVA-001",
    title: "Tambores y sonido comunitario",
    description: "Dotacion de instrumentos y audio para brigada ambiental.",
    roles: {
      approver: VALID_SIGNER,
      serviceProvider: VALID_RECEIVER,
      platformAddress: VALID_SIGNER,
      releaseSigner: VALID_SIGNER,
      disputeResolver: VALID_SIGNER,
    },
    platformFee: 0,
    milestones: [
      { description: "Hito 1 Tambores", amount: 125, receiver: VALID_RECEIVER },
      { description: "Hito 2 Sonido", amount: 62.5, receiver: VALID_RECEIVER },
      { description: "Hito 3 Cierre", amount: 62.5, receiver: VALID_RECEIVER },
    ],
  });

  assert.equal(payload.trustline.address, USDC_TESTNET_TRUSTLINE.address);
  assert.equal(payload.trustline.symbol, "USDC");
  assert.equal(typeof payload.milestones[0].amount, "number");
  assert.equal("status" in payload.milestones[0], false);
  assert.equal("approvedFlag" in payload.milestones[0], false);
});

test("buildMultiReleaseDeployPayload rejects PII (emails or phone numbers) before reaching Stellar", () => {
  assert.throws(() =>
    buildMultiReleaseDeployPayload({
      signer: VALID_SIGNER,
      engagementId: "RENOVA-002",
      title: "Proyecto contacto@organizacion.org",
      description: "Descripcion sin datos",
      roles: {
        approver: VALID_SIGNER,
        serviceProvider: VALID_RECEIVER,
        platformAddress: VALID_SIGNER,
        releaseSigner: VALID_SIGNER,
        disputeResolver: VALID_SIGNER,
      },
      platformFee: 0,
      milestones: [
        { description: "Hito 1", amount: 10, receiver: VALID_RECEIVER },
      ],
    }),
  );
});

test("fund, milestone-status, approve, and release payloads enforce V1 string milestoneIndex and numeric amount", () => {
  const fund = buildFundEscrowPayload({
    contractId: VALID_CONTRACT,
    signer: VALID_SIGNER,
    amount: 25,
  });
  assert.equal(typeof fund.amount, "number");
  assert.equal(fund.amount, 25);

  const msStatus = buildChangeMilestoneStatusPayload({
    contractId: VALID_CONTRACT,
    milestoneIndex: 0,
    newStatus: "Evidence Submitted",
    newEvidence: "sha256:9f86d081884c7d659a2feaa0c55ad015",
    serviceProvider: VALID_RECEIVER,
  });
  assert.equal(typeof msStatus.milestoneIndex, "string");
  assert.equal(msStatus.milestoneIndex, "0");

  const approve = buildApproveMilestonePayload({
    contractId: VALID_CONTRACT,
    milestoneIndex: 1,
    approver: VALID_SIGNER,
  });
  assert.equal(approve.milestoneIndex, "1");

  const release = buildReleaseMilestonePayload({
    contractId: VALID_CONTRACT,
    milestoneIndex: 2,
    releaseSigner: VALID_SIGNER,
  });
  assert.equal(release.milestoneIndex, "2");
});

test("trustlessWorkFetch sends x-api-key header (never Authorization Bearer)", async () => {
  const originalKey = process.env.TRUSTLESS_WORK_API_KEY;
  process.env.TRUSTLESS_WORK_API_KEY = "test-key-123";

  let capturedHeaders: Record<string, string> = {};
  try {
    const res = await trustlessWorkFetch<{ ok: boolean }>("/helper/test", {
      method: "GET",
      fetchImpl: (async (_url, init) => {
        capturedHeaders = (init?.headers ?? {}) as Record<string, string>;
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      }) as typeof fetch,
    });
    assert.equal(res.ok, true);
    assert.equal(capturedHeaders["x-api-key"], "test-key-123");
    assert.equal(capturedHeaders["Authorization"], undefined);
  } finally {
    if (originalKey === undefined) {
      delete process.env.TRUSTLESS_WORK_API_KEY;
    } else {
      process.env.TRUSTLESS_WORK_API_KEY = originalKey;
    }
  }
});
