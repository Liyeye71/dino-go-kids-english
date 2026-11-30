/* 上传 dist/ 到腾讯云 COS：输出可读的错误信息，Key 使用不带前导 / 的相对路径 */
const COS = require(process.env.COS_SDK_PATH || "cos-nodejs-sdk-v5");
const fs = require("node:fs");
const path = require("node:path");

const SECRET_ID = process.env.TENCENT_SECRET_ID || "";
const SECRET_KEY = process.env.TENCENT_SECRET_KEY || "";
const BUCKET = (process.env.COS_BUCKET || "").trim();
const REGION = (process.env.COS_REGION || "").trim();
const ROOT = path.resolve("dist");

function fail(msg) {
  console.error(`\n[upload-cos] ${msg}\n`);
  process.exit(1);
}

if (!SECRET_ID || !SECRET_KEY) fail("缺少 TENCENT_SECRET_ID / TENCENT_SECRET_KEY");
if (!BUCKET) fail("缺少 COS_BUCKET");
if (!REGION) fail("缺少 COS_REGION");
if (!/-\d+$/.test(BUCKET)) {
  fail(`COS_BUCKET 格式错误：${BUCKET}，应填「桶名-APPID」，例如 my-bucket-1250000000`);
}
if (/^(https?:)?\/\//.test(REGION) || REGION.indexOf(".cos.") >= 0) {
  fail(`COS_REGION 格式错误：${REGION}，应填地域 ID，例如 ap-guangzhou`);
}
if (!fs.existsSync(path.join(ROOT, "index.html"))) {
  fail("dist/index.html 不存在，请先构建 dist 并提交");
}

const cos = new COS({ SecretId: SECRET_ID, SecretKey: SECRET_KEY });

function collect(dir, out) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) collect(abs, out);
    else out.push(abs);
  }
  return out;
}

function upload(file) {
  const key = path.relative(ROOT, file).split(path.sep).join("/");
  return new Promise((resolve, reject) => {
    cos.putObject({ Bucket: BUCKET, Region: REGION, Key: key, Body: fs.createReadStream(file) }, (err, data) => {
      if (!err) return resolve(data);
      const code = (err.error && err.error.Code) || err.code || "UNKNOWN";
      const message = (err.error && err.error.Message) || err.message || "";
      const requestId = err.RequestId || (err.headers && err.headers["x-cos-request-id"]) || "?";
      reject(new Error(`${key} -> ${code} | ${message} | status=${err.statusCode || "?"} requestId=${requestId}`));
    });
  });
}

async function main() {
  const files = collect(ROOT, []);
  console.log(`[upload-cos] bucket=${BUCKET} region=${REGION} files=${files.length}`);
  const concurrency = Math.min(8, files.length);
  let cursor = 0;
  let done = 0;
  async function worker() {
    while (cursor < files.length) {
      const file = files[cursor];
      cursor += 1;
      await upload(file);
      done += 1;
      if (done % 100 === 0 || done === files.length) {
        console.log(`[upload-cos] ${done}/${files.length}`);
      }
    }
  }
  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  console.log("[upload-cos] done");
}

main().catch((e) => fail(e && e.message ? e.message : String(e)));
