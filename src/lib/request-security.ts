export class RequestBodyError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** Bound actual streamed bytes and total read time before parsing input. */
export async function readLimitedBody(
  request: Request | Response,
  maxBytes: number,
  timeoutMs = 5000,
): Promise<ArrayBuffer> {
  const declaredLength = request.headers.get("content-length");
  if (
    declaredLength !== null &&
    (!/^\d+$/.test(declaredLength) || !Number.isSafeInteger(Number(declaredLength)))
  ) {
    throw new RequestBodyError(400, "Invalid Content-Length");
  }
  if (declaredLength !== null && Number(declaredLength) > maxBytes) {
    throw new RequestBodyError(413, "Payload Too Large");
  }
  if (!request.body) return new ArrayBuffer(0);
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  let chunkCount = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new RequestBodyError(408, "Request body timed out")),
      timeoutMs,
    );
  });
  try {
    for (;;) {
      const { done, value } = await Promise.race([reader.read(), deadline]);
      if (done) break;
      if (++chunkCount > 4096) throw new RequestBodyError(413, "Too many body chunks");
      size += value.byteLength;
      if (size > maxBytes) throw new RequestBodyError(413, "Payload Too Large");
      chunks.push(value);
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return bytes.buffer;
  } catch (error) {
    void reader.cancel().catch(() => {});
    throw error;
  } finally {
    if (timer !== undefined) clearTimeout(timer);
    reader.releaseLock();
  }
}

/** Origin checks protect browser calls; authentication and edge limits remain necessary. */
export function isAllowedRequestOrigin(request: Request): boolean {
  if (request.headers.get("sec-fetch-site") === "cross-site") return false;
  const origin = request.headers.get("origin");
  if (origin === null) return true;
  return origin === new URL(request.url).origin;
}
