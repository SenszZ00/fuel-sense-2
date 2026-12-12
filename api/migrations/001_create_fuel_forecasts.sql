CREATE TABLE IF NOT EXISTS weekly_fuel_forecasts (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  region text NOT NULL DEFAULT 'Davao City',
  fuel_type text NOT NULL CHECK (fuel_type IN ('gasoline', 'diesel')),
  adjustment_date date NOT NULL,
  current_price_per_liter numeric(8, 2) NOT NULL
    CHECK (current_price_per_liter > 0),
  predicted_price_per_liter numeric(8, 2) NOT NULL
    CHECK (predicted_price_per_liter > 0),
  lower_bound_per_liter numeric(8, 2),
  upper_bound_per_liter numeric(8, 2),
  confidence numeric(5, 4)
    CHECK (confidence IS NULL OR confidence BETWEEN 0 AND 1),
  source text NOT NULL,
  model_version text NOT NULL,
  generated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (
    lower_bound_per_liter IS NULL
    OR lower_bound_per_liter <= predicted_price_per_liter
  ),
  CHECK (
    upper_bound_per_liter IS NULL
    OR upper_bound_per_liter >= predicted_price_per_liter
  ),
  UNIQUE (region, fuel_type, adjustment_date, model_version)
);

CREATE INDEX IF NOT EXISTS weekly_fuel_forecasts_lookup_idx
  ON weekly_fuel_forecasts (region, fuel_type, adjustment_date DESC);
