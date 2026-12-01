import { combineWhere, objectIdWhere } from "../query/where.ts";

export interface SelectionIds {
  objectIds: number[];
}

export interface LayerWhereFields {
  definitionExpression?: string | null;
  objectIdField: string;
}

export interface LayerExtentFields {
  fullExtent?: {
    xmin: number;
    ymin: number;
    xmax: number;
    ymax: number;
    spatialReference?: { wkid?: number | null } | null;
  } | null;
}

export function featureFilter(options: { scope: "selected" | "all"; selection?: SelectionIds }): {
  objectIds?: number[];
  where?: string;
} {
  if (options.scope === "all") return { where: "1=1" };
  const objectIds = options.selection?.objectIds ?? [];
  if (objectIds.length === 0) return { objectIds: [-1] };
  return { objectIds };
}

export function replicaWhere(options: {
  layer: LayerWhereFields;
  scope: "selected" | "all";
  selection?: SelectionIds;
}): string {
  const base = options.layer.definitionExpression;
  if (options.scope === "all") return combineWhere(base, "1=1");
  const objectIds = options.selection?.objectIds ?? [];
  if (objectIds.length === 0) return "1=0";
  return combineWhere(base, objectIdWhere(options.layer.objectIdField, objectIds));
}

export function replicaGeometry(options: {
  layer: LayerExtentFields;
  scope: "selected" | "all";
}): { geometry: string; geometryType: string; inSR: number } | null {
  const extent = options.layer.fullExtent;
  const inSR = extent?.spatialReference?.wkid;
  if (!extent || !inSR) return null;
  return {
    geometry: JSON.stringify({
      xmin: extent.xmin,
      ymin: extent.ymin,
      xmax: extent.xmax,
      ymax: extent.ymax,
    }),
    geometryType: "esriGeometryEnvelope",
    inSR,
  };
}
