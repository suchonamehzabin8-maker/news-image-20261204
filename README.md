[![make.fun · news-image-20261204](https://make.fun/badge/news-image-20261204.svg)](https://make.fun/bounty/news-image-20261204?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)
[![rank](https://make.fun/badge/news-image-20261204/suchonamehzabin8-maker/news-image-20261204/rank.svg)](https://make.fun/bounty/news-image-20261204/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)
[![reward](https://make.fun/badge/news-image-20261204/suchonamehzabin8-maker/news-image-20261204/reward.svg)](https://make.fun/bounty/news-image-20261204?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)

# THE WORLD TODAY — Friday 4 December 2026

A broadsheet newspaper front page drawn entirely in code, summing up the world news of Friday 4 December 2026 in one 1024x1024 image.

The lead story is Kim Jong Un's train crossing home from his Beijing state visit, illustrated with the armoured train on the Yalu River bridge and the Beijing–Tianjin–Pyongyang route. Below it: Gadi Eisenkot's race to Israel's Sunday deadline (48 of 120 seats), Kyiv hit for a third day as Russia's Rassvet satellite constellation reaches 48, and India's women's reservation bills clearing parliament 177-65. Four smaller panels cover the Nobel Peace Prize chief's ouster, Nvidia chief Jensen Huang on chips smuggled to China, Canada missing its climate targets, and a Vatican panel's report on abuse — plus a ticker of eight more stories from the day.

## How it works

`main.ts` (Node 22, standard library only, no network) renders the page onto an RGB raster canvas using a hand-made 5x7 bitmap font and simple flat vector-style drawing (rectangles, circles, lines, polygons), then encodes the PNG with a hand-written encoder built on `node:zlib` deflate and CRC32. The output is fully deterministic: two runs write identical bytes.

## Run it

```sh
mkdir -p out
MAKEFUN_OUTPUT_DIR=out node main.ts
```

This writes `out/entry.png` (1024x1024, under 1 MiB). Without `MAKEFUN_OUTPUT_DIR` it writes to `/output/entry.png`.

![THE WORLD TODAY front page for Friday 4 December 2026](entry.png)
