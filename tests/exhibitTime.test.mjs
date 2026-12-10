import assert from "node:assert/strict";
import test from "node:test";
import { formatInteractionDuration, formatVisitTime, readCheckInStart } from "../src/lib/exhibit-time.ts";

test("preserves missing, zero and sub-minute exhibit durations", () => {
  assert.equal(formatInteractionDuration(null), "Belum tercatat");
  assert.equal(formatInteractionDuration(0), "0 detik");
  assert.equal(formatInteractionDuration(59), "59 detik");
  assert.equal(formatInteractionDuration(61), "1 menit 1 detik");
  assert.equal(formatVisitTime(null), null);
  assert.equal(formatVisitTime("invalid"), null);
  assert.equal(formatVisitTime("2026-12-10T00:37:00.000Z"), "07.37 WIB");
});

test("only restores the server start time for the same interaction and exhibit", () => {
  const startTime = "2026-12-10T00:37:00.000Z";
  const checkIn = JSON.stringify({ exhibitId: 4, interactionId: 7, startTime });
  assert.equal(readCheckInStart(checkIn, "4", 7), startTime);
  assert.equal(readCheckInStart(checkIn, "4", 8), null);
  assert.equal(readCheckInStart(checkIn, "5", 7), null);
  assert.equal(readCheckInStart(null, "4", 7), null);
  assert.equal(readCheckInStart("{", "4", 7), null);
});
