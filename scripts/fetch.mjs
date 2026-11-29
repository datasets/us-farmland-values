// Download the USDA NASS "Land Values" annual summaries this dataset is built
// from into archive/, unchanged, and unpack their CSV tables.
//   node scripts/fetch.mjs        (Node 18+; uses the system `unzip`)
//
// Source: the ESMIS repository of USDA reports (National Agricultural Library),
// publication "Agricultural Land Values":
//   https://esmis.nal.usda.gov/publication/agricultural-land-values
// Each report's ZIP holds its tables as CSV files. One ZIP per report, August
// 2001 to July 2026, plus the June 2014 revision report (27 reports). Where
// ESMIS lists the same file twice (2004, 2010, June 2014) only one copy is
// fetched.
//
// www.nass.usda.gov is not used: its robots.txt disallows all automated access.
// esmis.nal.usda.gov allows /publication and /sites/default/release-files.
// Already-downloaded files are kept (delete a file to fetch it again).
// Requests are spaced out and identified.

import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ARCHIVE = join(dirname(fileURLToPath(import.meta.url)), "..", "archive");
const BASE = "https://esmis.nal.usda.gov";
const HEADERS = { "User-Agent": "datahub-commons-refresh/1.0 (+https://github.com/datasets; hello@datahub.io)" };
const DELAY_MS = 1500;

// Release date -> ZIP path on ESMIS (frozen snapshot, retrieved 2026-11-29).
export const REPORTS = {
  "2001-08-02": "/sites/default/release-files/pn89d6567/gb19f8372/9019s5204/AgriLandVa-08-02-2001_Land_Values.zip",
  "2002-08-02": "/sites/default/release-files/pn89d6567/st74ct181/q524jr535/AgriLandVa-08-02-2002_Land_Values.zip",
  "2003-08-07": "/sites/default/release-files/pn89d6567/bv73c2995/d217qr917/AgriLandVa-08-07-2003_Land_Values_Cash_Rents.zip",
  "2004-08-06": "/sites/default/release-files/pn89d6567/td96k498j/kh04ds417/AgriLandVa-08-06-2004_Land_Values_Cash_Rents.zip",
  "2005-08-05": "/sites/default/release-files/pn89d6567/8336h446n/6t053j50k/AgriLandVa-08-05-2005_Land_Values_Cash_Rents.zip",
  "2006-08-04": "/sites/default/release-files/pn89d6567/b2773z25b/5x21th955/AgriLandVa-08-04-2006.zip",
  "2007-08-03": "/sites/default/release-files/pn89d6567/h415pd129/gx41mm69n/AgriLandVa-08-03-2007.zip",
  "2008-08-04": "/sites/default/release-files/pn89d6567/bg257h87c/jh343w213/AgriLandVa-08-04-2008.zip",
  "2009-08-04": "/sites/default/release-files/pn89d6567/p5547v331/qn59q659b/AgriLandVa-08-04-2009.zip",
  "2010-08-04": "/sites/default/release-files/pn89d6567/td96k499t/6395w941m/AgriLandVa-08-04-2010.zip",
  "2011-08-04": "/sites/default/release-files/pn89d6567/ks65hf81z/ws859j42c/AgriLandVa-08-04-2011.zip",
  "2012-08-03": "/sites/default/release-files/pn89d6567/ff365783j/xg94hs06c/AgriLandVa-08-03-2012.zip",
  "2013-08-02": "/sites/default/release-files/pn89d6567/n870zt28d/bk128d57w/AgriLandVa-08-02-2013.zip",
  "2014-06-19": "/sites/default/release-files/pn89d6567/5d86p271g/9019s5247/AgriLandVa-06-19-2014.zip",
  "2014-08-01": "/sites/default/release-files/pn89d6567/tm70mx87b/j67316685/AgriLandVa-08-01-2014.zip",
  "2015-08-05": "/sites/default/release-files/pn89d6567/x059cb17t/7m01bp196/AgriLandVa-08-05-2015.zip",
  "2016-08-05": "/sites/default/release-files/pn89d6567/w6634626d/cn69m653x/AgriLandVa-08-05-2016.zip",
  "2017-08-03": "/sites/default/release-files/pn89d6567/vx021h90f/9880vt65s/AgriLandVa-08-03-2017.zip",
  "2018-08-02": "/sites/default/release-files/pn89d6567/qb98mj07s/7s75dg02r/AgriLandVa-08-02-2018.zip",
  "2019-08-06": "/sites/default/release-files/pn89d6567/g732dn07g/rf55zk83z/land0819.zip",
  "2020-08-06": "/sites/default/release-files/pn89d6567/js957404w/hq37w990r/land0820.zip",
  "2021-08-06": "/sites/default/release-files/pn89d6567/5m60rq58k/8c97mn12r/land0821.zip",
  "2022-08-05": "/sites/default/release-files/pn89d6567/tx31rr837/rn302820v/land0822.zip",
  "2023-08-04": "/sites/default/release-files/pn89d6567/9w033j15z/th83ng300/land0823.zip",
  "2024-08-02": "/sites/default/release-files/pn89d6567/vh53zm770/8910mm25p/land0824.zip",
  "2025-08-01": "/sites/default/release-files/pn89d6567/2n49w148w/2227pp20f/land0825.zip",
  "2026-07-31": "/sites/default/release-files/795999/land0726.zip",
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sources = [];

async function get(url, file) {
  const path = join(ARCHIVE, file);
  mkdirSync(dirname(path), { recursive: true });
  if (!existsSync(path)) {
    await sleep(DELAY_MS);
    const res = await fetch(url, { headers: HEADERS });
    if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
    writeFileSync(path, Buffer.from(await res.arrayBuffer()));
  }
  const buf = readFileSync(path);
  const sha256 = createHash("sha256").update(buf).digest("hex");
  sources.push({ file, url, bytes: buf.length, sha256 });
  console.log(`${file}  ${buf.length} bytes`);
  return path;
}

// The publication's listing (page 0 is the newest ten reports), the text
// version of the 2026 report (methodology, definitions, revision policy) and
// the US Code section that puts works of the US Government in the public domain.
await get(`${BASE}/publication/agricultural-land-values`, "pages/esmis-agricultural-land-values.html");
await get(`${BASE}/sites/default/release-files/795999/land0726.txt`, "pages/land0726.txt");
await get("https://www.govinfo.gov/link/uscode/17/105?type=usc&year=mostrecent&link-type=html", "pages/usc-title17-section105.html");

for (const [date, path] of Object.entries(REPORTS)) {
  const zip = await get(BASE + path, `zips/land-values-${date}.zip`);
  const dir = join(ARCHIVE, "reports", date);
  mkdirSync(dir, { recursive: true });
  // -o overwrite, -j junk paths, -LL lower-case names, -C match case-insensitively (2001 uses LAND_001.CSV)
  execFileSync("unzip", ["-o", "-q", "-j", "-LL", "-C", zip, "*.csv", "-d", dir]);
}

writeFileSync(join(ARCHIVE, "sources.json"), JSON.stringify({ retrieved: new Date().toISOString().slice(0, 10), userAgent: HEADERS["User-Agent"], files: sources }, null, 2) + "\n");
