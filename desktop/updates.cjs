const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { createHash } = require("node:crypto");
const { pipeline } = require("node:stream/promises");
const { spawn } = require("node:child_process");
const base = "https://github.com/Natsuyoi/Aincrad/releases/download/";
const latest = "https://api.github.com/repos/Natsuyoi/Aincrad/releases/latest";

function select(release, current) {
  const tag = release.tag_name;
  if (release.draft || release.prerelease || !/^v\d{1,5}\.\d{1,5}\.\d{1,5}$/.test(tag)) return null;
  const version = tag.slice(1);
  const parts = current.split(".").map(Number);
  const delta = version.split(".").map((n,i) => Number(n)-parts[i]).find(n => n);
  if (!(delta > 0)) return null;
  const name = "Aincrad-" + version + "-Setup.exe";
  const url = base + tag + "/" + name;
  const asset = release.assets.find(a => a.name === name && a.browser_download_url === url);
  if (!asset || asset.state !== "uploaded" || !/^sha256:[a-f0-9]{64}$/.test(asset.digest) ||
      !Number.isSafeInteger(asset.size) || asset.size < 1 || asset.size > 536870912)
    throw Error("发布附件未就绪或缺少 SHA-256。");
  return { name, url, version, size: asset.size, hash: asset.digest.slice(7) };
}

async function check(current, get = fetch) {
  const r = await get(latest, { signal: AbortSignal.timeout(20000), redirect: "error",
    headers: { Accept: "application/vnd.github+json", "User-Agent": "Aincrad-Community" } });
  if (!r.ok) throw Error("GitHub HTTP " + r.status);
  return select(await r.json(), current);
}

async function download(asset, dir, get = fetch) {
  const file = path.join(dir, asset.name);
  const signal = AbortSignal.timeout(600000);
  let r = await get(asset.url, { signal, redirect:"manual" });
  if (r.status === 302) {
    const next = new URL(r.headers.get("location"));
    if (next.origin !== "https://release-assets.githubusercontent.com") throw Error("下载地址异常。");
    r = await get(next, { signal, redirect:"error" });
  }
  if (r.status !== 200) throw Error("下载失败 HTTP " + r.status);
  let bytes = 0;
  const hash = createHash("sha256");
  await pipeline(r.body, async function* (source) {
    for await (const chunk of source) {
      bytes += chunk.length;
      if (bytes > asset.size) throw Error("附件大小异常。");
      hash.update(chunk);
      yield chunk;
    }
  }, fs.createWriteStream(file,{ flags:"wx" }));
  if (bytes !== asset.size || hash.digest("hex") !== asset.hash) throw Error("安装包校验失败。");
  return file;
}

function controller(app, dialog, busy) {
  const flag = path.join(app.getPath("userData"), "disable-update-check");
  const enabled = () => !fs.existsSync(flag);
  let active = false;
  let notify;
  async function run(auto) {
    if (active || (auto && !enabled())) return;
    active = true;
    let dir;
    try {
      const asset = await check(app.getVersion());
      if (auto) {
        if (asset && enabled()) notify?.(asset.version);
        return;
      }
      if (!asset) return dialog.showMessageBox({ message: "当前已是最新稳定版。" });
      if (busy()) throw Error("有任务正在执行，请完成后再升级。");
      if (!fs.existsSync(path.join(path.dirname(process.execPath),"Aincrad.files")))
        throw Error("便携版请从 GitHub 下载完整安装程序。");
      const result = await dialog.showMessageBox({ message: "发现 Aincrad " + asset.version,
        detail: "保存编辑后再升级。下载并校验后将自动退出和重启，保留工作区与设置。",
        buttons: ["立即升级", "稍后"], cancelId:1 });
      if (result.response !== 0) return;
      dir = fs.mkdtempSync(path.join(os.tmpdir(),"aincrad-update-"));
      notify?.(null);
      const file = await download(asset,dir);
      if (busy()) throw Error("检测到新任务，请完成后重新升级。");
      const child = spawn(file, ["--upgrade",String(process.pid)], {
        cwd:dir, detached:true, stdio:"ignore", windowsHide:true });
      await new Promise((resolve,reject) => {
        child.once("error",reject);
        child.once("spawn",resolve);
      });
      child.unref();
      dir = null;
      app.quit();
    } catch(e) {
      if (!auto) dialog.showErrorBox("检查或升级失败", e.message);
    } finally {
      active = false;
      if (dir) fs.rmSync(dir,{ recursive:true, force:true });
    }
  }
  return {
    enabled, check: () => run(false),
    toggle(on) { if (on) fs.rmSync(flag,{force:true}); else fs.writeFileSync(flag,"off"); },
    start(fn) {
      notify = fn;
      setTimeout(() => run(true), 30000).unref();
      setInterval(() => run(true), 12*3600000).unref();
    },
  };
}
module.exports = { select, check, download, controller };
