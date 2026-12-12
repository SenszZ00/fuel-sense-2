export type RefuelingAction = "buy_now" | "buy_minimum" | "wait";

export interface GuidanceInput {
  currentPrice: number;
  forecastPrice: number;
  availableLiters: number;
  tankCapacityLiters: number;
  dailyUseLiters: number;
  daysUntilAdjustment: number;
}

export interface RefuelingGuidance {
  action: RefuelingAction;
  recommendedLiters: number;
  litersNeededBeforeAdjustment: number;
  estimatedPriceChangePerLiter: number;
}

export function calculateGuidance(input: GuidanceInput): RefuelingGuidance {
  const litersNeededBeforeAdjustment =
    input.dailyUseLiters * input.daysUntilAdjustment;
  const tankSpace = Math.max(
    0,
    input.tankCapacityLiters - input.availableLiters,
  );
  const shortfall = Math.max(
    0,
    litersNeededBeforeAdjustment - input.availableLiters,
  );
  const estimatedPriceChangePerLiter = input.forecastPrice - input.currentPrice;

  if (estimatedPriceChangePerLiter > 0) {
    return {
      action: "buy_now",
      recommendedLiters: Math.min(
        tankSpace,
        Math.max(litersNeededBeforeAdjustment, input.dailyUseLiters),
      ),
      litersNeededBeforeAdjustment,
      estimatedPriceChangePerLiter,
    };
  }

  if (shortfall > 0) {
    return {
      action: "buy_minimum",
      recommendedLiters: Math.min(tankSpace, shortfall),
      litersNeededBeforeAdjustment,
      estimatedPriceChangePerLiter,
    };
  }

  return {
    action: "wait",
    recommendedLiters: 0,
    litersNeededBeforeAdjustment,
    estimatedPriceChangePerLiter,
  };
}
