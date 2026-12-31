// Keep the muxers out of the ordinary simulator's startup path. Mediabunny
// drives WebCodecs and handles container timing, including reordered frames.
const codecs = { mp4: "avc", webm: "vp9" };
const canSave = typeof showSaveFilePicker === "function" && self === top;
export const downloadLimit = canSave ? Infinity : 512 * 1024 * 1024;

export async function supportsVideo({ format, width, height, fps, bitrate }) {
  if (!globalThis.VideoEncoder || !globalThis.VideoFrame || !codecs[format]) return false;
  const { canEncodeVideo, Quality } = await import("mediabunny");
  return canEncodeVideo(codecs[format], {
    width, height, frameRate: fps, quality: new Quality({ bitrate }), latencyMode: "quality",
  });
}

function download(buffer, type, filename) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([buffer], { type }));
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

function checkSize(bytes) {
  if (bytes > downloadLimit) {
    throw new Error("Video exceeds the 512 MiB download limit. Reduce the duration or bitrate.");
  }
}

export async function exportVideo(options) {
  const { format, width, height, fps, bitrate, frames, filename, signal, renderFrame, onProgress } = options;
  signal.throwIfAborted();
  checkSize(frames / fps * bitrate / 8);
  const type = "video/" + format;
  // Open synchronously from the user's gesture, before loading the encoder.
  const handle = canSave && await showSaveFilePicker({
    suggestedName: filename,
    types: [{ description: format.toUpperCase() + " video", accept: { [type]: ["." + format] } }],
  });
  const { Output, StreamTarget, BufferTarget, Mp4OutputFormat, WebMOutputFormat,
    VideoSampleSource, VideoSample, Quality } = await import("mediabunny");
  if (!await supportsVideo(options)) throw new Error("This browser cannot encode the selected video settings.");
  signal.throwIfAborted();

  let file, output, encoded = 0, bytes = 0;
  try {
    // Cancelling a muxer closes its stream. Forward just the writes so the
    // destination file is only committed after a successful final flush.
    if (handle) file = await handle.createWritable();
    const target = file
      ? new StreamTarget(new WritableStream({ write: chunk => file.write(chunk) }), { chunked: true })
      : new BufferTarget();
    output = new Output({
      format: format === "mp4" ? new Mp4OutputFormat({ fastStart: false }) : new WebMOutputFormat(),
      target,
    });
    const source = new VideoSampleSource({
      codec: codecs[format], quality: new Quality({ bitrate }), latencyMode: "quality",
      onEncodedPacket(packet) {
        encoded++;
        bytes += packet.data.byteLength;
        checkSize(bytes);
      },
    });
    output.addVideoTrack(source, { frameRate: fps });
    await output.start();
    let lastPaint = performance.now();
    for (let index = 0; index < frames; index++) {
      signal.throwIfAborted();
      const rendered = renderFrame(index);
      const canvas = rendered.then ? await rendered : rendered;
      signal.throwIfAborted();
      if (canvas.width !== width || canvas.height !== height) throw new Error("Video frame size changed.");
      // Snapshot WebGL immediately, before the browser can discard its drawing
      // buffer. Each frame's presentation time depends only on its index.
      const sample = new VideoSample(canvas, { timestamp: index / fps, duration: 1 / fps });
      try {
        await source.add(sample); // Wait for both the encoder queue and the writer.
      } finally {
        sample.close();
      }
      onProgress?.(index + 1);
      // An idle encoder can accept several frames without yielding a task.
      // Leave room for progress updates and cancellation on a heavy scene.
      if (performance.now() - lastPaint > 100) {
        await new Promise(resolve => setTimeout(resolve, 0));
        lastPaint = performance.now();
      }
    }
    signal.throwIfAborted();
    await output.finalize();
    signal.throwIfAborted();
    if (encoded !== frames) throw new Error("The encoder did not return every video frame.");
    if (file) {
      await file.close();
      return "saved";
    }
    checkSize(target.buffer.byteLength);
    download(target.buffer, type, filename);
    return "downloaded";
  } catch (error) {
    if (output && output.state !== "finalized") await output.cancel().catch(() => {});
    await file?.abort().catch(() => {});
    throw error;
  }
}
