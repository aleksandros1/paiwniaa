
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Float, Lightformer, OrbitControls, Sparkles } from "@react-three/drei";
import { Bloom, EffectComposer, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/* ───────────────────────── constants & math helpers ───────────────────────── */
const DEG = Math.PI / 180;
const GOLDEN_ANGLE = 2.399963229728653;

// Port of Kavala, Greece — September 21, 2026, 22:30 EEST (19:30 UTC)
const KAVALA_LAT = 40.9396;
const KAVALA_LON = 24.4069;
const EVENT_UTC_MS = Date.UTC(2026, 8, 21, 19, 30, 0);
const VIEW_AZ_DEG = 198;

// Verified J2000 bright stars (ra hours, dec deg, visual mag, hex color)
const CATALOG_STARS = [
  { name: "Vega", ra: 18.6156, dec: 38.7837, mag: 0.03, col: "#dbeaff" },
  { name: "Capella", ra: 5.2782, dec: 45.998, mag: 0.08, col: "#fff1c7" },
  { name: "Altair", ra: 19.8464, dec: 8.8683, mag: 0.76, col: "#edf4ff" },
  { name: "Fomalhaut", ra: 22.9608, dec: -29.6222, mag: 1.16, col: "#e4efff" },
  { name: "Deneb", ra: 20.6905, dec: 45.2803, mag: 1.25, col: "#eef4ff" },
  { name: "Polaris", ra: 2.5303, dec: 89.2641, mag: 1.98, col: "#fff4d8" },
  { name: "Alpheratz", ra: 0.1397, dec: 29.0833, mag: 2.07, col: "#cfe0ff" },
  { name: "Schedar", ra: 0.675, dec: 56.5333, mag: 2.24, col: "#ffd6a1" },
  { name: "Gamma Cas", ra: 0.945, dec: 60.7167, mag: 2.47, col: "#c8dfff" },
  { name: "Markab", ra: 23.0793, dec: 15.2127, mag: 2.49, col: "#dbe8ff" },
  { name: "Albireo", ra: 19.512, dec: 27.9597, mag: 3.1, col: "#ffd9a8" },
  { name: "IC 5146", ra: 21.8913, dec: 47.2669, mag: 4.5, col: "#ff9bc6" },
];

const SUMMER_TRIANGLE = [
  [0, 2],
  [2, 4],
  [4, 0],
];

/* ───────────────────────── curated floral palettes ───────────────────────── */
const PALETTES = {
  rose: {
    label: "Ροζ Αστερόσκονη",
    swatch: ["#b82e63", "#ffd4e5"],
    species: [
      ["#b82e63", "#ffd4e5", "#fff1f6"],
      ["#630b34", "#df4888", "#ffb6d5"],
      ["#cc8ea4", "#fff2ed", "#ffffff"],
      ["#c0404c", "#ffa59a", "#ffe4d8"],
      ["#6d3b8f", "#e6c7ff", "#fbf0ff"],
      ["#9c2452", "#ffcfe3", "#ffe8f2"],
      ["#b68899", "#fff4f0", "#ffffff"],
      ["#c45b6e", "#ffdfc9", "#fff3eb"],
      ["#591642", "#e57ab7", "#ffd2ed"],
      ["#7b64a6", "#efe5ff", "#ffffff"],
      ["#c87ea0", "#fff0f6", "#ffffff"],
      ["#9c3e68", "#ffe0ed", "#fff5fa"],
      ["#c9b5b8", "#fffaf5", "#ffffff"],
    ],
    sss: "#ff9ac6",
    sheen: "#ffe3f1",
    wrap: "#ead9e8",
    lining: "#f1bdd6",
    tissue: "#fff4fa",
    skirt: "#dfc8df",
    foil: "#f0c7a4",
    satin: "#c62368",
    satinSheen: "#ffb5d8",
    noteTop: "#fff4f8",
    noteBot: "#f2d6e4",
    noteInk: "#761942",
    noteLine: "#c48a6c",
    falling: ["#ff94c4", "#ffcce3", "#e2c2ff", "#ffdfef", "#f8a8d8"],
    sparklesA: "#ffd0e9",
    sparklesB: "#c7aaff",
    accentA: "#ff85bc",
    accentB: "#a46dff",
    rim: "#c2a0ff",
  },
  ivory: {
    label: "Ιβουάρ Σελήνη",
    swatch: ["#c7a69a", "#fffaf2"],
    species: [
      ["#c9a69f", "#fff4eb", "#ffffff"],
      ["#b07c86", "#f7dce0", "#fff7f5"],
      ["#d4beab", "#fffaf2", "#ffffff"],
      ["#c48e82", "#ffe6d9", "#fffaf5"],
      ["#a89ab0", "#eee6f2", "#fcfaff"],
      ["#bfa09e", "#fff2ec", "#ffffff"],
      ["#c9baad", "#fffaf2", "#ffffff"],
      ["#c99482", "#ffe9d6", "#fff8f0"],
      ["#9a7482", "#ecd4dc", "#fff4f7"],
      ["#9ea3b8", "#f0f2f8", "#ffffff"],
      ["#ccb5b4", "#fff4f2", "#ffffff"],
      ["#c4a29e", "#fff0ea", "#ffffff"],
      ["#d4cbc2", "#fffcf8", "#ffffff"],
    ],
    sss: "#ffe2d1",
    sheen: "#fff7ef",
    wrap: "#f0e8df",
    lining: "#e6cfc3",
    tissue: "#fffdf9",
    skirt: "#e2d7cb",
    foil: "#f2d6a6",
    satin: "#b08a73",
    satinSheen: "#f2dfd0",
    noteTop: "#fffbf5",
    noteBot: "#ede0d2",
    noteInk: "#664636",
    noteLine: "#bf9966",
    falling: ["#fff6ec", "#f3ddd3", "#e7dce6", "#ffebe1", "#efe6d8"],
    sparklesA: "#fff1df",
    sparklesB: "#d9d8f5",
    accentA: "#f2c6a6",
    accentB: "#b5a6db",
    rim: "#d6dcff",
  },
  crimson: {
    label: "Βελούδινη Πορφύρα",
    swatch: ["#590826", "#d94f82"],
    species: [
      ["#570924", "#d6457a", "#ffb3ce"],
      ["#380318", "#9e1c4d", "#eb7aa4"],
      ["#7c294b", "#f2b8cb", "#ffeaf1"],
      ["#6e1222", "#d94f56", "#ffc2b8"],
      ["#3f1045", "#a34ca6", "#ebbaff"],
      ["#4f0823", "#cf4d7d", "#ffbfd6"],
      ["#7d3955", "#f0c9d7", "#fff0f5"],
      ["#6b1031", "#db5c83", "#ffd1de"],
      ["#360725", "#942b6a", "#e69ec9"],
      ["#4e2a61", "#bd9cd4", "#f1e3fa"],
      ["#7a2648", "#e8a5be", "#ffe6ef"],
      ["#661233", "#e084a6", "#ffd9e7"],
      ["#8c586d", "#f5dce5", "#fff7fa"],
    ],
    sss: "#ff669c",
    sheen: "#ffb8d1",
    wrap: "#dfd0db",
    lining: "#9e496a",
    tissue: "#fcecf2",
    skirt: "#cfbecb",
    foil: "#e8c08e",
    satin: "#7a0e34",
    satinSheen: "#ff8ab5",
    noteTop: "#fcf0f4",
    noteBot: "#ebd1dc",
    noteInk: "#570d2b",
    noteLine: "#ba8a5c",
    falling: ["#c92e64", "#ff87b2", "#a34788", "#f0bdd0", "#8f1940"],
    sparklesA: "#ff9bc0",
    sparklesB: "#c985e0",
    accentA: "#ff5c93",
    accentB: "#9b4dff",
    rim: "#b482ff",
  },
  coral: {
    label: "Κοραλλί Αυγή",
    swatch: ["#bf3c47", "#ffc6b3"],
    species: [
      ["#bf3c47", "#ffb199", "#ffede6"],
      ["#8c1f35", "#eb6a6e", "#ffd4cf"],
      ["#d48375", "#ffebe0", "#fff9f5"],
      ["#c44b35", "#ffaa7d", "#ffe8d6"],
      ["#ab4868", "#f7b5c3", "#ffecf0"],
      ["#ab3542", "#ffb8a6", "#ffede8"],
      ["#cc8f7e", "#ffece0", "#fff9f5"],
      ["#c45345", "#ffc9ad", "#fff0e6"],
      ["#912c40", "#ed828d", "#ffdde0"],
      ["#b57e8a", "#fae3e6", "#ffffff"],
      ["#cc6e62", "#ffe0d4", "#fff7f2"],
      ["#b3464b", "#ffc4ba", "#fff0ed"],
      ["#cca89d", "#fff5f0", "#ffffff"],
    ],
    sss: "#ffaa8a",
    sheen: "#ffe5d6",
    wrap: "#f3e3da",
    lining: "#edb6a6",
    tissue: "#fff6f0",
    skirt: "#e6cfc3",
    foil: "#f5caa8",
    satin: "#c44552",
    satinSheen: "#ffc2b8",
    noteTop: "#fff6f0",
    noteBot: "#f4ddd0",
    noteInk: "#7a2a33",
    noteLine: "#c48a68",
    falling: ["#ff8f7d", "#ffc9b8", "#ffabc0", "#ffe8d9", "#f29180"],
    sparklesA: "#ffc8b0",
    sparklesB: "#ffb8d8",
    accentA: "#ff8c73",
    accentB: "#ff7ab3",
    rim: "#ffa6b8",
  },
  lavender: {
    label: "Λιλά Νεφέλωμα",
    swatch: ["#592da1", "#e5d1ff"],
    species: [
      ["#5e349e", "#d9bfff", "#f7f0ff"],
      ["#3e196e", "#a46ee3", "#e6d4ff"],
      ["#9d89c4", "#f0eaff", "#ffffff"],
      ["#7b3b8c", "#e6b8f2", "#fceeff"],
      ["#463c9e", "#bec2ff", "#f0f2ff"],
      ["#5b3291", "#d4bbf5", "#f5edff"],
      ["#9c8cba", "#eee8fa", "#ffffff"],
      ["#7949a8", "#dfc7fa", "#f8f2ff"],
      ["#461f6e", "#b87ee0", "#edd9fa"],
      ["#4b61a8", "#d2dcff", "#f7f9ff"],
      ["#8458a8", "#ebd9fa", "#fbf7ff"],
      ["#693b94", "#d9bff2", "#f6edff"],
      ["#aba1bf", "#f5f2fc", "#ffffff"],
    ],
    sss: "#c49cff",
    sheen: "#ede0ff",
    wrap: "#e4dcf0",
    lining: "#bfa9e0",
    tissue: "#f8f5ff",
    skirt: "#d2c8e3",
    foil: "#dce3f2",
    satin: "#6836ad",
    satinSheen: "#d8bdff",
    noteTop: "#f7f3ff",
    noteBot: "#e3d6f2",
    noteInk: "#3b1c63",
    noteLine: "#917db8",
    falling: ["#c29eff", "#e5d4ff", "#a8b8ff", "#f2dcff", "#9b6ee0"],
    sparklesA: "#d8c4ff",
    sparklesB: "#a8c7ff",
    accentA: "#b280ff",
    accentB: "#78a6ff",
    rim: "#9ec2ff",
  },
};

const PALETTE_ORDER = ["rose", "ivory", "crimson", "coral", "lavender"];

const mulberry32 = (seed) => {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);

const dirSpherical = (theta, phi) =>
  V(Math.sin(theta) * Math.cos(phi), Math.cos(theta), Math.sin(theta) * Math.sin(phi));

const orientAlong = (d, roll = 0) =>
  new THREE.Quaternion()
    .setFromUnitVectors(UP, d.clone().normalize())
    .multiply(new THREE.Quaternion().setFromAxisAngle(UP, roll));

function prepGeo(src, matrix, color) {
  const g = src.index ? src.toNonIndexed() : src.clone();
  if (!g.attributes.normal) g.computeVertexNormals();
  const count = g.attributes.position.count;
  if (!g.attributes.uv) {
    g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }
  if (color) {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = color.r;
      arr[i * 3 + 1] = color.g;
      arr[i * 3 + 2] = color.b;
    }
    g.setAttribute("color", new THREE.BufferAttribute(arr, 3));
  } else if (!g.attributes.color) {
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(count * 3).fill(1), 3));
  }
  if (!g.attributes.aMix) {
    const mix = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      mix[i * 3] = 0.5;
      mix[i * 3 + 1] = 0;
      mix[i * 3 + 2] = 1;
    }
    g.setAttribute("aMix", new THREE.BufferAttribute(mix, 3));
  }
  Object.keys(g.attributes).forEach((k) => {
    if (k !== "position" && k !== "normal" && k !== "uv" && k !== "color" && k !== "aMix") {
      g.deleteAttribute(k);
    }
  });
  if (matrix) g.applyMatrix4(matrix);
  return g;
}

function safeMerge(list, keepColorMix = false) {
  const valid = list.filter(Boolean);
  if (!valid.length) return new THREE.BufferGeometry();
  const merged = mergeGeometries(valid, false);
  valid.forEach((g) => g.dispose());
  if (!merged) return new THREE.BufferGeometry();
  if (keepColorMix && merged.attributes.aMix) {
    merged.userData.colorMix = new Float32Array(merged.attributes.aMix.array);
  }
  if (merged.attributes.aMix) merged.deleteAttribute("aMix");
  return merged;
}

function applyPaletteToSpecies(species, palette) {
  const c0 = new THREE.Color();
  const c1 = new THREE.Color();
  const cEdge = new THREE.Color();
  const tmp = new THREE.Color();

  species.forEach((sp, idx) => {
    const mix = sp.petalGeo?.userData?.colorMix;
    const colAttr = sp.petalGeo?.attributes?.color;
    const triple = palette.species[idx];
    if (!mix || !colAttr || !triple) return;

    c0.set(triple[0]);
    c1.set(triple[1]);
    cEdge.set(triple[2]);
    const arr = colAttr.array;

    for (let i = 0; i < arr.length; i += 3) {
      const mid = mix[i];
      const edge = mix[i + 1];
      const tone = mix[i + 2];
      tmp.copy(c0).lerp(c1, mid);
      if (edge > 0) tmp.lerp(cEdge, edge);
      tmp.multiplyScalar(tone);
      arr[i] = tmp.r;
      arr[i + 1] = tmp.g;
      arr[i + 2] = tmp.b;
    }
    colAttr.needsUpdate = true;
  });
}

/* ───────────────────────── astronomy helpers ───────────────────────── */
function getLSTDeg(utcMs, lonDeg) {
  const jd = utcMs / 86400000 + 2440587.5;
  const d = jd - 2451545.0;
  let gmst = 280.46061837 + 360.98564736629 * d;
  gmst = ((gmst % 360) + 360) % 360;
  return (((gmst + lonDeg) % 360) + 360) % 360;
}

function eqToSceneDir(raHours, decDeg, lstDeg, latDeg, viewAzDeg, radius = 1) {
  const raDeg = raHours * 15;
  const ha = (lstDeg - raDeg) * DEG;
  const dec = decDeg * DEG;
  const lat = latDeg * DEG;
  const sinAlt = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(ha);
  const alt = Math.asin(THREE.MathUtils.clamp(sinAlt, -1, 1));
  const cosAzNum = Math.sin(dec) - Math.sin(lat) * sinAlt;
  const sinAzNum = -Math.cos(dec) * Math.sin(ha);
  const az = Math.atan2(sinAzNum, cosAzNum) - viewAzDeg * DEG;
  const cosAlt = Math.cos(alt);
  return new THREE.Vector3(
    cosAlt * Math.sin(az) * radius,
    sinAlt * radius,
    -cosAlt * Math.cos(az) * radius
  );
}

function eclipticToEq(lonDeg, latDeg = 0) {
  const eps = 23.4393 * DEG;
  const l = lonDeg * DEG;
  const b = latDeg * DEG;
  const sinDec = Math.sin(b) * Math.cos(eps) + Math.cos(b) * Math.sin(eps) * Math.sin(l);
  const dec = Math.asin(THREE.MathUtils.clamp(sinDec, -1, 1)) / DEG;
  const y = Math.sin(l) * Math.cos(eps) - Math.tan(b) * Math.sin(eps);
  const x = Math.cos(l);
  const ra = ((Math.atan2(y, x) / DEG) + 360) % 360;
  return { raHours: ra / 15, decDeg: dec };
}

function galacticToEq(lDeg, bDeg) {
  const lNcp = 122.9319 * DEG;
  const raNgp = 192.8595 * DEG;
  const decNgp = 27.1282 * DEG;
  const l = lDeg * DEG;
  const b = bDeg * DEG;
  const sinDec = Math.sin(decNgp) * Math.sin(b) + Math.cos(decNgp) * Math.cos(b) * Math.cos(lNcp - l);
  const dec = Math.asin(THREE.MathUtils.clamp(sinDec, -1, 1)) / DEG;
  const y = Math.cos(b) * Math.sin(lNcp - l);
  const x = Math.cos(decNgp) * Math.sin(b) - Math.sin(decNgp) * Math.cos(b) * Math.cos(lNcp - l);
  const ra = ((((Math.atan2(y, x) + raNgp) / DEG) % 360) + 360) % 360;
  return { raHours: ra / 15, decDeg: dec };
}

function formatSkyClock(offsetHours) {
  const d = new Date(EVENT_UTC_MS + (3 + offsetHours) * 3600000);
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

/* ───────────────────────── procedural PBR & calligraphy textures ───────────────────────── */
function createPetalTextures() {
  const w = 512;
  const h = 512;
  const cMap = document.createElement("canvas");
  const cBump = document.createElement("canvas");
  const cRough = document.createElement("canvas");
  cMap.width = cBump.width = cRough.width = w;
  cMap.height = cBump.height = cRough.height = h;
  const ctxM = cMap.getContext("2d");
  const ctxB = cBump.getContext("2d");
  const ctxR = cRough.getContext("2d");

  const gm = ctxM.createLinearGradient(0, h, 0, 0);
  gm.addColorStop(0.0, "#dcd5da");
  gm.addColorStop(0.28, "#f3eff2");
  gm.addColorStop(0.85, "#ffffff");
  gm.addColorStop(1.0, "#fff8fb");
  ctxM.fillStyle = gm;
  ctxM.fillRect(0, 0, w, h);

  ctxB.fillStyle = "#808080";
  ctxB.fillRect(0, 0, w, h);

  const gr = ctxR.createLinearGradient(0, h, 0, 0);
  gr.addColorStop(0.0, "#6e6e6e");
  gr.addColorStop(0.35, "#9c9c9c");
  gr.addColorStop(1.0, "#c8c8c8");
  ctxR.fillStyle = gr;
  ctxR.fillRect(0, 0, w, h);

  const r = mulberry32(101);
  for (let i = 0; i < 68; i++) {
    const t = (i / 67 - 0.5) * 2;
    const x0 = w * 0.5 + t * 52;
    const x1 = w * 0.5 + t * 245 + (r() - 0.5) * 26;
    const cx = w * 0.5 + t * 145 + (r() - 0.5) * 18;
    const alpha = 0.08 + r() * 0.14;

    ctxM.strokeStyle = `rgba(175,140,160,${alpha * 0.65})`;
    ctxM.lineWidth = 0.7 + r() * 1.4;
    ctxM.beginPath();
    ctxM.moveTo(x0, h);
    ctxM.quadraticCurveTo(cx, h * 0.48, x1, 0);
    ctxM.stroke();

    ctxB.strokeStyle = `rgba(218,218,218,${alpha * 1.8})`;
    ctxB.lineWidth = 0.9 + r() * 1.6;
    ctxB.beginPath();
    ctxB.moveTo(x0, h);
    ctxB.quadraticCurveTo(cx, h * 0.48, x1, 0);
    ctxB.stroke();

    ctxB.strokeStyle = `rgba(72,72,72,${alpha * 0.95})`;
    ctxB.lineWidth = 0.6;
    ctxB.beginPath();
    ctxB.moveTo(x0 + 2, h);
    ctxB.quadraticCurveTo(cx + 2, h * 0.48, x1 + 3, 0);
    ctxB.stroke();
  }

  for (let i = 0; i < 3200; i++) {
    const x = r() * w;
    const y = r() * h;
    const lum = 115 + Math.floor(r() * 35);
    ctxB.fillStyle = `rgba(${lum},${lum},${lum},0.16)`;
    ctxB.fillRect(x, y, 2, 2);
  }

  const map = new THREE.CanvasTexture(cMap);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return {
    map,
    bumpMap: new THREE.CanvasTexture(cBump),
    roughnessMap: new THREE.CanvasTexture(cRough),
  };
}

function createPaperTextures() {
  const s = 512;
  const c = document.createElement("canvas");
  c.width = c.height = s;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, s, s);
  const r = mulberry32(202);
  for (let y = 0; y < s; y += 2) {
    const v = 112 + Math.floor(Math.sin(y * 0.45) * 14 + (r() - 0.5) * 20);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, s, 2);
  }
  for (let i = 0; i < 4200; i++) {
    const v = 100 + Math.floor(r() * 55);
    ctx.fillStyle = `rgba(${v},${v},${v},0.18)`;
    ctx.fillRect(r() * s, r() * s, 1 + r() * 3, 1);
  }
  const bump = new THREE.CanvasTexture(c);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(3, 2);
  return bump;
}

function createSatinBump() {
  const s = 256;
  const c = document.createElement("canvas");
  c.width = c.height = s;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, s, s);
  for (let i = -s; i < s * 2; i += 3) {
    ctx.strokeStyle = i % 6 === 0 ? "rgba(180,180,180,0.28)" : "rgba(95,95,95,0.2)";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + s, s);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  return tex;
}

// High-resolution cotton parchment lining texture with the message inscribed directly inside the wrap
function createInnerMessageTexture(palette) {
  const w = 1024;
  const h = 880;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");

  // Soft cotton-rag vertical gradient
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0.0, palette.noteBot);
  bg.addColorStop(0.28, palette.noteTop);
  bg.addColorStop(0.76, palette.noteTop);
  bg.addColorStop(1.0, palette.noteBot);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle warm vignette + paper fibers
  const r = mulberry32(921);
  for (let i = 0; i < 4200; i++) {
    const x = r() * w;
    const y = r() * h;
    const a = 0.03 + r() * 0.05;
    ctx.fillStyle = r() < 0.5 ? `rgba(255,255,255,${a})` : `rgba(120,85,95,${a * 0.65})`;
    ctx.fillRect(x, y, 2 + r() * 3, 1);
  }

  // Soft radial candlelight center lift
  const glow = ctx.createRadialGradient(w * 0.5, h * 0.5, 40, w * 0.5, h * 0.5, w * 0.46);
  glow.addColorStop(0, "rgba(255,255,255,0.42)");
  glow.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  // Delicate double hairline border matching the wrap margin
  ctx.save();
  ctx.strokeStyle = palette.noteLine;
  ctx.globalAlpha = 0.48;
  ctx.lineWidth = 2.4;
  ctx.strokeRect(86, 86, w - 172, h - 172);
  ctx.globalAlpha = 0.25;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(104, 104, w - 208, h - 208);
  ctx.restore();

  // Tiny minimalist star-petal ornament above text
  const drawFlourish = (cy, flip = 1) => {
    ctx.save();
    ctx.translate(w * 0.5, cy);
    ctx.scale(1, flip);
    ctx.strokeStyle = palette.noteLine;
    ctx.fillStyle = palette.noteLine;
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 1.8;

    ctx.beginPath();
    ctx.moveTo(-110, 0);
    ctx.quadraticCurveTo(-55, -2, -22, 0);
    ctx.moveTo(22, 0);
    ctx.quadraticCurveTo(55, -2, 110, 0);
    ctx.stroke();

    // Small 4-point celestial star dot
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.quadraticCurveTo(1.8, -1.8, 11, 0);
    ctx.quadraticCurveTo(1.8, 1.8, 0, 11);
    ctx.quadraticCurveTo(-1.8, 1.8, -11, 0);
    ctx.quadraticCurveTo(-1.8, -1.8, 0, -11);
    ctx.fill();
    ctx.restore();
  };

  drawFlourish(h * 0.34, 1);
  drawFlourish(h * 0.67, -1);

  // Handwritten italic Greek inscription
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  let fontSize = 150;
  const text = "γειααα";
  ctx.font = `italic 500 ${fontSize}px "EB Garamond", "Palatino Linotype", "Palatino", "Georgia", serif`;
  const measured = ctx.measureText(text).width;
  const maxW = w * 0.64;
  if (measured > maxW) {
    fontSize = Math.floor(fontSize * (maxW / measured));
    ctx.font = `italic 500 ${fontSize}px "EB Garamond", "Palatino Linotype", "Palatino", "Georgia", serif`;
  }

  // Faint debossed highlight beneath ink
  ctx.fillStyle = "rgba(255,255,255,0.65)";
  ctx.fillText(text, w * 0.5 + 1.2, h * 0.505 + 1.8);

  // Main rich ink
  ctx.fillStyle = palette.noteInk;
  ctx.fillText(text, w * 0.5, h * 0.505);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createBackMessageTexture(palette) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 400;
  const ctx = c.getContext("2d");
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = 'italic 500 180px "EB Garamond", "Palatino Linotype", Georgia, serif';
  ctx.fillStyle = palette.noteInk;
  ctx.fillText("σε λατρεύω", 512, 200, 980);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// Εσωτερική πλευρά του πίσω περιτυλίγματος, πάνω αριστερά
function createBackMessageGeo() {
  const segX = 48;
  const segY = 16;
  const pos = [];
  const uv = [];
  const idx = [];
  for (let j = 0; j <= segY; j++) {
    const v = j / segY;
    const y = -0.14 + v * 0.25; // ύψος
    for (let i = 0; i <= segX; i++) {
      const u = i / segX;
      const th = Math.PI + 1.14 - u * 0.8; // αριστερά / δεξιά
      const sx = Math.sin(th);
      const sz = Math.cos(th);
      const a = Math.atan2(sz, sx);
      const w = (y + 1.13) / (2.4 + 0.56 * Math.max(0, -Math.sin(a)));
      const crinkle = w * (0.065 * Math.sin(a * 11 + 1.2) + 0.032 * Math.cos(a * 19));
      const rad = (0.22 + 1.4 * w) * (1 + crinkle) - 0.02;
      pos.push(sx * rad, y, sz * rad);
      uv.push(u, v);
    }
  }
  for (let j = 0; j < segY; j++) {
    for (let i = 0; i < segX; i++) {
      const a = j * (segX + 1) + i;
      const b = a + 1;
      const c = a + segX + 1;
      const d = c + 1;
      idx.push(a, b, d, a, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function createMoonTexture() {
  const w = 512;
  const h = 256;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#e6e2da";
  ctx.fillRect(0, 0, w, h);
  const r = mulberry32(303);

  for (let i = 0; i < 42; i++) {
    const x = r() * w;
    const y = h * (0.2 + r() * 0.6);
    const rad = 14 + r() * 48;
    const g = ctx.createRadialGradient(x, y, rad * 0.1, x, y, rad);
    g.addColorStop(0, "rgba(122,120,126,0.42)");
    g.addColorStop(1, "rgba(122,120,126,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 240; i++) {
    const x = r() * w;
    const y = r() * h;
    const rad = 1.2 + r() * 8;
    ctx.strokeStyle = "rgba(255,253,248,0.16)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "rgba(95,95,105,0.12)";
    ctx.beginPath();
    ctx.arc(x + rad * 0.18, y + rad * 0.1, rad * 0.82, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCocoonFallbackTexture() {
  const w = 1536;
  const h = 768;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");

  ctx.fillStyle = "#08050b";
  ctx.fillRect(0, 0, w, h);

  const r = mulberry32(5146);
  for (let i = 0; i < 190; i++) {
    const x = r() * w;
    const y = r() * h;
    const rad = 60 + r() * 190;
    const g = ctx.createRadialGradient(x, y, rad * 0.08, x, y, rad);
    if (r() < 0.72) {
      const rr = 120 + Math.floor(r() * 55);
      const gg = 34 + Math.floor(r() * 24);
      const bb = 22 + Math.floor(r() * 20);
      g.addColorStop(0, `rgba(${rr},${gg},${bb},${0.06 + r() * 0.12})`);
      g.addColorStop(1, "rgba(0,0,0,0)");
    } else {
      g.addColorStop(0, `rgba(65,78,108,${0.05 + r() * 0.09})`);
      g.addColorStop(1, "rgba(0,0,0,0)");
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 160; i++) {
    const t = i / 159;
    const x = w * (0.12 + t * 0.6) + Math.sin(t * 7.2) * 32 + (r() - 0.5) * 65;
    const y = h * (0.28 + t * 0.34) + Math.cos(t * 5.8) * 28 + (r() - 0.5) * 55;
    const rad = 28 + r() * 72;
    const halo = ctx.createRadialGradient(x, y, rad * 0.1, x, y, rad * 1.45);
    halo.addColorStop(0, "rgba(130,96,68,0.16)");
    halo.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, rad * 1.45, 0, Math.PI * 2);
    ctx.fill();

    const core = ctx.createRadialGradient(x, y, rad * 0.05, x, y, rad);
    core.addColorStop(0, `rgba(14,10,9,${0.55 + r() * 0.32})`);
    core.addColorStop(1, "rgba(14,10,9,0)");
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  const cx = w * 0.74;
  const cy = h * 0.64;
  const blueVeil = ctx.createRadialGradient(cx, cy, 12, cx, cy, 165);
  blueVeil.addColorStop(0.0, "rgba(150,190,235,0.48)");
  blueVeil.addColorStop(0.42, "rgba(95,126,178,0.28)");
  blueVeil.addColorStop(1.0, "rgba(0,0,0,0)");
  ctx.fillStyle = blueVeil;
  ctx.beginPath();
  ctx.arc(cx, cy, 165, 0, Math.PI * 2);
  ctx.fill();

  const pinkCore = ctx.createRadialGradient(cx, cy, 4, cx, cy, 62);
  pinkCore.addColorStop(0.0, "rgba(255,200,224,0.92)");
  pinkCore.addColorStop(0.4, "rgba(244,116,158,0.72)");
  pinkCore.addColorStop(0.78, "rgba(190,72,118,0.26)");
  pinkCore.addColorStop(1.0, "rgba(0,0,0,0)");
  ctx.fillStyle = pinkCore;
  ctx.beginPath();
  ctx.arc(cx, cy, 62, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 2200; i++) {
    const x = r() * w;
    const y = r() * h;
    const sz = r() < 0.94 ? 0.8 + r() * 1.1 : 1.8 + r() * 1.8;
    const tint = r();
    ctx.fillStyle =
      tint < 0.35
        ? `rgba(210,228,255,${0.35 + r() * 0.55})`
        : tint < 0.7
          ? `rgba(255,244,230,${0.35 + r() * 0.55})`
          : `rgba(255,208,185,${0.3 + r() * 0.45})`;
    ctx.beginPath();
    ctx.arc(x, y, sz * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/* ───────────────────────── velvet SSS petal material ───────────────────────── */
function createVelvetPetalMaterial(textures, sssHex) {
  const mat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    map: textures.map,
    bumpMap: textures.bumpMap,
    bumpScale: 0.012,
    roughnessMap: textures.roughnessMap,
    roughness: 0.66,
    metalness: 0.0,
    sheen: 1.0,
    sheenRoughness: 0.36,
    sheenColor: new THREE.Color("#ffe3f1"),
    side: THREE.DoubleSide,
  });
  const sssUniform = { value: new THREE.Color(sssHex) };
  mat.userData.sssUniform = sssUniform;
  mat.customProgramCacheKey = () => "peony-velvet-sss-shared";
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uSssColor = sssUniform;
    shader.fragmentShader = `uniform vec3 uSssColor;\n` + shader.fragmentShader;
    if (shader.fragmentShader.includes("#include <opaque_fragment>")) {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
        vec3 _vv = normalize(vViewPosition);
        vec3 _nn = normalize(normal);
        float _rim = pow(clamp(1.0 - abs(dot(_nn, _vv)), 0.0, 1.0), 2.25);
        float _back = pow(clamp(dot(_vv, normalize(vec3(0.32, -0.35, 0.88))), 0.0, 1.0), 2.0);
        outgoingLight += diffuseColor.rgb * uSssColor * (_rim * 0.42 + _back * 0.14);
        #include <opaque_fragment>
        `
      );
    }
  };
  return mat;
}

/* ───────────────────────── solid curved ribbon strip ───────────────────────── */
function createRibbonGeo(curve, halfWidth, halfThick, segs = 36, notchEnd = false) {
  const pts = curve.getPoints(segs);
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const p = pts[i];
    const tan = curve.getTangent(t).normalize();
    const faceHint = Math.abs(tan.z) < 0.92 ? V(0, 0, 1) : V(0, 1, 0);
    const side = new THREE.Vector3().crossVectors(faceHint, tan).normalize();
    const nrm = new THREE.Vector3().crossVectors(tan, side).normalize();

    const w = halfWidth * (notchEnd ? 0.92 + t * 0.22 : 1.0);
    const notchDip = notchEnd && i === segs ? halfWidth * 0.95 : 0;

    const ring = [
      p.clone().addScaledVector(side, -w).addScaledVector(nrm, halfThick),
      p.clone().addScaledVector(nrm, halfThick * 1.25).addScaledVector(tan, -notchDip),
      p.clone().addScaledVector(side, w).addScaledVector(nrm, halfThick),
      p.clone().addScaledVector(side, w).addScaledVector(nrm, -halfThick),
      p.clone().addScaledVector(nrm, -halfThick * 1.25).addScaledVector(tan, -notchDip),
      p.clone().addScaledVector(side, -w).addScaledVector(nrm, -halfThick),
    ];

    ring.forEach((v, j) => {
      positions.push(v.x, v.y, v.z);
      uvs.push(j / 6, t);
    });
  }

  for (let i = 0; i < segs; i++) {
    const a = i * 6;
    const b = (i + 1) * 6;
    for (let j = 0; j < 6; j++) {
      const j2 = (j + 1) % 6;
      indices.push(a + j, b + j, b + j2, a + j, b + j2, a + j2);
    }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

/* ───────────────────────── sculpted petal geometry ───────────────────────── */
function createSculptedPetal(opts) {
  const {
    segX = 10,
    segY = 12,
    cup = 0.45,
    curl = 0.25,
    waveAmp = 0.04,
    waveFreq = 7.5,
    notch = 0.08,
    phase = 0,
    c0,
    c1,
    cEdge,
    tone = 1.0,
  } = opts;

  const g = new THREE.PlaneGeometry(1, 1, segX, segY);
  const pos = g.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const mix = new Float32Array(pos.count * 3);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) * 2;
    const v = pos.getY(i) + 0.5;

    const baseWidth = Math.max(0.11, Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(v, 0.62))), 0.68));
    const upperFlare = 1.0 + 0.22 * Math.sin(Math.PI * Math.pow(v, 1.35));
    const notchDip = 1.0 - notch * Math.exp(-u * u * 16.0) * Math.pow(v, 4.0);
    const wave =
      (Math.sin(u * waveFreq + phase + v * 3.8) * 0.68 +
        Math.sin(u * waveFreq * 1.9 - phase * 1.4) * 0.32) *
      waveAmp *
      Math.pow(v, 2.0);
    const fluting = Math.sin(u * Math.PI * 3.0 + phase * 0.4) * 0.015 * Math.sin(v * Math.PI);

    const x = u * baseWidth * upperFlare * 0.54;
    const y = v * notchDip + wave * 0.12;
    const spoon = -cup * (u * u * (0.28 + 0.72 * Math.sin(v * Math.PI * 0.92)));
    const tipCurl = curl * Math.pow(v, 2.2) + curl * 0.14 * u * u * v;
    const z = spoon + fluting + wave + tipCurl;

    pos.setXYZ(i, x, y, z);

    const midBlend = THREE.MathUtils.smoothstep(v, 0.05, 0.88);
    const edgeBlend = cEdge
      ? THREE.MathUtils.smoothstep(
          Math.max(v * 0.85, Math.abs(u) * 0.78 * Math.pow(v, 0.55)),
          0.66,
          1.0
        ) * 0.78
      : 0;

    mix[i * 3] = midBlend;
    mix[i * 3 + 1] = edgeBlend;
    mix[i * 3 + 2] = tone;

    tmp.copy(c0).lerp(c1, midBlend);
    if (edgeBlend > 0) tmp.lerp(cEdge, edgeBlend);
    tmp.multiplyScalar(tone);
    col[i * 3] = tmp.r;
    col[i * 3 + 1] = tmp.g;
    col[i * 3 + 2] = tmp.b;
  }

  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.setAttribute("aMix", new THREE.BufferAttribute(mix, 3));
  g.computeVertexNormals();
  return g;
}

/* ───────────────────────── botanical builders ───────────────────────── */
function buildGrandPeony(cfg) {
  const r = mulberry32(cfg.seed);
  const petals = [];
  const calyx = [];
  const stamens = [];
  const anthers = [];
  const carpels = [];
  const m = new THREE.Matrix4();
  const c0 = new THREE.Color(cfg.c0);
  const c1 = new THREE.Color(cfg.c1);
  const cEdge = new THREE.Color(cfg.cEdge || cfg.c1);
  const openAmt = cfg.openAmt ?? 1.0;
  const totalPetals = cfg.count ?? 96;
  const baseRadius = cfg.scale ?? 0.56;

  if (openAmt > 0.62) {
    const carpelCol = new THREE.Color("#739b6e");
    const stigmaCol = new THREE.Color("#9e2b58");
    const cGeo = new THREE.SphereGeometry(0.032, 8, 8).scale(0.85, 1.45, 0.85);
    const sGeo = new THREE.SphereGeometry(0.016, 6, 6);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + r() * 0.4;
      m.compose(
        V(Math.cos(a) * 0.025, 0.03, Math.sin(a) * 0.025),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0.18, a, 0, "YXZ")),
        V(1, 1, 1)
      );
      carpels.push(prepGeo(cGeo, m, carpelCol));
      m.compose(V(Math.cos(a) * 0.034, 0.08, Math.sin(a) * 0.034), new THREE.Quaternion(), V(1, 1, 1));
      carpels.push(prepGeo(sGeo, m, stigmaCol));
    }
    cGeo.dispose();
    sGeo.dispose();

    const filGeo = new THREE.CylinderGeometry(0.0028, 0.0046, 0.16, 4).translate(0, 0.08, 0);
    const antGeo = new THREE.CapsuleGeometry(0.0072, 0.018, 4, 6);
    const filCol = new THREE.Color("#fff3c4");
    const stCount = cfg.stamenCount ?? 46;
    for (let i = 0; i < stCount; i++) {
      const t = i / stCount;
      const az = i * GOLDEN_ANGLE + r() * 0.12;
      const rad = 0.042 + t * 0.052;
      const tilt = 0.14 + t * 0.34 + r() * 0.08;
      const len = 0.82 + r() * 0.42;
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, az, (r() - 0.5) * 0.15, "YXZ"));
      const origin = V(Math.sin(az) * rad, 0.005, Math.cos(az) * rad);
      m.compose(origin, q, V(1, len, 1));
      stamens.push(prepGeo(filGeo, m, filCol));

      const tip = V(0, 0.165 * len, 0).applyQuaternion(q).add(origin);
      m.compose(tip, q, V(1, 1, 1));
      anthers.push(prepGeo(antGeo, m));
    }
    filGeo.dispose();
    antGeo.dispose();
  }

  for (let i = 0; i < totalPetals; i++) {
    const t = i / (totalPetals - 1);
    const az = i * GOLDEN_ANGLE + (r() - 0.5) * 0.14;
    const isInner = t < 0.36;
    const isGuard = t > 0.78;
    const pTiltBase = isInner
      ? 0.06 + Math.pow(t / 0.36, 1.35) * 0.38
      : 0.44 + Math.pow((t - 0.36) / 0.64, 1.05) * (0.98 * openAmt);
    const tilt = pTiltBase + (r() - 0.5) * 0.09;
    const len = baseRadius * (isInner ? 0.36 + t * 0.8 : 0.65 + t * 0.42) * (0.9 + r() * 0.22);
    const wid = len * (isGuard ? 1.12 : isInner ? 0.86 : 1.0) * (0.92 + r() * 0.18);
    const rad = (isInner ? 0.065 : 0.075) + t * 0.115 * baseRadius;
    const yOff = -Math.pow(t, 1.55) * 0.09 * baseRadius + (r() - 0.5) * 0.015;

    const pGeo = createSculptedPetal({
      segX: isInner ? 8 : 10,
      segY: isInner ? 9 : 12,
      cup: isInner ? 0.68 - t * 0.3 : 0.42 - (t - 0.36) * 0.24,
      curl: isInner ? 0.06 : 0.22 + t * 0.32,
      waveAmp: isInner ? 0.048 : 0.056,
      waveFreq: isInner ? 9.5 : 7.0 + r() * 2.5,
      notch: isGuard ? 0.12 : 0.06,
      phase: r() * Math.PI * 2,
      c0,
      c1,
      cEdge,
      tone: 0.78 + t * 0.28 + (r() - 0.5) * 0.09,
    });

    const q = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(tilt, az, (r() - 0.5) * 0.26, "YXZ")
    );
    m.compose(V(Math.sin(az) * rad, yOff, Math.cos(az) * rad), q, V(wid, len, wid));
    petals.push(prepGeo(pGeo, m));
    pGeo.dispose();
  }

  const sepalColA = new THREE.Color("#29533c");
  const sepalColB = new THREE.Color("#5d8b66");
  const sepalEdge = new THREE.Color("#734857");
  for (let i = 0; i < 6; i++) {
    const az = (i / 6) * Math.PI * 2 + r() * 0.25;
    const sGeo = createSculptedPetal({
      segX: 5,
      segY: 6,
      cup: 0.42,
      curl: 0.22,
      waveAmp: 0.015,
      waveFreq: 4,
      notch: 0,
      phase: i,
      c0: sepalColA,
      c1: sepalColB,
      cEdge: sepalEdge,
      tone: 0.92 + r() * 0.14,
    });
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(1.62 + r() * 0.22, az, 0, "YXZ"));
    m.compose(V(Math.sin(az) * 0.06, -0.06, Math.cos(az) * 0.06), q, V(0.24, 0.34, 0.24));
    calyx.push(prepGeo(sGeo, m));
    sGeo.dispose();
  }

  const rec = new THREE.SphereGeometry(0.088, 12, 10).scale(1.1, 0.72, 1.1);
  m.compose(V(0, -0.055, 0), new THREE.Quaternion(), V(1, 1, 1));
  calyx.push(prepGeo(rec, m, sepalColA));
  rec.dispose();

  return {
    petalGeo: safeMerge(petals, true),
    calyxGeo: safeMerge(calyx),
    stamenGeo: safeMerge(stamens),
    antherGeo: safeMerge(anthers),
    carpelGeo: safeMerge(carpels),
  };
}

function buildGardenRose(cfg) {
  const r = mulberry32(cfg.seed);
  const petals = [];
  const calyx = [];
  const m = new THREE.Matrix4();
  const c0 = new THREE.Color(cfg.c0);
  const c1 = new THREE.Color(cfg.c1);
  const n = cfg.count ?? 48;
  const sc = cfg.scale ?? 0.31;

  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const az = i * GOLDEN_ANGLE + (r() - 0.5) * 0.1;
    const tilt = 0.08 + Math.pow(t, 1.25) * 0.92 + r() * 0.07;
    const len = sc * (0.45 + t * 0.58) * (0.94 + r() * 0.14);
    const wid = len * (0.85 + t * 0.22);
    const rad = 0.025 + t * 0.055;
    const pGeo = createSculptedPetal({
      segX: 7,
      segY: 8,
      cup: 0.72 - t * 0.28,
      curl: 0.14 + t * 0.42,
      waveAmp: 0.025,
      waveFreq: 5.5,
      notch: 0.03,
      phase: r() * 6,
      c0,
      c1,
      cEdge: c1,
      tone: 0.8 + t * 0.25 + (r() - 0.5) * 0.07,
    });
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, az, (r() - 0.5) * 0.16, "YXZ"));
    m.compose(V(Math.sin(az) * rad, -t * 0.045, Math.cos(az) * rad), q, V(wid, len, wid));
    petals.push(prepGeo(pGeo, m));
    pGeo.dispose();
  }

  const sepCol = new THREE.Color("#2f5a3e");
  const sep = new THREE.ConeGeometry(0.068, 0.14, 5).rotateX(Math.PI);
  m.compose(V(0, -0.05, 0), new THREE.Quaternion(), V(1, 1, 1));
  calyx.push(prepGeo(sep, m, sepCol));
  sep.dispose();

  return {
    petalGeo: safeMerge(petals, true),
    calyxGeo: safeMerge(calyx),
    stamenGeo: null,
    antherGeo: null,
    carpelGeo: null,
  };
}

function buildPeonyBud(seed, c0Hex, c1Hex) {
  const r = mulberry32(seed);
  const petals = [];
  const calyx = [];
  const m = new THREE.Matrix4();
  const c0 = new THREE.Color(c0Hex);
  const c1 = new THREE.Color(c1Hex);
  for (let i = 0; i < 16; i++) {
    const t = i / 15;
    const az = i * GOLDEN_ANGLE;
    const pGeo = createSculptedPetal({
      segX: 6,
      segY: 8,
      cup: 0.88 - t * 0.16,
      curl: -0.08,
      waveAmp: 0.014,
      waveFreq: 5,
      notch: 0,
      phase: i,
      c0,
      c1,
      cEdge: c1,
      tone: 0.84 + t * 0.2,
    });
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.18 + t * 0.24, az, 0, "YXZ"));
    m.compose(V(Math.sin(az) * 0.025, -t * 0.02, Math.cos(az) * 0.025), q, V(0.19, 0.24, 0.19));
    petals.push(prepGeo(pGeo, m));
    pGeo.dispose();
  }
  const greenA = new THREE.Color("#294f37");
  const greenB = new THREE.Color("#63946c");
  for (let i = 0; i < 5; i++) {
    const az = (i / 5) * Math.PI * 2 + r() * 0.18;
    const sGeo = createSculptedPetal({
      segX: 5,
      segY: 6,
      cup: 0.72,
      curl: 0.02,
      waveAmp: 0.01,
      waveFreq: 4,
      notch: 0,
      phase: i,
      c0: greenA,
      c1: greenB,
      cEdge: new THREE.Color("#884e60"),
      tone: 1,
    });
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.45 + r() * 0.2, az, 0, "YXZ"));
    m.compose(V(Math.sin(az) * 0.032, -0.03, Math.cos(az) * 0.032), q, V(0.18, 0.24, 0.18));
    calyx.push(prepGeo(sGeo, m));
    sGeo.dispose();
  }
  return {
    petalGeo: safeMerge(petals, true),
    calyxGeo: safeMerge(calyx),
    stamenGeo: null,
    antherGeo: null,
    carpelGeo: null,
  };
}

function buildHydrangeaCloud(seed, c0Hex, c1Hex) {
  const r = mulberry32(seed);
  const petals = [];
  const m = new THREE.Matrix4();
  const c0 = new THREE.Color(c0Hex);
  const c1 = new THREE.Color(c1Hex);
  const floret = createSculptedPetal({
    segX: 4,
    segY: 4,
    cup: 0.35,
    curl: 0.14,
    waveAmp: 0.015,
    waveFreq: 4,
    notch: 0.06,
    phase: seed,
    c0,
    c1,
    cEdge: c1,
    tone: 1.0,
  });

  for (let i = 0; i < 68; i++) {
    const theta = Math.acos(1 - r() * 0.92);
    const phi = r() * Math.PI * 2;
    const d = dirSpherical(theta, phi);
    const pos = d.clone().multiplyScalar(0.32 + r() * 0.09);
    const baseQ = orientAlong(d, r() * Math.PI * 2);
    const fScale = 0.11 + r() * 0.055;
    for (let k = 0; k < 4; k++) {
      const pq = baseQ
        .clone()
        .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(1.12, (k / 4) * Math.PI * 2, 0, "YXZ")));
      m.compose(pos, pq, V(fScale * 1.15, fScale, fScale));
      petals.push(prepGeo(floret, m));
    }
  }
  floret.dispose();
  return { petalGeo: safeMerge(petals, true), calyxGeo: null, stamenGeo: null, antherGeo: null, carpelGeo: null };
}

function buildAstilbePlume(seed, c0Hex, c1Hex) {
  const r = mulberry32(seed);
  const petals = [];
  const stems = [];
  const m = new THREE.Matrix4();
  const stemCol = new THREE.Color("#4f7356");
  const c0 = new THREE.Color(c0Hex);
  const c1 = new THREE.Color(c1Hex);
  const mainStem = new THREE.CylinderGeometry(0.005, 0.012, 0.95, 5).translate(0, 0.475, 0);
  stems.push(prepGeo(mainStem, new THREE.Matrix4(), stemCol));
  mainStem.dispose();

  for (let i = 0; i < 120; i++) {
    const f = i / 119;
    const y = 0.25 + f * 0.72;
    const az = i * GOLDEN_ANGLE + r() * 0.4;
    const reach = (1 - Math.pow(f, 1.3)) * 0.18 * (0.45 + r() * 0.75);
    const p = V(Math.cos(az) * reach, y, Math.sin(az) * reach);
    const mixVal = Math.min(1, f * 0.8 + r() * 0.3);
    const col = c0.clone().lerp(c1, mixVal);
    const sz = (0.013 + r() * 0.012) * (1.1 - f * 0.42);
    const dot = new THREE.IcosahedronGeometry(1, 0);
    const vCount = dot.attributes.position.count;
    const mixArr = new Float32Array(vCount * 3);
    for (let k = 0; k < vCount; k++) {
      mixArr[k * 3] = mixVal;
      mixArr[k * 3 + 1] = 0;
      mixArr[k * 3 + 2] = 1.0;
    }
    dot.setAttribute("aMix", new THREE.BufferAttribute(mixArr, 3));
    m.compose(p, new THREE.Quaternion(), V(sz, sz * 1.25, sz));
    petals.push(prepGeo(dot, m, col));
    dot.dispose();
  }
  return {
    petalGeo: safeMerge(petals, true),
    calyxGeo: safeMerge(stems),
    stamenGeo: null,
    antherGeo: null,
    carpelGeo: null,
  };
}

function buildEucalyptusSpray(seed) {
  const r = mulberry32(seed);
  const parts = [];
  const m = new THREE.Matrix4();
  const stemCol = new THREE.Color("#567465");
  const twig = new THREE.CylinderGeometry(0.005, 0.011, 1.05, 5).translate(0, 0.525, 0);
  parts.push(prepGeo(twig, new THREE.Matrix4(), stemCol));
  twig.dispose();
  const leaf = new THREE.CircleGeometry(1, 14).translate(0, 0.85, 0);
  const cA = new THREE.Color("#7ba896");
  const cB = new THREE.Color("#456f60");

  for (let i = 0; i < 20; i++) {
    const h = 0.1 + (i / 19) * 0.92;
    const az = i * GOLDEN_ANGLE + (r() - 0.5) * 0.3;
    const sz = 0.115 * (1.18 - h * 0.55);
    const col = cA.clone().lerp(cB, r() * 0.72);
    const q = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(0.68 + r() * 0.48, az, (r() - 0.5) * 0.55, "YXZ")
    );
    m.compose(V(0, h, 0), q, V(sz, sz * 1.06, sz));
    parts.push(prepGeo(leaf, m, col));
  }
  leaf.dispose();
  return safeMerge(parts);
}

function buildGardenLeaf(seed) {
  const r = mulberry32(seed);
  const c0 = new THREE.Color("#1f4d36");
  const c1 = new THREE.Color("#4c8058");
  const cEdge = new THREE.Color("#6b4956");
  const g = createSculptedPetal({
    segX: 6,
    segY: 8,
    cup: 0.24,
    curl: 0.45,
    waveAmp: 0.024,
    waveFreq: 10,
    notch: 0,
    phase: r() * 6,
    c0,
    c1,
    cEdge,
    tone: 0.95,
  });
  return prepGeo(g, new THREE.Matrix4().makeScale(0.34, 0.76, 0.36));
}

function buildGypsophilaTwig(seed) {
  const r = mulberry32(seed);
  const stems = [];
  const buds = [];
  const m = new THREE.Matrix4();
  const stCol = new THREE.Color("#618068");
  const budA = new THREE.Color("#fff7fc");
  const budB = new THREE.Color("#f8daf0");
  const ico = new THREE.IcosahedronGeometry(1, 1);

  const mainCurve = new THREE.CatmullRomCurve3([V(0, 0, 0), V(0.03, 0.38, 0.02), V(-0.02, 0.72, 0.05)]);
  const tMain = new THREE.TubeGeometry(mainCurve, 10, 0.006, 4, false);
  stems.push(prepGeo(tMain, new THREE.Matrix4(), stCol));
  tMain.dispose();

  for (let b = 0; b < 9; b++) {
    const start = mainCurve.getPoint(0.35 + (b / 8) * 0.65);
    const az = b * GOLDEN_ANGLE + r() * 0.5;
    const tip = start
      .clone()
      .add(V(Math.cos(az) * (0.11 + r() * 0.14), 0.12 + r() * 0.16, Math.sin(az) * (0.11 + r() * 0.14)));
    const twigCurve = new THREE.CatmullRomCurve3([start, start.clone().lerp(tip, 0.5).add(V(0, 0.04, 0)), tip]);
    const tSub = new THREE.TubeGeometry(twigCurve, 5, 0.0032, 4, false);
    stems.push(prepGeo(tSub, new THREE.Matrix4(), stCol));
    tSub.dispose();

    for (let k = 0; k < 4; k++) {
      const bp = tip
        .clone()
        .add(V((r() - 0.5) * 0.06, (r() - 0.5) * 0.05, (r() - 0.5) * 0.06));
      const sz = 0.017 + r() * 0.011;
      m.compose(bp, new THREE.Quaternion(), V(sz, sz, sz));
      buds.push(prepGeo(ico, m, r() < 0.72 ? budA : budB));
    }
  }
  ico.dispose();
  return { stemGeo: safeMerge(stems), budGeo: safeMerge(buds) };
}

/* ───────────────────────── assemble whole bouquet ───────────────────────── */
function buildBouquetData() {
  const petalTex = createPetalTextures();
  const paperBump = createPaperTextures();
  const satinBump = createSatinBump();
  const base = PALETTES.rose.species;

  const species = [
    buildGrandPeony({ seed: 11, count: 108, scale: 0.62, openAmt: 1.0, c0: base[0][0], c1: base[0][1], cEdge: base[0][2] }),
    buildGrandPeony({ seed: 22, count: 102, scale: 0.58, openAmt: 0.94, c0: base[1][0], c1: base[1][1], cEdge: base[1][2] }),
    buildGrandPeony({ seed: 33, count: 100, scale: 0.6, openAmt: 0.98, c0: base[2][0], c1: base[2][1], cEdge: base[2][2] }),
    buildGrandPeony({ seed: 44, count: 96, scale: 0.57, openAmt: 0.96, c0: base[3][0], c1: base[3][1], cEdge: base[3][2] }),
    buildGrandPeony({ seed: 55, count: 94, scale: 0.55, openAmt: 0.92, c0: base[4][0], c1: base[4][1], cEdge: base[4][2] }),
    buildPeonyBud(66, base[5][0], base[5][1]),
    buildPeonyBud(77, base[6][0], base[6][1]),
    buildGardenRose({ seed: 88, count: 48, scale: 0.34, c0: base[7][0], c1: base[7][1] }),
    buildGardenRose({ seed: 99, count: 46, scale: 0.32, c0: base[8][0], c1: base[8][1] }),
    buildHydrangeaCloud(111, base[9][0], base[9][1]),
    buildHydrangeaCloud(122, base[10][0], base[10][1]),
    buildAstilbePlume(133, base[11][0], base[11][1]),
    buildAstilbePlume(144, base[12][0], base[12][1]),
  ];

  const layoutKinds = [
    0, 2, 1, 3, 0, 9, 4, 2, 7, 1, 10, 3, 0, 8, 2, 4,
    7, 1, 5, 11, 3, 8, 6, 12, 0, 5, 11, 7, 6, 12, 8,
    5, 11, 6, 9, 12, 7, 10,
  ];

  const center = V(0, -0.58, 0);
  const waist = V(0, -1.96, 0);
  const stemEnd = V(0, -3.15, 0);
  const domeR = 1.98;
  const r = mulberry32(4242);

  const items = layoutKinds.map((kind, i) => {
    const isBud = kind === 5 || kind === 6;
    const isPlume = kind === 11 || kind === 12;
    const isHydra = kind === 9 || kind === 10;
    const isPeony = kind <= 4;

    const u = (i + 0.45) / layoutKinds.length;
    const maxPolar = isPlume ? 1.18 : 1.06;
    const theta = Math.acos(1 - u * (1 - Math.cos(maxPolar)));
    const phi = i * GOLDEN_ANGLE + (r() - 0.5) * 0.16;
    const d = dirSpherical(theta, phi);

    const rad = domeR * (isBud ? 1.06 : isPlume ? 0.96 : isPeony ? 0.98 + r() * 0.08 : 0.95 + r() * 0.08);
    const scale =
      (isPeony ? 0.94 : isHydra ? 0.98 : isBud ? 1.02 : isPlume ? 1.1 : 1.04) * (0.9 + r() * 0.22);

    return {
      kind,
      dir: d,
      pos: center.clone().addScaledVector(d, rad),
      tuckPos: center.clone().addScaledVector(d, rad * 0.84),
      quat: orientAlong(d, r() * Math.PI * 2),
      scale,
      waveOffset: (i / (layoutKinds.length - 1)) * 0.36,
      isPeony,
      isBud,
    };
  });

  const stemParts = [];
  items.forEach((it, i) => {
    const wJitter = V((r() - 0.5) * 0.22, 0, (r() - 0.5) * 0.22);
    const bJitter = V((r() - 0.5) * 0.42, (r() - 0.5) * 0.28, (r() - 0.5) * 0.42);
    const c = new THREE.CatmullRomCurve3([
      it.pos.clone().addScaledVector(it.dir, -0.06),
      center.clone().addScaledVector(it.dir, domeR * 0.42),
      waist.clone().add(wJitter),
      stemEnd.clone().add(bJitter),
    ]);
    const green = new THREE.Color().setHSL(0.36 + r() * 0.045, 0.34, 0.22 + r() * 0.07);
    const tube = new THREE.TubeGeometry(c, 20, i % 3 === 0 ? 0.025 : 0.02, 6, false);
    stemParts.push(prepGeo(tube, new THREE.Matrix4(), green));
    tube.dispose();
  });

  const euc = buildEucalyptusSpray(901);
  const gLeaf = buildGardenLeaf(902);
  const m = new THREE.Matrix4();
  for (let i = 0; i < 42; i++) {
    const mode = i % 3;
    const th = mode === 0 ? 0.48 + r() * 0.72 : 0.55 + r() * 0.76;
    const d = dirSpherical(th, i * GOLDEN_ANGLE + 0.4);
    const dist = mode === 0 ? 1.24 + r() * 0.22 : 1.56 + r() * 0.18;
    const sc = mode === 0 ? 1.48 + r() * 0.45 : 1.18 + r() * 0.36;
    m.compose(center.clone().addScaledVector(d, dist), orientAlong(d, r() * Math.PI * 2), V(sc, sc, sc));
    stemParts.push(prepGeo(mode === 0 ? euc : gLeaf, m));
  }
  euc.dispose();
  gLeaf.dispose();

  const gyp = buildGypsophilaTwig(909);
  const gypBudParts = [];
  for (let i = 0; i < 16; i++) {
    const th = 0.22 + r() * 0.88;
    const d = dirSpherical(th, i * GOLDEN_ANGLE + 1.1);
    const sc = 1.05 + r() * 0.4;
    m.compose(center.clone().addScaledVector(d, 1.58 + r() * 0.26), orientAlong(d, r() * Math.PI * 2), V(sc, sc, sc));
    stemParts.push(prepGeo(gyp.stemGeo, m));
    gypBudParts.push(prepGeo(gyp.budGeo, m));
  }
  gyp.stemGeo.dispose();
  gyp.budGeo.dispose();

  const dewPositions = [];
  items.forEach((it) => {
    if (!it.isPeony) return;
    for (let k = 0; k < 4; k++) {
      const sideAz = r() * Math.PI * 2;
      const radOut = 0.24 + r() * 0.24;
      const local = V(Math.cos(sideAz) * radOut, 0.14 + r() * 0.16, Math.sin(sideAz) * radOut)
        .multiplyScalar(it.scale)
        .applyQuaternion(it.quat)
        .add(it.pos);
      dewPositions.push({ p: local, s: 0.017 + r() * 0.017 });
    }
  });

  const petalMat = createVelvetPetalMaterial(petalTex, PALETTES.rose.sss);
  const greenMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.62,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const stamenMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.5,
  });
  const antherMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#ffd875").multiplyScalar(1.38),
    emissive: new THREE.Color("#ffae42"),
    emissiveIntensity: 1.35,
    toneMapped: false,
    roughness: 0.4,
  });
  const carpelMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.55,
  });
  const gypBudMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.48,
    emissive: new THREE.Color("#ffeaf6"),
    emissiveIntensity: 0.12,
  });

  return {
    species,
    items,
    greensGeo: safeMerge(stemParts),
    gypBudGeo: safeMerge(gypBudParts),
    dewPositions,
    petalMat,
    greenMat,
    stamenMat,
    antherMat,
    carpelMat,
    gypBudMat,
    paperBump,
    satinBump,
  };
}

/* ───────────────────────── unwrapping front wrap flap builder ───────────────────────── */
function buildFrontFlapGeos() {
  const segX = 36;
  const segY = 18;
  const hingeY = -0.66;
  const hingeZ = 0.525;
  const halfAngle = 1.06;

  const evalClosed = (un, v) => {
    const yCone = hingeY + v * 1.7;
    const w = (yCone + 1.04) / 2.08;
    const theta = un * halfAngle;
    const x = Math.sin(theta);
    const z = Math.cos(theta);
    const a = Math.atan2(z, x);
    const pleats =
      w * (0.085 * Math.sin(a * 7 + 0.4) + 0.04 * Math.sin(a * 13 - 0.8) + 0.02 * Math.sin(a * 21));
    const flare = 1 + pleats + 0.09 * Math.pow(w, 2.1);
    const r = (0.24 + w * 1.5) * flare + 0.01;
    return V(r * x, yCone - hingeY, r * z - hingeZ);
  };

  const evalOpen = (un, v) => {
    const halfW = 0.62 + 0.57 * v;
    const x = un * halfW;
    const y = v * 1.56 + 0.055 * (1 - un * un) * v;
    // Soft handmade paper curve facing viewer cleanly without distorting calligraphy
    const z = -0.05 * (1 - un * un) * Math.sin(v * Math.PI) + 0.012 * Math.sin(un * 5.0) * v;
    return V(x, y, z);
  };

  const makeGridGeo = (isInner, thicknessOffset) => {
    const count = (segX + 1) * (segY + 1);
    const pos0 = new Float32Array(count * 3);
    const pos1 = new Float32Array(count * 3);
    const uvs = new Float32Array(count * 2);
    const indices = [];

    for (let iv = 0; iv <= segY; iv++) {
      const v = iv / segY;
      for (let iu = 0; iu <= segX; iu++) {
        const u = iu / segX;
        const un = u * 2 - 1;
        const idx = iv * (segX + 1) + iu;

        const p0 = evalClosed(un, v);
        const p1 = evalOpen(un, v);

        // Compute outward radial approximation offset for clean separation (zero Z-fighting)
        const n0 = V(Math.sin(un * halfAngle), 0.14, Math.cos(un * halfAngle)).normalize();
        p0.addScaledVector(n0, thicknessOffset);
        p1.z += thicknessOffset;

        pos0[idx * 3] = p0.x;
        pos0[idx * 3 + 1] = p0.y;
        pos0[idx * 3 + 2] = p0.z;

        pos1[idx * 3] = p1.x;
        pos1[idx * 3 + 1] = p1.y;
        pos1[idx * 3 + 2] = p1.z;

        // Inner message reads left-to-right (u), top-to-bottom (1 - v) once flap rotates Rx(+148°)
        uvs[idx * 2] = u;
        uvs[idx * 2 + 1] = isInner ? 1 - v : v;
      }
    }

    for (let iv = 0; iv < segY; iv++) {
      for (let iu = 0; iu < segX; iu++) {
        const a = iv * (segX + 1) + iu;
        const b = a + 1;
        const c = a + (segX + 1);
        const d = c + 1;
        if (!isInner) {
          indices.push(a, b, d, a, d, c);
        } else {
          indices.push(a, d, b, a, c, d);
        }
      }
    }

    const baseGeo = new THREE.BufferGeometry();
    baseGeo.setAttribute("position", new THREE.BufferAttribute(pos0, 3));
    baseGeo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    baseGeo.setIndex(indices);
    baseGeo.computeVertexNormals();

    // Compute exact morph target normals matching the unfolded fan state
    const temp = new THREE.BufferGeometry();
    temp.setAttribute("position", new THREE.BufferAttribute(pos1, 3));
    temp.setIndex(indices);
    temp.computeVertexNormals();

    baseGeo.morphAttributes.position = [new THREE.BufferAttribute(pos1, 3)];
    baseGeo.morphAttributes.normal = [temp.attributes.normal.clone()];
    temp.dispose();
    return baseGeo;
  };

  // Thin metallic rose-gold hairline strip along the lip (v = 1) that unfolds with the flap
  const trimPos0 = [];
  const trimPos1 = [];
  const trimIdx = [];
  const trimSeg = 36;
  const bandH = 0.022;
  for (let i = 0; i <= trimSeg; i++) {
    const u = i / trimSeg;
    const un = u * 2 - 1;
    const n0 = V(Math.sin(un * halfAngle), 0.14, Math.cos(un * halfAngle)).normalize();

    const p0b = evalClosed(un, 1.0 - bandH * 0.45).addScaledVector(n0, 0.012);
    const p0t = evalClosed(un, 1.0).addScaledVector(n0, 0.012);
    const p1b = evalOpen(un, 1.0 - bandH * 0.45);
    const p1t = evalOpen(un, 1.0);
    p1b.z += 0.01;
    p1t.z += 0.01;

    trimPos0.push(p0b.x, p0b.y, p0b.z, p0t.x, p0t.y, p0t.z);
    trimPos1.push(p1b.x, p1b.y, p1b.z, p1t.x, p1t.y, p1t.z);
  }
  for (let i = 0; i < trimSeg; i++) {
    const a = i * 2;
    trimIdx.push(a, a + 2, a + 3, a, a + 3, a + 1);
  }
  const frontTrimGeo = new THREE.BufferGeometry();
  frontTrimGeo.setAttribute("position", new THREE.Float32BufferAttribute(trimPos0, 3));
  frontTrimGeo.setIndex(trimIdx);
  frontTrimGeo.computeVertexNormals();
  const trimTemp = new THREE.BufferGeometry();
  trimTemp.setAttribute("position", new THREE.Float32BufferAttribute(trimPos1, 3));
  trimTemp.setIndex(trimIdx);
  trimTemp.computeVertexNormals();
  frontTrimGeo.morphAttributes.position = [new THREE.Float32BufferAttribute(trimPos1, 3)];
  frontTrimGeo.morphAttributes.normal = [trimTemp.attributes.normal.clone()];
  trimTemp.dispose();

  return {
    outerFlapGeo: makeGridGeo(false, 0.008),
    innerMsgGeo: makeGridGeo(true, -0.016),
    frontTrimGeo,
  };
}

/* ───────────────────────── scene components ───────────────────────── */
function BloomHead({ it, sp, mats, bloom, replayState }) {
  const ref = useRef(null);
  const curRef = useRef(0);
  const tmpPos = useMemo(() => V(), []);

  useFrame(({ clock }, dt) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    const rs = replayState.current;

    let targetProgress = bloom;
    if (rs.active) {
      const elapsed = t - rs.start;
      targetProgress = THREE.MathUtils.clamp(elapsed / 3.1, 0, 1) * bloom;
      if (elapsed >= 3.35) rs.active = false;
    }

    const localRaw = THREE.MathUtils.clamp((targetProgress - it.waveOffset) / 0.64, 0, 1);
    const x = localRaw - 1;
    const ease = 1 + 2.1 * x * x * x + 1.1 * x * x;

    const k = 1 - Math.exp(-Math.min(dt, 0.05) * 6.5);
    curRef.current += (Math.max(0, ease) - curRef.current) * k;
    const b = curRef.current;

    const breath = 1 + Math.sin(t * 0.9 + it.waveOffset * 8.5) * 0.009;
    const closedXZ = it.isBud ? 0.56 : 0.24;
    const closedY = it.isBud ? 0.64 : 0.34;
    const sXZ = (closedXZ + (1 - closedXZ) * b) * it.scale * breath;
    const sY = (closedY + (1 - closedY) * b) * it.scale * breath;

    ref.current.scale.set(sXZ, sY, sXZ);
    const posT = THREE.MathUtils.clamp(b, 0, 1.08);
    tmpPos.copy(it.tuckPos).lerp(it.pos, posT);
    ref.current.position.copy(tmpPos);
  });

  return (
    <group ref={ref} position={it.pos} quaternion={it.quat} scale={0.25}>
      <mesh geometry={sp.petalGeo} material={mats.petalMat} />
      {sp.calyxGeo && <mesh geometry={sp.calyxGeo} material={mats.greenMat} />}
      {sp.stamenGeo && <mesh geometry={sp.stamenGeo} material={mats.stamenMat} />}
      {sp.antherGeo && <mesh geometry={sp.antherGeo} material={mats.antherMat} />}
      {sp.carpelGeo && <mesh geometry={sp.carpelGeo} material={mats.carpelMat} />}
    </group>
  );
}

function CrystalDew({ drops, visible }) {
  const ref = useRef(null);
  const o = useMemo(() => new THREE.Object3D(), []);
  useEffect(() => {
    if (!ref.current) return;
    drops.forEach((d, i) => {
      o.position.copy(d.p);
      o.scale.set(d.s, d.s * 0.85, d.s);
      o.updateMatrix();
      ref.current.setMatrixAt(i, o.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  }, [drops, o]);

  return (
    <instancedMesh ref={ref} visible={visible} args={[undefined, undefined, drops.length]} frustumCulled={false}>
      <sphereGeometry args={[1, 10, 10]} />
      <meshPhysicalMaterial
        color="#ffffff"
        transmission={0.94}
        roughness={0.04}
        ior={1.38}
        thickness={0.14}
        envMapIntensity={1.6}
      />
    </instancedMesh>
  );
}

function CoutureWrap({ paperBump, satinBump, palette, fontTick, unwrapRef }) {
  const flapGroupRef = useRef(null);
  const outerFlapMeshRef = useRef(null);
  const innerMsgMeshRef = useRef(null);
  const frontTrimMeshRef = useRef(null);
  const ribbonGroupRef = useRef(null);
  const leftLoopRef = useRef(null);
  const rightLoopRef = useRef(null);
  const innerLeftRef = useRef(null);
  const innerRightRef = useRef(null);
  const knotRef = useRef(null);
  const bandRef = useRef(null);
  const tailLeftRef = useRef(null);
  const tailRightRef = useRef(null);
  const streamerRef = useRef(null);
  const noteLightRef = useRef(null);
  const revealSparklesRef = useRef(null);

  const curUnwrap = useRef(0);
  const prevMsgTexRef = useRef(null);

  const {
    outerBack,
    lowerCollar,
    innerTissue,
    skirt,
    backGoldTrim,
    outerFlapGeo,
    innerMsgGeo,
    frontTrimGeo,
    bowLoops,
    bowTails,
    streamerGeo,
    streamerSegs,
  } = useMemo(() => {
    const halfAngle = 1.06;
    const overlap = 0.05;

    // 1. Rear pleated outer collar covering back ~244° (overlapping subtly behind front flap when closed)
    const backStart = halfAngle - overlap;
    const backLen = Math.PI * 2 - backStart * 2;
    const back = new THREE.CylinderGeometry(1.74, 0.24, 2.08, 72, 24, true, backStart, backLen);
    const bp = back.attributes.position;
    for (let i = 0; i < bp.count; i++) {
      const x = bp.getX(i);
      const y = bp.getY(i);
      const z = bp.getZ(i);
      const a = Math.atan2(z, x);
      const w = (y + 1.04) / 2.08;
      const backLift = Math.max(0, -Math.sin(a)) * 0.62 * w;
      const pleats =
        w * (0.085 * Math.sin(a * 7 + 0.4) + 0.04 * Math.sin(a * 13 - 0.8) + 0.02 * Math.sin(a * 21));
      const flare = 1 + pleats + 0.09 * Math.pow(w, 2.1);
      bp.setXYZ(i, x * flare, y + backLift, z * flare);
    }
    back.computeVertexNormals();

    // 2. Seamless full 360° lower waist-to-stem collar (y: -1.04 to -0.66)
    const low = new THREE.CylinderGeometry(0.514, 0.24, 0.38, 64, 6, true);
    const lp = low.attributes.position;
    for (let i = 0; i < lp.count; i++) {
      const x = lp.getX(i);
      const y = lp.getY(i);
      const z = lp.getZ(i);
      const a = Math.atan2(z, x);
      const w = (y + 0.19) / 2.08;
      const pleats =
        w * (0.085 * Math.sin(a * 7 + 0.4) + 0.04 * Math.sin(a * 13 - 0.8) + 0.02 * Math.sin(a * 21));
      const flare = 1 + pleats + 0.09 * Math.pow(w, 2.1);
      lp.setXYZ(i, x * flare, y, z * flare);
    }
    low.computeVertexNormals();

    // 3. Sheer pearl tissue veil peeking behind rear collar & framing stems when unwrapped
    const tissue = new THREE.CylinderGeometry(1.62, 0.22, 2.26, 72, 20, true, backStart + 0.08, backLen - 0.16);
    const tp = tissue.attributes.position;
    for (let i = 0; i < tp.count; i++) {
      const x = tp.getX(i);
      const y = tp.getY(i);
      const z = tp.getZ(i);
      const a = Math.atan2(z, x);
      const w = (y + 1.13) / 2.26;
      const backLift = Math.max(0, -Math.sin(a)) * 0.56 * w;
      const crinkle = w * (0.065 * Math.sin(a * 11 + 1.2) + 0.032 * Math.cos(a * 19));
      tp.setXYZ(i, x * (1 + crinkle), y + 0.14 * w + backLift, z * (1 + crinkle));
    }
    tissue.computeVertexNormals();

    // 4. Lower flared paper skirt hugging stems
    const sk = new THREE.CylinderGeometry(0.24, 0.68, 0.92, 64, 12, true);
    const sp = sk.attributes.position;
    for (let i = 0; i < sp.count; i++) {
      const x = sp.getX(i);
      const y = sp.getY(i);
      const z = sp.getZ(i);
      const a = Math.atan2(z, x);
      const w = 1 - (y + 0.46) / 0.92;
      const pleats = w * (0.08 * Math.sin(a * 8 + 0.6) + 0.035 * Math.sin(a * 15));
      sp.setXYZ(i, x * (1 + pleats), y, z * (1 + pleats));
    }
    sk.computeVertexNormals();

    // 5. Rear rose-gold foil hairline matching outerBack top rim
    const rimPts = [];
    for (let i = 0; i <= 72; i++) {
      const theta = backStart + (i / 72) * backLen;
      const sx = Math.sin(theta);
      const sz = Math.cos(theta);
      const a = Math.atan2(sz, sx);
      const backLift = Math.max(0, -Math.sin(a)) * 0.62;
      const pleats = 0.085 * Math.sin(a * 7 + 0.4) + 0.04 * Math.sin(a * 13 - 0.8) + 0.02 * Math.sin(a * 21);
      const rad = 1.74 * (1 + pleats + 0.09);
      rimPts.push(V(sx * rad, 1.04 + backLift, sz * rad));
    }
    const rearTrim = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rimPts, false), 90, 0.011, 6, false);

    // 6. Articulated morphing front wrap flap (outer paper + inner message parchment + lip foil)
    const flapGeos = buildFrontFlapGeos();

    // 7. Sculpted double-loop silk satin bow
    const loopConfigs = [
      [V(0, 0, 0), V(-0.28, 0.16, 0.09), V(-0.54, 0.06, 0.04), V(-0.35, -0.14, 0.06), V(0, -0.02, 0)],
      [V(0, 0, 0), V(0.28, 0.16, 0.09), V(0.54, 0.06, 0.04), V(0.35, -0.14, 0.06), V(0, -0.02, 0)],
      [V(0, 0.01, 0.02), V(-0.2, 0.14, 0.14), V(-0.34, 0.04, 0.09), V(-0.2, -0.08, 0.07), V(0, -0.01, 0.02)],
      [V(0, 0.01, 0.02), V(0.2, 0.14, 0.14), V(0.34, 0.04, 0.09), V(0.2, -0.08, 0.07), V(0, -0.01, 0.02)],
    ];
    const loops = loopConfigs.map((pts, i) =>
      createRibbonGeo(new THREE.CatmullRomCurve3(pts, false), i < 2 ? 0.085 : 0.062, 0.009, 28, false)
    );

    const tailLeft = createRibbonGeo(
      new THREE.CatmullRomCurve3([
        V(-0.02, -0.02, 0.02),
        V(-0.14, -0.28, 0.12),
        V(-0.25, -0.62, 0.08),
        V(-0.34, -0.92, 0.18),
      ]),
      0.064,
      0.008,
      26,
      true
    );
    const tailRight = createRibbonGeo(
      new THREE.CatmullRomCurve3([
        V(0.02, -0.02, 0.02),
        V(0.15, -0.32, 0.14),
        V(0.28, -0.66, 0.07),
        V(0.33, -0.96, 0.16),
      ]),
      0.064,
      0.008,
      26,
      true
    );

    // 8. Unraveling silk ribbon streamer drawn outward via setDrawRange as you pull
    const segs = 48;
    const streamer = createRibbonGeo(
      new THREE.CatmullRomCurve3([
        V(0, 0, 0.02),
        V(0.36, 0.08, 0.18),
        V(0.84, -0.14, 0.34),
        V(1.32, 0.0, 0.48),
        V(1.76, -0.32, 0.6),
        V(2.14, -0.66, 0.72),
      ]),
      0.056,
      0.008,
      segs,
      true
    );

    return {
      outerBack: back,
      lowerCollar: low,
      innerTissue: tissue,
      skirt: sk,
      backGoldTrim: rearTrim,
      outerFlapGeo: flapGeos.outerFlapGeo,
      innerMsgGeo: flapGeos.innerMsgGeo,
      frontTrimGeo: flapGeos.frontTrimGeo,
      bowLoops: loops,
      bowTails: [tailLeft, tailRight],
      streamerGeo: streamer,
      streamerSegs: segs,
    };
  }, []);

  // Re-render inner wrap calligraphy texture cleanly on palette change or Google Font load
  const innerMsgTex = useMemo(() => {
    void fontTick;
    return createInnerMessageTexture(palette);
  }, [palette, fontTick]);

  useEffect(() => {
    if (prevMsgTexRef.current && prevMsgTexRef.current !== innerMsgTex) {
      prevMsgTexRef.current.dispose();
    }
    prevMsgTexRef.current = innerMsgTex;
  }, [innerMsgTex]);

  // Διακριτικό «σε λατρεύω» μέσα στο περιτύλιγμα
  const backMsgGeo = useMemo(createBackMessageGeo, []);
  const backMsgTex = useMemo(() => {
    void fontTick;
    return createBackMessageTexture(palette);
  }, [palette, fontTick]);
  useEffect(() => () => backMsgTex.dispose(), [backMsgTex]);

  const satinMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: PALETTES.rose.satin,
        bumpMap: satinBump,
        bumpScale: 0.007,
        roughness: 0.28,
        metalness: 0.12,
        sheen: 1.0,
        sheenRoughness: 0.3,
        sheenColor: new THREE.Color(PALETTES.rose.satinSheen),
        clearcoat: 0.55,
        clearcoatRoughness: 0.26,
        transparent: true,
        opacity: 1,
        depthWrite: true,
        side: THREE.DoubleSide,
      }),
    [satinBump]
  );

  useEffect(() => {
    satinMat.color.set(palette.satin);
    satinMat.sheenColor.set(palette.satinSheen);
  }, [palette, satinMat]);

  useFrame((_, dt) => {
    const k = 1 - Math.exp(-Math.min(dt, 0.05) * 7.5);
    curUnwrap.current += (unwrapRef.current - curUnwrap.current) * k;
    const u = THREE.MathUtils.clamp(curUnwrap.current, 0, 1);

    // Stage 1 (0 -> 0.58): bow loosens, streamer unspools, band opens & drifts away
    const untie = THREE.MathUtils.smoothstep(u, 0.0, 0.58);
    const fadeOut = 1.0 - THREE.MathUtils.smoothstep(u, 0.52, 0.88);

    if (ribbonGroupRef.current) {
      ribbonGroupRef.current.visible = fadeOut > 0.015;
      ribbonGroupRef.current.position.set(untie * 0.22, -0.66 - untie * 0.28, untie * 0.16);
      satinMat.opacity = fadeOut;
    }

    if (bandRef.current) {
      const expand = 1.0 + untie * 0.22;
      bandRef.current.scale.set(expand, expand, 2.55 * (1 - untie * 0.18));
      bandRef.current.rotation.z = untie * 0.14;
    }
    if (leftLoopRef.current) {
      leftLoopRef.current.position.set(-untie * 0.34, -untie * 0.08, untie * 0.06);
      leftLoopRef.current.rotation.set(0, untie * 0.3, untie * 0.52);
      leftLoopRef.current.scale.set(1 + untie * 0.16, 1 - untie * 0.42, 1);
    }
    if (rightLoopRef.current) {
      rightLoopRef.current.position.set(untie * 0.42, -untie * 0.06, untie * 0.12);
      rightLoopRef.current.rotation.set(0, -untie * 0.34, -untie * 0.48);
      rightLoopRef.current.scale.set(1 + untie * 0.2, 1 - untie * 0.45, 1);
    }
    if (innerLeftRef.current) {
      innerLeftRef.current.position.set(-untie * 0.18, -untie * 0.08, untie * 0.05);
      innerLeftRef.current.scale.setScalar(1 - untie * 0.45);
    }
    if (innerRightRef.current) {
      innerRightRef.current.position.set(untie * 0.24, -untie * 0.08, untie * 0.06);
      innerRightRef.current.scale.setScalar(1 - untie * 0.45);
    }
    if (knotRef.current) {
      knotRef.current.scale.set(1.08 + untie * 0.18, 1.25 * (1 - untie * 0.42), 0.85 * (1 - untie * 0.3));
    }
    if (tailLeftRef.current) {
      tailLeftRef.current.position.set(-untie * 0.26, -untie * 0.24, untie * 0.12);
      tailLeftRef.current.rotation.z = -untie * 0.24;
    }
    if (tailRightRef.current) {
      tailRightRef.current.position.set(untie * 0.34, -untie * 0.22, untie * 0.16);
      tailRightRef.current.rotation.z = untie * 0.36;
    }
    if (streamerRef.current) {
      const pull = THREE.MathUtils.smoothstep(u, 0.02, 0.56);
      const visSegs = Math.floor(pull * streamerSegs);
      streamerGeo.setDrawRange(0, visSegs * 36);
      streamerRef.current.visible = visSegs > 0 && fadeOut > 0.015;
    }

    // Stage 2 (0.26 -> 0.96): front bouquet wrap unfolds gracefully down exposing the message
    const flapT = THREE.MathUtils.smoothstep(u, 0.24, 0.96);
    const flapEase = 1 - Math.pow(1 - flapT, 3);
    if (flapGroupRef.current) {
      flapGroupRef.current.rotation.x = flapEase * 148 * DEG;
    }
    const morphT = THREE.MathUtils.smoothstep(flapT, 0.04, 0.78);
    if (outerFlapMeshRef.current?.morphTargetInfluences) {
      outerFlapMeshRef.current.morphTargetInfluences[0] = morphT;
    }
    if (innerMsgMeshRef.current?.morphTargetInfluences) {
      innerMsgMeshRef.current.morphTargetInfluences[0] = morphT;
    }
    if (frontTrimMeshRef.current?.morphTargetInfluences) {
      frontTrimMeshRef.current.morphTargetInfluences[0] = morphT;
    }

    // Warm subtle light bathing the exposed note paper
    if (noteLightRef.current) {
      noteLightRef.current.intensity = THREE.MathUtils.smoothstep(u, 0.45, 0.95) * 9.5;
    }
    if (revealSparklesRef.current) {
      revealSparklesRef.current.visible = u > 0.55;
    }
  });

  return (
    <group position={[0, -1.32, 0]}>
      {/* Rear pleated outer collar */}
      <mesh geometry={outerBack}>
        <meshPhysicalMaterial
          color={palette.wrap}
          bumpMap={paperBump}
          bumpScale={0.015}
          roughness={0.78}
          sheen={0.85}
          sheenColor={palette.sheen}
          side={THREE.FrontSide}
        />
      </mesh>
      <mesh geometry={outerBack} scale={0.986}>
        <meshStandardMaterial color={palette.lining} roughness={0.86} side={THREE.BackSide} />
      </mesh>

      {/* Το κρυφό μήνυμα στην εσωτερική πλευρά */}
      <mesh geometry={backMsgGeo} renderOrder={2}>
        <meshStandardMaterial map={backMsgTex} transparent opacity={0.7} depthWrite={false} roughness={0.8} />
      </mesh>

      {/* Seamless lower 360° collar below the waist */}
      <mesh geometry={lowerCollar} position={[0, -0.85, 0]}>
        <meshPhysicalMaterial
          color={palette.wrap}
          bumpMap={paperBump}
          bumpScale={0.015}
          roughness={0.78}
          sheen={0.85}
          sheenColor={palette.sheen}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Rear rose-gold foil hairline */}
      <mesh geometry={backGoldTrim}>
        <meshStandardMaterial color={palette.foil} metalness={0.92} roughness={0.22} />
      </mesh>

      {/* Sheer pearl tissue veil peeking behind rear collar */}
      <mesh geometry={innerTissue}>
        <meshPhysicalMaterial
          color={palette.tissue}
          transparent
          opacity={0.72}
          bumpMap={paperBump}
          bumpScale={0.01}
          roughness={0.72}
          sheen={0.9}
          sheenColor="#ffffff"
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Lower pleated skirt */}
      <mesh geometry={skirt} position={[0, -1.16, 0]}>
        <meshPhysicalMaterial
          color={palette.skirt}
          bumpMap={paperBump}
          bumpScale={0.014}
          roughness={0.8}
          sheen={0.7}
          sheenColor={palette.sheen}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Articulated front wrap flap — unfolds downward revealing the message inside */}
      <group ref={flapGroupRef} position={[0, -0.66, 0.525]}>
        <mesh ref={outerFlapMeshRef} geometry={outerFlapGeo} morphTargetInfluences={[0]}>
          <meshPhysicalMaterial
            color={palette.wrap}
            bumpMap={paperBump}
            bumpScale={0.015}
            roughness={0.78}
            sheen={0.85}
            sheenColor={palette.sheen}
            side={THREE.FrontSide}
          />
        </mesh>

        {/* Inner cotton parchment lining with calligraphy */}
        <mesh ref={innerMsgMeshRef} geometry={innerMsgGeo} morphTargetInfluences={[0]}>
          <meshPhysicalMaterial
            map={innerMsgTex}
            bumpMap={paperBump}
            bumpScale={0.008}
            roughness={0.86}
            metalness={0.0}
            sheen={0.35}
            sheenColor={palette.sheen}
            side={THREE.FrontSide}
          />
        </mesh>

        {/* Metallic rose-gold edge along the unfolding lip */}
        <mesh ref={frontTrimMeshRef} geometry={frontTrimGeo} morphTargetInfluences={[0]}>
          <meshStandardMaterial color={palette.foil} metalness={0.92} roughness={0.22} side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* Subtle warm light illuminating the opened inner paper */}
      <pointLight ref={noteLightRef} position={[0, -0.58, 2.55]} intensity={0} distance={6.5} decay={2} color="#fff0ea" />

      <group ref={revealSparklesRef} visible={false} position={[0, -1.25, 1.35]}>
        <Sparkles count={18} scale={[1.9, 1.2, 0.7]} size={1.8} speed={0.25} color={palette.sparklesA} opacity={0.65} />
      </group>

      {/* Waist ribbon band (correctly sized to hug outer pleats r=0.54) & unspooling bow */}
      <group ref={ribbonGroupRef} position={[0, -0.66, 0]}>
        <mesh ref={bandRef} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 2.55]} material={satinMat}>
          <torusGeometry args={[0.54, 0.028, 14, 72]} />
        </mesh>

        <group position={[0, 0.0, 0.585]}>
          <mesh ref={leftLoopRef} geometry={bowLoops[0]} material={satinMat} />
          <mesh ref={rightLoopRef} geometry={bowLoops[1]} material={satinMat} />
          <mesh ref={innerLeftRef} geometry={bowLoops[2]} material={satinMat} />
          <mesh ref={innerRightRef} geometry={bowLoops[3]} material={satinMat} />
          <mesh ref={tailLeftRef} geometry={bowTails[0]} material={satinMat} />
          <mesh ref={tailRightRef} geometry={bowTails[1]} material={satinMat} />
          <mesh ref={knotRef} scale={[1.08, 1.25, 0.85]} material={satinMat}>
            <sphereGeometry args={[0.072, 18, 16]} />
          </mesh>
          <mesh ref={streamerRef} geometry={streamerGeo} material={satinMat} visible={false} />
        </group>
      </group>
    </group>
  );
}

function FallingPetals({ count = 64, paletteColors, sheenColor }) {
  const ref = useRef(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const geo = useMemo(() => {
    const white = new THREE.Color("#ffffff");
    const g = createSculptedPetal({
      segX: 5,
      segY: 6,
      cup: 0.38,
      curl: 0.34,
      waveAmp: 0.025,
      waveFreq: 5,
      notch: 0.06,
      phase: 1.2,
      c0: white,
      c1: white,
      cEdge: white,
    });
    if (g.attributes.aMix) g.deleteAttribute("aMix");
    g.scale(0.18, 0.18, 0.18);
    return g;
  }, []);

  const particles = useMemo(() => {
    const r = mulberry32(777);
    return Array.from({ length: count }, () => ({
      x: (r() - 0.5) * 9.5,
      z: (r() - 0.5) * 6.5 - 0.6,
      speed: 0.22 + r() * 0.32,
      offset: r() * 10,
      phase: r() * Math.PI * 2,
      scale: 0.6 + r() * 0.85,
      spin: 0.45 + r() * 1.15,
    }));
  }, [count]);

  useEffect(() => {
    if (!ref.current) return;
    const cols = paletteColors.map((h) => new THREE.Color(h));
    particles.forEach((_, i) => ref.current.setColorAt(i, cols[i % cols.length]));
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
  }, [particles, paletteColors]);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    particles.forEach((p, i) => {
      dummy.position.set(
        p.x + Math.sin(t * 0.55 + p.phase) * 0.68,
        4.4 - ((t * p.speed + p.offset) % 9.5),
        p.z + Math.cos(t * 0.42 + p.phase) * 0.48
      );
      dummy.rotation.set(t * p.spin + p.phase, t * 0.68 * p.spin, t * 0.42 + p.phase);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      ref.current.setMatrixAt(i, dummy.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[geo, undefined, count]} frustumCulled={false}>
      <meshPhysicalMaterial roughness={0.55} sheen={0.8} sheenColor={sheenColor} side={THREE.DoubleSide} />
    </instancedMesh>
  );
}

/* ───────────────────────── Moon billboard ───────────────────────── */
function MoonDisk({ position, material }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) ref.current.lookAt(0, 0, 0);
  }, [position]);

  return (
    <group position={position}>
      <mesh ref={ref} material={material}>
        <sphereGeometry args={[1.65, 32, 32]} />
      </mesh>
      <mesh>
        <sphereGeometry args={[2.35, 24, 24]} />
        <meshBasicMaterial
          color="#d8d6ff"
          transparent
          opacity={0.08}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    </group>
  );
}

/* ───────────────────────── ultra-subtle shooting stars shader ───────────────────────── */
function ShootingStars({ enabled }) {
  const meshRefs = useRef([]);

  const meteors = useMemo(() => {
    const configs = [
      { pos: [-26, 20, -44], tangent: [0.9, -0.44, 0.1], len: 8.5, thick: 0.24, travel: 22, period: 11.5, dur: 1.3, offset: 2.0, maxOp: 0.42, tint: "#e6efff" },
      { pos: [28, 22, -42], tangent: [-0.85, -0.5, 0.08], len: 7.4, thick: 0.22, travel: 19, period: 15.0, dur: 1.15, offset: 7.4, maxOp: 0.36, tint: "#fff2f8" },
      { pos: [-10, 26, -48], tangent: [0.78, -0.62, 0.05], len: 9.2, thick: 0.22, travel: 24, period: 18.5, dur: 1.4, offset: 12.2, maxOp: 0.32, tint: "#dce9ff" },
      { pos: [14, 18, 45], tangent: [-0.88, -0.46, -0.05], len: 7.8, thick: 0.22, travel: 20, period: 16.2, dur: 1.25, offset: 4.5, maxOp: 0.35, tint: "#f7ecff" },
      { pos: [-34, 16, 28], tangent: [0.64, -0.48, -0.6], len: 7.2, thick: 0.22, travel: 18, period: 20.4, dur: 1.2, offset: 14.8, maxOp: 0.3, tint: "#fff4ec" },
    ];

    return configs.map((cfg) => {
      const mid = V(cfg.pos[0], cfg.pos[1], cfg.pos[2]).normalize().multiplyScalar(53);
      const outNormal = mid.clone().negate().normalize();
      const rawT = V(cfg.tangent[0], cfg.tangent[1], cfg.tangent[2]);
      const vel = rawT.sub(outNormal.clone().multiplyScalar(rawT.dot(outNormal))).normalize();
      const side = new THREE.Vector3().crossVectors(outNormal, vel).normalize();
      const rot = new THREE.Matrix4().makeBasis(vel, side, outNormal);
      const quat = new THREE.Quaternion().setFromRotationMatrix(rot);

      const mat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        toneMapped: false,
        uniforms: {
          uOpacity: { value: 0 },
          uHeadColor: { value: new THREE.Color(cfg.tint).multiplyScalar(1.35) },
          uTailColor: { value: new THREE.Color("#b4c9ff") },
        },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uOpacity;
          uniform vec3 uHeadColor;
          uniform vec3 uTailColor;
          varying vec2 vUv;

          void main() {
            float trailFade = pow(smoothstep(0.0, 0.90, vUv.x), 2.4) * (1.0 - smoothstep(0.90, 1.0, vUv.x));
            float halfW = mix(0.022, 0.145, pow(vUv.x, 1.6));
            float lineMask = 1.0 - smoothstep(0.0, halfW, abs(vUv.y - 0.5));
            float streak = trailFade * lineMask * 0.72;

            vec2 hp = vec2((vUv.x - 0.895) * 6.8, (vUv.y - 0.5) * 2.4);
            float head = exp(-dot(hp, hp) * 9.5) * 0.85;

            float alpha = clamp((streak + head) * uOpacity, 0.0, 1.0);
            if (alpha < 0.004) discard;
            vec3 col = mix(uTailColor, uHeadColor, smoothstep(0.25, 0.92, vUv.x));
            gl_FragColor = vec4(col * (1.0 + head * 0.45), alpha);
          }
        `,
      });

      return { ...cfg, mid, vel, quat, mat };
    });
  }, []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    meteors.forEach((m, i) => {
      const mesh = meshRefs.current[i];
      if (!mesh) return;
      if (!enabled) {
        mesh.visible = false;
        return;
      }
      const local = (t + m.offset) % m.period;
      if (local < m.dur) {
        const f = local / m.dur;
        const ease = 0.15 * f + 0.85 * f * f;
        mesh.visible = true;
        mesh.position.copy(m.mid).addScaledVector(m.vel, (ease - 0.5) * m.travel);
        m.mat.uniforms.uOpacity.value = Math.pow(Math.sin(f * Math.PI), 0.78) * m.maxOp;
      } else {
        mesh.visible = false;
      }
    });
  });

  return (
    <group>
      {meteors.map((m, i) => (
        <mesh
          key={i}
          ref={(el) => {
            meshRefs.current[i] = el;
          }}
          quaternion={m.quat}
          scale={[m.len, m.thick, 1]}
          material={m.mat}
          visible={false}
        >
          <planeGeometry args={[1, 1]} />
        </mesh>
      ))}
    </group>
  );
}

/* ───────────────────────── Kavala Sep 21, 2026 Sky + NASA Cocoon Blend ───────────────────────── */
function KavalaCocoonSky({ nebulaTex, nebulaStrength, showConstellations, showMeteors, timeOffsetHours }) {
  const skyRadius = 62;
  const spinGroupRef = useRef(null);

  const astro = useMemo(() => {
    const lst = getLSTDeg(EVENT_UTC_MS, KAVALA_LON);
    const ncpDir = eqToSceneDir(0, 90, lst, KAVALA_LAT, VIEW_AZ_DEG, 1).normalize();
    const r = mulberry32(20260921);

    const catPos = [];
    const catCol = [];
    const catVecs = CATALOG_STARS.map((s) => {
      const p = eqToSceneDir(s.ra, s.dec, lst, KAVALA_LAT, VIEW_AZ_DEG, skyRadius * 0.9);
      const boost = s.mag < 1.5 ? 1.85 : s.mag < 2.6 ? 1.4 : 1.15;
      const c = new THREE.Color(s.col).multiplyScalar(boost);
      catPos.push(p.x, p.y, p.z);
      catCol.push(c.r, c.g, c.b);
      return p;
    });
    const catGeo = new THREE.BufferGeometry();
    catGeo.setAttribute("position", new THREE.Float32BufferAttribute(catPos, 3));
    catGeo.setAttribute("color", new THREE.Float32BufferAttribute(catCol, 3));

    const triPts = [];
    SUMMER_TRIANGLE.forEach(([a, b]) => {
      triPts.push(catVecs[a].x, catVecs[a].y, catVecs[a].z, catVecs[b].x, catVecs[b].y, catVecs[b].z);
    });
    const triGeo = new THREE.BufferGeometry();
    triGeo.setAttribute("position", new THREE.Float32BufferAttribute(triPts, 3));

    const fPos = [];
    const fCol = [];
    const totalStars = 3800;
    for (let i = 0; i < totalStars; i++) {
      let p;
      if (i < 1650) {
        const lDeg = r() * 360;
        const bDeg = (r() + r() + r() - 1.5) * 16.5;
        const eq = galacticToEq(lDeg, bDeg);
        p = eqToSceneDir(eq.raHours, eq.decDeg, lst, KAVALA_LAT, VIEW_AZ_DEG, skyRadius * 0.94);
      } else {
        const z = r() * 2 - 1;
        const th = r() * Math.PI * 2;
        const rad = Math.sqrt(Math.max(0, 1 - z * z));
        p = V(rad * Math.cos(th), z, rad * Math.sin(th)).multiplyScalar(skyRadius * 0.96);
      }
      const tint = r();
      const lum = i < 1650 ? 0.55 + r() * 0.72 : 0.35 + r() * 0.8;
      const c =
        tint < 0.32
          ? new THREE.Color("#b8d4ff")
          : tint < 0.72
            ? new THREE.Color("#fff5eb")
            : new THREE.Color("#ffd8b8");
      c.multiplyScalar(lum);
      fPos.push(p.x, p.y, p.z);
      fCol.push(c.r, c.g, c.b);
    }
    const fieldGeo = new THREE.BufferGeometry();
    fieldGeo.setAttribute("position", new THREE.Float32BufferAttribute(fPos, 3));
    fieldGeo.setAttribute("color", new THREE.Float32BufferAttribute(fCol, 3));

    const moonEq = eclipticToEq(302.05, 0);
    const moonPos = eqToSceneDir(moonEq.raHours, moonEq.decDeg, lst, KAVALA_LAT, VIEW_AZ_DEG, skyRadius * 0.78);

    const satEq = eclipticToEq(12.35, -2.4);
    const satPos = eqToSceneDir(satEq.raHours, satEq.decDeg, lst, KAVALA_LAT, VIEW_AZ_DEG, skyRadius * 0.76);

    return { ncpDir, catGeo, triGeo, fieldGeo, moonPos, satPos };
  }, []);

  const moonTex = useMemo(createMoonTexture, []);

  const skyMat = useMemo(() => {
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTex: { value: nebulaTex },
        uTime: { value: 0 },
        uNebulaStrength: { value: 0.74 },
      },
      vertexShader: `
        varying vec3 vLocalDir;
        varying vec3 vWorldDir;
        void main() {
          vLocalDir = normalize(position);
          vWorldDir = normalize((modelMatrix * vec4(position, 1.0)).xyz);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uTex;
        uniform float uTime;
        uniform float uNebulaStrength;
        varying vec3 vLocalDir;
        varying vec3 vWorldDir;

        void main() {
          vec3 d = normalize(vLocalDir);
          vec3 wd = normalize(vWorldDir);
          float h = clamp(wd.y * 0.5 + 0.5, 0.0, 1.0);
          vec3 zenith = vec3(0.015, 0.012, 0.036);
          vec3 horizon = vec3(0.038, 0.018, 0.058);
          vec3 base = mix(horizon, zenith, smoothstep(0.15, 0.92, h));

          float u = atan(d.x, -d.z) / 6.2831853 + 0.5;
          float v = clamp(d.y * 0.78 + 0.52, 0.0, 1.0);
          vec2 nebUv = vec2(fract(u + 0.14), v);
          vec3 neb = texture2D(uTex, nebUv).rgb;

          float poleFade = smoothstep(-0.62, -0.05, wd.y) * smoothstep(0.96, 0.25, wd.y);
          float backFocus = 0.68 + 0.32 * smoothstep(-0.35, 0.85, -d.z);
          float pulse = 0.96 + 0.04 * sin(uTime * 0.18);

          vec3 col = base + neb * uNebulaStrength * poleFade * backFocus * pulse;
          col = mix(col, base + vec3(0.09, 0.035, 0.085), 0.14 * (1.0 - smoothstep(-0.2, 0.6, wd.y)));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    skyMat.uniforms.uTex.value = nebulaTex;
  }, [nebulaTex, skyMat]);

  useEffect(() => {
    skyMat.uniforms.uNebulaStrength.value = nebulaStrength;
  }, [nebulaStrength, skyMat]);

  useEffect(() => {
    if (!spinGroupRef.current) return;
    spinGroupRef.current.quaternion.setFromAxisAngle(astro.ncpDir, -timeOffsetHours * 15.041 * DEG);
  }, [timeOffsetHours, astro.ncpDir]);

  const moonMat = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: { uMap: { value: moonTex } },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNrm;
        void main() {
          vUv = uv;
          vNrm = normalize(normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        varying vec2 vUv;
        varying vec3 vNrm;
        void main() {
          vec3 albedo = texture2D(uMap, vUv).rgb;
          vec3 sunDir = normalize(vec3(0.86, 0.14, 0.49));
          float ndl = smoothstep(-0.08, 0.24, dot(vNrm, sunDir));
          vec3 earthshine = albedo * vec3(0.08, 0.10, 0.16);
          vec3 lit = albedo * vec3(1.18, 1.12, 1.02) * ndl + earthshine * (1.0 - ndl);
          gl_FragColor = vec4(lit, 1.0);
        }
      `,
    });
  }, [moonTex]);

  useFrame(({ clock }) => {
    skyMat.uniforms.uTime.value = clock.elapsedTime;
  });

  return (
    <group>
      <group ref={spinGroupRef}>
        <mesh material={skyMat}>
          <sphereGeometry args={[skyRadius, 64, 40]} />
        </mesh>

        <points geometry={astro.fieldGeo}>
          <pointsMaterial
            size={0.22}
            sizeAttenuation
            vertexColors
            transparent
            opacity={0.9}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </points>

        <points geometry={astro.catGeo}>
          <pointsMaterial
            size={0.62}
            sizeAttenuation
            vertexColors
            transparent
            opacity={1}
            depthWrite={false}
            toneMapped={false}
            blending={THREE.AdditiveBlending}
          />
        </points>

        {showConstellations && (
          <lineSegments geometry={astro.triGeo}>
            <lineBasicMaterial color="#b7d2ff" transparent opacity={0.26} depthWrite={false} />
          </lineSegments>
        )}

        <MoonDisk position={astro.moonPos} material={moonMat} />

        <group position={astro.satPos} rotation={[0.13, 0.4, 0.3]}>
          <mesh>
            <sphereGeometry args={[0.38, 16, 16]} />
            <meshBasicMaterial color={new THREE.Color("#ffdca2").multiplyScalar(1.35)} toneMapped={false} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.52, 0.88, 32]} />
            <meshBasicMaterial color="#e8c896" side={THREE.DoubleSide} transparent opacity={0.68} />
          </mesh>
        </group>
      </group>

      <ShootingStars enabled={showMeteors} />
    </group>
  );
}

/* ───────────────────────── responsive & gliding camera rig ───────────────────────── */
function CameraRig({ resetSignal, cardOpen, controlsRef, goalRef }) {
  const { camera, size } = useThree();
  const initialized = useRef(false);

  const getHomePose = useCallback(() => {
    const fov = 36;
    const aspect = Math.max(0.45, size.width / Math.max(1, size.height));
    const fitDist = 5.4 / 2 / (Math.tan(THREE.MathUtils.degToRad(fov / 2)) * Math.min(aspect, 1.35));
    const dist = Math.max(9.8, fitDist * 1.15);
    return { pos: V(0, 0.9, dist), target: V(0, -0.15, 0) };
  }, [size.width, size.height]);

  const getCardPose = useCallback(() => {
    const fov = 36;
    const aspect = Math.max(0.45, size.width / Math.max(1, size.height));
    const fitDist = 3.65 / 2 / (Math.tan(THREE.MathUtils.degToRad(fov / 2)) * Math.min(aspect, 1.15));
    const dist = Math.max(5.85, fitDist * 1.08);
    return { pos: V(0, -0.58, dist), target: V(0, -1.62, 0.45) };
  }, [size.width, size.height]);

  useEffect(() => {
    camera.fov = 36;
    camera.updateProjectionMatrix();
    if (!initialized.current) {
      const home = getHomePose();
      camera.position.copy(home.pos);
      if (controlsRef.current) {
        controlsRef.current.target.copy(home.target);
        controlsRef.current.update();
      } else {
        camera.lookAt(home.target);
      }
      initialized.current = true;
    }
  }, [camera, controlsRef, getHomePose]);

  useEffect(() => {
    if (!initialized.current) return;
    if (cardOpen) {
      const cp = getCardPose();
      goalRef.current = { active: true, pos: cp.pos, target: cp.target };
    } else {
      const home = getHomePose();
      goalRef.current = { active: true, pos: home.pos, target: home.target };
    }
  }, [cardOpen, resetSignal, getCardPose, getHomePose, goalRef]);

  useFrame((_, dt) => {
    const g = goalRef.current;
    if (!g.active) return;
    const k = 1 - Math.exp(-Math.min(dt, 0.05) * 4.8);
    camera.position.lerp(g.pos, k);
    if (controlsRef.current) {
      controlsRef.current.target.lerp(g.target, k);
      controlsRef.current.update();
    } else {
      camera.lookAt(g.target);
    }
    const targetDist = controlsRef.current ? controlsRef.current.target.distanceTo(g.target) : 0;
    if (camera.position.distanceTo(g.pos) < 0.025 && targetDist < 0.025) {
      g.active = false;
    }
  });

  return null;
}

/* ───────────────────────── subtle inline icons ───────────────────────── */
const IconCard = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="5" width="18" height="14" rx="2.5" />
    <path d="M3 7l9 6 9-6" />
  </svg>
);

const IconBloom = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 3a3.5 3.5 0 0 1 3.2 4.9A3.5 3.5 0 0 1 19 12a3.5 3.5 0 0 1-3.8 4.1A3.5 3.5 0 0 1 12 21a3.5 3.5 0 0 1-3.2-4.9A3.5 3.5 0 0 1 5 12a3.5 3.5 0 0 1 3.8-4.1A3.5 3.5 0 0 1 12 3Z" />
    <circle cx="12" cy="12" r="2.2" />
  </svg>
);

const IconRotate = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 12a9 9 0 1 1-2.64-6.36" />
    <polyline points="21 3 21 9 15 9" />
  </svg>
);

const IconSliders = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <line x1="4" y1="7" x2="20" y2="7" />
    <line x1="4" y1="17" x2="20" y2="17" />
    <circle cx="9" cy="7" r="2.2" />
    <circle cx="15" cy="17" r="2.2" />
  </svg>
);

const IconEye = ({ off }) => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    {off ? (
      <>
        <path d="M3 3l18 18" />
        <path d="M10.6 10.6A2 2 0 0 0 13.4 13.4" />
        <path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.1" />
        <path d="M6.6 6.6A16.8 16.8 0 0 0 2 12s3.5 7 10 7a10 10 0 0 0 4.3-.9" />
      </>
    ) : (
      <>
        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
        <circle cx="12" cy="12" r="2.8" />
      </>
    )}
  </svg>
);

/* ───────────────────────── root component ───────────────────────── */
export default function BouquetApp() {
  const bouquet = useMemo(buildBouquetData, []);
  const fallbackTex = useMemo(createCocoonFallbackTexture, []);
  const controlsRef = useRef(null);
  const fileInputRef = useRef(null);
  const replayState = useRef({ active: true, start: 0 });
  const prevLoadedTex = useRef(null);
  const goalRef = useRef({ active: false, pos: V(0, 0.9, 10.2), target: V(0, -0.15, 0) });
  const unwrapRef = useRef(0);
  const prevAutoRotateRef = useRef(true);
  const autoAnimRef = useRef(null);
  const trackRef = useRef(null);
  const dragStateRef = useRef({ dragging: false, moved: false, startX: 0 });

  const [nebulaTex, setNebulaTex] = useState(fallbackTex);
  const [isTouch, setIsTouch] = useState(false);
  const [fontTick, setFontTick] = useState(0);

  // Interactive controls state
  const [paletteKey, setPaletteKey] = useState("rose");
  const [bloom, setBloom] = useState(1.0);
  const [autoRotate, setAutoRotate] = useState(true);
  const [rotateSpeed, setRotateSpeed] = useState(0.55);
  const [nebulaStrength, setNebulaStrength] = useState(0.74);
  const [timeOffsetHours, setTimeOffsetHours] = useState(0);
  const [showConstellations, setShowConstellations] = useState(true);
  const [showPetals, setShowPetals] = useState(true);
  const [showSparkles, setShowSparkles] = useState(true);
  const [showMeteors, setShowMeteors] = useState(true);
  const [panelOpen, setPanelOpen] = useState(false);
  const [hudHidden, setHudHidden] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);

  // Card / ribbon unwrapping state
  const [cardOpen, setCardOpen] = useState(false);
  const [unwrapPct, setUnwrapPct] = useState(0);

  const palette = PALETTES[paletteKey];

  useEffect(() => {
    setIsTouch(window.matchMedia("(pointer: coarse)").matches);
  }, []);

  // Load EB Garamond (Greek italic serif) cleanly for the inner wrap message
  useEffect(() => {
    const id = "eb-garamond-greek-font";
    if (!document.getElementById(id)) {
      const link = document.createElement("link");
      link.id = id;
      link.rel = "stylesheet";
      link.href = "https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;1,400;1,500&display=swap";
      document.head.appendChild(link);
    }
    if (document.fonts && document.fonts.load) {
      document.fonts
        .load('italic 500 112px "EB Garamond"', "γειααα σε λατρεύω")
        .then(() => setFontTick((t) => t + 1))
        .catch(() => {});
    }
  }, []);

  useEffect(() => {
    applyPaletteToSpecies(bouquet.species, palette);
    bouquet.petalMat.sheenColor.set(palette.sheen);
    if (bouquet.petalMat.userData.sssUniform) {
      bouquet.petalMat.userData.sssUniform.value.set(palette.sss);
    }
    bouquet.gypBudMat.emissive.set(palette.sheen);
  }, [bouquet, palette]);

  useEffect(() => {
    return () => {
      if (autoAnimRef.current) cancelAnimationFrame(autoAnimRef.current);
    };
  }, []);

  const animateUnwrapTo = useCallback((target, durationMs = 2100) => {
    if (autoAnimRef.current) cancelAnimationFrame(autoAnimRef.current);
    const startVal = unwrapRef.current;
    const t0 = performance.now();
    const step = (now) => {
      const f = THREE.MathUtils.clamp((now - t0) / durationMs, 0, 1);
      const eased = f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2;
      const val = startVal + (target - startVal) * eased;
      unwrapRef.current = val;
      setUnwrapPct(val);
      if (f < 1) {
        autoAnimRef.current = requestAnimationFrame(step);
      } else {
        autoAnimRef.current = null;
      }
    };
    autoAnimRef.current = requestAnimationFrame(step);
  }, []);

  const toggleCard = () => {
    if (!cardOpen) {
      prevAutoRotateRef.current = autoRotate;
      setAutoRotate(false);
      setPanelOpen(false);
      setCardOpen(true);
    } else {
      setCardOpen(false);
      animateUnwrapTo(0, 1200);
      setAutoRotate(prevAutoRotateRef.current);
    }
  };

  const closeCardAndTie = () => {
    setCardOpen(false);
    animateUnwrapTo(0, 1200);
    setAutoRotate(prevAutoRotateRef.current);
  };

  // Pointer drag / tap ribbon pull handlers
  const handleTrackPointerDown = (e) => {
    if (autoAnimRef.current) cancelAnimationFrame(autoAnimRef.current);
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragStateRef.current = { dragging: true, moved: false, startX: e.clientX };
  };

  const handleTrackPointerMove = (e) => {
    if (!dragStateRef.current.dragging || !trackRef.current) return;
    if (Math.abs(e.clientX - dragStateRef.current.startX) > 6) {
      dragStateRef.current.moved = true;
    }
    const rect = trackRef.current.getBoundingClientRect();
    const usable = Math.max(1, rect.width - 36);
    const val = THREE.MathUtils.clamp((e.clientX - rect.left - 18) / usable, 0, 1);
    unwrapRef.current = val;
    setUnwrapPct(val);
  };

  const handleTrackPointerUp = () => {
    if (!dragStateRef.current.dragging) return;
    const { moved } = dragStateRef.current;
    dragStateRef.current.dragging = false;
    // Tap or pull past 35% completes unspooling effortlessly
    if (!moved) {
      animateUnwrapTo(unwrapRef.current < 0.5 ? 1 : 0, unwrapRef.current < 0.5 ? 2100 : 1200);
    } else if (unwrapRef.current >= 0.35) {
      animateUnwrapTo(1, 1300);
    } else {
      animateUnwrapTo(0, 750);
    }
  };

  const applyNebulaImage = useCallback((img) => {
    const tex = new THREE.Texture(img);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    if (prevLoadedTex.current) prevLoadedTex.current.dispose();
    prevLoadedTex.current = tex;
    setNebulaTex(tex);
  }, []);

  useEffect(() => {
    const candidates = ["/Cocoon_Czerski_3000_2.jpg", "/Cocoon_Czerski_3000.jpg", "/cocoon.jpg"];
    let cancelled = false;
    const tryLoad = (idx) => {
      if (cancelled || idx >= candidates.length) return;
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        if (!cancelled) applyNebulaImage(img);
      };
      img.onerror = () => tryLoad(idx + 1);
      img.src = candidates[idx];
    };
    tryLoad(0);
    return () => {
      cancelled = true;
    };
  }, [applyNebulaImage]);

  const loadImageFile = useCallback(
    (file) => {
      if (!file || !file.type.startsWith("image/")) return;
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        applyNebulaImage(img);
        URL.revokeObjectURL(url);
      };
      img.src = url;
    },
    [applyNebulaImage]
  );

  const handleDrop = (e) => {
    e.preventDefault();
    loadImageFile(e.dataTransfer?.files?.[0]);
  };

  const triggerBloomReplay = () => {
    if (bloom < 0.25) setBloom(1.0);
    replayState.current = { active: true, start: -1 };
  };

  const isUnwrapped = unwrapPct >= 0.85;

  return (
    <div className="bq-root" onDragOver={(e) => e.preventDefault()} onDrop={handleDrop}>
      <style>{`
        .bq-root {
          position: fixed;
          inset: 0;
          width: 100vw;
          height: 100vh;
          height: 100dvh;
          overflow: hidden;
          background: #06030d;
          margin: 0;
          padding: 0;
          font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif;
          user-select: none;
          -webkit-user-select: none;
          -webkit-font-smoothing: antialiased;
        }
        .bq-dock-wrap {
          position: fixed;
          left: 50%;
          bottom: max(18px, env(safe-area-inset-bottom, 18px));
          transform: translateX(-50%);
          z-index: 20;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 10px;
          max-width: calc(100vw - 24px);
          pointer-events: none;
        }
        .bq-dock {
          pointer-events: auto;
          display: flex;
          align-items: center;
          gap: 5px;
          padding: 6px 10px;
          border-radius: 999px;
          background: rgba(14, 9, 24, 0.62);
          border: 1px solid rgba(255, 232, 245, 0.14);
          backdrop-filter: blur(20px) saturate(145%);
          -webkit-backdrop-filter: blur(20px) saturate(145%);
          box-shadow: 0 12px 36px rgba(0, 0, 0, 0.48), inset 0 1px 0 rgba(255, 255, 255, 0.08);
          flex-wrap: nowrap;
        }
        .bq-btn {
          appearance: none;
          border: 1px solid transparent;
          background: transparent;
          color: rgba(255, 244, 250, 0.82);
          font-size: 12.5px;
          font-weight: 500;
          letter-spacing: 0.01em;
          padding: 7px 11px;
          border-radius: 999px;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          cursor: pointer;
          white-space: nowrap;
          transition: background 0.18s ease, color 0.18s ease, border-color 0.18s ease;
        }
        .bq-btn:hover {
          background: rgba(255, 235, 246, 0.1);
          color: #fff;
        }
        .bq-btn.active {
          background: rgba(255, 210, 232, 0.18);
          border-color: rgba(255, 214, 235, 0.36);
          color: #fff;
        }
        .bq-btn-card {
          background: rgba(214, 72, 134, 0.18);
          border-color: rgba(255, 198, 224, 0.28);
          color: #fff2f8;
        }
        .bq-btn-card:hover {
          background: rgba(214, 72, 134, 0.3);
        }
        .bq-btn-card.active {
          background: rgba(214, 72, 134, 0.36);
          border-color: rgba(255, 214, 235, 0.54);
        }
        .bq-sep {
          width: 1px;
          height: 20px;
          background: rgba(255, 232, 245, 0.14);
          flex-shrink: 0;
        }
        .bq-swatches {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 0 4px;
        }
        .bq-swatch {
          appearance: none;
          width: 21px;
          height: 21px;
          border-radius: 999px;
          border: 1.5px solid rgba(255, 255, 255, 0.25);
          cursor: pointer;
          padding: 0;
          flex-shrink: 0;
          transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
        }
        .bq-swatch:hover { transform: scale(1.12); }
        .bq-swatch.active {
          border-color: #fff;
          transform: scale(1.14);
          box-shadow: 0 0 0 2px rgba(255, 235, 245, 0.32);
        }

        /* Delicate pull-ribbon card prompt */
        .bq-card-prompt {
          pointer-events: auto;
          width: min(304px, calc(100vw - 28px));
          padding: 15px 18px 14px;
          border-radius: 22px;
          background: rgba(15, 9, 25, 0.72);
          border: 1px solid rgba(255, 224, 240, 0.22);
          backdrop-filter: blur(22px) saturate(150%);
          -webkit-backdrop-filter: blur(22px) saturate(150%);
          box-shadow: 0 18px 46px rgba(0, 0, 0, 0.54), inset 0 1px 0 rgba(255, 255, 255, 0.12);
          color: #fff5fa;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 11px;
          animation: bqFadeUp 0.38s cubic-bezier(0.22, 1, 0.36, 1);
        }
        @keyframes bqFadeUp {
          from { opacity: 0; transform: translateY(10px) scale(0.97); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        .bq-card-title {
          font-family: "EB Garamond", "Palatino Linotype", "Palatino", "Georgia", serif;
          font-style: italic;
          font-size: 20px;
          font-weight: 500;
          letter-spacing: 0.015em;
          color: rgba(255, 244, 250, 0.96);
          line-height: 1.15;
          text-align: center;
        }
        .bq-ribbon-track {
          position: relative;
          width: 100%;
          height: 40px;
          border-radius: 999px;
          background: rgba(255, 232, 244, 0.08);
          border: 1px solid rgba(255, 214, 235, 0.22);
          overflow: hidden;
          cursor: grab;
          touch-action: none;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .bq-ribbon-track:active {
          cursor: grabbing;
        }
        .bq-ribbon-fill {
          position: absolute;
          left: 0;
          top: 0;
          bottom: 0;
          border-radius: 999px;
          opacity: 0.55;
          pointer-events: none;
        }
        .bq-ribbon-hint {
          font-size: 11.5px;
          letter-spacing: 0.05em;
          color: rgba(255, 238, 247, 0.62);
          pointer-events: none;
          transition: opacity 0.2s ease;
        }
        .bq-ribbon-knob {
          position: absolute;
          top: 4px;
          width: 30px;
          height: 30px;
          border-radius: 999px;
          display: grid;
          place-items: center;
          color: #fff;
          font-size: 13px;
          box-shadow: 0 3px 12px rgba(0, 0, 0, 0.45), inset 0 1px 1px rgba(255, 255, 255, 0.42);
          pointer-events: none;
        }
        .bq-card-actions {
          display: flex;
          gap: 8px;
          width: 100%;
        }

        .bq-panel {
          pointer-events: auto;
          width: min(312px, calc(100vw - 28px));
          padding: 16px 18px 14px;
          border-radius: 20px;
          background: rgba(13, 8, 22, 0.78);
          border: 1px solid rgba(255, 232, 245, 0.16);
          backdrop-filter: blur(22px) saturate(150%);
          -webkit-backdrop-filter: blur(22px) saturate(150%);
          box-shadow: 0 18px 46px rgba(0, 0, 0, 0.56), inset 0 1px 0 rgba(255, 255, 255, 0.08);
          color: rgba(255, 245, 250, 0.9);
          display: flex;
          flex-direction: column;
          gap: 13px;
        }
        .bq-row { display: flex; flex-direction: column; gap: 6px; }
        .bq-row-head {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 11.5px;
          color: rgba(255, 236, 246, 0.74);
        }
        .bq-val { font-variant-numeric: tabular-nums; color: rgba(255, 248, 252, 0.96); font-weight: 500; }
        .bq-slider {
          -webkit-appearance: none;
          appearance: none;
          width: 100%;
          height: 3px;
          border-radius: 999px;
          background: rgba(255, 232, 245, 0.22);
          outline: none;
          cursor: pointer;
        }
        .bq-slider::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: 14px;
          height: 14px;
          border-radius: 999px;
          background: #fff5fa;
          border: 1.5px solid rgba(20, 10, 32, 0.35);
          box-shadow: 0 1px 6px rgba(0, 0, 0, 0.45);
          cursor: pointer;
        }
        .bq-slider::-moz-range-thumb {
          width: 14px;
          height: 14px;
          border-radius: 999px;
          background: #fff5fa;
          border: 1.5px solid rgba(20, 10, 32, 0.35);
          box-shadow: 0 1px 6px rgba(0, 0, 0, 0.45);
          cursor: pointer;
        }
        .bq-chips {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 6px;
        }
        .bq-chip {
          appearance: none;
          font-size: 11.5px;
          font-weight: 500;
          padding: 6px 8px;
          border-radius: 10px;
          border: 1px solid rgba(255, 232, 245, 0.14);
          background: rgba(255, 235, 246, 0.05);
          color: rgba(255, 242, 249, 0.68);
          cursor: pointer;
          transition: all 0.16s ease;
        }
        .bq-chip.active {
          background: rgba(255, 212, 234, 0.18);
          border-color: rgba(255, 218, 236, 0.36);
          color: #fff;
        }
        .bq-actions {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 6px;
          padding-top: 2px;
        }
        .bq-action {
          flex: 1;
          appearance: none;
          font-size: 11.5px;
          font-weight: 500;
          padding: 7.5px 10px;
          border-radius: 10px;
          border: 1px solid rgba(255, 232, 245, 0.18);
          background: rgba(255, 255, 255, 0.06);
          color: rgba(255, 245, 250, 0.9);
          cursor: pointer;
          transition: background 0.16s ease;
        }
        .bq-action:hover { background: rgba(255, 235, 246, 0.16); }
        .bq-eye {
          position: fixed;
          right: max(16px, env(safe-area-inset-right, 16px));
          bottom: max(22px, env(safe-area-inset-bottom, 22px));
          z-index: 21;
          width: 34px;
          height: 34px;
          border-radius: 999px;
          border: 1px solid rgba(255, 232, 245, 0.14);
          background: rgba(14, 9, 24, 0.52);
          color: rgba(255, 244, 250, 0.72);
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
          display: grid;
          place-items: center;
          cursor: pointer;
          transition: color 0.16s ease, background 0.16s ease;
        }
        .bq-eye:hover { color: #fff; background: rgba(255, 235, 246, 0.16); }
        @media (max-width: 640px) {
          .bq-dock-wrap {
            left: 10px;
            right: 10px;
            transform: none;
            max-width: none;
            bottom: max(10px, env(safe-area-inset-bottom));
          }
          .bq-dock {
            width: 100%;
            box-sizing: border-box;
            flex-wrap: wrap;
            padding: 10px 8px 8px;
            gap: 4px;
            border-radius: 24px;
          }
          .bq-sep { display: none; }
          .bq-swatches { order: -1; width: 100%; justify-content: space-evenly; padding: 0 0 6px; }
          .bq-swatch { width: 32px; height: 32px; }
          .bq-btn {
            flex: 1;
            min-width: 0;
            min-height: 50px;
            padding: 6px 2px;
            flex-direction: column;
            justify-content: center;
            gap: 4px;
            border-radius: 16px;
            font-size: 11px;
          }
          .bq-panel, .bq-card-prompt { width: 100%; box-sizing: border-box; }
          .bq-panel { max-height: 44dvh; overflow-y: auto; }
          .bq-slider { margin: 8px 0; }
          .bq-chip, .bq-action { min-height: 44px; font-size: 13px; }
          .bq-ribbon-track { height: 48px; }
          .bq-ribbon-knob { top: 8px; }
          .bq-dock-wrap:has(.bq-card-prompt) .bq-swatches { display: none; }
          .bq-eye {
            top: max(12px, env(safe-area-inset-top));
            bottom: auto;
            right: 12px;
            width: 44px;
            height: 44px;
          }
        }
      `}</style>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        style={{ display: "none" }}
        onChange={(e) => {
          loadImageFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      <Canvas
        dpr={[1, isTouch ? 1.75 : 2]}
        camera={{ position: [0, 0.9, 10.2], fov: 36, near: 0.1, far: 160 }}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          toneMapping: THREE.NoToneMapping,
        }}
        style={{ width: "100%", height: "100%", display: "block" }}
      >
        <color attach="background" args={["#06030d"]} />
        <CameraRig
          resetSignal={resetSignal}
          cardOpen={cardOpen}
          controlsRef={controlsRef}
          goalRef={goalRef}
        />
        <ReplayClockSync replayState={replayState} />

        <KavalaCocoonSky
          nebulaTex={nebulaTex}
          nebulaStrength={nebulaStrength}
          showConstellations={showConstellations}
          showMeteors={showMeteors}
          timeOffsetHours={timeOffsetHours}
        />

        <ambientLight intensity={0.42} color="#e8cce8" />
        <directionalLight position={[4.5, 6.2, 5.5]} intensity={2.35} color="#fff2f6" />
        <directionalLight position={[-5.2, 3.8, -4.6]} intensity={1.35} color={palette.rim} />
        <pointLight position={[3.6, -0.5, 3.8]} intensity={32} distance={14} decay={2} color={palette.accentA} />
        <pointLight position={[-3.2, 1.8, -2.8]} intensity={48} distance={16} decay={2} color={palette.accentB} />

        <Environment resolution={256} frames={1}>
          <Lightformer form="rect" intensity={3.2} color="#ffdbe9" position={[0, 6, 4]} scale={[12, 5, 1]} />
          <Lightformer
            form="rect"
            intensity={2.4}
            color="#a98cff"
            position={[-6, 2, -3]}
            rotation-y={Math.PI / 2}
            scale={[10, 5, 1]}
          />
          <Lightformer form="ring" intensity={2.1} color="#fff6ee" position={[5, 2.5, 2]} scale={5} />
        </Environment>

        <Float
          speed={cardOpen ? 0.8 : 1.15}
          rotationIntensity={cardOpen ? 0.015 : 0.09}
          floatIntensity={cardOpen ? 0.06 : 0.28}
        >
          <group position={[0, 0.52, 0]}>
            {bouquet.items.map((it, idx) => (
              <BloomHead
                key={idx}
                it={it}
                sp={bouquet.species[it.kind]}
                mats={{
                  petalMat: bouquet.petalMat,
                  greenMat: bouquet.greenMat,
                  stamenMat: bouquet.stamenMat,
                  antherMat: bouquet.antherMat,
                  carpelMat: bouquet.carpelMat,
                }}
                bloom={bloom}
                replayState={replayState}
              />
            ))}
            <mesh geometry={bouquet.greensGeo} material={bouquet.greenMat} />
            <mesh geometry={bouquet.gypBudGeo} material={bouquet.gypBudMat} />
            <CrystalDew drops={bouquet.dewPositions} visible={bloom > 0.35} />
            <CoutureWrap
              paperBump={bouquet.paperBump}
              satinBump={bouquet.satinBump}
              palette={palette}
              fontTick={fontTick}
              unwrapRef={unwrapRef}
            />
          </group>
        </Float>

        {showPetals && (
          <FallingPetals
            count={isTouch ? 36 : 64}
            paletteColors={palette.falling}
            sheenColor={palette.sheen}
          />
        )}
        {showSparkles && (
          <>
            <Sparkles count={isTouch ? 38 : 68} scale={[10, 8, 7]} size={3.2} speed={0.28} color={palette.sparklesA} />
            <Sparkles count={isTouch ? 24 : 42} scale={[9, 7, 6]} size={2.6} speed={0.22} color={palette.sparklesB} />
          </>
        )}

        <OrbitControls
          ref={controlsRef}
          enablePan={false}
          enableDamping
          dampingFactor={0.06}
          autoRotate={autoRotate}
          autoRotateSpeed={rotateSpeed}
          minDistance={4.0}
          maxDistance={22}
          minPolarAngle={0.45}
          maxPolarAngle={1.95}
          target={[0, -0.15, 0]}
          onStart={() => {
            goalRef.current.active = false;
          }}
        />

        <EffectComposer multisampling={isTouch ? 0 : 4}>
          <Bloom mipmapBlur luminanceThreshold={1.08} intensity={0.42} radius={0.62} />
          <Vignette eskil={false} offset={0.28} darkness={0.42} />
          <ToneMapping mode={ToneMappingMode.AGX} />
        </EffectComposer>
      </Canvas>

      {/* Floating minimalist bottom controls + interactive Card prompt */}
      {!hudHidden && (
        <div className="bq-dock-wrap">
          {cardOpen && (
            <div className="bq-card-prompt">
              {!isUnwrapped ? (
                <>
                  <div className="bq-card-title">Τράβα την κορδέλα</div>
                  <div
                    ref={trackRef}
                    className="bq-ribbon-track"
                    role="slider"
                    aria-label="Τράβα την κορδέλα"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(unwrapPct * 100)}
                    onPointerDown={handleTrackPointerDown}
                    onPointerMove={handleTrackPointerMove}
                    onPointerUp={handleTrackPointerUp}
                    onPointerCancel={handleTrackPointerUp}
                  >
                    <div
                      className="bq-ribbon-fill"
                      style={{
                        width: `calc(${unwrapPct * 100}% + ${18 * (1 - unwrapPct)}px)`,
                        background: `linear-gradient(90deg, ${palette.satin}, ${palette.satinSheen})`,
                      }}
                    />
                    <span
                      className="bq-ribbon-hint"
                      style={{ opacity: Math.max(0, 1 - unwrapPct * 2.2) }}
                    >
                      σύρε ή πάτησε ›
                    </span>
                    <div
                      className="bq-ribbon-knob"
                      style={{
                        left: `calc(${unwrapPct} * (100% - 38px) + 4px)`,
                        background: `linear-gradient(135deg, ${palette.satinSheen}, ${palette.satin})`,
                      }}
                    >
                      ›
                    </div>
                  </div>
                </>
              ) : (
                <div className="bq-card-actions">
                  <button
                    type="button"
                    className="bq-action"
                    onClick={() => animateUnwrapTo(0, 1400)}
                  >
                    Δέσε την κορδέλα
                  </button>
                  <button
                    type="button"
                    className="bq-action"
                    onClick={closeCardAndTie}
                  >
                    Κλείσιμο
                  </button>
                </div>
              )}
            </div>
          )}

          {panelOpen && !cardOpen && (
            <div className="bq-panel">
              <div className="bq-row">
                <div className="bq-row-head">
                  <span>Άνθιση</span>
                  <span className="bq-val">{Math.round(bloom * 100)}%</span>
                </div>
                <input
                  className="bq-slider"
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={bloom}
                  onChange={(e) => {
                    replayState.current.active = false;
                    setBloom(parseFloat(e.target.value));
                  }}
                />
              </div>

              <div className="bq-row">
                <div className="bq-row-head">
                  <span>Ταχύτητα περιστροφής</span>
                  <span className="bq-val">{rotateSpeed.toFixed(2)}×</span>
                </div>
                <input
                  className="bq-slider"
                  type="range"
                  min={0.1}
                  max={2.2}
                  step={0.05}
                  value={rotateSpeed}
                  onChange={(e) => setRotateSpeed(parseFloat(e.target.value))}
                />
              </div>

              <div className="bq-row">
                <div className="bq-row-head">
                  <span>Ένταση νεφελώματος</span>
                  <span className="bq-val">{Math.round(nebulaStrength * 100)}%</span>
                </div>
                <input
                  className="bq-slider"
                  type="range"
                  min={0}
                  max={1.3}
                  step={0.02}
                  value={nebulaStrength}
                  onChange={(e) => setNebulaStrength(parseFloat(e.target.value))}
                />
              </div>

              <div className="bq-row">
                <div className="bq-row-head">
                  <span>Ώρα ουρανού</span>
                  <span className="bq-val">{formatSkyClock(timeOffsetHours)}</span>
                </div>
                <input
                  className="bq-slider"
                  type="range"
                  min={-4}
                  max={4}
                  step={0.1}
                  value={timeOffsetHours}
                  onChange={(e) => setTimeOffsetHours(parseFloat(e.target.value))}
                />
              </div>

              <div className="bq-chips">
                <button
                  type="button"
                  className={`bq-chip${showConstellations ? " active" : ""}`}
                  onClick={() => setShowConstellations((v) => !v)}
                >
                  Αστερισμοί
                </button>
                <button
                  type="button"
                  className={`bq-chip${showMeteors ? " active" : ""}`}
                  onClick={() => setShowMeteors((v) => !v)}
                >
                  Πεφταστέρια
                </button>
                <button
                  type="button"
                  className={`bq-chip${showPetals ? " active" : ""}`}
                  onClick={() => setShowPetals((v) => !v)}
                >
                  Πέταλα
                </button>
                <button
                  type="button"
                  className={`bq-chip${showSparkles ? " active" : ""}`}
                  onClick={() => setShowSparkles((v) => !v)}
                >
                  Λάμψεις
                </button>
              </div>

              <div className="bq-actions">
                <button
                  type="button"
                  className="bq-action"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Φωτό ουρανού
                </button>
                <button
                  type="button"
                  className="bq-action"
                  onClick={() => setResetSignal((n) => n + 1)}
                >
                  Επαναφορά κάμερας
                </button>
              </div>
            </div>
          )}

          <div className="bq-dock">
            <button
              type="button"
              className={`bq-btn bq-btn-card${cardOpen ? " active" : ""}`}
              title="Άνοιγμα κάρτας"
              onClick={toggleCard}
            >
              <IconCard />
              <span>Κάρτα</span>
            </button>

            <div className="bq-sep" />

            <button
              type="button"
              className="bq-btn"
              title="Επανάληψη άνθισης"
              onClick={triggerBloomReplay}
            >
              <IconBloom />
              <span>Άνθιση</span>
            </button>

            <button
              type="button"
              className={`bq-btn${autoRotate ? " active" : ""}`}
              title="Εναλλαγή περιστροφής"
              onClick={() => setAutoRotate((v) => !v)}
            >
              <IconRotate />
              <span>Περιστροφή</span>
            </button>

            <div className="bq-sep" />

            <div className="bq-swatches" role="group" aria-label="Χρώματα">
              {PALETTE_ORDER.map((key) => {
                const p = PALETTES[key];
                return (
                  <button
                    key={key}
                    type="button"
                    title={p.label}
                    aria-label={p.label}
                    className={`bq-swatch${paletteKey === key ? " active" : ""}`}
                    style={{
                      background: `linear-gradient(135deg, ${p.swatch[0]} 0%, ${p.swatch[1]} 100%)`,
                    }}
                    onClick={() => setPaletteKey(key)}
                  />
                );
              })}
            </div>

            <div className="bq-sep" />

            <button
              type="button"
              className={`bq-btn${panelOpen ? " active" : ""}`}
              title="Ρυθμίσεις σκηνής"
              onClick={() => {
                if (cardOpen) setCardOpen(false);
                setPanelOpen((v) => !v);
              }}
            >
              <IconSliders />
              <span>Σκηνή</span>
            </button>
          </div>
        </div>
      )}

      <button
        type="button"
        className="bq-eye"
        title={hudHidden ? "Εμφάνιση επιλογών" : "Απόκρυψη επιλογών"}
        aria-label={hudHidden ? "Εμφάνιση επιλογών" : "Απόκρυψη επιλογών"}
        onClick={() => setHudHidden((v) => !v)}
      >
        <IconEye off={hudHidden} />
      </button>
    </div>
  );
}

/* Syncs lazy replay start timestamp to the R3F clock on first frame */
function ReplayClockSync({ replayState }) {
  useFrame(({ clock }) => {
    if (replayState.current.active && replayState.current.start < 0) {
      replayState.current.start = clock.elapsedTime;
    }
  });
  return null;
}
