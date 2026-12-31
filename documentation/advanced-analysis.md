# Evidence lab | analytical extension

Source: private CRM Excel workbook, revision 12, 8,469 unique tickets. All public lab values are computed from source records, not mock values. The lab exposes aggregate counts and statistics only; no customer names, ticket IDs, contact details, free text or source workbook.

| Question | Visual method | All-channel result | Decision / limit |
|---|---|---|---|
| What hides behind the mean? | 2-hour histogram, empirical cumulative frequency (integer-hour thresholds), channel box plots | n = 1,404 valid nonnegative pairs; mean 7.58 h; median 6.34 h; Q1 3.00 h; Q3 11.35 h; 838 / 1,404 (59.69%) at or below 8 h | Inspect spread and long eligible intervals. Not AHT, first-response latency or SLA compliance. |
| Does faster mean better? | 5-rating × 12-duration-band bubble density; median and quartiles by rating; descriptive Pearson correlation | r = −0.00354 over 1,404 valid rated duration pairs | Little observed linear association; ordinal ratings, selective eligibility and missing confounders preclude causation. No inference about unrated records. |
| Is workload concentrated? | Cumulative ranked product share and proportional-area treemap | 42 products; top five 1,135 / 8,469 (13.40%); top nine (rounded-up 20%) 2,000 / 8,469 (23.62%); 33 products required for at least 80% | Workload is distributed. Validate issue patterns and installed-base denominators before making a product-quality claim. |
| Can we trust the clock? | Three-point recorded first-response event-date line and data eligibility cascade | 175 on May 31, 5,437 on June 1, 38 on June 2 (2023); 96.23% of 5,650 recorded events occur June 1 | Audit event capture; creation timestamps are absent. Do not confuse event concentration with ticket arrival patterns, staffing forecasts or SLA outcomes. |

## Definitions and traceability

- Duration = (resolution time − first response time) in hours. Exclude missing pairs and negative durations; do not swap dates. All 8,469 records reconcile: 2,819 missing first response + 2,881 recorded response without paired resolution + 1,365 reversed pairs + 1,404 eligible = 8,469.
- Histogram bins are left-closed/right-open, two hours wide, starting at zero. All observed durations are under 24 hours. The ogive uses exact inclusive thresholds on the underlying duration values, not approximate interpolation within histogram bins.
- Quartiles use linear interpolation (inclusive percentiles, equivalent to Excel QUARTILE.INC). Tukey whiskers are the most extreme observations within Q1−1.5×IQR and Q3+1.5×IQR. Outlier counts are provided; plots mark extreme outlier endpoints, not every individual record.
- Rating density bubble areas encode cohort-normalised aggregate frequency. Pearson r is descriptive, treating numeric rating codes as numeric for this one diagnostic; not an ordinal causal model. Rating-specific quartiles are descriptive, not confidence intervals.
- Product ranking uses total ticket count descending, alphabetical tie-break. Treemap area reflects counts approximately after spacing; exact values and denominators are visible on selection.
- Channel cohorts are independent of the existing command centre filters. Product analysis always uses the full snapshot, clearly labelled. Each decision prompt supplies feedback; progress reflects reviewed decisions, not a score or performance judgment.

## Reproduce and validate

With authorised access to the private source workbook:

```sh
python -m pip install openpyxl
python scripts/build_advanced.py /path/to/private/CRM_Analytics_Phase2_Working_Workbook.xlsx
python tests/test_advanced.py
```

The build reconciles record count, all eligible duration pairs and reversed pairs, per-channel aggregates, product totals, rating-density totals and cumulative counts. The test suite independently checks the released aggregate against expected source reconciliation anchors and consistency across all cohort partitions. The original O1–O10 audit and Excel executive dashboard remain unchanged.
