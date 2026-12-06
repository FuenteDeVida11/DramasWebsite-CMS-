import assert from "node:assert/strict";
import test from "node:test";

import { formatRehearsalDate, rehearsalStatus } from "../js/ensayos.js";

test("calcula los ensayos en America/Chicago", () => {
  const rehearsal = { date: "2026-12-06", time: "18:00" };
  const utcAfterChicago = new Date("2026-12-07T00:30:00Z");

  assert.equal(
    rehearsalStatus(rehearsal, "America/Chicago", utcAfterChicago),
    "completed"
  );
});

test("marca un ensayo futuro como programado", () => {
  const rehearsal = { date: "2026-12-07", time: "18:00" };
  const chicagoMorning = new Date("2026-12-07T12:00:00Z");

  assert.equal(
    rehearsalStatus(rehearsal, "America/Chicago", chicagoMorning),
    "scheduled"
  );
});

test("la ausencia de fecha queda por publicar", () => {
  assert.equal(rehearsalStatus({ date: "" }), "unpublished");
});

test("formatea la fecha sin desplazamiento por zona horaria", () => {
  assert.match(formatRehearsalDate("2026-12-07"), /7/);
  assert.match(formatRehearsalDate("2026-12-07"), /diciembre/i);
});
