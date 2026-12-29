import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import updates from "../desktop/updates.cjs";

const name = "Aincrad-1.0.12-Setup.exe";
const asset = { name, state:"uploaded", size:3,
  browser_download_url:"https://github.com/Natsuyoi/Aincrad/releases/download/v1.0.12/" + name,
  digest:"sha256:" + createHash("sha256").update("ABC").digest("hex") };
const release = { tag_name:"v1.0.12", assets:[asset] };
const folder = () => mkdtempSync(join(tmpdir(),"update-test-"));
test("compare numeric stable tags and ignore downgrades", async () => {
  assert.equal(updates.select(release,"1.0.9").version,"1.0.12");
  for (const v of ["1.0.12","1.1.0","2.0.0"]) assert.equal(updates.select(release,v),null);
  assert.equal(updates.select({...release,prerelease:true},"1.0.9"),null);
  await assert.rejects(updates.check("1.0.9", async()=>new Response("",{status:403})),/403/);
});
test("reject wrong repository and missing digest",()=>{
  for (const change of [{digest:null},{browser_download_url:"https://example.org/"+name}])
    assert.throws(()=>updates.select({...release,assets:[{...asset,...change}]},"1.0.11"));
});
test("download only verified bytes through expected CDN",async()=>{
  const item=updates.select(release,"1.0.11");
  const file=await updates.download(item,folder(),async url => url===item.url
    ? Response.redirect("https://release-assets.githubusercontent.com/a",302)
    : new Response("ABC"));
  assert.equal(readFileSync(file,"utf8"),"ABC");
  for (const data of ["XYZ","AB","ABCD"])
    await assert.rejects(updates.download(item,folder(),async()=>new Response(data)));
  await assert.rejects(updates.download(item,folder(),async()=>Response.redirect("https://example.org",302)));
});
