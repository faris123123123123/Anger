# ANGER — Balance

Values below are defined in `src/config/balance.ts`. Times are milliseconds, range/speed are logical pixels, and damage/costs are game points.

## Player

| Property | Value |
| --- | ---: |
| Health | 100 |
| Stamina | 100 |
| Move speed | 110 |
| Stamina regeneration | 28 / second |
| Regeneration delay | 500 |
| Post-hit invulnerability | 420 |

| Attack | Startup | Active | Recovery | Damage | Range | Stamina |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Light | 110 | 90 | 190 | 9 | 48 | 8 |
| Heavy | 270 | 130 | 390 | 22 | 58 | 24 |

## Dodge and guard

| Property | Value |
| --- | ---: |
| Dodge duration / invulnerability | 300 / 220 |
| Dodge speed / stamina | 260 / 22 |
| Dodge recovery | 140 |
| Shield durability | 4 hits |
| Correct block stamina | 12 |
| Failed block stamina penalty | 14 |
| Perfect guard window | 110 |
| Shield break recovery | 1800 |
| Counter window / bonus | 700 ms / 1.5× |

## GRUSS attacks

| Attack | Defense | Startup | Active | Recovery | Damage | Range |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Overhead | HIGH | 780 | 140 | 830 | 27 | 78 |
| Sweep | LOW | 620 | 170 | 710 | 19 | 108 |
| Rising strike | Dodge | 850 | 130 | 960 | 25 | 74 |

## Phases

| Phase | Boss HP | Move speed | Recovery multiplier | Combo length | Rest |
| --- | ---: | ---: | ---: | ---: | ---: |
| I — Normal | above 65% | 1.00× | 1.00× | 1 | 760 |
| II — Aggressive | 65% or lower | 1.18× | 0.78× | 2 | 470 |
| III — Enraged | 30% or lower | 1.36× | 0.62× | 3 | 260 |

GRUSS stops retargeting when a telegraph begins (`trackPlayerDuringTelegraph: false`) and keeps the attack facing locked through the active and recovery windows.
