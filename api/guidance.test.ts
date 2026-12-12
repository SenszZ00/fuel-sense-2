import assert from "node:assert/strict";
import test from "node:test";
import { calculateGuidance } from "./guidance.js";

test("recommends buying before an expected price increase", () => {
  const result = calculateGuidance({
    currentPrice: 65,
    forecastPrice: 67,
    availableLiters: 10,
    tankCapacityLiters: 60,
    dailyUseLiters: 8,
    daysUntilAdjustment: 3,
  });

  assert.equal(result.action, "buy_now");
  assert.equal(result.recommendedLiters, 24);
});

test("limits a top-up to the fuel needed before a predicted price decrease", () => {
  const result = calculateGuidance({
    currentPrice: 67,
    forecastPrice: 65,
    availableLiters: 10,
    tankCapacityLiters: 60,
    dailyUseLiters: 8,
    daysUntilAdjustment: 3,
  });

  assert.equal(result.action, "buy_minimum");
  assert.equal(result.recommendedLiters, 14);
});

test("waits when current fuel covers the period before a predicted decrease", () => {
  const result = calculateGuidance({
    currentPrice: 67,
    forecastPrice: 65,
    availableLiters: 30,
    tankCapacityLiters: 60,
    dailyUseLiters: 8,
    daysUntilAdjustment: 3,
  });

  assert.equal(result.action, "wait");
  assert.equal(result.recommendedLiters, 0);
});
