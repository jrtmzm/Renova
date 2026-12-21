import test from "node:test";
import assert from "node:assert/strict";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import {
  configureFoundationPassword,
  getFoundationSecurityStatus,
  validatePasswordStrength,
  verifyFoundationPassword,
} from "../foundationAuth.ts";

async function makeTempSecurityFile() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "renova-sec-"));
  return path.join(dir, "security.json");
}

test("foundationAuth rejects weak passwords and Stellar secret keys", () => {
  assert.ok(validatePasswordStrength("abc12"));
  assert.ok(validatePasswordStrength("sololetras"));
  assert.ok(validatePasswordStrength("12345678"));
  assert.ok(
    validatePasswordStrength(
      "SBGWSG6BTNCKCOB3DIFBGCVMUPQFYPA2G4O34RMTB343OYPXU5DJDVMN",
    ),
  );
  assert.equal(validatePasswordStrength("Sonrisas2026!"), null);
});

test("foundationAuth stores salted scrypt hash (never plaintext) and verifies correctly", async () => {
  const file = await makeTempSecurityFile();
  try {
    const initial = await getFoundationSecurityStatus(file);
    assert.equal(initial.configured, false);

    const unconfiguredCheck = await verifyFoundationPassword(
      "Sonrisas2026!",
      file,
    );
    assert.equal(unconfiguredCheck.ok, false);
    assert.equal(unconfiguredCheck.reason, "not_configured");

    const setup = await configureFoundationPassword(
      "Sonrisas2026!",
      undefined,
      file,
    );
    assert.equal(setup.ok, true);
    assert.equal(setup.status.configured, true);

    const diskRaw = await fs.readFile(file, "utf8");
    assert.equal(diskRaw.includes("Sonrisas2026!"), false);

    const okCheck = await verifyFoundationPassword("Sonrisas2026!", file);
    assert.equal(okCheck.ok, true);

    const badCheck = await verifyFoundationPassword("OtraClave99", file);
    assert.equal(badCheck.ok, false);
    assert.equal(badCheck.reason, "invalid");
  } finally {
    await fs.rm(path.dirname(file), { recursive: true, force: true });
  }
});

test("foundationAuth enforces brute-force lockout after 5 failed attempts", async () => {
  const file = await makeTempSecurityFile();
  try {
    await configureFoundationPassword("RenovaSegura2026", undefined, file);

    for (let i = 0; i < 4; i++) {
      const res = await verifyFoundationPassword("WrongPass999", file);
      assert.equal(res.ok, false);
      assert.equal(res.reason, "invalid");
    }

    const fifth = await verifyFoundationPassword("WrongPass999", file);
    assert.equal(fifth.ok, false);
    assert.equal(fifth.reason, "locked");

    const evenCorrectWhileLocked = await verifyFoundationPassword(
      "RenovaSegura2026",
      file,
    );
    assert.equal(evenCorrectWhileLocked.ok, false);
    assert.equal(evenCorrectWhileLocked.reason, "locked");
  } finally {
    await fs.rm(path.dirname(file), { recursive: true, force: true });
  }
});
