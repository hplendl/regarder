import type { QueryLayer } from "../map/layers.ts";

export const EXTENT_ID_BATCH = 1000;

export interface ExtentLike {
  xmin: number;
  ymin: number;
  xmax: number;
  ymax: number;
  spatialReference?: { wkid?: number | null } | null;
  union?: (other: ExtentLike) => ExtentLike;
}

export interface ExtentQueryLayer {
  createQuery: () => object;
  queryExtent: (query: never) => Promise<{ extent?: ExtentLike | null }>;
}

export async function queryExtentForObjectIds(
  layer: QueryLayer | ExtentQueryLayer,
  objectIds: number[],
  batchSize = EXTENT_ID_BATCH,
): Promise<ExtentLike | undefined> {
  const ids = objectIds.filter((id) => Number.isInteger(id));
  const size = batchSize >= 1 ? batchSize : EXTENT_ID_BATCH;
  if (ids.length === 0) return undefined;

  let combined: ExtentLike | undefined;
  for (let offset = 0; offset < ids.length; offset += size) {
    const query = layer.createQuery() as { objectIds?: number[] };
    query.objectIds = ids.slice(offset, offset + size);
    const result = await layer.queryExtent(query as never);
    const extent = result.extent;
    if (!extent) continue;
    combined = combined ? unionExtents(combined, extent) : extent;
  }
  return combined;
}

function unionExtents(left: ExtentLike, right: ExtentLike): ExtentLike {
  if (typeof left.union === "function") return left.union(right);
  return {
    xmin: Math.min(left.xmin, right.xmin),
    ymin: Math.min(left.ymin, right.ymin),
    xmax: Math.max(left.xmax, right.xmax),
    ymax: Math.max(left.ymax, right.ymax),
    spatialReference: left.spatialReference ?? right.spatialReference,
  };
}
