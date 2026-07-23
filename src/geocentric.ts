import {
  degreesToRadians,
  evaluatePolynomial,
  normalizeDegrees,
  radiansToDegrees,
} from "./math.js";
import type { HeliocentricStages } from "./heliocentric.js";
import type { JulianTime } from "./time.js";

type NutationCoefficient = readonly [
  y0: number,
  y1: number,
  y2: number,
  y3: number,
  y4: number,
  longitudeSineCoefficient: number,
  longitudeJceCoefficient: number,
  obliquityCosineCoefficient: number,
  obliquityJceCoefficient: number,
];

export interface GeocentricAndApparentInput {
  readonly heliocentric: Pick<
    HeliocentricStages,
    "longitudeDegrees" | "latitudeDegrees" | "radiusVectorAstronomicalUnits"
  >;
  readonly julianTime: Pick<
    JulianTime,
    "julianDay" | "julianCentury" | "julianEphemerisCentury" | "julianEphemerisMillennium"
  >;
}

export interface GeocentricAndApparentStages {
  readonly geocentricLongitudeDegrees: number;
  readonly geocentricLatitudeDegrees: number;
  readonly nutationArgumentsDegrees: readonly [number, number, number, number, number];
  readonly nutationInLongitudeDegrees: number;
  readonly nutationInObliquityDegrees: number;
  readonly meanObliquityDegrees: number;
  readonly trueObliquityDegrees: number;
  readonly aberrationCorrectionDegrees: number;
  readonly apparentLongitudeDegrees: number;
  readonly meanSiderealTimeDegrees: number;
  readonly apparentSiderealTimeDegrees: number;
  readonly rightAscensionDegrees: number;
  readonly declinationDegrees: number;
}

export const nutationCoefficients: readonly NutationCoefficient[] = [
  [0, 0, 0, 0, 1, -171996, -174.2, 92025, 8.9],
  [-2, 0, 0, 2, 2, -13187, -1.6, 5736, -3.1],
  [0, 0, 0, 2, 2, -2274, -0.2, 977, -0.5],
  [0, 0, 0, 0, 2, 2062, 0.2, -895, 0.5],
  [0, 1, 0, 0, 0, 1426, -3.4, 54, -0.1],
  [0, 0, 1, 0, 0, 712, 0.1, -7, 0],
  [-2, 1, 0, 2, 2, -517, 1.2, 224, -0.6],
  [0, 0, 0, 2, 1, -386, -0.4, 200, 0],
  [0, 0, 1, 2, 2, -301, 0, 129, -0.1],
  [-2, -1, 0, 2, 2, 217, -0.5, -95, 0.3],
  [-2, 0, 1, 0, 0, -158, 0, 0, 0],
  [-2, 0, 0, 2, 1, 129, 0.1, -70, 0],
  [0, 0, -1, 2, 2, 123, 0, -53, 0],
  [2, 0, 0, 0, 0, 63, 0, 0, 0],
  [0, 0, 1, 0, 1, 63, 0.1, -33, 0],
  [2, 0, -1, 2, 2, -59, 0, 26, 0],
  [0, 0, -1, 0, 1, -58, -0.1, 32, 0],
  [0, 0, 1, 2, 1, -51, 0, 27, 0],
  [-2, 0, 2, 0, 0, 48, 0, 0, 0],
  [0, 0, -2, 2, 1, 46, 0, -24, 0],
  [2, 0, 0, 2, 2, -38, 0, 16, 0],
  [0, 0, 2, 2, 2, -31, 0, 13, 0],
  [0, 0, 2, 0, 0, 29, 0, 0, 0],
  [-2, 0, 1, 2, 2, 29, 0, -12, 0],
  [0, 0, 0, 2, 0, 26, 0, 0, 0],
  [-2, 0, 0, 2, 0, -22, 0, 0, 0],
  [0, 0, -1, 2, 1, 21, 0, -10, 0],
  [0, 2, 0, 0, 0, 17, -0.1, 0, 0],
  [2, 0, -1, 0, 1, 16, 0, -8, 0],
  [-2, 2, 0, 2, 2, -16, 0.1, 7, 0],
  [0, 1, 0, 0, 1, -15, 0, 9, 0],
  [-2, 0, 1, 0, 1, -13, 0, 7, 0],
  [0, -1, 0, 0, 1, -12, 0, 6, 0],
  [0, 0, 2, -2, 0, 11, 0, 0, 0],
  [2, 0, -1, 2, 1, -10, 0, 5, 0],
  [2, 0, 1, 2, 2, -8, 0, 3, 0],
  [0, 1, 0, 2, 2, 7, 0, -3, 0],
  [-2, 1, 1, 0, 0, -7, 0, 0, 0],
  [0, -1, 0, 2, 2, -7, 0, 3, 0],
  [2, 0, 0, 2, 1, -7, 0, 3, 0],
  [2, 0, 1, 0, 0, 6, 0, 0, 0],
  [-2, 0, 2, 2, 2, 6, 0, -3, 0],
  [-2, 0, 1, 2, 1, 6, 0, -3, 0],
  [2, 0, -2, 0, 1, -6, 0, 3, 0],
  [2, 0, 0, 0, 1, -6, 0, 3, 0],
  [0, -1, 1, 0, 0, 5, 0, 0, 0],
  [-2, -1, 0, 2, 1, -5, 0, 3, 0],
  [-2, 0, 0, 0, 1, -5, 0, 3, 0],
  [0, 0, 2, 2, 1, -5, 0, 3, 0],
  [-2, 0, 2, 0, 1, 4, 0, 0, 0],
  [-2, 1, 0, 2, 1, 4, 0, 0, 0],
  [0, 0, 1, -2, 0, 4, 0, 0, 0],
  [-1, 0, 1, 0, 0, -4, 0, 0, 0],
  [-2, 1, 0, 0, 0, -4, 0, 0, 0],
  [1, 0, 0, 0, 0, -4, 0, 0, 0],
  [0, 0, 1, 2, 0, 3, 0, 0, 0],
  [0, 0, -2, 2, 2, -3, 0, 0, 0],
  [-1, -1, 1, 0, 0, -3, 0, 0, 0],
  [0, 1, 1, 0, 0, -3, 0, 0, 0],
  [0, -1, 1, 2, 2, -3, 0, 0, 0],
  [2, -1, -1, 2, 2, -3, 0, 0, 0],
  [0, 0, 3, 2, 2, -3, 0, 0, 0],
  [2, -1, 0, 2, 2, -3, 0, 0, 0],
];

function requireFiniteNumber(value: unknown, name: string): asserts value is number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new TypeError(`${name} must be a finite number`);
  }
}

function calculateNutationArguments(
  julianEphemerisCentury: number,
): readonly [number, number, number, number, number] {
  return [
    evaluatePolynomial([1 / 189474, -0.0019142, 445267.11148, 297.85036], julianEphemerisCentury),
    evaluatePolynomial([-1 / 300000, -0.0001603, 35999.05034, 357.52772], julianEphemerisCentury),
    evaluatePolynomial([1 / 56250, 0.0086972, 477198.867398, 134.96298], julianEphemerisCentury),
    evaluatePolynomial([1 / 327270, -0.0036825, 483202.017538, 93.27191], julianEphemerisCentury),
    evaluatePolynomial([1 / 450000, 0.0020708, -1934.136261, 125.04452], julianEphemerisCentury),
  ];
}

function calculateNutation(
  argumentsDegrees: readonly [number, number, number, number, number],
  julianEphemerisCentury: number,
): readonly [longitudeDegrees: number, obliquityDegrees: number] {
  const [longitude, obliquity] = nutationCoefficients.reduce(
    ([longitudeSum, obliquitySum], coefficient) => {
      const [y0, y1, y2, y3, y4, longitudeSine, longitudeJce, obliquityCosine, obliquityJce] =
        coefficient;
      const argumentRadians = degreesToRadians(
        y0 * argumentsDegrees[0] +
          y1 * argumentsDegrees[1] +
          y2 * argumentsDegrees[2] +
          y3 * argumentsDegrees[3] +
          y4 * argumentsDegrees[4],
      );

      return [
        longitudeSum +
          (longitudeSine + longitudeJce * julianEphemerisCentury) * Math.sin(argumentRadians),
        obliquitySum +
          (obliquityCosine + obliquityJce * julianEphemerisCentury) * Math.cos(argumentRadians),
      ];
    },
    [0, 0],
  );

  return [longitude / 36_000_000, obliquity / 36_000_000];
}

function calculateMeanObliquityDegrees(julianEphemerisMillennium: number): number {
  const u = julianEphemerisMillennium / 10;
  const arcseconds = evaluatePolynomial(
    [2.45, 5.79, 27.87, 7.12, -39.05, -249.67, -51.38, 1999.25, -1.55, -4680.93, 84381.448],
    u,
  );

  return arcseconds / 3600;
}

function validateInput(input: GeocentricAndApparentInput): void {
  requireFiniteNumber(input.heliocentric.longitudeDegrees, "heliocentric.longitudeDegrees");
  requireFiniteNumber(input.heliocentric.latitudeDegrees, "heliocentric.latitudeDegrees");
  requireFiniteNumber(
    input.heliocentric.radiusVectorAstronomicalUnits,
    "heliocentric.radiusVectorAstronomicalUnits",
  );
  requireFiniteNumber(input.julianTime.julianDay, "julianTime.julianDay");
  requireFiniteNumber(input.julianTime.julianCentury, "julianTime.julianCentury");
  requireFiniteNumber(input.julianTime.julianEphemerisCentury, "julianTime.julianEphemerisCentury");
  requireFiniteNumber(
    input.julianTime.julianEphemerisMillennium,
    "julianTime.julianEphemerisMillennium",
  );
}

export function calculateGeocentricAndApparentStages(
  input: GeocentricAndApparentInput,
): GeocentricAndApparentStages {
  validateInput(input);

  const { heliocentric, julianTime } = input;
  const geocentricLongitudeDegrees = normalizeDegrees(heliocentric.longitudeDegrees + 180);
  const geocentricLatitudeDegrees = -heliocentric.latitudeDegrees;
  const nutationArgumentsDegrees = calculateNutationArguments(julianTime.julianEphemerisCentury);
  const [nutationInLongitudeDegrees, nutationInObliquityDegrees] = calculateNutation(
    nutationArgumentsDegrees,
    julianTime.julianEphemerisCentury,
  );
  const meanObliquityDegrees = calculateMeanObliquityDegrees(julianTime.julianEphemerisMillennium);
  const trueObliquityDegrees = meanObliquityDegrees + nutationInObliquityDegrees;
  const aberrationCorrectionDegrees =
    -20.4898 / (3600 * heliocentric.radiusVectorAstronomicalUnits);
  const apparentLongitudeDegrees =
    geocentricLongitudeDegrees + nutationInLongitudeDegrees + aberrationCorrectionDegrees;
  const meanSiderealTimeDegrees = normalizeDegrees(
    280.46061837 +
      360.98564736629 * (julianTime.julianDay - 2451545) +
      0.000387933 * julianTime.julianCentury ** 2 -
      julianTime.julianCentury ** 3 / 38710000,
  );
  const apparentSiderealTimeDegrees =
    meanSiderealTimeDegrees +
    nutationInLongitudeDegrees * Math.cos(degreesToRadians(trueObliquityDegrees));
  const apparentLongitudeRadians = degreesToRadians(apparentLongitudeDegrees);
  const geocentricLatitudeRadians = degreesToRadians(geocentricLatitudeDegrees);
  const trueObliquityRadians = degreesToRadians(trueObliquityDegrees);
  const rightAscensionDegrees = normalizeDegrees(
    radiansToDegrees(
      Math.atan2(
        Math.sin(apparentLongitudeRadians) * Math.cos(trueObliquityRadians) -
          Math.tan(geocentricLatitudeRadians) * Math.sin(trueObliquityRadians),
        Math.cos(apparentLongitudeRadians),
      ),
    ),
  );
  const declinationDegrees = radiansToDegrees(
    Math.asin(
      Math.sin(geocentricLatitudeRadians) * Math.cos(trueObliquityRadians) +
        Math.cos(geocentricLatitudeRadians) *
          Math.sin(trueObliquityRadians) *
          Math.sin(apparentLongitudeRadians),
    ),
  );

  return {
    geocentricLongitudeDegrees,
    geocentricLatitudeDegrees,
    nutationArgumentsDegrees,
    nutationInLongitudeDegrees,
    nutationInObliquityDegrees,
    meanObliquityDegrees,
    trueObliquityDegrees,
    aberrationCorrectionDegrees,
    apparentLongitudeDegrees,
    meanSiderealTimeDegrees,
    apparentSiderealTimeDegrees,
    rightAscensionDegrees,
    declinationDegrees,
  };
}
