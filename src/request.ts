import esriRequest from "@arcgis/core/request.js";

export interface JsonRequestOptions {
  method?: "GET" | "POST";
  body?: URLSearchParams | string;
  query?: Record<string, string>;
}

export type JsonRequestFn = (url: string, options?: JsonRequestOptions) => Promise<unknown>;

export function jsonRequestFromFetch(fetchImpl: typeof fetch): JsonRequestFn {
  return async (url, options = {}) => {
    const response = await fetchImpl(appendQuery(url, options.query), {
      method: options.method ?? "GET",
      headers:
        options.method === "POST"
          ? { "Content-Type": "application/x-www-form-urlencoded" }
          : undefined,
      body: options.body,
    });
    return readJsonResponse(response);
  };
}

/**
 * JSON request that goes through the ArcGIS Maps SDK so IdentityManager can
 * attach a portal or service token for secured layers.
 */
export const authenticatedJsonRequest: JsonRequestFn = async (url, options = {}) => {
  const response = await esriRequest(url, {
    method: options.method === "POST" ? "post" : "auto",
    body: bodyToString(options.body),
    query: options.query,
    responseType: "json",
  });
  return response.data;
};

export async function readJsonResponse(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return { error: { message: `The server returned ${response.status} and no JSON.` } };
  }
}

function bodyToString(body: URLSearchParams | string | undefined): string | undefined {
  if (body === undefined) return undefined;
  return typeof body === "string" ? body : body.toString();
}

function appendQuery(url: string, query: Record<string, string> | undefined): string {
  if (!query || Object.keys(query).length === 0) return url;
  const separator = url.includes("?") ? "&" : "?";
  const params = new URLSearchParams(query);
  return `${url}${separator}${params.toString()}`;
}
