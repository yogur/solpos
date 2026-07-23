import { degreesToRadians, normalizeDegrees, radiansToDegrees } from "./math.js";

export interface TopocentricInput {
  readonly latitudeDegrees: number;
  readonly longitudeDegrees: number;
  readonly elevationMeters: number;
  readonly apparentSiderealTimeDegrees: number;
  readonly rightAscensionDegrees: number;
  readonly declinationDegrees: number;
  readonly radiusVectorAstronomicalUnits: number;
}

export interface TopocentricStages {
  readonly hourAngleDegrees: number;
  readonly equatorialHorizontalParallaxDegrees: number;
  readonly rightAscensionCorrectionDegrees: number;
  readonly rightAscensionDegrees: number;
  readonly declinationDegrees: number;
  readonly topocentricHourAngleDegrees: number;
  readonly elevationDegrees: number;
  readonly astronomersAzimuthDegrees: number;
  readonly azimuthDegrees: number;
}

function requireFiniteNumber(value: unknown, name: string): asserts value is number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new TypeError(`${name} must be a finite number`);
  }
}

function validateInput(input: TopocentricInput): void {
  requireFiniteNumber(input.latitudeDegrees, "latitudeDegrees");
  requireFiniteNumber(input.longitudeDegrees, "longitudeDegrees");
  requireFiniteNumber(input.elevationMeters, "elevationMeters");
  requireFiniteNumber(input.apparentSiderealTimeDegrees, "apparentSiderealTimeDegrees");
  requireFiniteNumber(input.rightAscensionDegrees, "rightAscensionDegrees");
  requireFiniteNumber(input.declinationDegrees, "declinationDegrees");
  requireFiniteNumber(input.radiusVectorAstronomicalUnits, "radiusVectorAstronomicalUnits");
}

export function calculateTopocentricStages(input: TopocentricInput): TopocentricStages {
  validateInput(input);

  const hourAngleDegrees = normalizeDegrees(
    input.apparentSiderealTimeDegrees + input.longitudeDegrees - input.rightAscensionDegrees,
  );
  const latitudeRadians = degreesToRadians(input.latitudeDegrees);
  const declinationRadians = degreesToRadians(input.declinationDegrees);
  const hourAngleRadians = degreesToRadians(hourAngleDegrees);
  const equatorialHorizontalParallaxDegrees = 8.794 / (3600 * input.radiusVectorAstronomicalUnits);
  const parallaxRadians = degreesToRadians(equatorialHorizontalParallaxDegrees);
  const u = Math.atan(0.99664719 * Math.tan(latitudeRadians));
  const x = Math.cos(u) + (input.elevationMeters / 6_378_140) * Math.cos(latitudeRadians);
  const y =
    0.99664719 * Math.sin(u) + (input.elevationMeters / 6_378_140) * Math.sin(latitudeRadians);
  const denominator =
    Math.cos(declinationRadians) - x * Math.sin(parallaxRadians) * Math.cos(hourAngleRadians);
  const rightAscensionCorrectionDegrees = radiansToDegrees(
    Math.atan2(-x * Math.sin(parallaxRadians) * Math.sin(hourAngleRadians), denominator),
  );
  const rightAscensionDegrees = input.rightAscensionDegrees + rightAscensionCorrectionDegrees;
  const topocentricDeclinationRadians = Math.atan2(
    (Math.sin(declinationRadians) - y * Math.sin(parallaxRadians)) *
      Math.cos(degreesToRadians(rightAscensionCorrectionDegrees)),
    denominator,
  );
  const declinationDegrees = radiansToDegrees(topocentricDeclinationRadians);
  const topocentricHourAngleDegrees = hourAngleDegrees - rightAscensionCorrectionDegrees;
  const topocentricHourAngleRadians = degreesToRadians(topocentricHourAngleDegrees);
  const elevationDegrees = radiansToDegrees(
    Math.asin(
      Math.sin(latitudeRadians) * Math.sin(topocentricDeclinationRadians) +
        Math.cos(latitudeRadians) *
          Math.cos(topocentricDeclinationRadians) *
          Math.cos(topocentricHourAngleRadians),
    ),
  );
  const astronomersAzimuthDegrees = normalizeDegrees(
    radiansToDegrees(
      Math.atan2(
        Math.sin(topocentricHourAngleRadians),
        Math.cos(topocentricHourAngleRadians) * Math.sin(latitudeRadians) -
          Math.tan(topocentricDeclinationRadians) * Math.cos(latitudeRadians),
      ),
    ),
  );

  return {
    hourAngleDegrees,
    equatorialHorizontalParallaxDegrees,
    rightAscensionCorrectionDegrees,
    rightAscensionDegrees,
    declinationDegrees,
    topocentricHourAngleDegrees,
    elevationDegrees,
    astronomersAzimuthDegrees,
    azimuthDegrees: normalizeDegrees(astronomersAzimuthDegrees + 180),
  };
}
