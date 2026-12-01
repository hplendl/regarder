export interface ArcGisGeometry {
  x?: number;
  y?: number;
  points?: number[][];
  paths?: number[][][];
  rings?: number[][][];
  spatialReference?: { wkid?: number; latestWkid?: number };
}

export interface GeoJsonPoint {
  type: "Point";
  coordinates: number[];
}
export interface GeoJsonMultiPoint {
  type: "MultiPoint";
  coordinates: number[][];
}
export interface GeoJsonLineString {
  type: "LineString";
  coordinates: number[][];
}
export interface GeoJsonMultiLineString {
  type: "MultiLineString";
  coordinates: number[][][];
}
export interface GeoJsonPolygon {
  type: "Polygon";
  coordinates: number[][][];
}
export interface GeoJsonMultiPolygon {
  type: "MultiPolygon";
  coordinates: number[][][][];
}
export type GeoJsonGeometry =
  | GeoJsonPoint
  | GeoJsonMultiPoint
  | GeoJsonLineString
  | GeoJsonMultiLineString
  | GeoJsonPolygon
  | GeoJsonMultiPolygon;

const WEB_MERCATOR = new Set([3857, 102100, 102113, 900913]);
const GEOGRAPHIC = new Set([4326, 4269, 4267]);
const EARTH_RADIUS = 6378137;

export function spatialReferenceWkid(
  geometry: ArcGisGeometry | null | undefined,
): number | undefined {
  return geometry?.spatialReference?.latestWkid ?? geometry?.spatialReference?.wkid;
}

export function arcgisGeometryToGeoJson(
  geometry: ArcGisGeometry | null | undefined,
): { geometry: GeoJsonGeometry } | { error: string } | { empty: true } {
  if (!geometry) return { empty: true };
  const wkid = spatialReferenceWkid(geometry);
  if (wkid !== undefined && !WEB_MERCATOR.has(wkid) && !GEOGRAPHIC.has(wkid)) {
    return {
      error: `Spatial reference ${wkid} cannot be written as GeoJSON. Query the layer in WGS84.`,
    };
  }
  const project = (x: number, y: number): [number, number] =>
    wkid !== undefined && WEB_MERCATOR.has(wkid) ? webMercatorToLngLat(x, y) : [x, y];

  if (typeof geometry.x === "number" && typeof geometry.y === "number") {
    return { geometry: { type: "Point", coordinates: roundPair(project(geometry.x, geometry.y)) } };
  }
  if (geometry.points) {
    return {
      geometry: {
        type: "MultiPoint",
        coordinates: geometry.points.map(([x, y]) => roundPair(project(x, y))),
      },
    };
  }
  if (geometry.paths) {
    const paths = geometry.paths.map((path) => path.map(([x, y]) => roundPair(project(x, y))));
    if (paths.length === 1) return { geometry: { type: "LineString", coordinates: paths[0] } };
    return { geometry: { type: "MultiLineString", coordinates: paths } };
  }
  if (geometry.rings) {
    const rings = geometry.rings.map((ring) =>
      closeRing(ring.map(([x, y]) => roundPair(project(x, y)))),
    );
    const polygon = ringsToGeoJson(rings);
    if (!polygon) return { empty: true };
    return { geometry: polygon };
  }
  return { empty: true };
}

export function webMercatorToLngLat(x: number, y: number): [number, number] {
  const longitude = (x / EARTH_RADIUS) * (180 / Math.PI);
  const latitude = (Math.atan(Math.exp(y / EARTH_RADIUS)) * 360) / Math.PI - 90;
  return [longitude, latitude];
}

export function geometryToWkt(geometry: GeoJsonGeometry | undefined): string {
  if (!geometry) return "";
  switch (geometry.type) {
    case "Point":
      return `POINT (${pair(geometry.coordinates)})`;
    case "MultiPoint":
      return `MULTIPOINT (${geometry.coordinates.map(pair).join(", ")})`;
    case "LineString":
      return `LINESTRING (${geometry.coordinates.map(pair).join(", ")})`;
    case "MultiLineString":
      return `MULTILINESTRING (${geometry.coordinates.map((line) => `(${line.map(pair).join(", ")})`).join(", ")})`;
    case "Polygon":
      return `POLYGON (${geometry.coordinates.map((ring) => `(${ring.map(pair).join(", ")})`).join(", ")})`;
    case "MultiPolygon":
      return `MULTIPOLYGON (${geometry.coordinates
        .map((polygon) => `(${polygon.map((ring) => `(${ring.map(pair).join(", ")})`).join(", ")})`)
        .join(", ")})`;
  }
}

export function pointLngLat(geometry: GeoJsonGeometry | undefined): {
  longitude: string;
  latitude: string;
} {
  if (geometry?.type === "Point") {
    return {
      longitude: String(geometry.coordinates[0]),
      latitude: String(geometry.coordinates[1]),
    };
  }
  return { longitude: "", latitude: "" };
}

/**
 * Convert Esri rings to GeoJSON. Esri exteriors are typically clockwise and
 * holes counterclockwise. GeoJSON uses the right-hand rule (counterclockwise
 * exteriors, clockwise holes). Rings that do not follow Esri winding, or holes
 * that sit outside every exterior, are promoted to their own exteriors.
 */
export function ringsToGeoJson(
  rings: number[][][],
): GeoJsonPolygon | GeoJsonMultiPolygon | undefined {
  const closed = rings.map((ring) => closeRing(ring.map((point) => [...point]))).filter(hasArea);
  if (closed.length === 0) return undefined;

  const clockwise: number[][][] = [];
  const counterclockwise: number[][][] = [];
  for (const ring of closed) {
    if (signedArea(ring) < 0) clockwise.push(ring);
    else counterclockwise.push(ring);
  }

  // Esri convention: clockwise = outer, counterclockwise = hole.
  let outers = clockwise;
  let holes = counterclockwise;
  if (outers.length === 0) {
    outers = counterclockwise;
    holes = [];
  }

  const polygons = outers.map((outer) => [orientRing(outer, "ccw")]);
  for (const hole of holes) {
    const index = containingOuterIndex(polygons, hole);
    if (index === undefined) {
      polygons.push([orientRing(hole, "ccw")]);
    } else {
      polygons[index]?.push(orientRing(hole, "cw"));
    }
  }

  if (polygons.length === 1) return { type: "Polygon", coordinates: polygons[0] };
  return { type: "MultiPolygon", coordinates: polygons };
}

function containingOuterIndex(polygons: number[][][][], hole: number[][]): number | undefined {
  let match: { index: number; area: number } | undefined;
  for (let index = 0; index < polygons.length; index += 1) {
    const outer = polygons[index]?.[0];
    if (!outer || !ringContainsRing(outer, hole)) continue;
    const area = Math.abs(signedArea(outer));
    if (!match || area < match.area) match = { index, area };
  }
  return match?.index;
}

function ringContainsRing(outer: number[][], inner: number[][]): boolean {
  const point = interiorPoint(inner);
  return Boolean(point && pointInRing(point, outer));
}

function interiorPoint(ring: number[][]): number[] | undefined {
  if (ring.length === 0) return undefined;
  const first = ring[0];
  const mid = ring[Math.floor(ring.length / 2)];
  if (first && mid && (first[0] !== mid[0] || first[1] !== mid[1])) {
    return [(first[0] + mid[0]) / 2, (first[1] + mid[1]) / 2];
  }
  return first;
}

function pointInRing(point: number[], ring: number[][]): boolean {
  const x = point[0];
  const y = point[1];
  if (x === undefined || y === undefined) return false;
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const ix = ring[i]?.[0];
    const iy = ring[i]?.[1];
    const jx = ring[j]?.[0];
    const jy = ring[j]?.[1];
    if (ix === undefined || iy === undefined || jx === undefined || jy === undefined) continue;
    const intersects =
      iy > y !== jy > y && x < ((jx - ix) * (y - iy)) / (jy - iy || Number.EPSILON) + ix;
    if (intersects) inside = !inside;
  }
  return inside;
}

function orientRing(ring: number[][], direction: "cw" | "ccw"): number[][] {
  const area = signedArea(ring);
  const isCcw = area > 0;
  if ((direction === "ccw" && isCcw) || (direction === "cw" && !isCcw)) return ring;
  const reversed = [...ring].reverse();
  return closeRing(reversed);
}

/** Positive area is counterclockwise (GeoJSON exterior winding). */
export function signedArea(ring: number[][]): number {
  let sum = 0;
  for (let i = 0; i < ring.length - 1; i += 1) {
    const current = ring[i];
    const next = ring[i + 1];
    if (!current || !next) continue;
    sum += current[0] * next[1] - next[0] * current[1];
  }
  return sum / 2;
}

function hasArea(ring: number[][]): boolean {
  return Math.abs(signedArea(ring)) > 0;
}

function roundPair(pair: [number, number]): [number, number] {
  return [round(pair[0]), round(pair[1])];
}

function round(value: number): number {
  return Math.round(value * 1e6) / 1e6;
}

function closeRing(ring: number[][]): number[][] {
  if (ring.length === 0) return ring;
  const first = ring[0];
  const last = ring[ring.length - 1];
  if (!first || !last) return ring;
  if (first[0] !== last[0] || first[1] !== last[1]) ring.push([first[0], first[1]]);
  return ring;
}

function pair(coordinates: number[]): string {
  return `${coordinates[0]} ${coordinates[1]}`;
}
