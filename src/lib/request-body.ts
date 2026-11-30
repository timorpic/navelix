export class RequestBodyError extends Error {
  readonly status: 400 | 413;
  constructor(message: string, status: 400 | 413) { super(message); this.status = status; }
}

/** 小型 JSON API（认证、后台单项配置）的请求体上限。 */
export const SMALL_JSON_BODY_LIMIT = 64 * 1024;
/** 普通 JSON API 的默认请求体上限。 */
export const DEFAULT_JSON_BODY_LIMIT = 256 * 1024;
/** 头像、Logo 等图片 data URL 的请求体上限。 */
export const MEDIA_JSON_BODY_LIMIT = 4 * 1024 * 1024;
/**
 * 工作区快照与个人 JSON 导入的上限。
 * 服务端允许单个 favicon 图标 1MB（base64 后约 1.33MB），工作区可包含多个，
 * 因此该路由不能使用普通 JSON 的默认上限。
 */
export const LARGE_JSON_BODY_LIMIT = 32 * 1024 * 1024;

export type JsonBodyResult =
  | { ok: true; value: unknown }
  | { ok: false; error: RequestBodyError };

/**
 * 统一 JSON 请求体入口。
 *
 * - 大小超限始终返回 413；
 * - 提供 `fallback` 时，空体或无效 JSON 返回该兜底值（兼容既有可选 body 语义）；
 * - 未提供 `fallback` 时，空体/无效 JSON 返回 400。
 *
 * 不在此处构造 HTTP 响应，避免把 next-intl 请求作用域引入可单测的读取层。
 */
export async function readJsonBody(
  req: Request,
  maxBytes = DEFAULT_JSON_BODY_LIMIT,
  fallback?: unknown,
): Promise<JsonBodyResult> {
  try {
    return { ok: true, value: await readLimitedJson(req, maxBytes) };
  } catch (error) {
    if (!(error instanceof RequestBodyError)) throw error;
    if (error.status === 400 && fallback !== undefined) return { ok: true, value: fallback };
    return { ok: false, error };
  }
}

/** Enforce the byte limit while reading, including chunked bodies without Content-Length. */
export async function readLimitedJson(req: Request, maxBytes: number): Promise<unknown> {
  const declared = Number(req.headers.get("content-length"));
  if (declared > maxBytes) throw new RequestBodyError("请求数据过大", 413);
  const reader = req.body?.getReader();
  if (!reader) throw new RequestBodyError("无效的请求数据", 400);
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        throw new RequestBodyError("请求数据过大", 413);
      }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown; }
  catch { throw new RequestBodyError("无效的请求数据", 400); }
}
