/**
 * Generic API building blocks (IRepository<T> / BaseRepository<T> style).
 *
 * - Interfaces describe the contract; consumers depend on them, not on classes.
 * - BaseApiClient holds the shared HTTP plumbing.
 * - CrudApi<T> gives REST resources getAll/getById/create/update/delete for free.
 *
 * Note: `erasableSyntaxOnly` is enabled, so constructor parameter properties
 * (`constructor(private x: string)`) are not allowed; fields are declared explicitly.
 */

export type QueryParams = Record<string, string | number | boolean | undefined>;

export interface RequestOptions extends Omit<RequestInit, "body"> {
  params?: QueryParams;
  body?: unknown;
}

export interface IReadApi<T, TId = number> {
  getAll(params?: QueryParams): Promise<T[]>;
  getById(id: TId): Promise<T>;
}

export interface ICrudApi<
  T,
  TId = number,
  TCreate = Omit<T, "id">,
  TUpdate = Partial<TCreate>,
> extends IReadApi<T, TId> {
  create(dto: TCreate): Promise<T>;
  update(id: TId, dto: TUpdate): Promise<T>;
  delete(id: TId): Promise<void>;
}

export class ApiError extends Error {
  readonly status: number;
  readonly url: string;

  constructor(status: number, statusText: string, url: string) {
    super(`API Error ${status}: ${statusText}`);
    this.name = "ApiError";
    this.status = status;
    this.url = url;
  }
}

export abstract class BaseApiClient {
  protected readonly baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl.replace(/\/+$/, "");
  }

  /** Override to append params to every request (e.g. an API key). */
  protected defaultParams(): QueryParams {
    return {};
  }

  protected buildURL(path: string, params?: QueryParams): string {
    const searchParams = new URLSearchParams();
    const merged = { ...this.defaultParams(), ...params };

    for (const [key, value] of Object.entries(merged)) {
      if (value !== undefined) searchParams.append(key, String(value));
    }

    const query = searchParams.toString();
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    return `${this.baseUrl}${normalizedPath}${query ? `?${query}` : ""}`;
  }

  protected async request<T>(
    path: string,
    { params, body, headers, ...init }: RequestOptions = {},
  ): Promise<T> {
    const url = this.buildURL(path, params);
    const requestHeaders = new Headers(headers);

    // Only set Content-Type when sending a body, so plain GETs avoid a CORS preflight.
    if (body !== undefined && !requestHeaders.has("Content-Type")) {
      requestHeaders.set("Content-Type", "application/json");
    }

    const response = await fetch(url, {
      ...init,
      headers: requestHeaders,
      body: body === undefined ? undefined : JSON.stringify(body),
    });

    if (!response.ok) {
      throw new ApiError(response.status, response.statusText, url);
    }

    if (response.status === 204) return undefined as T;

    return response.json() as Promise<T>;
  }
}

export abstract class CrudApi<
    T extends { id: TId },
    TId extends string | number = number,
    TCreate = Omit<T, "id">,
    TUpdate = Partial<TCreate>,
  >
  extends BaseApiClient
  implements ICrudApi<T, TId, TCreate, TUpdate>
{
  protected readonly resource: string;

  constructor(baseUrl: string, resource: string) {
    super(baseUrl);
    this.resource = resource.replace(/^\/+|\/+$/g, "");
  }

  getAll(params?: QueryParams): Promise<T[]> {
    return this.request<T[]>(`/${this.resource}`, { params });
  }

  getById(id: TId): Promise<T> {
    return this.request<T>(`/${this.resource}/${id}`);
  }

  create(dto: TCreate): Promise<T> {
    return this.request<T>(`/${this.resource}`, { method: "POST", body: dto });
  }

  update(id: TId, dto: TUpdate): Promise<T> {
    return this.request<T>(`/${this.resource}/${id}`, {
      method: "PATCH",
      body: dto,
    });
  }

  delete(id: TId): Promise<void> {
    return this.request<void>(`/${this.resource}/${id}`, { method: "DELETE" });
  }
}
