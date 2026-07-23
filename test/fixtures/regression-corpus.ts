import type {
  DailySolarEventsInput,
  HorizonCrossingOutcome,
  SolarPositionInput,
} from "../../src/index.js";
import type { ComparisonKind } from "../conformance-ceilings.js";

export interface CorpusProvenance {
  readonly sourceIds: readonly ("iers-c04" | "jpl-horizons" | "spa-report")[];
  readonly dataSha256?: string;
  readonly derivation?: string;
}

export interface PositionExpectations {
  readonly azimuthDegrees: number;
  readonly elevationDegrees?: number;
  readonly zenithDegrees?: number;
  readonly apparentElevationDegrees?: number;
  readonly apparentZenithDegrees?: number;
  readonly refractionCorrectionDegrees?: number;
}

export interface RegressionPositionCase {
  readonly id: string;
  readonly comparisonKind: ComparisonKind;
  readonly input: SolarPositionInput;
  readonly expected: PositionExpectations;
  readonly provenance: CorpusProvenance;
}

type ExpectedHorizonOutcome =
  | {
      readonly kind: "crossings";
      readonly ascendingEpochMilliseconds: number;
      readonly descendingEpochMilliseconds: number;
    }
  | {
      readonly kind: "ascending-only";
      readonly ascendingEpochMilliseconds: number;
    }
  | {
      readonly kind: "descending-only";
      readonly descendingEpochMilliseconds: number;
    }
  | Extract<HorizonCrossingOutcome, { readonly kind: "never-above" | "never-below" }>;

export interface ExpectedHorizonEvents {
  readonly elevationDegrees: number;
  readonly outcome: ExpectedHorizonOutcome;
}

export interface RegressionEventCase {
  readonly id: string;
  readonly comparisonKind: ComparisonKind;
  readonly input: DailySolarEventsInput;
  readonly expectedTransitEpochMilliseconds: number;
  readonly expectedHorizons: readonly ExpectedHorizonEvents[];
  readonly provenance: CorpusProvenance;
}

export const corpusSources = {
  "spa-report": {
    title: "Solar Position Algorithm for Solar Radiation Applications (Revised)",
    url: "https://doi.org/10.2172/15003974",
    detail: "Table A5.1 on printed pages A-15 through A-16",
  },
  "jpl-horizons": {
    title: "NASA/JPL Horizons observer ephemerides",
    url: "https://ssd-api.jpl.nasa.gov/doc/horizons.html",
    detail:
      "API 1.2, DE441, Gregorian calendar, airless apparent Sun-center azimuth/elevation; event roots linearly interpolated from independent 30-second samples",
    acquiredOn: "2026-07-18",
  },
  "iers-c04": {
    title: "IERS EOP 20u24 C04, IAU2000A, 0h UTC",
    url: "https://datacenter.iers.org/data/latestVersion/EOP_20u24_C04_one_file_1962-now.txt",
    detail:
      "Observed UT1-UTC rows for 2000-02-29, 2003-10-17, and the selected 2024 dates; Delta-T derived as TAI-UTC + 32.184 s - (UT1-UTC)",
    selectedRowsSha256: "b64ccd383fe6fbd03e32ede0926d1ba1fbd7f0ac51f131d6248d955dcbb66aab",
    acquiredOn: "2026-07-18",
  },
} as const;

const reportPositionInput = {
  instant: { epochMilliseconds: Date.UTC(2003, 9, 17, 19, 30, 30) },
  observer: {
    latitudeDegrees: 39.742476,
    longitudeDegrees: -105.1786,
    elevationMeters: 1830.14,
  },
  atmosphere: { pressureMillibars: 820, temperatureCelsius: 11 },
  timeScales: { deltaTSeconds: 67, ut1MinusUtcSeconds: 0 },
} as const;

export const regressionPositionCases: readonly RegressionPositionCase[] = [
  {
    id: "published-apparent-position",
    comparisonKind: "procedure-conformance",
    input: reportPositionInput,
    expected: {
      azimuthDegrees: 194.34024,
      apparentElevationDegrees: 39.88838,
      apparentZenithDegrees: 50.11162,
    },
    provenance: { sourceIds: ["spa-report"] },
  },
  {
    id: "greenwich-leap-day",
    comparisonKind: "independent-model",
    input: {
      instant: { epochMilliseconds: 951_825_600_000 },
      observer: { latitudeDegrees: 51.4779, longitudeDegrees: 0, elevationMeters: 46 },
      timeScales: { deltaTSeconds: 63.8798668, ut1MinusUtcSeconds: 0.3041332 },
    },
    expected: {
      azimuthDegrees: 176.409496846,
      elevationDegrees: 30.718137898,
      zenithDegrees: 59.281862102,
    },
    provenance: {
      sourceIds: ["jpl-horizons", "iers-c04"],
      dataSha256: "2dfe5092689dd48fbd20c927ef4de809b617748d033c9584e10a90f57837ecd7",
    },
  },
  {
    id: "beirut-equinox",
    comparisonKind: "independent-model",
    input: {
      instant: { epochMilliseconds: 1_710_928_800_000 },
      observer: { latitudeDegrees: 33.8938, longitudeDegrees: 35.5018, elevationMeters: 50 },
      timeScales: { deltaTSeconds: 69.1931683, ut1MinusUtcSeconds: -0.0091683 },
    },
    expected: {
      azimuthDegrees: 186.577603832,
      elevationDegrees: 56.043568523,
      zenithDegrees: 33.956431477,
    },
    provenance: {
      sourceIds: ["jpl-horizons", "iers-c04"],
      dataSha256: "d6be29a5060c15ae94cb36883c0d47408b0cfa1151ffa33a1d1e944487a313fd",
    },
  },
  {
    id: "tromso-midnight-sun",
    comparisonKind: "independent-model",
    input: {
      instant: { epochMilliseconds: 1_718_920_800_000 },
      observer: { latitudeDegrees: 69.6492, longitudeDegrees: 18.9553, elevationMeters: 10 },
      timeScales: { deltaTSeconds: 69.1956505, ut1MinusUtcSeconds: -0.0116505 },
    },
    expected: {
      azimuthDegrees: 349.446977567,
      elevationDegrees: 3.4522055,
      zenithDegrees: 86.5477945,
    },
    provenance: {
      sourceIds: ["jpl-horizons", "iers-c04"],
      dataSha256: "842b1c0a51aa4c6a36d97fd5e1e1df2dc32d754b9cd220343ca55afad5f6b9d1",
    },
  },
  {
    id: "ushuaia-southern-summer",
    comparisonKind: "independent-model",
    input: {
      instant: { epochMilliseconds: 1_734_793_200_000 },
      observer: { latitudeDegrees: -54.8019, longitudeDegrees: -68.303, elevationMeters: 20 },
      timeScales: { deltaTSeconds: 69.135933, ut1MinusUtcSeconds: 0.048067 },
    },
    expected: {
      azimuthDegrees: 37.719970666,
      elevationDegrees: 54.313115036,
      zenithDegrees: 35.686884964,
    },
    provenance: {
      sourceIds: ["jpl-horizons", "iers-c04"],
      dataSha256: "a2e812982b95d35476eaa36f7d6400f31289e2c42110de05f13f3b61b7f0ec3b",
    },
  },
  {
    id: "golden-high-elevation-atmosphere",
    comparisonKind: "independent-model",
    input: {
      instant: { epochMilliseconds: 1_718_992_800_000 },
      observer: {
        latitudeDegrees: 39.742476,
        longitudeDegrees: -105.1786,
        elevationMeters: 1830.14,
      },
      atmosphere: { pressureMillibars: 820, temperatureCelsius: 11 },
      timeScales: { deltaTSeconds: 69.1956505, ut1MinusUtcSeconds: -0.0116505 },
    },
    expected: {
      azimuthDegrees: 136.25654929,
      elevationDegrees: 68.992918495,
      zenithDegrees: 21.007081505,
      apparentElevationDegrees: 68.9981616247571,
      apparentZenithDegrees: 21.0018383752429,
      refractionCorrectionDegrees: 0.00524312975714091,
    },
    provenance: {
      sourceIds: ["jpl-horizons", "iers-c04", "spa-report"],
      dataSha256: "015d25a7518fae19bf02d98ad0befdebc687556806c6d7c755e65fc08395fcfd",
      derivation: "Apparent values apply report Equation 42 to the independent airless elevation",
    },
  },
  {
    id: "golden-below-horizon-atmosphere",
    comparisonKind: "independent-model",
    input: {
      instant: { epochMilliseconds: 1_718_949_600_000 },
      observer: {
        latitudeDegrees: 39.742476,
        longitudeDegrees: -105.1786,
        elevationMeters: 1830.14,
      },
      atmosphere: { pressureMillibars: 820, temperatureCelsius: 11 },
      timeScales: { deltaTSeconds: 69.1956505, ut1MinusUtcSeconds: -0.0116505 },
    },
    expected: {
      azimuthDegrees: 344.135916097,
      elevationDegrees: -25.155790394,
      zenithDegrees: 115.155790394,
      apparentElevationDegrees: -25.155790394,
      apparentZenithDegrees: 115.155790394,
      refractionCorrectionDegrees: 0,
    },
    provenance: {
      sourceIds: ["jpl-horizons", "iers-c04", "spa-report"],
      dataSha256: "db0c177d788a76888675d54b538d128b2734c9976054c3547cc132298011ce64",
      derivation: "Report Equation 42 sets correction to zero below geometric elevation zero",
    },
  },
] as const;

const reportEventInput = {
  date: { year: 2003, month: 10, day: 17 },
  timeZone: "-07:00",
  location: { latitudeDegrees: 39.742476, longitudeDegrees: -105.1786 },
  timeScales: { deltaTSeconds: 67, ut1MinusUtcSeconds: 0 },
  horizons: ["sunrise-sunset"],
} as const;

export const regressionEventCases: readonly RegressionEventCase[] = [
  {
    id: "published-transit-and-crossings",
    comparisonKind: "procedure-conformance",
    input: reportEventInput,
    expectedTransitEpochMilliseconds: Date.UTC(2003, 9, 17, 18, 46, 4, 970),
    expectedHorizons: [
      {
        elevationDegrees: -0.8333,
        outcome: {
          kind: "crossings",
          ascendingEpochMilliseconds: Date.UTC(2003, 9, 17, 13, 12, 43, 460),
          descendingEpochMilliseconds: Date.UTC(2003, 9, 18, 0, 20, 19, 190),
        },
      },
    ],
    provenance: { sourceIds: ["spa-report"] },
  },
  {
    id: "beirut-standard-and-custom-horizons",
    comparisonKind: "independent-model",
    input: {
      date: { year: 2024, month: 3, day: 20 },
      timeZone: "Asia/Beirut",
      location: { latitudeDegrees: 33.8938, longitudeDegrees: 35.5018 },
      timeScales: { deltaTSeconds: 69.1931683, ut1MinusUtcSeconds: -0.0091683 },
      horizons: [
        "sunrise-sunset",
        "civil-twilight",
        "nautical-twilight",
        "astronomical-twilight",
        { elevationDegrees: 30 },
      ],
    },
    expectedTransitEpochMilliseconds: 1_710_927_919_785,
    expectedHorizons: [
      crossing(-0.8333, 1_710_906_082_477, 1_710_949_789_275),
      crossing(-6, 1_710_904_588_587, 1_710_951_285_651),
      crossing(-12, 1_710_902_845_146, 1_710_953_032_623),
      crossing(-18, 1_710_901_082_802, 1_710_954_799_440),
      crossing(30, 1_710_915_202_025, 1_710_940_660_971),
    ],
    provenance: jplEventProvenance(
      "21eadd5fed29e659a0844d76e53db14b6f09dbe55263a1178f21a0017a45b990",
    ),
  },
  {
    id: "new-york-dst-short-day",
    comparisonKind: "independent-model",
    input: {
      date: { year: 2024, month: 3, day: 10 },
      timeZone: "America/New_York",
      location: { latitudeDegrees: 40.7128, longitudeDegrees: -74.006 },
      timeScales: { deltaTSeconds: 69.1881262, ut1MinusUtcSeconds: -0.0041262 },
      horizons: ["sunrise-sunset", "civil-twilight"],
    },
    expectedTransitEpochMilliseconds: 1_710_090_365_175,
    expectedHorizons: [
      crossing(-0.8333, 1_710_069_294_330, 1_710_111_475_722),
      crossing(-6, 1_710_067_658_723, 1_710_113_114_139),
    ],
    provenance: jplEventProvenance(
      "fc89523c701c780dfd5c21c7e4ab4ae7c5f5acdba19e529dc41792d06a71e9b2",
    ),
  },
  {
    id: "new-york-dst-long-day",
    comparisonKind: "independent-model",
    input: {
      date: { year: 2024, month: 11, day: 3 },
      timeZone: "America/New_York",
      location: { latitudeDegrees: 40.7128, longitudeDegrees: -74.006 },
      timeScales: { deltaTSeconds: 69.1304087, ut1MinusUtcSeconds: 0.0535913 },
      horizons: ["sunrise-sunset", "civil-twilight"],
    },
    expectedTransitEpochMilliseconds: 1_730_651_974_518,
    expectedHorizons: [
      crossing(-0.8333, 1_730_633_360_844, 1_730_670_558_166),
      crossing(-6, 1_730_631_645_511, 1_730_672_272_554),
    ],
    provenance: jplEventProvenance(
      "9ba3ffdaf8d3f8e5304d983af0f35baacd2747c6062c1dd4260ec5b5aff71a16",
    ),
  },
  {
    id: "tromso-polar-day",
    comparisonKind: "independent-model",
    input: {
      date: { year: 2024, month: 6, day: 21 },
      timeZone: "Europe/Oslo",
      location: { latitudeDegrees: 69.6492, longitudeDegrees: 18.9553 },
      timeScales: { deltaTSeconds: 69.1956505, ut1MinusUtcSeconds: -0.0116505 },
      horizons: ["sunrise-sunset", "civil-twilight", { elevationDegrees: 50 }],
    },
    expectedTransitEpochMilliseconds: 1_718_966_765_300,
    expectedHorizons: [
      nonCrossing(-0.8333, "never-below"),
      nonCrossing(-6, "never-below"),
      nonCrossing(50, "never-above"),
    ],
    provenance: jplEventProvenance(
      "ec7876b08c193076649e4a25f5a4d4d077959897daf90faa9d3dc3a303da474d",
    ),
  },
  {
    id: "tromso-polar-night",
    comparisonKind: "independent-model",
    input: {
      date: { year: 2024, month: 12, day: 21 },
      timeZone: "Europe/Oslo",
      location: { latitudeDegrees: 69.6492, longitudeDegrees: 18.9553 },
      timeScales: { deltaTSeconds: 69.135933, ut1MinusUtcSeconds: 0.048067 },
      horizons: ["sunrise-sunset", "civil-twilight", "nautical-twilight"],
    },
    expectedTransitEpochMilliseconds: 1_734_777_746_477,
    expectedHorizons: [
      nonCrossing(-0.8333, "never-above"),
      crossing(-6, 1_734_769_891_479, 1_734_785_601_546),
      crossing(-12, 1_734_763_618_294, 1_734_791_874_742),
    ],
    provenance: jplEventProvenance(
      "43d8c00b0eeaa6fd252b6a6f9d1f8bafff93539b089cfb3154a428d0b1859c2d",
    ),
  },
  {
    id: "descending-only-civil-boundary",
    comparisonKind: "independent-model",
    input: {
      date: { year: 2024, month: 3, day: 10 },
      timeZone: "America/New_York",
      location: { latitudeDegrees: 0, longitudeDegrees: 60 },
      timeScales: { deltaTSeconds: 69.1881262, ut1MinusUtcSeconds: -0.0041262 },
      horizons: [{ elevationDegrees: 30 }],
    },
    expectedTransitEpochMilliseconds: 1_710_058_209_529,
    expectedHorizons: [
      {
        elevationDegrees: 30,
        outcome: { kind: "descending-only", descendingEpochMilliseconds: 1_710_072_588_933 },
      },
    ],
    provenance: jplEventProvenance(
      "6b2d73f836f2c4d992ccb06c1c34fa4a7d3eeb58b17682b9fcc975006e708616",
    ),
  },
  {
    id: "ascending-only-civil-boundary",
    comparisonKind: "independent-model",
    input: {
      date: { year: 2024, month: 3, day: 10 },
      timeZone: "America/New_York",
      location: { latitudeDegrees: 0, longitudeDegrees: 170 },
      timeScales: { deltaTSeconds: 69.1881262, ut1MinusUtcSeconds: -0.0041262 },
      horizons: [{ elevationDegrees: 30 }],
    },
    expectedTransitEpochMilliseconds: 1_710_118_198_703,
    expectedHorizons: [
      {
        elevationDegrees: 30,
        outcome: { kind: "ascending-only", ascendingEpochMilliseconds: 1_710_103_818_020 },
      },
    ],
    provenance: jplEventProvenance(
      "20c85187b86bc4e63e0838fd29ea201eb5a2b7676c2a139ced5800518355bc02",
    ),
  },
  {
    id: "greenwich-leap-day-events",
    comparisonKind: "independent-model",
    input: {
      date: { year: 2000, month: 2, day: 29 },
      timeZone: "UTC",
      location: { latitudeDegrees: 51.4779, longitudeDegrees: 0 },
      timeScales: { deltaTSeconds: 63.8798668, ut1MinusUtcSeconds: 0.3041332 },
      horizons: ["sunrise-sunset"],
    },
    expectedTransitEpochMilliseconds: 951_826_347_391,
    expectedHorizons: [crossing(-0.8333, 951_806_807_874, 951_845_940_035)],
    provenance: jplEventProvenance(
      "6776465b10eba9db352dc001a72826a2096e249d347a0b0ac1df6b83cc446faf",
    ),
  },
] as const;

function crossing(
  elevationDegrees: number,
  ascendingEpochMilliseconds: number,
  descendingEpochMilliseconds: number,
): ExpectedHorizonEvents {
  return {
    elevationDegrees,
    outcome: { kind: "crossings", ascendingEpochMilliseconds, descendingEpochMilliseconds },
  };
}

function nonCrossing(
  elevationDegrees: number,
  kind: "never-above" | "never-below",
): ExpectedHorizonEvents {
  return { elevationDegrees, outcome: { kind } };
}

function jplEventProvenance(dataSha256: string): CorpusProvenance {
  return {
    sourceIds: ["jpl-horizons", "iers-c04"],
    dataSha256,
    derivation: "Sun-center transit and horizon roots interpolated from the recorded JPL samples",
  };
}
