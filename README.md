US cropland was worth about $6,000 an acre on average in 2026, up by nearly half since 2020 and almost five times its 1997 value, before inflation. Average value per acre of farm real estate, cropland and pasture in the 48 contiguous states since 1997, from the US Department of Agriculture; for the six New England states, cropland and pasture have separate figures only for 2025 and 2026.

## Coverage and sources

Annual farmland value estimates for 1997–2026, covering farm real estate (land and buildings), cropland and pasture in the 48 contiguous states, ten USDA farm production regions and the contiguous-US aggregate. Some small Northeast states are grouped for cropland and pasture through 2020. Irrigated and non-irrigated cropland are separate state-only series with narrower coverage. Values are in US dollars of the time (nominal), as published by the USDA National Agricultural Statistics Service (NASS) in its annual Land Values reports. In 2026 US farm real estate averaged $4,500 an acre, cropland $6,020 and pasture $2,000.

This is a frozen snapshot, taken on 2026-11-29, built from the 27 Land Values reports from August 2001 to 31 July 2026. Reports released after this snapshot are not included.

## What stands out

US cropland averaged $6,020 an acre in 2026, up 48% from $4,060 in 2020, the last year it fell (from $4,100 in 2019). In 1997 it was $1,270, so the 2026 figure is 4.7 times as high; these are nominal dollars, not adjusted for inflation. The average fell in only four years of the series: 2009, 2016, 2017 and 2020.

Among the 48 contiguous states, the highest average cropland values per acre in 2026 were Rhode Island ($34,300), Massachusetts ($26,600) and Connecticut ($23,200); Montana had the lowest ($1,350). These small-state per-acre averages do not indicate the total value or extent of cropland. Within the Corn Belt, Iowa ($10,700) and Illinois ($10,200) had the highest averages. California had the highest published irrigated-cropland average ($21,500) among the 20 states with numeric estimates; two other listed states had withheld estimates. All comparisons use nominal US dollars per acre.

## Data

`data/farmland-values.csv`: one row per year, geography and land type (6,302 rows; 159 have no value, see `note`).

- `year`: 1997 to 2026.
- `geography`: a state, a region, `Other Northeast states` or `United States`.
- `geography_type`: `country`, `region`, `state_group` or `state`.
- `state_code`: two-letter postal code for states, else empty.
- `land_type`:
  - `farm_real_estate`: "The value at which all land and buildings used for agricultural production, including dwellings, could be sold under current market conditions, if allowed to remain on the market for a reasonable amount of time."
  - `cropland`: "The value of land used to grow field crops, vegetables, or land harvested for hay." Idle cropland, hay land and cropland in government conservation programmes count as cropland.
  - `cropland_irrigated`: cropland that "normally receives or has the potential to receive water by artificial means to supplement natural rainfall".
  - `cropland_non_irrigated`: cropland that "only receives water by natural rainfall".
  - `pasture`: "land that is normally grazed by livestock" (pasture, grazing and grassland).
  - Definitions are quoted from the 2026 report. Irrigated cropland has rows for 22 states with significant irrigated acreage; non-irrigated cropland has rows for 20, excluding Arizona and Nevada. Some estimates are withheld.
- `usd_per_acre`: NASS's average value estimate per acre in nominal US dollars, reproduced as published without imputation or interpolation.
- `report_released`: release date of the NASS report the value comes from.
- `note`: why a value is missing, and NASS's footnotes on the row.

Regions (as listed in the 2026 report): Northeast (Connecticut, Delaware, Maine, Maryland, Massachusetts, New Hampshire, New Jersey, New York, Pennsylvania, Rhode Island, Vermont), Lake States (Michigan, Minnesota, Wisconsin), Corn Belt (Illinois, Indiana, Iowa, Missouri, Ohio), Northern Plains (Kansas, Nebraska, North Dakota, South Dakota), Appalachian (Kentucky, North Carolina, Tennessee, Virginia, West Virginia), Southeast (Alabama, Florida, Georgia, South Carolina), Delta States (Arkansas, Louisiana, Mississippi), Southern Plains (Oklahoma, Texas), Mountain (Arizona, Colorado, Idaho, Montana, Nevada, New Mexico, Utah, Wyoming), Pacific (California, Oregon, Washington).

### How each year is chosen

Each report publishes five years, and later reports revise earlier ones: NASS may revise the preceding year's estimates annually and non-census-year estimates after each Census of Agriculture (the June 2014 report, for example, revised 2009-2013). For each land type and year, this dataset takes every row from the most recent report that publishes that year, so 2022-2026 come from the July 2026 report, 2021 from the August 2025 report, 2009 from the June 2014 revision, and 1997 from the August 2001 report. `report_released` records which. `scripts/build.mjs` also checks that the "all cropland" lines in the irrigated tables match the cropland table in every report (no mismatches).

## Caveats

- **Nominal dollars.** Values are not adjusted for inflation; the rise since 1997 is partly general price inflation.
- **"United States" is the 48 contiguous states**: the national estimates in these archived Land Values tables exclude Alaska and Hawaii, and this dataset contains neither state.
- **Missing values**: 159 values were withheld by NASS "to avoid disclosing data for individual operations" (marked (D) in the reports), most often for Nevada (41), Oklahoma (18, irrigated cropland), South Dakota (17, irrigated cropland) and Arizona (16). They are left empty.
- **Small Northeast states**: until 2020, NASS published cropland and pasture for some small Northeast states only as one group (`Other Northeast states`); the `note` lists the states the report says it includes, which changed over time (for example Delaware and Maryland moved in and out). From 2021 onwards (the 2025 and 2026 reports) every state is published separately, some withheld.
- **Reservation land**: values for Arizona, Nevada, New Mexico and Utah exclude American Indian reservation land (NASS footnote, in `note`).
- **Irrigated below non-irrigated**: comparing nominal US dollars per acre, Louisiana's irrigated-cropland average is below its non-irrigated average in every year from 1997 through 2024; this also occurs in some years for Georgia and Mississippi. These differences reproduce the NASS estimates.
- **Reference date**: reports up to 2010 label values "January 1" of the year; later reports give no date, and the 2026 report says the estimates "reflect an average of land values for the year", from a survey run April to June. Values for 1997-2006 in this dataset come from reports with the January 1 label.
- **Estimates, not sale prices**: these are NASS estimates rather than observed transaction prices. The 2026 report describes an April–June Agricultural Land Values Survey of approximately 30,000 operations, reviewed alongside other information by NASS. It states that regional and US estimates are weighted by each state's cropland and pasture acreage from the most recent Census of Agriculture.

## Source and licence

USDA National Agricultural Statistics Service (NASS), Agricultural Statistics Board: Land Values annual summaries (earlier titled "Agricultural Land Values" and "Land Values and Cash Rents"), released August 2001 to 31 July 2026, plus the revision report of 19 June 2014. Retrieved 2026-11-29 from the ESMIS repository of the National Agricultural Library: https://esmis.nal.usda.gov/publication/agricultural-land-values. The CSV tables inside each report's ZIP file are the input; `archive/PROVENANCE.md` lists every file with its URL and checksum.

Licence: public domain (US-PD). The reports are works of the US federal government, and under 17 U.S.C. 105 "Copyright protection under this title is not available for any work of the United States Government" (https://www.govinfo.gov/link/uscode/17/105?type=usc&year=mostrecent&link-type=html). NASS sets no further terms on its reports; please cite "USDA National Agricultural Statistics Service, Land Values" as the source.

`scripts/fetch.mjs` downloads the reports into `archive/` and `scripts/build.mjs` rebuilds the CSV from them.
