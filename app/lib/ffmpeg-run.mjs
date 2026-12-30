// Runs one FFmpeg job on the shared in-memory file system and returns the output bytes.
// Why this exists: ffmpeg.exec() does NOT throw when FFmpeg fails; it returns a non-zero exit code. The
// engine is reused between jobs, so a failed job used to hand back the PREVIOUS job's output.
// This helper removes any stale output first, checks the exit code, and refuses empty output.
export class FfmpegJobError extends Error {}

export async function runFfmpegJob(ffmpeg, { inputName, inputData, outputName, args, signal }) {
  const quietDelete = async (n) => { try { await ffmpeg.deleteFile(n); } catch { /* file did not exist */ } };
  await quietDelete(outputName);
  await quietDelete(inputName);
  try {
    await ffmpeg.writeFile(inputName, inputData);
    const code = await ffmpeg.exec(args, undefined, signal ? { signal } : undefined);
    if (code !== 0) throw new FfmpegJobError("FFmpeg exited with code " + code);
    const data = await ffmpeg.readFile(outputName);
    if (!data || !data.length) throw new FfmpegJobError("FFmpeg produced an empty file");
    return data;
  } finally {
    await quietDelete(inputName);
    await quietDelete(outputName);
  }
}
