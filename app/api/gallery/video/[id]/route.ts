import { ALBUM_VIDEO_CHUNK_BYTES } from "@/modules/admin/constData/album";
import { getReadyVideo, videoChunks } from "@/modules/admin/services/albumMediaService";

// Parses a single-range "Range: bytes=..." header. Returns null for no/unsupported range,
// or "invalid" when the range can't be satisfied.
function parseRange(header: string | null, size: number): { start: number; end: number } | null | "invalid" {
  const match = header?.match(/^bytes=(\d*)-(\d*)$/);
  if (!match) return null;
  const [, rawStart, rawEnd] = match;
  if (rawStart === "" && rawEnd === "") return "invalid";

  let start: number;
  let end: number;
  if (rawStart === "") {
    // "bytes=-500": the last 500 bytes.
    start = Math.max(size - Number(rawEnd), 0);
    end = size - 1;
  } else {
    start = Number(rawStart);
    end = rawEnd === "" ? size - 1 : Math.min(Number(rawEnd), size - 1);
  }
  return start <= end && start < size ? { start, end } : "invalid";
}

// Public so the website's gallery can play album videos too. Supports range requests,
// which browsers (Safari in particular) need to seek and play video.
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const video = await getReadyVideo(id);
  if (!video) return new Response("Not found", { status: 404 });

  const range = parseRange(request.headers.get("range"), video.size);
  if (range === "invalid") {
    return new Response(null, {
      status: 416,
      headers: { "Content-Range": `bytes */${video.size}` },
    });
  }

  const start = range?.start ?? 0;
  const end = range?.end ?? video.size - 1;
  const firstChunk = Math.floor(start / ALBUM_VIDEO_CHUNK_BYTES);
  const lastChunk = Math.floor(end / ALBUM_VIDEO_CHUNK_BYTES);

  const cursor = (await videoChunks())
    .find({ videoId: video._id, n: { $gte: firstChunk, $lte: lastChunk } })
    .sort({ n: 1 });

  // Streams only the stored pieces that overlap the requested bytes.
  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      const chunk = await cursor.next();
      if (!chunk) {
        await cursor.close();
        controller.close();
        return;
      }
      // Stored as a Buffer, read back from MongoDB as a Binary wrapper.
      const data: Uint8Array = Buffer.isBuffer(chunk.data) ? chunk.data : chunk.data.buffer;
      const chunkStart = chunk.n * ALBUM_VIDEO_CHUNK_BYTES;
      const from = Math.max(start - chunkStart, 0);
      const to = Math.min(end - chunkStart + 1, data.length);
      controller.enqueue(new Uint8Array(data.subarray(from, to)));
    },
    async cancel() {
      await cursor.close();
    },
  });

  const headers: Record<string, string> = {
    "Content-Type": video.contentType,
    "Content-Length": String(end - start + 1),
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, max-age=31536000, immutable",
  };
  if (range) headers["Content-Range"] = `bytes ${start}-${end}/${video.size}`;

  return new Response(body, { status: range ? 206 : 200, headers });
}
