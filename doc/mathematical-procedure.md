# Focused Solar Position Mathematical Procedure

## 1. Scope and excluded capabilities

This specification defines the mathematical procedure required to calculate:

- Julian and ephemeris time arguments;
- Earth heliocentric longitude, latitude, and radius vector;
- geocentric and apparent solar coordinates;
- topocentric elevation, zenith, and azimuth for an observer;
- solar transit and ascending or descending crossings of a requested elevation;
- regular, always-above, and always-below daily outcomes.

Surface-incidence angle (report Equation 47), radiation, irradiance, and the appendix calendar-date
inverse are excluded. Equation of time (Appendix Equations A1-A2) is also excluded from the first
focused surface because no selected result requires it. Its mean-longitude checkpoint remains in the
worked example only. [Report printed pp. 11 and A-1; physical PDF pp. 17 and 23.]

## 2. Source citation and page-numbering convention

The mathematical source is Ibrahim Reda and Afshin Andreas, _Solar Position Algorithm for Solar
Radiation Applications (Revised)_, NREL/TP-560-34302, revised January 2008. Main-report citations use
the printed page number. Appendix citations use the printed `A-n` label. A physical PDF page is added
where front matter makes the number ambiguous.

The main mathematical procedure is on printed pp. 2-11 (physical PDF pp. 8-17). Daily events are on
printed pp. A-1-A-4 (physical PDF pp. 23-26), coefficient tables on A-7-A-15 (physical PDF pp. 29-37),
and the worked example on A-15-A-16 (physical PDF pp. 37-38).

## 3. Coordinate, sign, angle, and unit conventions

- Geographic longitude, `sigma`, is positive east and negative west of Greenwich.
- Geographic latitude, `phi`, is positive north and negative south of the equator.
- Observer elevation, `E`, is metres above the reference ellipsoid used by the procedure.
- Trigonometric formulae accept radians internally. Quantities explicitly labelled degrees must be
  converted to radians immediately before a trigonometric call; inverse-trigonometric results are
  converted back to degrees when the stated result is in degrees.
- Heliocentric series phases `B_i + C_i JME` are radians.
- Right ascension and longitudes are normalized to `[0, 360)` degrees unless a different range is
  stated.
- Local hour angle is positive westward. The topocentric astronomers' azimuth `Gamma` is measured
  westward from south; the final azimuth `Phi` is measured eastward from north in `[0, 360)`.
- Pressure `P` is millibars, temperature `T` is degrees Celsius, observer elevation is metres, radius
  vector `R` is astronomical units, and daily-event results are fractions of a day until converted to
  hours.

[Report abstract and printed pp. 1, 4-11; physical PDF pp. 6-7 and 10-17.]

## 4. Symbol glossary

| Symbol                         | Meaning                                                            | Unit or range         |
| ------------------------------ | ------------------------------------------------------------------ | --------------------- |
| `UTC`, `UT1`, `TAI`, `TT`      | Civil, Earth-rotation, atomic, and terrestrial time scales         | seconds or instants   |
| `Delta UT1`                    | `UT1 - UTC`                                                        | seconds               |
| `Delta T`                      | `TT - UT1`                                                         | seconds               |
| `JD`, `JDE`                    | Julian day on UT1 and ephemeris day on TT                          | days                  |
| `JC`, `JCE`, `JME`             | Julian century, ephemeris century, ephemeris millennium            | dimensionless         |
| `L`, `B`, `R`                  | Earth heliocentric longitude, latitude, radius vector              | degrees, degrees, AU  |
| `Theta`, `beta`                | Sun geocentric longitude and latitude                              | degrees               |
| `Delta psi`, `Delta epsilon`   | Nutation in longitude and obliquity                                | degrees               |
| `epsilon_0`, `epsilon`         | Mean and true obliquity                                            | arcseconds, degrees   |
| `Delta tau`, `lambda`          | Aberration correction and apparent solar longitude                 | degrees               |
| `nu_0`, `nu`                   | Mean and apparent Greenwich sidereal time                          | degrees               |
| `alpha`, `delta`               | Geocentric right ascension and declination                         | degrees               |
| `H`                            | Observer local hour angle                                          | degrees in `[0, 360)` |
| `xi`                           | Equatorial horizontal parallax                                     | degrees               |
| `Delta alpha`                  | Parallax in right ascension                                        | degrees               |
| `alpha'`, `delta'`, `H'`       | Topocentric right ascension, declination, hour angle               | degrees               |
| `e_0`, `Delta e`, `e`, `theta` | Unrefracted elevation, refraction, elevation, zenith               | degrees               |
| `Gamma`, `Phi`                 | Astronomers' and final azimuth                                     | degrees               |
| `h_c`                          | Requested daily crossing elevation                                 | degrees               |
| `m_i`, `n_i`                   | Approximate UT day fraction and TT-adjusted interpolation argument | day fraction          |

Appendix symbols are local to the appendix when they conflict with main-report symbols. [Appendix
opening note, printed p. A-1; physical PDF p. 23.]

## 5. Input values, valid ranges, and required time scales

The report states a validity interval from year -2000 through 6000 and an angular uncertainty of
approximately +/-0.0003 degrees for zenith and azimuth over that interval. It does not state numeric
valid ranges for latitude, longitude, observer elevation, pressure, temperature, `Delta T`, or custom
crossing elevation. Those ranges must be selected by the public API contract rather than invented here.

For the daily-event procedure, this focused contract restricts geographic latitude to
`-90 < phi < 90` degrees. Equation A4 is undefined at either exact geographic pole, and the report
provides no separate polar formula. Instantaneous-position inputs and their public ranges remain an API
decision; this restriction applies specifically to transit and crossing calculations.

Required relationships, in seconds, are:

$$TT = TAI + 32.184 \tag{1}$$

$$UT1 = TT - \Delta T \tag{2}$$

$$UT1 = UTC + \Delta UT1. \tag{3}$$

Therefore callers starting from UTC require both `Delta UT1` to form UT1 and `Delta T` to form TT.
The report notes that UTC is maintained within 0.9 seconds of UT1, but `Delta UT1` is observational and
may be positive or negative. [Report printed pp. 2-3, Equations 1-3; physical PDF pp. 8-9.]

## 6. Mathematical helper operations and normalization rules

`INT(x)` truncates toward zero: `INT(8.7) = 8` and `INT(-8.7) = -8`. [Report printed p. 3,
Equation 4; physical PDF p. 9.]

For a positive modulus `p`, use Euclidean normalization:

$$\operatorname{norm}_p(x) = x - p\left\lfloor\frac{x}{p}\right\rfloor,$$

which produces `[0,p)`. This is the implementation-safe form of the report's positive/negative
fraction procedure. Use `p = 360` for longitudes and right ascension, `p = 180` for the initial event
hour angle, and `p = 1` for day fractions. [Report step 3.2.6, printed p. 5; Appendix steps A.2.4 and
A.2.7, printed p. A-2; physical PDF pp. 11 and 24.]

`atan2(y,x)` must preserve the quadrant and returns radians in `[-pi, pi]`. Clamp an inverse sine or
cosine argument only when a separately justified floating-point tolerance is adopted; the report does
not authorize unconditional clamping.

Evaluate polynomials in the printed order or by Horner's method without changing coefficients. The
mathematical result is the same; repository conformance tests enforce the adopted floating-point
ceilings.

## 7. Julian and ephemeris time calculations

Let `Y`, `M`, and `D` be the UT1 calendar year, month, and decimal day. For January or February replace
`Y` by `Y - 1` and `M` by `M + 12`. Use `B = 0` through 1582-10-04 in the Julian calendar. For dates
from 1582-10-15 in the Gregorian calendar, let `A = INT(Y/100)` and
`B = 2 - A + INT(A/4)`. The report defines a ten-day calendar gap between those dates.

$$JD = INT(365.25(Y+4716)) + INT(30.6001(M+1)) + D + B - 1524.5. \tag{4}$$

If the civil input is UTC, include `Delta UT1` in its decimal day before Equation 4. If local civil
time is supplied, subtract its east-positive time-zone offset divided by 24 before the calendar-switch
test. [Report printed p. 3, Equation 4; physical PDF p. 9.]

$$JDE = JD + \frac{\Delta T}{86400}, \tag{5}$$

$$
JC = \frac{JD-2451545}{36525}, \qquad
JCE = \frac{JDE-2451545}{36525}, \qquad
JME = \frac{JCE}{10}. \tag{6-8}
$$

[Report printed p. 4, Equations 5-8; physical PDF p. 10.]

Table A4.1 checkpoints include `2000-01-01 12:00:00 UT -> JD 2451545.0`,
`1999-01-01 00:00:00 UT -> 2451179.5`, and `-4712-01-01 12:00:00 UT -> 0.0`.
[Report printed p. A-7, Table A4.1; physical PDF p. 29.]

## 8. Heliocentric stages and coefficient tables

For every row `i` of a series order `X_k`, where `X` is `L`, `B`, or `R`, calculate

$$X_{k,i} = A_i\cos(B_i + C_i JME), \qquad X_k = \sum_i X_{k,i}. \tag{9-10}$$

The argument is radians. `A` carries the table's `10^8` scale; `B` is radians and `C JME` is radians.
Then calculate

$$L_{rad} = \frac{L_0+L_1JME+L_2JME^2+L_3JME^3+L_4JME^4+L_5JME^5}{10^8}, \tag{11}$$

convert with

$$x_{deg}=x_{rad}\frac{180}{\pi}, \tag{12}$$

and normalize `L` to `[0,360)`. Apply the same series rule to `B` using orders `B0-B1`, without
normalizing the signed result, and to `R` using orders `R0-R4`, retaining the result in AU.
[Report printed pp. 4-5, Equations 9-12; Table A4.2 on printed pp. A-7-A-13; physical PDF pp. 10-11
and 29-35.]

The exact Table A4.2 transcription follows. Rows are ordered and zero-based; each value is
`row | A | B | C`.

### `L0` (64 rows)

| Row |         A |         B |          C |
| --: | --------: | --------: | ---------: |
|   0 | 175347046 |         0 |          0 |
|   1 |   3341656 | 4.6692568 | 6283.07585 |
|   2 |     34894 |    4.6261 | 12566.1517 |
|   3 |      3497 |    2.7441 |  5753.3849 |
|   4 |      3418 |    2.8289 |     3.5231 |
|   5 |      3136 |    3.6277 | 77713.7715 |
|   6 |      2676 |    4.4181 |  7860.4194 |
|   7 |      2343 |    6.1352 |  3930.2097 |
|   8 |      1324 |    0.7425 | 11506.7698 |
|   9 |      1273 |    2.0371 |    529.691 |
|  10 |      1199 |    1.1096 |  1577.3435 |
|  11 |       990 |     5.233 |   5884.927 |
|  12 |       902 |     2.045 |     26.298 |
|  13 |       857 |     3.508 |    398.149 |
|  14 |       780 |     1.179 |   5223.694 |
|  15 |       753 |     2.533 |   5507.553 |
|  16 |       505 |     4.583 |  18849.228 |
|  17 |       492 |     4.205 |    775.523 |
|  18 |       357 |      2.92 |      0.067 |
|  19 |       317 |     5.849 |  11790.629 |
|  20 |       284 |     1.899 |    796.298 |
|  21 |       271 |     0.315 |  10977.079 |
|  22 |       243 |     0.345 |   5486.778 |
|  23 |       206 |     4.806 |   2544.314 |
|  24 |       205 |     1.869 |   5573.143 |
|  25 |       202 |     2.458 |   6069.777 |
|  26 |       156 |     0.833 |    213.299 |
|  27 |       132 |     3.411 |   2942.463 |
|  28 |       126 |     1.083 |     20.775 |
|  29 |       115 |     0.645 |       0.98 |
|  30 |       103 |     0.636 |   4694.003 |
|  31 |       102 |     0.976 |  15720.839 |
|  32 |       102 |     4.267 |      7.114 |
|  33 |        99 |      6.21 |    2146.17 |
|  34 |        98 |      0.68 |     155.42 |
|  35 |        86 |      5.98 |  161000.69 |
|  36 |        85 |       1.3 |    6275.96 |
|  37 |        85 |      3.67 |    71430.7 |
|  38 |        80 |      1.81 |   17260.15 |
|  39 |        79 |      3.04 |   12036.46 |
|  40 |        75 |      1.76 |    5088.63 |
|  41 |        74 |       3.5 |    3154.69 |
|  42 |        74 |      4.68 |     801.82 |
|  43 |        70 |      0.83 |    9437.76 |
|  44 |        62 |      3.98 |    8827.39 |
|  45 |        61 |      1.82 |     7084.9 |
|  46 |        57 |      2.78 |     6286.6 |
|  47 |        56 |      4.39 |    14143.5 |
|  48 |        56 |      3.47 |    6279.55 |
|  49 |        52 |      0.19 |   12139.55 |
|  50 |        52 |      1.33 |    1748.02 |
|  51 |        51 |      0.28 |    5856.48 |
|  52 |        49 |      0.49 |    1194.45 |
|  53 |        41 |      5.37 |    8429.24 |
|  54 |        41 |       2.4 |   19651.05 |
|  55 |        39 |      6.17 |   10447.39 |
|  56 |        37 |      6.04 |   10213.29 |
|  57 |        37 |      2.57 |    1059.38 |
|  58 |        36 |      1.71 |    2352.87 |
|  59 |        36 |      1.78 |    6812.77 |
|  60 |        33 |      0.59 |   17789.85 |
|  61 |        30 |      0.44 |   83996.85 |
|  62 |        30 |      2.74 |    1349.87 |
|  63 |        25 |      3.16 |    4690.48 |

### `L1` (34 rows)

| Row |            A |        B |          C |
| --: | -----------: | -------: | ---------: |
|   0 | 628331966747 |        0 |          0 |
|   1 |       206059 | 2.678235 | 6283.07585 |
|   2 |         4303 |   2.6351 | 12566.1517 |
|   3 |          425 |     1.59 |      3.523 |
|   4 |          119 |    5.796 |     26.298 |
|   5 |          109 |    2.966 |   1577.344 |
|   6 |           93 |     2.59 |   18849.23 |
|   7 |           72 |     1.14 |     529.69 |
|   8 |           68 |     1.87 |     398.15 |
|   9 |           67 |     4.41 |    5507.55 |
|  10 |           59 |     2.89 |    5223.69 |
|  11 |           56 |     2.17 |     155.42 |
|  12 |           45 |      0.4 |      796.3 |
|  13 |           36 |     0.47 |     775.52 |
|  14 |           29 |     2.65 |       7.11 |
|  15 |           21 |     5.34 |       0.98 |
|  16 |           19 |     1.85 |    5486.78 |
|  17 |           19 |     4.97 |      213.3 |
|  18 |           17 |     2.99 |    6275.96 |
|  19 |           16 |     0.03 |    2544.31 |
|  20 |           16 |     1.43 |    2146.17 |
|  21 |           15 |     1.21 |   10977.08 |
|  22 |           12 |     2.83 |    1748.02 |
|  23 |           12 |     3.26 |    5088.63 |
|  24 |           12 |     5.27 |    1194.45 |
|  25 |           12 |     2.08 |       4694 |
|  26 |           11 |     0.77 |     553.57 |
|  27 |           10 |      1.3 |     6286.6 |
|  28 |           10 |     4.24 |    1349.87 |
|  29 |            9 |      2.7 |     242.73 |
|  30 |            9 |     5.64 |     951.72 |
|  31 |            8 |      5.3 |    2352.87 |
|  32 |            6 |     2.65 |    9437.76 |
|  33 |            6 |     4.67 |    4690.48 |

### `L2` (20 rows)

| Row |     A |      B |         C |
| --: | ----: | -----: | --------: |
|   0 | 52919 |      0 |         0 |
|   1 |  8720 | 1.0721 | 6283.0758 |
|   2 |   309 |  0.867 | 12566.152 |
|   3 |    27 |   0.05 |      3.52 |
|   4 |    16 |   5.19 |      26.3 |
|   5 |    16 |   3.68 |    155.42 |
|   6 |    10 |   0.76 |  18849.23 |
|   7 |     9 |   2.06 |  77713.77 |
|   8 |     7 |   0.83 |    775.52 |
|   9 |     5 |   4.66 |   1577.34 |
|  10 |     4 |   1.03 |      7.11 |
|  11 |     4 |   3.44 |   5573.14 |
|  12 |     3 |   5.14 |     796.3 |
|  13 |     3 |   6.05 |   5507.55 |
|  14 |     3 |   1.19 |    242.73 |
|  15 |     3 |   6.12 |    529.69 |
|  16 |     3 |   0.31 |    398.15 |
|  17 |     3 |   2.28 |    553.57 |
|  18 |     2 |   4.38 |   5223.69 |
|  19 |     2 |   3.75 |      0.98 |

### `L3` (7 rows)

| Row |   A |     B |        C |
| --: | --: | ----: | -------: |
|   0 | 289 | 5.844 | 6283.076 |
|   1 |  35 |     0 |        0 |
|   2 |  17 |  5.49 | 12566.15 |
|   3 |   3 |   5.2 |   155.42 |
|   4 |   1 |  4.72 |     3.52 |
|   5 |   1 |   5.3 | 18849.23 |
|   6 |   1 |  5.97 |   242.73 |

### `L4` (3 rows)

| Row |   A |     B |        C |
| --: | --: | ----: | -------: |
|   0 | 114 | 3.142 |        0 |
|   1 |   8 |  4.13 |  6283.08 |
|   2 |   1 |  3.84 | 12566.15 |

### `L5` (1 rows)

| Row |   A |    B |   C |
| --: | --: | ---: | --: |
|   0 |   1 | 3.14 |   0 |

### `B0` (5 rows)

| Row |   A |     B |         C |
| --: | --: | ----: | --------: |
|   0 | 280 | 3.199 | 84334.662 |
|   1 | 102 | 5.422 |  5507.553 |
|   2 |  80 |  3.88 |   5223.69 |
|   3 |  44 |   3.7 |   2352.87 |
|   4 |  32 |     4 |   1577.34 |

### `B1` (2 rows)

| Row |   A |    B |       C |
| --: | --: | ---: | ------: |
|   0 |   9 |  3.9 | 5507.55 |
|   1 |   6 | 1.73 | 5223.69 |

### `R0` (40 rows)

| Row |         A |         B |          C |
| --: | --------: | --------: | ---------: |
|   0 | 100013989 |         0 |          0 |
|   1 |   1670700 | 3.0984635 | 6283.07585 |
|   2 |     13956 |   3.05525 | 12566.1517 |
|   3 |      3084 |    5.1985 | 77713.7715 |
|   4 |      1628 |    1.1739 |  5753.3849 |
|   5 |      1576 |    2.8469 |  7860.4194 |
|   6 |       925 |     5.453 |   11506.77 |
|   7 |       542 |     4.564 |    3930.21 |
|   8 |       472 |     3.661 |   5884.927 |
|   9 |       346 |     0.964 |   5507.553 |
|  10 |       329 |       5.9 |   5223.694 |
|  11 |       307 |     0.299 |   5573.143 |
|  12 |       243 |     4.273 |  11790.629 |
|  13 |       212 |     5.847 |   1577.344 |
|  14 |       186 |     5.022 |  10977.079 |
|  15 |       175 |     3.012 |  18849.228 |
|  16 |       110 |     5.055 |   5486.778 |
|  17 |        98 |      0.89 |    6069.78 |
|  18 |        86 |      5.69 |   15720.84 |
|  19 |        86 |      1.27 |  161000.69 |
|  20 |        65 |      0.27 |   17260.15 |
|  21 |        63 |      0.92 |     529.69 |
|  22 |        57 |      2.01 |   83996.85 |
|  23 |        56 |      5.24 |    71430.7 |
|  24 |        49 |      3.25 |    2544.31 |
|  25 |        47 |      2.58 |     775.52 |
|  26 |        45 |      5.54 |    9437.76 |
|  27 |        43 |      6.01 |    6275.96 |
|  28 |        39 |      5.36 |       4694 |
|  29 |        38 |      2.39 |    8827.39 |
|  30 |        37 |      0.83 |   19651.05 |
|  31 |        37 |       4.9 |   12139.55 |
|  32 |        36 |      1.67 |   12036.46 |
|  33 |        35 |      1.84 |    2942.46 |
|  34 |        33 |      0.24 |     7084.9 |
|  35 |        32 |      0.18 |    5088.63 |
|  36 |        32 |      1.78 |     398.15 |
|  37 |        28 |      1.21 |     6286.6 |
|  38 |        28 |       1.9 |    6279.55 |
|  39 |        26 |      4.59 |   10447.39 |

### `R1` (10 rows)

| Row |      A |       B |          C |
| --: | -----: | ------: | ---------: |
|   0 | 103019 | 1.10749 | 6283.07585 |
|   1 |   1721 |  1.0644 | 12566.1517 |
|   2 |    702 |   3.142 |          0 |
|   3 |     32 |    1.02 |   18849.23 |
|   4 |     31 |    2.84 |    5507.55 |
|   5 |     25 |    1.32 |    5223.69 |
|   6 |     18 |    1.42 |    1577.34 |
|   7 |     10 |    5.91 |   10977.08 |
|   8 |      9 |    1.42 |    6275.96 |
|   9 |      9 |    0.27 |    5486.78 |

### `R2` (6 rows)

| Row |    A |      B |         C |
| --: | ---: | -----: | --------: |
|   0 | 4359 | 5.7846 | 6283.0758 |
|   1 |  124 |  5.579 | 12566.152 |
|   2 |   12 |   3.14 |         0 |
|   3 |    9 |   3.63 |  77713.77 |
|   4 |    6 |   1.87 |   5573.14 |
|   5 |    3 |   5.47 |  18849.23 |

### `R3` (2 rows)

| Row |   A |     B |        C |
| --: | --: | ----: | -------: |
|   0 | 145 | 4.273 | 6283.076 |
|   1 |   7 |  3.92 | 12566.15 |

### `R4` (1 rows)

| Row |   A |    B |       C |
| --: | --: | ---: | ------: |
|   0 |   4 | 2.56 | 6283.08 |

## 9. Geocentric and apparent solar stages

Geocentric coordinates are:

$$\Theta = \operatorname{norm}_{360}(L+180), \qquad \beta=-B. \tag{13-14}$$

[Report printed p. 5, Equations 13-14; physical PDF p. 11.]

Compute the five nutation arguments in degrees:

$$X_0=297.85036+445267.111480JCE-0.0019142JCE^2+\frac{JCE^3}{189474}, \tag{15}$$
$$X_1=357.52772+35999.050340JCE-0.0001603JCE^2-\frac{JCE^3}{300000}, \tag{16}$$
$$X_2=134.96298+477198.867398JCE+0.0086972JCE^2+\frac{JCE^3}{56250}, \tag{17}$$
$$X_3=93.27191+483202.017538JCE-0.0036825JCE^2+\frac{JCE^3}{327270}, \tag{18}$$
$$X_4=125.04452-1934.136261JCE+0.0020708JCE^2+\frac{JCE^3}{450000}. \tag{19}$$

For each of the 63 Table A4.3 rows, convert `sum_j X_j Y_ij` from degrees to radians and compute

$$\Delta\psi_i=(a_i+b_iJCE)\sin\left(\sum_{j=0}^{4}X_jY_{i,j}\right), \tag{20}$$
$$\Delta\epsilon_i=(c_i+d_iJCE)\cos\left(\sum_{j=0}^{4}X_jY_{i,j}\right). \tag{21}$$

Blank `b`, `c`, or `d` cells are zero. The row results are in `0.0001` arcseconds. Convert their sums
to degrees:

$$
\Delta\psi=\frac{\sum_i\Delta\psi_i}{36000000}, \qquad
\Delta\epsilon=\frac{\sum_i\Delta\epsilon_i}{36000000}. \tag{22-23}
$$

[Report printed pp. 6-7, Equations 15-23; Table A4.3 on printed pp. A-13-A-15; physical PDF pp. 12-13
and 35-37.]

The exact Table A4.3 transcription follows. Each row is
`row | Y0 | Y1 | Y2 | Y3 | Y4 | a | b | c | d`.

| Row |  Y0 |  Y1 |  Y2 |  Y3 |  Y4 |       a |      b |     c |    d |
| --: | --: | --: | --: | --: | --: | ------: | -----: | ----: | ---: |
|   0 |   0 |   0 |   0 |   0 |   1 | -171996 | -174.2 | 92025 |  8.9 |
|   1 |  -2 |   0 |   0 |   2 |   2 |  -13187 |   -1.6 |  5736 | -3.1 |
|   2 |   0 |   0 |   0 |   2 |   2 |   -2274 |   -0.2 |   977 | -0.5 |
|   3 |   0 |   0 |   0 |   0 |   2 |    2062 |    0.2 |  -895 |  0.5 |
|   4 |   0 |   1 |   0 |   0 |   0 |    1426 |   -3.4 |    54 | -0.1 |
|   5 |   0 |   0 |   1 |   0 |   0 |     712 |    0.1 |    -7 |    0 |
|   6 |  -2 |   1 |   0 |   2 |   2 |    -517 |    1.2 |   224 | -0.6 |
|   7 |   0 |   0 |   0 |   2 |   1 |    -386 |   -0.4 |   200 |    0 |
|   8 |   0 |   0 |   1 |   2 |   2 |    -301 |      0 |   129 | -0.1 |
|   9 |  -2 |  -1 |   0 |   2 |   2 |     217 |   -0.5 |   -95 |  0.3 |
|  10 |  -2 |   0 |   1 |   0 |   0 |    -158 |      0 |     0 |    0 |
|  11 |  -2 |   0 |   0 |   2 |   1 |     129 |    0.1 |   -70 |    0 |
|  12 |   0 |   0 |  -1 |   2 |   2 |     123 |      0 |   -53 |    0 |
|  13 |   2 |   0 |   0 |   0 |   0 |      63 |      0 |     0 |    0 |
|  14 |   0 |   0 |   1 |   0 |   1 |      63 |    0.1 |   -33 |    0 |
|  15 |   2 |   0 |  -1 |   2 |   2 |     -59 |      0 |    26 |    0 |
|  16 |   0 |   0 |  -1 |   0 |   1 |     -58 |   -0.1 |    32 |    0 |
|  17 |   0 |   0 |   1 |   2 |   1 |     -51 |      0 |    27 |    0 |
|  18 |  -2 |   0 |   2 |   0 |   0 |      48 |      0 |     0 |    0 |
|  19 |   0 |   0 |  -2 |   2 |   1 |      46 |      0 |   -24 |    0 |
|  20 |   2 |   0 |   0 |   2 |   2 |     -38 |      0 |    16 |    0 |
|  21 |   0 |   0 |   2 |   2 |   2 |     -31 |      0 |    13 |    0 |
|  22 |   0 |   0 |   2 |   0 |   0 |      29 |      0 |     0 |    0 |
|  23 |  -2 |   0 |   1 |   2 |   2 |      29 |      0 |   -12 |    0 |
|  24 |   0 |   0 |   0 |   2 |   0 |      26 |      0 |     0 |    0 |
|  25 |  -2 |   0 |   0 |   2 |   0 |     -22 |      0 |     0 |    0 |
|  26 |   0 |   0 |  -1 |   2 |   1 |      21 |      0 |   -10 |    0 |
|  27 |   0 |   2 |   0 |   0 |   0 |      17 |   -0.1 |     0 |    0 |
|  28 |   2 |   0 |  -1 |   0 |   1 |      16 |      0 |    -8 |    0 |
|  29 |  -2 |   2 |   0 |   2 |   2 |     -16 |    0.1 |     7 |    0 |
|  30 |   0 |   1 |   0 |   0 |   1 |     -15 |      0 |     9 |    0 |
|  31 |  -2 |   0 |   1 |   0 |   1 |     -13 |      0 |     7 |    0 |
|  32 |   0 |  -1 |   0 |   0 |   1 |     -12 |      0 |     6 |    0 |
|  33 |   0 |   0 |   2 |  -2 |   0 |      11 |      0 |     0 |    0 |
|  34 |   2 |   0 |  -1 |   2 |   1 |     -10 |      0 |     5 |    0 |
|  35 |   2 |   0 |   1 |   2 |   2 |      -8 |      0 |     3 |    0 |
|  36 |   0 |   1 |   0 |   2 |   2 |       7 |      0 |    -3 |    0 |
|  37 |  -2 |   1 |   1 |   0 |   0 |      -7 |      0 |     0 |    0 |
|  38 |   0 |  -1 |   0 |   2 |   2 |      -7 |      0 |     3 |    0 |
|  39 |   2 |   0 |   0 |   2 |   1 |      -7 |      0 |     3 |    0 |
|  40 |   2 |   0 |   1 |   0 |   0 |       6 |      0 |     0 |    0 |
|  41 |  -2 |   0 |   2 |   2 |   2 |       6 |      0 |    -3 |    0 |
|  42 |  -2 |   0 |   1 |   2 |   1 |       6 |      0 |    -3 |    0 |
|  43 |   2 |   0 |  -2 |   0 |   1 |      -6 |      0 |     3 |    0 |
|  44 |   2 |   0 |   0 |   0 |   1 |      -6 |      0 |     3 |    0 |
|  45 |   0 |  -1 |   1 |   0 |   0 |       5 |      0 |     0 |    0 |
|  46 |  -2 |  -1 |   0 |   2 |   1 |      -5 |      0 |     3 |    0 |
|  47 |  -2 |   0 |   0 |   0 |   1 |      -5 |      0 |     3 |    0 |
|  48 |   0 |   0 |   2 |   2 |   1 |      -5 |      0 |     3 |    0 |
|  49 |  -2 |   0 |   2 |   0 |   1 |       4 |      0 |     0 |    0 |
|  50 |  -2 |   1 |   0 |   2 |   1 |       4 |      0 |     0 |    0 |
|  51 |   0 |   0 |   1 |  -2 |   0 |       4 |      0 |     0 |    0 |
|  52 |  -1 |   0 |   1 |   0 |   0 |      -4 |      0 |     0 |    0 |
|  53 |  -2 |   1 |   0 |   0 |   0 |      -4 |      0 |     0 |    0 |
|  54 |   1 |   0 |   0 |   0 |   0 |      -4 |      0 |     0 |    0 |
|  55 |   0 |   0 |   1 |   2 |   0 |       3 |      0 |     0 |    0 |
|  56 |   0 |   0 |  -2 |   2 |   2 |      -3 |      0 |     0 |    0 |
|  57 |  -1 |  -1 |   1 |   0 |   0 |      -3 |      0 |     0 |    0 |
|  58 |   0 |   1 |   1 |   0 |   0 |      -3 |      0 |     0 |    0 |
|  59 |   0 |  -1 |   1 |   2 |   2 |      -3 |      0 |     0 |    0 |
|  60 |   2 |  -1 |  -1 |   2 |   2 |      -3 |      0 |     0 |    0 |
|  61 |   0 |   0 |   3 |   2 |   2 |      -3 |      0 |     0 |    0 |
|  62 |   2 |  -1 |   0 |   2 |   2 |      -3 |      0 |     0 |    0 |

Let `U = JME/10`. Mean obliquity in arcseconds is

$$
\begin{aligned}
\epsilon_0={}&84381.448-4680.93U-1.55U^2+1999.25U^3-51.38U^4\\
&-249.67U^5-39.05U^6+7.12U^7+27.87U^8+5.79U^9+2.45U^{10}.
\end{aligned}\tag{24}
$$

$$\epsilon=\frac{\epsilon_0}{3600}+\Delta\epsilon. \tag{25}$$

[Report printed p. 7, Equations 24-25; physical PDF p. 13.]

Continue with

$$\Delta\tau=-\frac{20.4898}{3600R}, \tag{26}$$
$$\lambda=\Theta+\Delta\psi+\Delta\tau, \tag{27}$$

$$
\nu_0=\operatorname{norm}_{360}\left(280.46061837+360.98564736629(JD-2451545)
+0.000387933JC^2-\frac{JC^3}{38710000}\right), \tag{28}
$$

$$\nu=\nu_0+\Delta\psi\cos\epsilon. \tag{29}$$

[Report printed p. 8, Equations 26-29; physical PDF p. 14.]

Geocentric right ascension and declination are

$$
\alpha=\operatorname{norm}_{360}\left[\operatorname{atan2}
(\sin\lambda\cos\epsilon-\tan\beta\sin\epsilon,\cos\lambda)\frac{180}{\pi}\right], \tag{30}
$$

$$\delta=\arcsin(\sin\beta\cos\epsilon+\cos\beta\sin\epsilon\sin\lambda)\frac{180}{\pi}. \tag{31}$$

Declination is positive north of the celestial equator. [Report printed pp. 8-9, Equations 30-31;
physical PDF pp. 14-15.]

## 10. Topocentric position and refraction

$$H=\operatorname{norm}_{360}(\nu+\sigma-\alpha). \tag{32}$$

With latitude `phi` and elevation `E`:

$$\xi=\frac{8.794}{3600R}, \tag{33}$$
$$u=\arctan(0.99664719\tan\phi), \tag{34}$$

$$
x=\cos u+\frac{E}{6378140}\cos\phi, \qquad
y=0.99664719\sin u+\frac{E}{6378140}\sin\phi. \tag{35-36}
$$

$$
\Delta\alpha=\operatorname{atan2}\left(-x\sin\xi\sin H,
\cos\delta-x\sin\xi\cos H\right)\frac{180}{\pi}, \tag{37}
$$

$$\alpha'=\alpha+\Delta\alpha, \tag{38}$$

$$
\delta'=\operatorname{atan2}\left((\sin\delta-y\sin\xi)\cos\Delta\alpha,
\cos\delta-x\sin\xi\cos H\right)\frac{180}{\pi}, \tag{39}
$$

$$H'=H-\Delta\alpha. \tag{40}$$

All trigonometric inputs in Equations 33-40 are radians after conversion. [Report printed pp. 9-10,
Equations 32-40; physical PDF pp. 15-16.]

Unrefracted elevation is

$$e_0=\arcsin(\sin\phi\sin\delta'+\cos\phi\cos\delta'\cos H')\frac{180}{\pi}. \tag{41}$$

For `e_0 >= 0` degrees, the report's refraction correction is

$$
\Delta e=\frac{P}{1010}\frac{283}{273+T}
\frac{1.02}{60\tan\left(e_0+\frac{10.3}{e_0+5.11}\right)}, \tag{42}
$$

where the tangent argument is converted from degrees to radians. For `e_0 < 0`, the report explicitly
sets `Delta e = 0`. Then

$$e=e_0+\Delta e, \qquad \theta=90-e. \tag{43-44}$$

The astronomers' and final azimuths are

$$
\Gamma=\operatorname{norm}_{360}\left[\operatorname{atan2}
(\sin H',\cos H'\sin\phi-\tan\delta'\cos\phi)\frac{180}{\pi}\right], \tag{45}
$$

$$\Phi=\operatorname{norm}_{360}(\Gamma+180). \tag{46}$$

[Report printed pp. 10-11, Equations 41-46; physical PDF pp. 16-17.]

## 11. Transit and horizon-crossing procedure

The appendix's standard crossing elevation is `h_c = -0.8333` degrees, comprising 0.5667 degrees of
typical atmospheric refraction plus a 0.26667 degree solar radius. For an arbitrary requested horizon,
substitute that elevation for `h_c` in Equations A4 and A14. The report gives no valid range or
atmospheric model for custom values. [Appendix printed p. A-1; physical PDF p. 23.]

For the selected UT1 calendar day:

1. At 0 UT1, compute apparent Greenwich sidereal time `nu` with Equation 29.
2. Compute `alpha` and `delta` at exactly 0 TT for the TT calendar dates one day before, the day of
   interest, and one day after. Denote them `alpha_-1, alpha_0, alpha_+1` and similarly for `delta`.
3. Form the approximate transit day fraction

   $$m_0=\frac{\alpha_0-\sigma-\nu}{360}. \tag{A3}$$

   Normalize `m_0` to `[0,1)` so it identifies one UT1 event cycle.

4. Let

   $$q=\frac{\sin h_c-\sin\phi\sin\delta_0}{\cos\phi\cos\delta_0}. $$

   If `|q| < 1`, calculate

   $$H_0=\arccos(q)\frac{180}{\pi} \quad\text{and normalize to }[0,180). \tag{A4}$$

   Then

   $$m_1=m_0-\frac{H_0}{360}, \qquad m_2=m_0+\frac{H_0}{360}. \tag{A5-A6}$$

5. The report normalizes `m_0`, `m_1`, and `m_2` to `[0,1)` for interpolation. For each directional
   crossing, retain the whole-day offset of the unnormalized `m_i` from step 4 and let
   `bar m_i = norm_1(m_i)`. For transit, `bar m_0 = m_0`. Use the normalized `bar m_i` for Equations
   A7-A12:

   $$\nu_i=\nu+360.985647\bar m_i, \tag{A7}$$
   $$n_i=\bar m_i+\frac{\Delta T}{86400}. \tag{A8}$$

6. For right ascension, let `a = alpha_0-alpha_-1`, `b = alpha_+1-alpha_0`, and `c=b-a`.
   For declination use primed analogues. If the absolute value of `a`, `a'`, `b`, or `b'` is greater
   than 2 degrees, normalize that difference with modulus 1 as stated by Appendix step A.2.10. Then

   $$\alpha'_i=\alpha_0+\frac{n_i(a+b+cn_i)}{2}, \tag{A9}$$
   $$\delta'_i=\delta_0+\frac{n_i(a'+b'+c'n_i)}{2}. \tag{A10}$$

7. Calculate

   $$H'_i=\nu_i+\sigma-\alpha'_i \tag{A11}$$

   and normalize it to `[-180,180]`, preserving the quadrant, then

   $$
   h_i=\arcsin(\sin\phi\sin\delta'_i+\cos\phi\cos\delta'_i\cos H'_i)
   \frac{180}{\pi}. \tag{A12}
   $$

8. Correct the transit and crossings once:

   $$T_{transit}=m_0-\frac{H'_0}{360}, \tag{A13}$$

   $$
   T_{asc}=m_1+\frac{h_1-h_c}
   {360\cos\delta'_1\cos\phi\sin H'_1}, \tag{A14}
   $$

   and use Equation A14 with suffix `2` for the descending crossing. In Equation A14, `m_1` and `m_2`
   are the offset-bearing fractions from step 4; `h_i`, `delta'_i`, and `H'_i` were evaluated with
   their normalized interpolation fractions. Do not normalize a corrected event fraction before
   converting it to an instant. Anchor it to the selected UT1 calendar day, apply `UT1 - UTC`, and
   select the resulting UTC instant against the actual start and end of the requested local civil day.
   This preserves a legitimate crossing on an adjacent UT1 date while still using normalized
   interpolation arguments.

[Appendix printed pp. A-1-A-4, Equations A3-A14; physical PDF pp. 23-26.]

## 12. Non-crossing and boundary behavior

The daily-event procedure is defined only for `-90 < phi < 90` degrees. Within that domain, the value
of `q` in step 4 distinguishes outcomes:

- `q >= 1`: the Sun never rises above the requested elevation. At `q = 1` it touches the requested
  elevation at its daily maximum, but no ascending or descending crossing exists.
- `q <= -1`: the Sun never falls below the requested elevation. At `q = -1` it touches the requested
  elevation at its daily minimum, but no ascending or descending crossing exists.
- `|q| < 1`: regular ascending and descending crossings exist.

The report says an out-of-range arccos argument means always above or below, but does not label the two
signs. The classification above follows directly from Equation A4 when `cos(phi) cos(delta_0) > 0`.
At geographic poles that denominator is zero; this focused contract excludes those inputs rather than
inventing an unreported formula. Equation A14 has a singular correction at a tangent, so this contract
treats equality as a non-crossing tangent contact and does not evaluate Equation A14 for it. An
unexpected zero or non-finite Equation A14 denominator for an otherwise regular crossing produces
`SolarCalculationError`.

The ten omitted Gregorian-reform dates are not valid inputs to Equation 4 under the report's calendar
statement. All normalization intervals are half-open except `H'_i`, whose stated event range includes
both endpoints but represents the same meridian direction at `-180` and `180`.

## 13. Worked-example checkpoints

For 2003-10-17 12:30:30 local standard time at time zone `-7`, longitude `-105.1786` degrees,
latitude `39.742476` degrees, elevation `1830.14 m`, pressure `820 mbar`, temperature `11 C`, and
`Delta T = 67 s`, Table A5.1 gives these in-scope checkpoints:

| Quantity                       |                                                               Published value |
| ------------------------------ | ----------------------------------------------------------------------------: |
| `JD`                           |                                                              `2452930.312847` |
| `L0, L1, L2`                   |                     `172067561.526586`, `628332010650.051147`, `61368.682493` |
| `L3, L4, L5`                   |                                      `-26.902819`, `-121.279536`, `-0.999999` |
| `L`                            |                                                           `24.0182616917 deg` |
| `B0, B1, B`                    |                                `-176.502688`, `3.067582`, `-0.0001011219 deg` |
| `R0, R1, R2, R3, R4`           | `99653849.037796`, `100378.567146`, `-1140.953507`, `-141.115419`, `1.232361` |
| `R`                            |                                                             `0.9965422974 AU` |
| `Theta, beta`                  |                                      `204.0182616917 deg`, `0.0001011219 deg` |
| `Delta psi, Delta epsilon`     |                                           `-0.00399840 deg`, `0.00166657 deg` |
| `epsilon, lambda`              |                                         `23.440465 deg`, `204.0085519281 deg` |
| `alpha, delta`                 |                                               `202.22741 deg`, `-9.31434 deg` |
| `H, H'`                        |                                               `11.105900 deg`, `11.10629 deg` |
| `alpha', delta'`               |                                              `202.22704 deg`, `-9.316179 deg` |
| `theta, Phi`                   |                                               `50.11162 deg`, `194.34024 deg` |
| Transit                        |                                                              `18:46:04.97 UT` |
| Ascending, descending crossing |                                            `13:12:43.46 UT`, `00:20:19.19 UT` |

[Appendix printed pp. A-15-A-16, Table A5.1; physical PDF pp. 37-38.]

Table A2.1 separately reports three Greenwich comparisons and a maximum difference of 15.4 seconds
against source data recorded only to one-minute resolution. That is a comparison-resolution result,
not a physical event-time uncertainty guarantee. [Appendix printed p. A-4; physical PDF p. 26.]

## 14. Implementation checklist

- Accept or derive UT1 and TT explicitly; do not use UTC as UT1 without `Delta UT1`.
- Use truncation toward zero in Equation 4 and enforce the stated calendar split.
- Preserve every coefficient value, row order, series order, and `10^8` scale.
- Convert degrees to radians only at trigonometric boundaries and convert inverse results back.
- Use `atan2` with the numerator and denominator in the printed order.
- Normalize event fractions for interpolation while retaining their whole-day offsets for final UTC
  instants.
- Use the report's negative `51.38 U^4` mean-obliquity term.
- Set instantaneous refraction to zero for unrefracted elevation below zero.
- Build event interpolation nodes at 0 TT; apply `Delta T` once through `n_i`.
- Restrict the report-derived daily-event procedure to `-90 < phi < 90` degrees.
- Produce directional crossings only for `|q| < 1`; classify `q >= 1` as never above and `q <= -1`
  as never below, including tangent equality.
- Verify the Table A4.1 Julian dates and every in-scope Table A5.1 checkpoint before adding broader
  regression data.
- Report floating-point divergence separately from the report's physical angular uncertainty and from
  atmosphere- and horizon-driven event uncertainty.

## 15. Product and numerical decisions

The public package resolves the product choices that were intentionally outside the mathematical
extraction:

1. Physical-input and custom-horizon ranges are defined in the [API reference](api.md).
2. Exact tangent contacts use the non-crossing classifications described above. An unexpected zero
   or non-finite Equation A14 correction denominator produces `SolarCalculationError`.
3. Public civil dates use the proleptic Gregorian calendar rather than the report's historical
   Julian/Gregorian switch.

These product decisions do not change the extracted equations, the strict non-polar event domain, or
the tangent classification. The [conformance record](conformance.md) reports the published checkpoints,
independently sourced corpus evidence, and measured divergence ceilings.
