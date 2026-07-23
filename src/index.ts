// @yogur/solpos — public entry point.
//
// High-accuracy topocentric solar position, sunrise/transit/sunset, and twilight.
export { estimateDeltaTSeconds } from "./delta-t.js";
export type { CivilDate, EstimateDeltaTInput } from "./delta-t.js";
export { calculateDailySolarEvents } from "./events.js";
export type {
  CustomSolarHorizon,
  DailyHorizonEvents,
  DailySolarEvents,
  DailySolarEventsInput,
  HorizonCrossingOutcome,
  SolarHorizon,
  StandardSolarHorizon,
} from "./events.js";
export { calculateSolarPosition, SolarCalculationError } from "./position.js";
export type {
  AppliedTimeScales,
  ApparentSolarPosition,
  AtmosphericConditions,
  GeographicCoordinates,
  PositionObserver,
  SolarPosition,
  SolarPositionInput,
  TimeScaleOptions,
  UtcInstant,
} from "./position.js";
