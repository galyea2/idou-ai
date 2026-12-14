/* 天体の位置計算（暦）
   座標系（three.js の世界座標）：赤道座標をそのまま使う。
     +X ＝ 春分点の方向（赤経0h, 赤緯0°）
     +Y ＝ 天の北極
     -Z ＝ 赤経6hの方向
   eq(赤経度, 赤緯度) がその向きの単位ベクトル。恒星データ（HYG）も同じ向き。 */
export const PI = Math.PI, D2R = PI / 180;
export const AU_KM = 149597870.7;          // 1天文単位（km）
export const PC_AU = 206264.806;           // 1パーセク（天文単位）
export const LY_AU = 63241.077;            // 1光年（天文単位）
export const MPC_AU = PC_AU * 1e6;         // 1メガパーセク（天文単位）
export const LY_PER_PC = 3.26156;

/** 赤経・赤緯（度）→ 単位ベクトル [x,y,z] */
export function eqArr(raDeg, decDeg) {
  const a = raDeg * D2R, d = decDeg * D2R;
  return [Math.cos(d) * Math.cos(a), Math.sin(d), -Math.cos(d) * Math.sin(a)];
}

/** ユリウス日 */
export const jd = (date) => date.getTime() / 86400000 + 2440587.5;

/** グリニッジ平均恒星時（ラジアン） */
export function gmst(J) {
  const T = (J - 2451545) / 36525;
  const g = 280.46061837 + 360.98564736629 * (J - 2451545) + 0.000387933 * T * T - T * T * T / 38710000;
  return (((g % 360) + 360) % 360) * D2R;
}

const EPS = 23.43928 * D2R; // 黄道傾斜角（J2000）
/** 黄道座標 [x,y,z]（z＝黄道北極）→ 世界座標 */
export function eclToWorld(x, y, z) {
  const X = x, Y = y * Math.cos(EPS) - z * Math.sin(EPS), Z = y * Math.sin(EPS) + z * Math.cos(EPS);
  return [X, Z, -Y];
}

/* 惑星の軌道要素（JPL「Approximate Positions of the Planets」表1、1800–2050年用）
   [a, a', e, e', I, I', L, L', 近日点黄経ϖ, ϖ', 昇交点黄経Ω, Ω']（AU・度、'は1世紀あたりの変化） */
const EL = {
  mercury: [0.38709927, 0.00000037, 0.20563593, 0.00001906, 7.00497902, -0.00594749, 252.25032350, 149472.67411175, 77.45779628, 0.16047689, 48.33076593, -0.12534081],
  venus:   [0.72333566, 0.00000390, 0.00677672, -0.00004107, 3.39467605, -0.00078890, 181.97909950, 58517.81538729, 131.60246718, 0.00268329, 76.67984255, -0.27769418],
  earth:   [1.00000261, 0.00000562, 0.01671123, -0.00004392, -0.00001531, -0.01294668, 100.46457166, 35999.37244981, 102.93768193, 0.32327364, 0, 0],
  mars:    [1.52371034, 0.00001847, 0.09339410, 0.00007882, 1.84969142, -0.00813131, -4.55343205, 19140.30268499, -23.94362959, 0.44441088, 49.55953891, -0.29257343],
  jupiter: [5.20288700, -0.00011607, 0.04838624, -0.00013253, 1.30439695, -0.00183714, 34.39644051, 3034.74612775, 14.72847983, 0.21252668, 100.47390909, 0.20469106],
  saturn:  [9.53667594, -0.00125060, 0.05386179, -0.00050991, 2.48599187, 0.00193609, 49.95424423, 1222.49362201, 92.59887831, -0.41897216, 113.66242448, -0.28867794],
  uranus:  [19.18916464, -0.00196176, 0.04725744, -0.00004397, 0.77263783, -0.00242939, 313.23810451, 428.48202785, 170.95427630, 0.40805281, 74.01692503, 0.04240589],
  neptune: [30.06992276, 0.00026291, 0.00859048, 0.00005105, 1.77004347, 0.00035372, -55.12002969, 218.45945325, 44.96476227, -0.32241464, 131.78422574, -0.00508664],
};
export const PLANET_NAMES = Object.keys(EL);

function elements(name, J) {
  const T = (J - 2451545) / 36525, e = EL[name], v = (i) => e[i] + e[i + 1] * T;
  return { a: v(0), e: v(2), I: v(4) * D2R, L: v(6) * D2R, w: v(8) * D2R, O: v(10) * D2R };
}
function keplerPos(k, M) {
  let E = M + k.e * Math.sin(M);
  for (let i = 0; i < 8; i++) E -= (E - k.e * Math.sin(E) - M) / (1 - k.e * Math.cos(E));
  const xp = k.a * (Math.cos(E) - k.e), yp = k.a * Math.sqrt(1 - k.e * k.e) * Math.sin(E);
  const om = k.w - k.O, cO = Math.cos(k.O), sO = Math.sin(k.O), co = Math.cos(om), so = Math.sin(om), cI = Math.cos(k.I), sI = Math.sin(k.I);
  return [(co * cO - so * sO * cI) * xp + (-so * cO - co * sO * cI) * yp,
          (co * sO + so * cO * cI) * xp + (-so * sO + co * cO * cI) * yp,
          (so * sI) * xp + (co * sI) * yp];
}
/** 惑星の太陽中心の位置（世界座標・AU）。earth は地球・月の重心 */
export function planetPos(name, J) {
  const k = elements(name, J);
  const M = ((k.L - k.w) % (2 * PI) + 2 * PI) % (2 * PI);
  return eclToWorld(...keplerPos(k, M));
}
/** 軌道を一周ぶん（世界座標・AU）の点列で */
export function orbitPoints(name, J, n = 512) {
  const k = elements(name, J), out = [];
  for (let i = 0; i <= n; i++) out.push(eclToWorld(...keplerPos(k, (i / n) * 2 * PI)));
  return out;
}

/** 月の地球中心の位置（世界座標・AU）。天文年鑑の簡易式（誤差は角度で0.3°ほど） */
export function moonGeo(J) {
  const T = (J - 2451545) / 36525, s = (a, b) => Math.sin((a + b * T) * D2R), c = (a, b) => Math.cos((a + b * T) * D2R);
  const L = (218.32 + 481267.881 * T) + 6.29 * s(134.9, 477198.85) - 1.27 * s(259.2, -413335.38) + 0.66 * s(235.7, 890534.23)
          + 0.21 * s(269.9, 954397.70) - 0.19 * s(357.5, 35999.05) - 0.11 * s(186.6, 966404.05);
  const B = 5.13 * s(93.3, 483202.03) + 0.28 * s(228.2, 960400.87) - 0.28 * s(318.3, 6003.18) - 0.17 * s(217.6, -407332.20);
  const P = 0.9508 + 0.0518 * c(134.9, 477198.85) + 0.0095 * c(259.2, -413335.38) + 0.0078 * c(235.7, 890534.23) + 0.0028 * c(269.9, 954397.70);
  const r = 6378.14 / Math.sin(P * D2R) / AU_KM, l = L * D2R, b = B * D2R;
  return eclToWorld(r * Math.cos(b) * Math.cos(l), r * Math.cos(b) * Math.sin(l), r * Math.sin(b));
}

/* 自転（IAU WGCCRE の値）：北極の赤経・赤緯、本初子午線の角 W = W0 + Wd×(J2000からの日数) */
export const ROT = {
  sun:     [286.13, 63.87, 84.176, 14.1844],
  mercury: [281.01, 61.41, 329.5469, 6.1385025],
  venus:   [272.76, 67.16, 160.20, -1.4813688],
  mars:    [317.68, 52.89, 176.630, 350.89198226],
  jupiter: [268.057, 64.495, 284.95, 870.536],
  saturn:  [40.589, 83.537, 38.90, 810.7939024],
  uranus:  [257.311, -15.175, 203.81, -501.1600928],
  neptune: [299.36, 43.46, 249.978, 541.1397757],
};
/* 半径（km） */
export const RADIUS_KM = { sun: 695700, mercury: 2439.7, venus: 6051.8, earth: 6371.0, moon: 1737.4, mars: 3389.5, jupiter: 69911, saturn: 58232, uranus: 25362, neptune: 24622 };
