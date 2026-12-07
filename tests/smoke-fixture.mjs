/**
 * The native smoke's own Stremio addon (Codex's 0.58 review, P2): a
 * catalog, metadata, a stream, an Arabic subtitle and an M3U channel with
 * its XMLTV guide, all served from 127.0.0.1, so the smoke's core stages
 * never depend on the internet (live Cinemeta is its own, optional stage).
 * Also used by scripts/test-smoke-ui.mjs, which runs the same interface
 * stages against the web edition in Chromium (CORS is open for that).
 */
import { createServer } from "node:http";

export const SMOKE_ADDON = Object.freeze({
  id: "smoke.riwaq",
  name: "Riwaq smoke fixture",
  catalog: "smoke",
});

/** Three titles, each with its own poster and backdrop. */
export const SMOKE_TITLES = Object.freeze([
  ["dune-gate", "بوابة الكثبان"],
  ["harbor-light", "ضوء المرفأ"],
  ["night-market", "سوق الليل"],
]);

/** A 30 s mono 16-bit WAV: something MPV and Chromium both play. */
function wavFile(seconds = 30) {
  const samples = 44100 * seconds;
  const wav = Buffer.alloc(44 + samples * 2);
  wav.write("RIFF");
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write("WAVE", 8);
  wav.write("fmt ", 12);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(44100, 24);
  wav.writeUInt32LE(88200, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(samples * 2, 40);
  // A quiet tone, so a decoder has something other than silence.
  for (let i = 0; i < samples; i++)
    wav.writeInt16LE(Math.round(800 * Math.sin(i / 20)), 44 + i * 2);
  return wav;
}

const svg = (hue, label, w, h) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="hsl(${hue} 45% 30%)"/><text x="50%" y="55%" font-size="${Math.round(w / 9)}" text-anchor="middle" fill="#fff" font-family="sans-serif">${label}</text></svg>`;

export async function startSmokeFixture() {
  const wav = wavFile();
  let base = "";
  const requests = [];
  const meta = ([id, name], i) => ({
    id: `smoke:${id}`,
    type: "movie",
    name,
    poster: `${base}/poster/${id}.svg`,
    background: `${base}/backdrop/${id}.svg`,
    releaseInfo: "2025",
    runtime: "1 min",
    genres: ["Drama"],
    imdbRating: (7.4 + i / 10).toFixed(1),
    description: "عنوان تجريبي لاختبار الدخان الأصلي في رِواق.",
  });
  const server = createServer((req, res) => {
    const url = new URL(req.url, "http://x");
    const path = decodeURIComponent(url.pathname);
    requests.push(path);
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Headers", "*");
    res.setHeader("Access-Control-Expose-Headers", "*");
    if (req.method === "OPTIONS") return res.end();
    const image = /^\/(poster|backdrop)\/([\w-]+)\.svg$/.exec(path);
    if (image) {
      const i = Math.max(
        0,
        SMOKE_TITLES.findIndex(([id]) => id === image[2]),
      );
      res.setHeader("Content-Type", "image/svg+xml");
      return res.end(
        image[1] === "poster"
          ? svg(30 + i * 90, image[2], 300, 450)
          : svg(200 + i * 40, image[2], 1280, 720),
      );
    }
    if (path === "/audio.wav") {
      const match = /bytes=(\d+)-(\d*)/.exec(req.headers.range || "");
      const start = match ? Number(match[1]) : 0;
      const end =
        match && match[2]
          ? Math.min(Number(match[2]), wav.length - 1)
          : wav.length - 1;
      res.writeHead(match ? 206 : 200, {
        "Content-Type": "audio/wav",
        "Content-Length": end - start + 1,
        "Accept-Ranges": "bytes",
        ...(match
          ? { "Content-Range": `bytes ${start}-${end}/${wav.length}` }
          : {}),
      });
      return res.end(wav.subarray(start, end + 1));
    }
    if (path === "/live.m3u") {
      res.setHeader("Content-Type", "audio/x-mpegurl");
      return res.end(
        `#EXTM3U url-tvg="${base}/epg.xml"\n` +
          '#EXTINF:-1 tvg-id="riwaq1" group-title="اختبار",قناة رِواق\n' +
          `${base}/audio.wav\n`,
      );
    }
    if (path === "/epg.xml") {
      const stamp = (offset) =>
        new Date(Date.now() + offset)
          .toISOString()
          .replace(/[-:T]/g, "")
          .slice(0, 14) + " +0000";
      res.setHeader("Content-Type", "application/xml");
      return res.end(
        `<tv><channel id="riwaq1"><display-name>قناة رِواق</display-name></channel>` +
          `<programme start="${stamp(-1800000)}" stop="${stamp(1800000)}" channel="riwaq1">` +
          `<title lang="ar">برنامج الاختبار</title></programme></tv>`,
      );
    }
    if (path === "/ar.srt") {
      res.setHeader("Content-Type", "text/plain; charset=utf-8");
      return res.end(
        "1\n00:00:00,000 --> 00:00:25,000\nاختبار الترجمة العربية\n",
      );
    }
    res.setHeader("Content-Type", "application/json");
    const json = (body) => res.end(JSON.stringify(body));
    if (path === "/manifest.json")
      return json({
        id: SMOKE_ADDON.id,
        name: SMOKE_ADDON.name,
        version: "1.0.0",
        types: ["movie"],
        idPrefixes: ["smoke:", "riwaq:"],
        resources: ["catalog", "meta", "stream", "subtitles"],
        catalogs: [
          { id: SMOKE_ADDON.catalog, type: "movie", name: "Smoke titles" },
        ],
      });
    if (path.startsWith(`/catalog/movie/${SMOKE_ADDON.catalog}`))
      return json({ metas: SMOKE_TITLES.map(meta) });
    const metaMatch = /^\/meta\/movie\/([^/]+)\.json$/.exec(path);
    if (metaMatch) {
      const id = metaMatch[1];
      const index = SMOKE_TITLES.findIndex(([t]) => `smoke:${t}` === id);
      if (index >= 0) return json({ meta: meta(SMOKE_TITLES[index], index) });
      if (id === "riwaq:next")
        return json({
          meta: {
            id: "riwaq:next",
            type: "movie",
            name: "العنوان التالي في الطابور",
          },
        });
      return json({ meta: null });
    }
    if (path.startsWith("/stream/"))
      return json({
        streams: [{ name: "1080p smoke", url: `${base}/audio.wav` }],
      });
    if (path.startsWith("/subtitles/"))
      return json({
        subtitles: [{ id: "ar-smoke", lang: "ara", url: `${base}/ar.srt` }],
      });
    json({});
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
  return {
    base,
    manifest: `${base}/manifest.json`,
    requests,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}
