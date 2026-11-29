// Build data/farmland-values.csv from the USDA NASS "Land Values" report
// tables archived in archive/reports/<release date>/*.csv (see fetch.mjs).
//   node scripts/build.mjs        (no dependencies; Node 18+)
//
// Each annual report publishes five years of average value per acre (farm real
// estate, cropland, irrigated and non-irrigated cropland, pasture) for states,
// regions and the 48 states. Later reports revise earlier years (the prior year
// every year, and older years after each Census of Agriculture). For each land
// type and year this build takes every row from the most recent report that
// publishes that year in that table (one report vintage per land type and
// year), and records that report's release date.

import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const REPORTS = join(ROOT, "archive", "reports");

const STATES = {
  AL: "Alabama", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado", CT: "Connecticut",
  DE: "Delaware", FL: "Florida", GA: "Georgia", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa",
  KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland", MA: "Massachusetts",
  MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri", MT: "Montana", NE: "Nebraska",
  NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York",
  NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania",
  RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah",
  VT: "Vermont", VA: "Virginia", WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming",
};
const CODE = Object.fromEntries(Object.entries(STATES).map(([c, n]) => [n, c]));
const REGIONS = {
  Northeast: "Northeast", Lake: "Lake States", "Lake States": "Lake States", "Corn Belt": "Corn Belt",
  "Northern Plains": "Northern Plains", Appalachian: "Appalachian", Southeast: "Southeast",
  Delta: "Delta States", "Delta States": "Delta States", "Southern Plains": "Southern Plains",
  Mountain: "Mountain", Pacific: "Pacific",
};
const LAND_TYPES = ["farm_real_estate", "cropland", "cropland_irrigated", "cropland_non_irrigated", "pasture"];

function parseCsvLine(line) {
  const out = [];
  let cur = "", q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) { if (c === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true;
    else if (c === ",") { out.push(cur); cur = ""; }
    else cur += c;
  }
  out.push(cur);
  return out;
}

// Classify a table by its title rows.
function tableKind(title) {
  if (/rent|farmland and buildings/i.test(title)) return null;
  if (/^farm real estate/i.test(title)) return "fre";
  if (/^irrigated/i.test(title)) return "irr";
  if (/^cropland/i.test(title)) return "crop";
  if (/^pasture/i.test(title)) return "pasture";
  throw new Error(`unknown table: ${title}`);
}

// Split "  Arizona, all cropland 1/" into name and footnote markers.
function splitLabel(raw) {
  const marks = [...raw.matchAll(/(\d+)\//g)].map((m) => m[1]);
  const name = raw.replace(/\d+\//g, "").replace(/:$/, "").replace(/\s+/g, " ").trim().replace(/:$/, "");
  return { name, marks };
}

function geo(name) {
  if (/^(48 sts|48 states|united states)$/i.test(name)) return { geography: "United States", geography_type: "country", state_code: "" };
  if (REGIONS[name]) return { geography: REGIONS[name], geography_type: "region", state_code: "" };
  if (/^(oth sts|other states)$/i.test(name)) return { geography: "Other Northeast states", geography_type: "state_group", state_code: "" };
  if (STATES[name]) return { geography: STATES[name], geography_type: "state", state_code: name };
  if (CODE[name]) return { geography: name, geography_type: "state", state_code: CODE[name] };
  return null;
}

const FOOTNOTE_KEEP = (t) => !/definition of regions|only states with significant|unless otherwise specified/i.test(t);
const expandCodes = (t) => (/^Includes:/i.test(t) ? t.replace(/\b([A-Z]{2})\b/g, (m) => STATES[m] || m) : t);
const tidyNote = (t) => expandCodes(t).replace(/\s+/g, " ").replace(/^Induded/, "Included").replace(/\.$/, "").replace(/^Includes: +/, "includes ").replace(/^Excludes/, "excludes").replace(/^Not published/, "not published").replace(/Native American Reservation Land/i, "American Indian reservation land").replace(/American Indian Reservation land/i, "American Indian reservation land");

// rows: { report, kind, year, geography..., land_type, value, notes[] }
const rows = [];
const reports = readdirSync(REPORTS).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort();
for (const report of reports) {
  // A table and its "(continued)" part share footnotes, printed under either part.
  const tables = [];
  const notesByKind = {};
  for (const file of readdirSync(join(REPORTS, report)).sort()) {
    if (!/\.csv$/.test(file) || /all/.test(file)) continue;
    const lines = readFileSync(join(REPORTS, report, file), "latin1").split(/\r?\n/).filter(Boolean).map(parseCsvLine);
    const titles = lines.filter((l) => l[1] === "t").map((l) => l[2]);
    const kind = tableKind(titles.slice(1).join(" ").replace(/[^\x20-\x7e]/g, " ").trim());
    if (!kind) continue;
    tables.push({ file, lines, kind });
    const fn = (notesByKind[kind] ||= {});
    for (const l of lines.filter((l) => l[1] === "f")) {
      const m = l[2].match(/^\s*(\d+)\/\s+(.*)$/);
      if (!m) continue;
      const t = m[2].replace(/\s+/g, " ").trim();
      if (fn[m[1]] && fn[m[1]] !== t) throw new Error(`${report} ${kind}: footnote ${m[1]} differs: ${fn[m[1]]} / ${t}`);
      fn[m[1]] = t;
    }
  }
  for (const { file, lines, kind } of tables) {
    const yearRow = lines.find((l) => l[1] === "h" && l.slice(3).some((c) => /^\d{4}$/.test(c.trim())));
    const years = yearRow.slice(3).map((c) => c.trim()).filter((c) => /^\d{4}$/.test(c)).map(Number);
    if (years.length !== 5 || years.some((y, i) => i && y !== years[i - 1] + 1)) throw new Error(`${report}/${file}: years ${years}`);
    const firstYearCol = yearRow.findIndex((c) => c.trim() === String(years[0]));
    const footnotes = notesByKind[kind];
    let state = null; // current state in the irrigated table
    for (const l of lines.filter((l) => l[1] === "d")) {
      const raw = l[2];
      if (!raw.trim()) continue;
      const cells = l.slice(firstYearCol, firstYearCol + 5).map((c) => c.trim());
      const { name, marks } = splitLabel(raw);
      const labelNotes = marks.map((m) => footnotes[m]).filter((t) => t && FOOTNOTE_KEEP(t)).map(tidyNote);
      let g, landType;
      if (kind === "irr") {
        const sm = name.match(/^(.+?),? (all cropland|all|cropland)$/i);
        if (sm) {
          g = geo(sm[1]);
          if (!g || g.geography_type !== "state") throw new Error(`${report}/${file}: state ${raw}`);
          state = { g, notes: labelNotes };
          landType = "cropland_all_check";
        } else if (/^irrigated$/i.test(name)) { g = state.g; landType = "cropland_irrigated"; }
        else if (/^non-irrigated$/i.test(name)) { g = state.g; landType = "cropland_non_irrigated"; }
        else {
          g = geo(name);
          if (!g || g.geography_type !== "region") throw new Error(`${report}/${file}: label ${raw}`);
          if (cells.some((c) => c !== "")) throw new Error(`${report}/${file}: region with values ${raw}`);
          state = null;
          continue;
        }
        if (landType !== "cropland_all_check") labelNotes.push(...state.notes);
      } else {
        g = geo(name);
        if (!g) throw new Error(`${report}/${file}: label ${raw}`);
        landType = { fre: "farm_real_estate", crop: "cropland", pasture: "pasture" }[kind];
        if (g.geography_type === "state_group") {
          const inc = labelNotes.find((t) => /^includes/.test(t));
          if (!inc) throw new Error(`${report}/${file}: no composition for ${raw}`);
        }
      }
      // A "not published" footnote on the label explains its blank cells only.
      const npNotes = labelNotes.filter((t) => /^not published/.test(t));
      const otherNotes = labelNotes.filter((t) => !/^not published/.test(t));
      cells.forEach((c, i) => {
        const notes = [...otherNotes];
        let value = null;
        const v = c.replace(/^\*/, "");
        if (/^-?\d+(\.\d+)?$/.test(v)) value = Number(v);
        else if (c === "(D)") notes.unshift("withheld to avoid disclosing data for individual operations (D)");
        else if (c === "(NA)") notes.unshift("not available (NA)");
        else if (/^\(\s*\d+\/\s*\)$/.test(c)) {
          const t = footnotes[c.match(/\d+/)[0]];
          if (!t) throw new Error(`${report}/${file}: footnote ${c}`);
          notes.unshift(tidyNote(t));
        } else if (c === "") notes.unshift(...(npNotes.length ? npNotes : ["blank in source"]));
        else throw new Error(`${report}/${file}: cell ${c} in ${raw}`);
        if (g.geography_type === "country") { const i = notes.indexOf("excludes Alaska and Hawaii"); if (i >= 0) notes.splice(i, 1); notes.push("48 states: excludes Alaska and Hawaii"); }
        rows.push({ report, year: years[i], ...g, land_type: landType, value, notes });
      });
    }
  }
}

// Within one report a key must not appear twice with different values.
const seen = new Map();
for (const r of rows) {
  const k = [r.report, r.land_type, r.year, r.geography].join("|");
  if (seen.has(k) && seen.get(k) !== r.value) throw new Error(`conflict ${k}: ${seen.get(k)} vs ${r.value}`);
  seen.set(k, r.value);
}

// Check: "all cropland" in the irrigated table equals the cropland table, same report.
let allCropMismatch = 0;
for (const r of rows.filter((r) => r.land_type === "cropland_all_check")) {
  const c = seen.get([r.report, "cropland", r.year, r.geography].join("|"));
  if (c !== r.value) { allCropMismatch++; console.warn(`all-cropland mismatch ${r.report} ${r.geography} ${r.year}: ${r.value} vs ${c}`); }
}

// One vintage per land type and year: the latest report that has the year.
const vintage = {};
for (const r of rows) {
  const k = `${r.land_type}|${r.year}`;
  if (!vintage[k] || r.report > vintage[k]) vintage[k] = r.report;
}
const out = [];
const dedup = new Set();
for (const r of rows) {
  if (r.land_type === "cropland_all_check") continue;
  if (vintage[`${r.land_type}|${r.year}`] !== r.report) continue;
  const k = [r.land_type, r.year, r.geography].join("|");
  if (dedup.has(k)) continue;
  dedup.add(k);
  out.push(r);
}

const order = { country: 0, region: 1, state_group: 2, state: 3 };
out.sort((a, b) => a.year - b.year || order[a.geography_type] - order[b.geography_type] || a.geography.localeCompare(b.geography) || LAND_TYPES.indexOf(a.land_type) - LAND_TYPES.indexOf(b.land_type));

// Build-time checks.
const val = (lt, y, g) => out.find((r) => r.land_type === lt && r.year === y && r.geography === g)?.value;
const minYear = Math.min(...out.map((r) => r.year)), maxYear = Math.max(...out.map((r) => r.year));
for (let y = minYear; y <= maxYear; y++) {
  for (const lt of ["farm_real_estate", "cropland", "pasture"]) {
    if (val(lt, y, "United States") == null) throw new Error(`missing US ${lt} ${y}`);
    const regions = out.filter((r) => r.year === y && r.land_type === lt && r.geography_type === "region" && r.value != null);
    if (regions.length !== 10) throw new Error(`${lt} ${y}: ${regions.length} regions`);
  }
  if (!out.some((r) => r.year === y && r.land_type === "cropland_irrigated")) throw new Error(`no irrigated ${y}`);
}
for (const r of out) if (r.value != null && (r.value <= 0 || r.value > 100000)) throw new Error(`implausible ${JSON.stringify(r)}`);
// No US or region value outside the range of its states? (weighted averages must lie within it)
let rangeIssues = 0;
// Irrigated cropland above non-irrigated in the same state and year.
let irrBelow = [];
for (const r of out.filter((r) => r.land_type === "cropland_irrigated" && r.value != null)) {
  const n = val("cropland_non_irrigated", r.year, r.geography);
  if (n != null && r.value < n) irrBelow.push(`${r.geography} ${r.year}`);
}

const esc = (s) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
const header = ["year", "geography", "geography_type", "state_code", "land_type", "usd_per_acre", "report_released", "note"];
const csv = [header.join(",")].concat(out.map((r) => [r.year, r.geography, r.geography_type, r.state_code, r.land_type, r.value ?? "", r.report, [...new Set(r.notes)].join("; ")].map((x) => esc(String(x))).join(","))).join("\n") + "\n";
writeFileSync(join(ROOT, "data", "farmland-values.csv"), csv);

const vint = {};
for (const [k, v] of Object.entries(vintage)) if (!k.startsWith("cropland_all_check")) (vint[v] ||= []).push(k);
console.log(`${out.length} rows, ${minYear}-${maxYear}, from ${reports.length} reports`);
console.log(`all-cropland cross-check mismatches: ${allCropMismatch}`);
console.log(`irrigated below non-irrigated: ${irrBelow.length ? irrBelow.join(", ") : "none"}`);
console.log(`rows with no value: ${out.filter((r) => r.value == null).length}`);
for (const [rep, ks] of Object.entries(vint).sort()) console.log(`  ${rep}: ${[...new Set(ks.map((k) => k.split("|")[1]))].sort().join(" ")}`);
