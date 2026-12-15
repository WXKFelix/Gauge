// @vitest-environment node
import { expect, it } from "vitest";
import { seal, unseal } from "./backup";
import { defaultPersistedState } from "./storage";

it("randomizes ciphertext and authenticates the entire backup", async () => {
  const data = {
    state: defaultPersistedState(), created: new Date().toISOString(),
    journal: [{ date: "2026-06-10", note: "private journal entry" }], blueprint: null,
  };
  const pass = "test-password";
  const bytes = new Uint8Array(await (await seal(data, pass)).arrayBuffer());
  const again = new Uint8Array(await (await seal(data, pass)).arrayBuffer());
  expect(bytes).not.toEqual(again);
  expect(new TextDecoder().decode(bytes)).not.toContain("private journal entry");
  expect(await unseal(bytes, pass)).toEqual(data);
  await expect(unseal(bytes, "wrong-password")).rejects.toThrow();
  bytes[40] ^= 1;
  await expect(unseal(bytes, pass)).rejects.toThrow();
  await expect(unseal(bytes.slice(0, 12), pass)).rejects.toThrow();
}, 15000);
