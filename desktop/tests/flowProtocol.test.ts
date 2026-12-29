import { describe, expect, it } from "vitest";
import {
  creditsFrom,
  describeFlowError,
  extractMedia,
  isBatchExecute,
  isFailedStatus,
  isFinishedStatus,
  parseBatchExecute,
  publicError,
  rpcIdsOf,
  signedUrls,
  mergeMedia,
  isMediaReady,
  asbFull,
  isAsbUrl,
  isStatusRpc,
  SUBMIT_RPCS,
} from "../src/main/flow/protocol";

// Shapes as observed in Flow's responses on 03/11/2026 (IDs replaced, structure kept).
const PROJECT = "0b36b220-5a0e-4db4-9836-e502ade9d6f7";
const ITEM = "8d192086-1111-4222-8333-444455556666";
const MEDIA = "03ad7540-aaaa-4bbb-8ccc-ddddeeeeffff";
const BATCH = "aa18c47b-0000-4000-8000-000000000001";
const IMG_MEDIA = "92e88f0c-1234-4567-89ab-cdef01234567";
const IMG_ITEM = "47974a09-7654-4321-8fed-cba987654321";

const wrap = (rpc: string, data: unknown) =>
  `)]}'\n\n${JSON.stringify(data).length}\n${JSON.stringify([["wrb.fr", rpc, JSON.stringify(data), null, null, null, "generic"], ["di", 99], ["af.httprm", 98, "-1", 3]])}\n25\n[["e",4,null,null,1300]]\n`;

const meta = (status: number, extra: unknown[] = []) => [[1762140000], "Steaming coffee cup on table", null, null, null, null, [null, [["abra_t2v_4s_360p", 1, null, null, 2, 4]]], null, [status], 1, ...extra];

const submitText = [null, 1046, [[ITEM, null, null, ["Steaming coffee cup", [1762140000, 1], null, null, MEDIA, BATCH, [1762140000, 1]], PROJECT]], [[MEDIA, PROJECT, ITEM, null, null, meta(6)]]];
const statusDone = [null, 1046, [[MEDIA, PROJECT, ITEM, null, null, meta(3, [null, null, null, 1391783])]]];
const imageUrl = `https://flow-content.google/image/${IMG_MEDIA}?Expires=1793703092&KeyName=labs-flow-prod-cdn-key&Signature=abc_DEF-1`;
const submitImage = [[[IMG_MEDIA, null, IMG_ITEM, null, null, null, [[null, 123456, null, "Coffee cup", 36, null, null, IMG_ITEM, null, imageUrl, 3]]]]];

describe("Flow batchexecute reader", () => {
  it("recognises Flow's batchexecute URLs and their rpc ids", () => {
    const url = `https://flow.google.com/_/AiSandboxAngularFrontend/data/batchexecute?rpcids=YhhmEf&source-path=%2Fproject%2F${PROJECT}&bl=boq`;
    expect(isBatchExecute(url)).toBe(true);
    expect(rpcIdsOf(url)).toEqual(["YhhmEf"]);
    expect(isBatchExecute("https://evil.example/_/X/data/batchexecute?rpcids=YhhmEf")).toBe(false);
  });

  it("reads the media, item, project and credits of a text-to-video submit", () => {
    const [f] = parseBatchExecute(wrap("YhhmEf", submitText));
    expect(f?.rpc).toBe("YhhmEf");
    expect(creditsFrom(f!)).toBe(1046);
    expect(extractMedia(f!.data)).toEqual([{ mediaId: MEDIA, itemId: ITEM, projectId: PROJECT, status: 6, statusInferred: false, bytes: null, urls: {} }]);
  });

  it("reads status 3 (done) and the file size from a status poll", () => {
    const [f] = parseBatchExecute(wrap("jwpduf", statusDone));
    const [m] = extractMedia(f!.data);
    expect(m?.status).toBe(3);
    expect(m?.bytes).toBe(1391783);
    expect(isFinishedStatus(m!.status)).toBe(true);
  });

  it("reads image submits as finished with their signed URL", () => {
    const [f] = parseBatchExecute(wrap("ogiZ0b", submitImage));
    expect(extractMedia(f!.data)).toEqual([{ mediaId: IMG_MEDIA, itemId: IMG_ITEM, projectId: null, status: 3, statusInferred: true, bytes: null, urls: { image: imageUrl } }]);
    expect(signedUrls(imageUrl).get(IMG_MEDIA)).toEqual({ image: imageUrl });
    expect(isMediaReady(extractMedia(f!.data)[0], "image")).toBe(true);
  });

  it("keeps a video's own URL apart from its poster image under the same media id (live bug 03/11)", () => {
    const poster = `https://flow-content.google/image/${MEDIA}?Expires=1&KeyName=k&Signature=p`;
    const video = `https://flow-content.google/video/${MEDIA}?Expires=1&KeyName=k&Signature=v`;
    const [m] = extractMedia([[MEDIA, PROJECT, ITEM, null, null, meta(3), [video, poster]]]);
    expect(m).toMatchObject({ status: 3, statusInferred: false, urls: { video, image: poster } });
    expect(signedUrls([poster, video]).get(MEDIA)).toEqual({ image: poster, video });
  });

  it("never calls a video done from a lone poster image", () => {
    const poster = `https://flow-content.google/image/${MEDIA}?Expires=1&KeyName=k&Signature=p`;
    const [pending] = extractMedia([[MEDIA, PROJECT, ITEM, null, null, null, [poster]]]);
    expect(pending).toMatchObject({ status: 3, statusInferred: true });
    expect(isMediaReady(pending, "video")).toBe(false);
    const generating = mergeMedia(undefined, extractMedia(submitText)[0]!);
    // A later poster-only entry must not overwrite Flow's explicit "still generating".
    const merged = mergeMedia(generating, pending!);
    expect(merged).toMatchObject({ status: 6, statusInferred: false, urls: { image: poster } });
    expect(isMediaReady(merged, "video")).toBe(false);
    const done = mergeMedia(merged, extractMedia(statusDone)[0]!);
    expect(isMediaReady(done, "video")).toBe(true);
  });

  it("returns the error code of an rpc that failed and Flow's public error codes", () => {
    const body = `)]}'\n\n60\n[["wrb.fr","as29s",null,null,null,[5],"generic"],["di",12]]\n`;
    expect(parseBatchExecute(body)).toEqual([{ rpc: "as29s", data: null, error: 5 }]);
    expect(publicError('...["PUBLIC_ERROR_UNUSUAL_ACTIVITY"]...')).toBe("PUBLIC_ERROR_UNUSUAL_ACTIVITY");
    expect(describeFlowError("PUBLIC_ERROR_UNUSUAL_ACTIVITY")).toMatch(/bất thường/);
  });

  it("reads the balance from the credits rpc", () => {
    const [f] = parseBatchExecute(wrap("nzlxg", [1050, null, 1]));
    expect(creditsFrom(f!)).toBe(1050);
  });

  it("treats pending/running/processing as in progress and other codes as failed", () => {
    for (const s of [0, 1, 2, 6, 3]) expect(isFailedStatus(s)).toBe(false);
    expect(isFailedStatus(4)).toBe(true);
    expect(isFailedStatus(null)).toBe(false);
  });

  it("skips garbage without throwing", () => {
    expect(parseBatchExecute(")]}'\n\nnot json\n[[\"x\"]]\n")).toEqual([]);
    expect(extractMedia("nope")).toEqual([]);
  });
});

describe("Flow's 1080p upscale responses (observed 03/11/2026)", () => {
  const UP = `${MEDIA}_upsampled`;
  const upMeta = (status: number, extra: unknown[] = []) => [[1793688808, 198431000], null, null, null, null, null, [null, [["veo_3_1_upsampler_1080p", 4, [6], null, 2, 2]]], null, [status], 1, ...extra];
  const submit = [null, 924, [[ITEM, null, null, [null, [1793688808, 1]]]], [[UP, PROJECT, ITEM, null, null, upMeta(6), null, null]]];
  const videoUrl = `https://flow-content.google/video/${UP}?Expires=1793710453&KeyName=labs-flow-prod-cdn-key&Signature=xyz`;
  const posterUrl = `https://flow-content.google/image/${UP}?Expires=1793710453&KeyName=labs-flow-prod-cdn-key&Signature=abc`;
  const media = [UP, PROJECT, ITEM, null, null, upMeta(3, [posterUrl, [], null, 7134988]), null, [[null, 0, null, null, null, null, null, null, videoUrl]]];

  it("p0UkFb is Flow's answer to Download → 1080p and states the credits left", () => {
    const [f] = parseBatchExecute(wrap("p0UkFb", submit));
    expect(f!.rpc).toBe("p0UkFb");
    expect(creditsFrom(f!)).toBe(924);
    expect(extractMedia(f!.data)).toMatchObject([{ mediaId: UP, projectId: PROJECT, itemId: ITEM, status: 6 }]);
  });

  it("the finished copy carries its own signed video URL under the _upsampled id", () => {
    const [f] = parseBatchExecute(wrap("as29s", media));
    const [m] = extractMedia(f!.data);
    expect(m).toMatchObject({ mediaId: UP, status: 3, bytes: 7134988 });
    expect(isMediaReady(m, "video")).toBe(true);
    expect(signedUrls(f!.data).get(UP)).toEqual({ image: posterUrl, video: videoUrl });
  });
});

// Shapes read live from Flow on 29/12/2026 (ids and tokens replaced, structure kept).
describe("Flow 12/2026: new status rpc and browser-session result links", () => {
  const asb = "https://lh3.googleusercontent.com/asb/AAbb-cc_dd123";
  const doneImage = [[[IMG_MEDIA, PROJECT, IMG_ITEM, null, null, [[1798520000], "Hoi An", null, null, null, null, null, null, [3], 1, `${asb}=s1600-rw`, "image/png"]]], 250];

  it("reads the status and the balance from iFxMud, the poll that replaced jwpduf", () => {
    expect(isStatusRpc("iFxMud")).toBe(true);
    expect(isStatusRpc("jwpduf")).toBe(true);
    expect(isStatusRpc("as29s")).toBe(false);
    const [f] = parseBatchExecute(wrap("iFxMud", doneImage));
    expect(creditsFrom(f!)).toBe(250);
    const [m] = extractMedia(f!.data);
    expect(m).toMatchObject({ mediaId: IMG_MEDIA, itemId: IMG_ITEM, status: 3, urls: { image: `${asb}=s0` } });
    expect(isMediaReady(m, "image")).toBe(true);
  });

  it("asks for the full-size image, and leaves a video link without a size", () => {
    expect(asbFull(`https://flow.google.com/asb/Tok-1_x=s512-rw`, "image")).toBe("https://flow.google.com/asb/Tok-1_x=s0");
    expect(asbFull(`${asb}=s1600-rw`, "video")).toBe(asb);
  });

  it("tells browser-session links from cookie-less signed ones", () => {
    expect(isAsbUrl(`${asb}=s0`)).toBe(true);
    expect(isAsbUrl("https://flow.google.com/asb/Tok")).toBe(true);
    expect(isAsbUrl(imageUrl)).toBe(false);
    expect(isAsbUrl("https://evil.example/asb/Tok")).toBe(false);
  });

  it("Z9cAtf is the image submit", () => {
    expect(SUBMIT_RPCS.Z9cAtf).toBe("image");
  });
});
