import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  calculateJumpHeightFromFlightTime,
  evaluateJumpVideoMarkers,
  summarizeJumpEvolution,
} from "./jump-calculator";

describe("Jump Calculator — Tempo de Voo (g*t^2/8)", () => {
  it("calcula altura vertical em cm com precisao de 1 casa decimal", () => {
    // t = 0.60s => 9.81 * 0.36 / 8 * 100 = 44.145 => 44.1 cm
    assert.equal(calculateJumpHeightFromFlightTime(0.6), 44.1);
    // t = 0.50s => 9.81 * 0.25 / 8 * 100 = 30.656 => 30.7 cm
    assert.equal(calculateJumpHeightFromFlightTime(0.5), 30.7);
  });

  it("valida marcos de saida e pouso e rejeita tempos irreais ou invertidos", () => {
    const ok = evaluateJumpVideoMarkers(1.2, 1.84);
    assert.equal(ok.ok, true);
    if (ok.ok) {
      assert.equal(ok.flightTimeMs, 640);
      assert.equal(ok.heightCm, 50.2);
    }

    const inverted = evaluateJumpVideoMarkers(2.0, 1.5);
    assert.equal(inverted.ok, false);

    const tooShort = evaluateJumpVideoMarkers(1.0, 1.1);
    assert.equal(tooShort.ok, false);

    const tooLong = evaluateJumpVideoMarkers(1.0, 2.5);
    assert.equal(tooLong.ok, false);
  });

  it("resume melhor marca, ultima marca e evolucao para o card do salto", () => {
    const empty = summarizeJumpEvolution([]);
    assert.equal(empty.bestCm, null);
    assert.equal(empty.latestCm, null);
    assert.equal(empty.deltaCm, null);
    assert.equal(empty.count, 0);

    const summary = summarizeJumpEvolution([
      { valueNumeric: 42.0, measuredAt: "2027-01-01T10:00:00Z" },
      { valueNumeric: 46.5, measuredAt: "2027-01-15T10:00:00Z" },
      { valueNumeric: 45.2, measuredAt: "2027-01-29T10:00:00Z" },
    ]);
    assert.equal(summary.count, 3);
    assert.equal(summary.bestCm, 46.5);
    assert.equal(summary.latestCm, 45.2);
    assert.equal(summary.deltaCm, 3.2);
  });
});
