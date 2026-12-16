import http from "node:http";
import { readFile } from "node:fs/promises";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
const mediaTypes = {
  png: "image/png",
  webp: "image/webp",
  jpg: "image/jpeg",
  avif: "image/avif",
  mp3: "audio/mpeg",
  wav: "audio/wav",
  ogg: "audio/ogg",
  mp4: "video/mp4",
  webm: "video/webm",
};
async function media(req, res, file) {
  const url = new URL("../docs" + file, import.meta.url);
  const { size } = await stat(url);
  const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || "");
  const start = range ? Number(range[1]) : 0;
  const end = range?.[2] ? Math.min(size - 1, Number(range[2])) : size - 1;
  if (start > end)
    return res.writeHead(416, { "Content-Range": "bytes */" + size }).end();
  const headers = {
    "Content-Type": mediaTypes[file.split(".").pop()],
    "Content-Length": end - start + 1,
    "Accept-Ranges": "bytes",
  };
  if (range)
    headers["Content-Range"] = "bytes " + start + "-" + end + "/" + size;
  res.writeHead(range ? 206 : 200, headers);
  if (req.method === "HEAD") return res.end();
  createReadStream(url, { start, end })
    .on("error", () => res.destroy())
    .pipe(res);
}
const types = {
  svg: "image/svg+xml",
  woff2: "font/woff2",
  js: "text/javascript",
  css: "text/css",
  html: "text/html",
};
const port = 8612;
http
  .createServer(async (req, res) => {
    const path = new URL(req.url, "http://localhost").pathname;
    const file = path === "/" ? "/index.html" : path;
    try {
      if (
        /^\/media\/[a-zA-Z0-9_-]+\.[a-z0-9]+$/.test(file) &&
        Object.hasOwn(mediaTypes, file.split(".").pop())
      )
        return await media(req, res, file);
      if (
        !/^\/(?:[a-z]+\.(?:js|css|html|svg)|fonts\/[a-z0-9-]+\.woff2)$/.test(file)
      )
        return res.writeHead(404).end();
      const body = await readFile(new URL("../docs" + file, import.meta.url));
      res
        .writeHead(200, {
          "Content-Type": types[file.split(".").pop()],
          "Cache-Control": "no-cache",
        })
        .end(body);
    } catch {
      res.writeHead(404).end();
    }
  })
  .listen(port, "127.0.0.1", () =>
    console.log("The Local Index", "http://127.0.0.1:" + port),
  );
