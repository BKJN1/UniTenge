# SPEC — one page. Locked at 10:15. Changes need all teammates' OK.

## One sentence
For <who> who <pain>, <product> does <one thing> so that <outcome>.

## The wow moment (what judges see in 3 min)
1.
2.
3.

## Demo path (exact clicks / inputs, with the data we will use)
1.

## Must-have (P0, demo breaks without it)
-

## Nice (P1, only if P0 is deployed and verified)
-

## Fake on purpose (hardcode/mock/pre-seed — say so in the Q&A if asked)
-

## Out of scope (do NOT build)
-

## Data & integrations (verified real, not assumed)
| Thing | Verified how | Fallback if it fails live |
|---|---|---|

## Risks → fallback
| Risk | Fallback |
|---|---|
| Live AI/API call fails or is slow | cached/recorded response toggle `DEMO_MODE=1` |
| Wi-Fi dies | pre-recorded video + local run |
