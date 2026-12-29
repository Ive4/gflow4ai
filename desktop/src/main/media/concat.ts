/** MP4 packet remux only: no decoder, encoder, native binary or network. */
import fs from "node:fs";
import { ALL_FORMATS, EncodedAudioPacketSource, EncodedPacketSink, EncodedVideoPacketSource, FilePathSource, FilePathTarget, Input, Mp4OutputFormat, Output } from "mediabunny";

export async function concatenateVideos(files: readonly string[], destination: string, signal?: AbortSignal): Promise<void> {
  if (files.length < 2 || files.includes(destination)) throw new Error("Cần hai video riêng để ghép");
  const inputs = files.map((file) => new Input({ source: new FilePathSource(file), formats: ALL_FORMATS }));
  let output: Output | undefined;
  try {
    const tracks = await Promise.all(inputs.map(async (input) => ({ video: await input.getPrimaryVideoTrack(), audio: await input.getPrimaryAudioTrack() })));
    const first = tracks[0];
    if (!first?.video?.codec) throw new Error("Không đọc được video gốc");
    const config = await first.video.getDecoderConfig();
    const audioConfig = await first.audio?.getDecoderConfig();
    if (!config) throw new Error("Không đọc được định dạng video gốc");
    for (const track of tracks) {
      const v = await track.video?.getDecoderConfig();
      const a = await track.audio?.getDecoderConfig();
      if (!v || track.video?.codec !== first.video.codec || v.codedWidth !== config.codedWidth || v.codedHeight !== config.codedHeight || !!track.audio !== !!first.audio || track.audio?.codec !== first.audio?.codec || a?.sampleRate !== audioConfig?.sampleRate || a?.numberOfChannels !== audioConfig?.numberOfChannels) throw new Error("Hai đoạn khác định dạng — chưa ghép để tránh giảm chất lượng");
    }
    output = new Output({ format: new Mp4OutputFormat(), target: new FilePathTarget(destination) });
    const video = new EncodedVideoPacketSource(first.video.codec);
    const audio = first.audio?.codec ? new EncodedAudioPacketSource(first.audio.codec) : null;
    output.addVideoTrack(video);
    if (audio) output.addAudioTrack(audio);
    await output.start();
    let offset = 0;
    for (const track of tracks) {
      if (!track.video) throw new Error("Thiếu hình video");
      let end = 0;
      const vc = await track.video.getDecoderConfig();
      const ac = await track.audio?.getDecoderConfig();
      const firstVideoPacket = await new EncodedPacketSink(track.video).getFirstPacket();
      const firstAudioPacket = track.audio ? await new EncodedPacketSink(track.audio).getFirstPacket() : null;
      const start = Math.min(0, firstVideoPacket?.timestamp ?? 0, firstAudioPacket?.timestamp ?? 0);
      for await (const packet of new EncodedPacketSink(track.video).packets()) {
        signal?.throwIfAborted();
        end = Math.max(end, packet.timestamp - start + packet.duration);
        await video.add(packet.clone({ timestamp: packet.timestamp - start + offset }), vc ? { decoderConfig: vc } : undefined);
      }
      if (audio && track.audio) for await (const packet of new EncodedPacketSink(track.audio).packets()) {
        signal?.throwIfAborted();
        end = Math.max(end, packet.timestamp - start + packet.duration);
        await audio.add(packet.clone({ timestamp: packet.timestamp - start + offset }), ac ? { decoderConfig: ac } : undefined);
      }
      if (!(end > 0)) throw new Error("Đoạn video rỗng");
      offset += end;
    }
    video.close(); audio?.close();
    await output.finalize();
  } catch (error) {
    await output?.cancel().catch(() => {});
    fs.rmSync(destination, { force: true });
    throw error;
  } finally { inputs.forEach((input) => input.dispose()); }
}
/** Length of a video file in seconds (container read only, nothing decoded). */
export async function videoSeconds(file: string): Promise<number> {
  const input = new Input({ source: new FilePathSource(file), formats: ALL_FORMATS });
  try { return await input.computeDuration(); }
  finally { input.dispose(); }
}
