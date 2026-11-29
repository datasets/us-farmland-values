# Fact check: us-farmland-values

Claims (README "What stands out"): US cropland averaged $6,020 an acre in 2026, up 48% from $4,060 in 2020, the last year it fell (from $4,100 in 2019). 1997: $1,270, so 2026 is 4.7 times as high (nominal). The US average fell in only four years: 2009, 2016, 2017, 2020. Highest cropland value per acre in 2026 among the 48 contiguous states: Rhode Island $34,300, then Massachusetts $26,600 and Connecticut $23,200; within the Corn Belt, Iowa $10,700 and Illinois $10,200; cheapest Montana $1,350 (all 48 states have a 2026 cropland value). Highest published irrigated-cropland average in 2026 among the 20 states with numeric estimates: California $21,500. Lead paragraph: 2026 US farm real estate $4,500, pasture $2,000.

Recompute (run in the dataset root):

```sh
node -e 'const r=require("fs").readFileSync("data/farmland-values.csv","utf8").trim().split("\n").slice(1).map(l=>l.match(/("[^"]*"|[^,]*)(,|$)/g).map(c=>c.replace(/,$/,"")));const v=(y,g,t)=>{const x=r.find(a=>a[0]==y&&a[1]==g&&a[4]==t);return x&&x[5]!==""?+x[5]:null};const us=y=>v(y,"United States","cropland");const falls=[];for(let y=1998;y<=2026;y++)if(us(y)<us(y-1))falls.push(y);const st=(y,t)=>r.filter(a=>a[0]==y&&a[4]==t&&a[2]=="state"&&a[5]!=="").sort((a,b)=>b[5]-a[5]);const c26=st(2026,"cropland");console.log({usCrop2026:us(2026),usCrop2025:us(2025),usCrop2020:us(2020),usCrop2019:us(2019),usCrop1997:us(1997),pct2020to2026:(100*(us(2026)/us(2020)-1)).toFixed(1),times1997:(us(2026)/us(1997)).toFixed(2),yearsUSCroplandFell:falls,usFRE2026:v(2026,"United States","farm_real_estate"),usPasture2026:v(2026,"United States","pasture"),statesWithCropland2026:c26.length,cropTop5_2026:c26.slice(0,5).map(a=>a[1]+" "+a[5]),cropBottom2_2026:c26.slice(-2).map(a=>a[1]+" "+a[5]),iowa2026:v(2026,"Iowa","cropland"),illinois2026:v(2026,"Illinois","cropland"),irrTop2026:st(2026,"cropland_irrigated").slice(0,2).map(a=>a[1]+" "+a[5]),rows:r.length,empty:r.filter(a=>a[5]==="").length})'
```

Output:

```
{
  usCrop2026: 6020,
  usCrop2025: 5830,
  usCrop2020: 4060,
  usCrop2019: 4100,
  usCrop1997: 1270,
  pct2020to2026: '48.3',
  times1997: '4.74',
  yearsUSCroplandFell: [ 2009, 2016, 2017, 2020 ],
  usFRE2026: 4500,
  usPasture2026: 2000,
  statesWithCropland2026: 48,
  cropTop5_2026: [
    'Rhode Island 34300',
    'Massachusetts 26600',
    'Connecticut 23200',
    'California 18430',
    'New Jersey 17100'
  ],
  cropBottom2_2026: [ 'Wyoming 2080', 'Montana 1350' ],
  iowa2026: 10700,
  illinois2026: 10200,
  irrTop2026: [ 'California 21500', 'Florida 13000' ],
  rows: 6302,
  empty: 159
}
```

Things to check:

- The 2026 figures against the 2026 report text (`archive/pages/land0726.txt`, "Agricultural Land Values Highlights" and the cropland table, Rhode Island and Montana lines) and https://esmis.nal.usda.gov/publication/agricultural-land-values.
- 2020 ($4,060) and 2019 ($4,100) come from the August 2024 and August 2023 reports (`report_released`), not from the 2020 report; the vintage rule (latest report per land type and year) is in `scripts/build.mjs`. Earlier reports printed different, pre-revision values for some years.
- The licence: there is no NASS licence page; US-PD rests on 17 U.S.C. 105. www.usda.gov refused the house User-Agent (403), so USDA's policies page was not read (see `archive/PROVENANCE.md`).
