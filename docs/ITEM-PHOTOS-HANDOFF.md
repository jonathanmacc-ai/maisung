# 買餸 app: item photos handoff (for Codex)

Make one photo for each of the 117 built-in items, to replace the emoji. The items appear on two pages: 材料庫 (50 ingredients, 39 seasonings) and the bottom of 購買清單 (13 household items, 15 drinks and snacks). The list matches `v27/js/seed.js`.

You generate 13 grid images of 9 items each, then cut every grid into 9 files. This uses far less of the owner's plan than 117 separate generations.

## 1. Hard rules

1. **Image files only.** Do not change app code, `docs/`, `netlify.toml`, `wrangler.toml` or any `v*/` folder. Claude adds the photos to the app later.
2. Work on a new branch, `codex/item-photos`. Do not push to `main` and do not merge.
3. Put everything in `item-photos/` at the repo root.
4. **Stop after grid 1** (section 3) and wait for the owner's yes before you make grids 2 to 13.
5. **No extra cost.** Use only the built-in image generation that comes with the owner's ChatGPT plan. Never use an API key, buy credits or install a paid service. If built-in generation is not available or asks for an API key, stop and tell the owner.
6. If you reach a usage limit, commit what is finished, list what is left, and stop. The owner uses the same allowance for other work.
7. Never overwrite an accepted image. If you remake one, keep the old file in `item-photos/old/`.
8. No real brands, logos or text in any image.

## 2. Style

The owner's reference is a sheet of 16 still life photos: https://pin.it/3bGajFqbl. They may attach it to the chat. Follow only its lighting, colour, saturation and contrast. Do not copy its photos, and do not commit the reference image: it belongs to its photographer.

In words:

- One hard light from the left, with a crisp, deep shadow falling to the right.
- High contrast and rich blacks, like an old oil painting.
- Warm analogue film colour: muted plain paper backdrops (deep burgundy, dark teal green, warm beige, mid brown, cool grey) and a richly coloured subject.
- One subject per photo, with visible real texture and no decoration.

The photos are shown very small, from 28 to 96 px wide. A person must recognise the item at first glance, so the subject has to be large and its shape clear.

## 3. Steps

1. Generate grid 1 with the prompt in section 5 and the tile lines in section 6. Attach the reference image if you have it.
2. Look at the result. Check that there are 9 equal square tiles in the right order, each item is the right thing, nothing is cut off and there is no text.
3. Save the uncut grid as `item-photos/grids/grid-01.png`.
4. Cut it into 9 equal squares. Find the real tile edges first, because they may be a few pixels off. Trim 2 to 4 px inside each edge so that no neighbouring tile shows.
5. Save each tile with the file name from section 4 (see "Output format").
6. Make `item-photos/check/check-01.png`: every tile at 96, 32 and 28 px, with its Chinese name beside it.
7. If one or two tiles are wrong, remake only those as single square images with the same style and that tile's line. If more are wrong, remake the grid once. Then stop and report.
8. Commit, push the branch, and show the owner `grid-01.png` and `check-01.png`. **Wait for their answer.**
9. After a yes, do grids 2 to 13 the same way, one at a time. Commit after each one so that nothing is lost.

### Output format

- One square JPEG per item: `item-photos/<id>.jpg`, for example `item-photos/b-enoki.jpg`. The id is the item's fixed id in the app code, so the name must match exactly.
- sRGB, quality about 88, no transparency.
- Keep the tile's own size and never enlarge it. It should be at least 300 × 300 px.

## 4. Name list

"Tile" counts left to right, then top to bottom, from 1 to 9.

### 材料庫: 材料 (50)

| Name | File | Grid | Tile |
| --- | --- | --- | --- |
| 米 | `b-rice.jpg` | 10 | 1 |
| 蔥 | `b-springonion.jpg` | 6 | 1 |
| 薑 | `b-ginger.jpg` | 6 | 4 |
| 蒜頭 | `b-garlic.jpg` | 6 | 5 |
| 乾蔥 | `b-shallot.jpg` | 6 | 6 |
| 洋蔥 | `b-onion.jpg` | 6 | 7 |
| 芫荽 | `b-coriander.jpg` | 6 | 2 |
| 辣椒 | `b-chili.jpg` | 6 | 8 |
| 番茄 | `b-tomato.jpg` | 7 | 1 |
| 薯仔 | `b-potato.jpg` | 7 | 2 |
| 紅蘿蔔 | `b-carrot.jpg` | 7 | 3 |
| 雞蛋 | `b-egg.jpg` | 9 | 7 |
| 豆腐 | `b-tofu.jpg` | 9 | 8 |
| 菜心 | `b-choysum.jpg` | 1 | 7 |
| 白菜 | `b-bokchoy.jpg` | 1 | 8 |
| 生菜 | `b-lettuce.jpg` | 1 | 9 |
| 西蘭花 | `b-broccoli.jpg` | 7 | 4 |
| 菠菜 | `b-spinach.jpg` | 6 | 3 |
| 粟米 | `b-corn.jpg` | 7 | 5 |
| 青椒 | `b-greenpepper.jpg` | 7 | 6 |
| 青瓜 | `b-cucumber.jpg` | 7 | 7 |
| 茄子 | `b-eggplant.jpg` | 7 | 8 |
| 南瓜 | `b-pumpkin.jpg` | 7 | 9 |
| 冬菇 | `b-mushroom.jpg` | 1 | 2 |
| 金菇 | `b-enoki.jpg` | 1 | 1 |
| 雲耳 | `b-woodear.jpg` | 1 | 3 |
| 檸檬 | `b-lemon.jpg` | 6 | 9 |
| 雞翼 | `b-chickenwing.jpg` | 8 | 1 |
| 雞髀 | `b-chickenleg.jpg` | 8 | 2 |
| 雞胸 | `b-chickenbreast.jpg` | 8 | 3 |
| 豬肉 | `b-pork.jpg` | 8 | 4 |
| 免治豬肉 | `b-mincedpork.jpg` | 8 | 5 |
| 排骨 | `b-spareribs.jpg` | 8 | 6 |
| 牛肉 | `b-beef.jpg` | 8 | 7 |
| 牛腩 | `b-brisket.jpg` | 8 | 8 |
| 魚 | `b-fish.jpg` | 9 | 1 |
| 三文魚 | `b-salmon.jpg` | 9 | 2 |
| 蝦 | `b-shrimp.jpg` | 9 | 3 |
| 魷魚 | `b-squid.jpg` | 9 | 4 |
| 蜆 | `b-clam.jpg` | 9 | 5 |
| 腸仔 | `b-sausage.jpg` | 9 | 6 |
| 午餐肉 | `b-spam.jpg` | 8 | 9 |
| 麵 | `b-noodles.jpg` | 10 | 2 |
| 意粉 | `b-spaghetti.jpg` | 10 | 3 |
| 烏冬 | `b-udon.jpg` | 10 | 4 |
| 粉絲 | `b-vermicelli.jpg` | 10 | 5 |
| 腐竹 | `b-beancurdskin.jpg` | 9 | 9 |
| 麵包 | `b-bread.jpg` | 10 | 7 |
| 牛奶 | `b-milk.jpg` | 10 | 8 |
| 芝士 | `b-cheese.jpg` | 10 | 9 |

### 材料庫: 調味料 (39)

| Name | File | Grid | Tile |
| --- | --- | --- | --- |
| 鹽 | `b-salt.jpg` | 4 | 1 |
| 糖 | `b-sugar.jpg` | 4 | 2 |
| 冰糖 | `b-rocksugar.jpg` | 4 | 3 |
| 油 | `b-oil.jpg` | 3 | 1 |
| 花生油 | `b-peanutoil.jpg` | 3 | 2 |
| 橄欖油 | `b-oliveoil.jpg` | 3 | 3 |
| 麻油 | `b-sesameoil.jpg` | 2 | 8 |
| 生抽 | `b-lightsoy.jpg` | 1 | 4 |
| 老抽 | `b-darksoy.jpg` | 1 | 5 |
| 蠔油 | `b-oyster.jpg` | 2 | 1 |
| 醋 | `b-vinegar.jpg` | 2 | 2 |
| 浙醋 | `b-redvinegar.jpg` | 2 | 3 |
| 紹興酒 | `b-shaoxing.jpg` | 2 | 4 |
| 茶葉 | `b-tea.jpg` | 5 | 4 |
| 胡椒粉 | `b-whitepepper.jpg` | 4 | 6 |
| 黑椒 | `b-blackpepper.jpg` | 4 | 8 |
| 粟粉 | `b-cornstarch.jpg` | 4 | 4 |
| 雞粉 | `b-chickenpowder.jpg` | 4 | 5 |
| 五香粉 | `b-fivespice.jpg` | 4 | 7 |
| 八角 | `b-staranise.jpg` | 5 | 1 |
| 桂皮 | `b-cinnamon.jpg` | 5 | 2 |
| 香葉 | `b-bayleaf.jpg` | 5 | 3 |
| 豆瓣醬 | `b-doubanjiang.jpg` | 3 | 7 |
| 辣椒油 | `b-chilioil.jpg` | 3 | 8 |
| 豆豉 | `b-blackbean.jpg` | 3 | 9 |
| 海鮮醬 | `b-hoisin.jpg` | 3 | 4 |
| 柱侯醬 | `b-chuhou.jpg` | 3 | 5 |
| 沙茶醬 | `b-satay.jpg` | 3 | 6 |
| 腐乳 | `b-fermtofu.jpg` | 1 | 6 |
| 茄汁 | `b-ketchup.jpg` | 2 | 9 |
| 咖喱 | `b-curry.jpg` | 5 | 5 |
| 魚露 | `b-fishsauce.jpg` | 2 | 7 |
| 蜜糖 | `b-honey.jpg` | 5 | 7 |
| 味醂 | `b-mirin.jpg` | 2 | 5 |
| 日本醬油 | `b-jpsoy.jpg` | 2 | 6 |
| 味噌 | `b-miso.jpg` | 5 | 6 |
| 芝麻 | `b-sesame.jpg` | 4 | 9 |
| 沙律醬 | `b-mayo.jpg` | 5 | 8 |
| 牛油 | `b-butter.jpg` | 5 | 9 |

### 購買清單: 生活用品 (13)

| Name | File | Grid | Tile |
| --- | --- | --- | --- |
| 洗手液 | `h-handsoap.jpg` | 11 | 1 |
| 沖涼液 | `h-bodywash.jpg` | 11 | 2 |
| 洗頭水 | `h-shampoo.jpg` | 11 | 3 |
| 護髮素 | `h-conditioner.jpg` | 11 | 4 |
| 廚房紙 | `h-papertowel.jpg` | 12 | 1 |
| 廁紙 | `h-toiletpaper.jpg` | 12 | 2 |
| 紙巾 | `h-tissue.jpg` | 12 | 3 |
| 洗潔精 | `h-dishsoap.jpg` | 11 | 5 |
| 洗衣液 | `h-laundry.jpg` | 11 | 6 |
| 牙膏 | `h-toothpaste.jpg` | 11 | 7 |
| 垃圾袋 | `h-garbagebag.jpg` | 12 | 4 |
| 保鮮紙 | `h-clingwrap.jpg` | 11 | 9 |
| 番梘 | `h-soap.jpg` | 11 | 8 |

### 購買清單: 飲品同零食 (15)

| Name | File | Grid | Tile |
| --- | --- | --- | --- |
| 蒸餾水 | `s-water.jpg` | 12 | 5 |
| 汽水 | `s-soda.jpg` | 12 | 6 |
| 果汁 | `s-juice.jpg` | 12 | 7 |
| 檸檬茶 | `s-lemontea.jpg` | 12 | 8 |
| 豆奶 | `s-soymilk.jpg` | 12 | 9 |
| 咖啡 | `s-coffee.jpg` | 13 | 1 |
| 茶包 | `s-teabag.jpg` | 13 | 2 |
| 啤酒 | `s-beer.jpg` | 13 | 3 |
| 薯片 | `s-chips.jpg` | 13 | 4 |
| 朱古力 | `s-choc.jpg` | 13 | 5 |
| 餅乾 | `s-biscuit.jpg` | 13 | 6 |
| 杯麵 | `s-cupnoodle.jpg` | 10 | 6 |
| 雪糕 | `s-icecream.jpg` | 13 | 7 |
| 果仁 | `s-nuts.jpg` | 13 | 8 |
| 糖果 | `s-candy.jpg` | 13 | 9 |

## 5. Prompt for every grid

```
Create one square image (1:1) at the highest resolution available. It is a contact sheet of 9 separate food and product photographs in a 3 × 3 grid.

GRID
- 3 equal columns and 3 equal rows. All 9 tiles are perfect squares of exactly the same size.
- Tiles touch each other with straight, sharp edges. No gaps, borders, frames, rounded corners or outer margin.
- Each tile is its own photo with its own flat backdrop. Nothing crosses from one tile into another, including shadows.

SUBJECT
- One subject per tile, centred, large and simple. It fills about 85% of the tile and is completely inside it, not cut off.
- Each tile will be shown as a very small app icon, so the shape and colour must be recognisable at a glance.
- Where a tile lists a bottle and a dish, keep them close together so that both are large.

REFERENCE
- If a reference image is attached, follow only its lighting, colour, saturation and contrast. Do not copy its photos, objects or arrangements. The subjects come only from the TILES list below.
- If no image is attached, use the STYLE section alone.

STYLE (the same in all 9 tiles)
- Realistic fine-art still life photograph with the weight and drama of an old oil painting.
- One hard light from the left side, like low sun through a window. Crisp, deep, dark shadow falling to the right.
- High contrast with rich blacks. Highlights are bright but keep their detail.
- Warm analogue film colour: muted backdrops, with a richly coloured subject standing out from them.
- Plain matte paper backdrop. Visible real texture: skin, fibres, grain, gloss on glass and liquid.

TILES
[paste the 9 lines of this grid from section 6]

RULES
- No text, letters, numbers, logos or brand names anywhere. All labels and packages are completely blank.
- No extra props, hands or people. Keep the exact tile order above.
```

## 6. Tile lines for each grid

Items that are easy to confuse share a grid on purpose, so that they come out clearly different.

### Grid 1: 菇、豉油、中式菜

Files, in tile order: 金菇 `b-enoki`, 冬菇 `b-mushroom`, 雲耳 `b-woodear`, 生抽 `b-lightsoy`, 老抽 `b-darksoy`, 腐乳 `b-fermtofu`, 菜心 `b-choysum`, 白菜 `b-bokchoy`, 生菜 `b-lettuce`

```
1. Row 1 left: one dense bunch of raw enoki mushrooms: many long thin ivory stems, tiny round caps, joined at a trimmed base. Backdrop: deep burgundy.
2. Row 1 centre: three dried Chinese shiitake: thick domed brown caps with pale cracks, one turned over to show the gills. Backdrop: dark teal green.
3. Row 1 right: a heap of dried black cloud ear fungus: crinkled, curled, thin grey-black pieces, not mushroom-shaped. Backdrop: warm beige.
4. Row 2 left: light soy sauce: a tall slim clear bottle with a red cap, reddish-brown see-through liquid, and a large white dish of thin translucent amber-red sauce in front. Backdrop: warm beige.
5. Row 2 centre: dark soy sauce: a short, wide-shouldered bottle with a black cap, opaque black liquid, and a large white dish of thick glossy near-black sauce clinging to its side. Backdrop: cool grey.
6. Row 2 right: white fermented bean curd: a stack of soft pale-yellow cubes in a small dish, with a short open glass jar of the same cubes in brine. Backdrop: deep burgundy.
7. Row 3 left: one bunch of raw choy sum: thick long green stems, green leaves, small closed flower buds with only one or two tiny yellow flowers. Backdrop: mid brown.
8. Row 3 centre: one whole raw bok choy: broad snow-white stalks and dark green leaves. Backdrop: deep burgundy.
9. Row 3 right: one whole Chinese leaf lettuce: loose, light-green, ruffled leaves, open head, not a round ball. Backdrop: dark teal green.
```

### Grid 2: 樽裝調味料

Files, in tile order: 蠔油 `b-oyster`, 醋 `b-vinegar`, 浙醋 `b-redvinegar`, 紹興酒 `b-shaoxing`, 味醂 `b-mirin`, 日本醬油 `b-jpsoy`, 魚露 `b-fishsauce`, 麻油 `b-sesameoil`, 茄汁 `b-ketchup`

```
1. Row 1 left: oyster sauce: a tall dark glass bottle and a spoon with thick, shiny dark-brown sauce flowing slowly off it. Backdrop: warm beige.
2. Row 1 centre: white rice vinegar: a clear bottle of almost colourless liquid and a glass dish of clear vinegar. Backdrop: dark teal green.
3. Row 1 right: Chinese red vinegar: a clear bottle of bright see-through red liquid and a white dish of the same red vinegar. Backdrop: warm beige.
4. Row 2 left: Shaoxing wine: a clear flask-shaped bottle of deep reddish-amber wine and a small filled porcelain wine cup. Backdrop: dark teal green.
5. Row 2 centre: mirin: a slim clear bottle of pale golden, slightly syrupy liquid and a small glass bowl of it. Backdrop: mid brown.
6. Row 2 right: Japanese soy sauce: a small teardrop-shaped glass table dispenser with a red two-spout cap, filled with dark soy sauce. Backdrop: cool grey.
7. Row 3 left: fish sauce: a tall narrow-necked clear bottle of clear amber liquid, with one small dried anchovy beside it. Backdrop: deep burgundy.
8. Row 3 centre: sesame oil: a small slim bottle of dark amber oil, with a little pile of toasted sesame seeds beside it. Backdrop: warm beige.
9. Row 3 right: tomato ketchup: a red squeeze bottle and a thick bright-red swirl of ketchup in front. Backdrop: dark teal green.
```

### Grid 3: 油同醬

Files, in tile order: 油 `b-oil`, 花生油 `b-peanutoil`, 橄欖油 `b-oliveoil`, 海鮮醬 `b-hoisin`, 柱侯醬 `b-chuhou`, 沙茶醬 `b-satay`, 豆瓣醬 `b-doubanjiang`, 辣椒油 `b-chilioil`, 豆豉 `b-blackbean`

```
1. Row 1 left: cooking oil: a large clear plastic bottle of very pale yellow oil. Backdrop: dark teal green.
2. Row 1 centre: peanut oil: a big plastic jug with a handle, deep golden oil, with three peanuts in the shell in front. Backdrop: deep burgundy.
3. Row 1 right: olive oil: a dark green square glass bottle, a dish of yellow-green oil and two green olives. Backdrop: warm beige.
4. Row 2 left: hoisin sauce: a short open glass jar and a spoon of smooth, glossy reddish-brown thick sauce. Backdrop: warm beige.
5. Row 2 centre: chu hou paste: a short open glass jar and a spoon of rough, very dark brown bean paste with visible sesame seeds. Backdrop: cool grey.
6. Row 2 right: shacha sauce: a short open glass jar and a spoon of grainy, oily golden-brown paste. Backdrop: dark teal green.
7. Row 3 left: doubanjiang: a white dish of chunky bright red-brown chilli bean paste with whole broad bean pieces and red oil. Backdrop: cool grey.
8. Row 3 centre: chilli oil: a white bowl of clear bright-red oil with chilli flakes settled in it. Backdrop: dark teal green.
9. Row 3 right: fermented black beans: a white dish of small, wrinkled, slightly shiny whole black beans. Backdrop: deep burgundy.
```

### Grid 4: 粉同粒

Files, in tile order: 鹽 `b-salt`, 糖 `b-sugar`, 冰糖 `b-rocksugar`, 粟粉 `b-cornstarch`, 雞粉 `b-chickenpowder`, 胡椒粉 `b-whitepepper`, 五香粉 `b-fivespice`, 黑椒 `b-blackpepper`, 芝麻 `b-sesame`

```
1. Row 1 left: table salt: a small dark bowl heaped with fine white salt, with a wooden salt spoon. Backdrop: dark teal green.
2. Row 1 centre: white sugar: a metal spoon overflowing with sparkling white sugar crystals, with two sugar cubes. Backdrop: deep burgundy.
3. Row 1 right: rock sugar: a few large, irregular, half-transparent white and pale-yellow crystal lumps. Backdrop: mid brown.
4. Row 2 left: cornstarch: an open plain yellow box with very fine snow-white powder spilling out. Backdrop: deep burgundy.
5. Row 2 centre: chicken bouillon powder: a plain yellow round tin and a spoon of pale-yellow coarse granules. Backdrop: cool grey.
6. Row 2 right: ground white pepper: a small glass shaker of beige-grey fine powder, with a few white peppercorns. Backdrop: deep burgundy.
7. Row 3 left: five-spice powder: a dish of fine reddish-brown powder with one star anise and a small cinnamon piece on top. Backdrop: dark teal green.
8. Row 3 centre: black peppercorns: a heap of round, wrinkled black peppercorns, a few of them cracked. Backdrop: warm beige.
9. Row 3 right: white sesame seeds: a wooden spoon heaped with tiny cream-coloured teardrop seeds. Backdrop: dark teal green.
```

### Grid 5: 香料、茶同其他調味

Files, in tile order: 八角 `b-staranise`, 桂皮 `b-cinnamon`, 香葉 `b-bayleaf`, 茶葉 `b-tea`, 咖喱 `b-curry`, 味噌 `b-miso`, 蜜糖 `b-honey`, 沙律醬 `b-mayo`, 牛油 `b-butter`

```
1. Row 1 left: one very large star anise with eight points and shiny brown seeds, seen from above. Backdrop: warm beige.
2. Row 1 centre: cassia bark: several thick, rough, curled reddish-brown pieces of bark. Backdrop: dark teal green.
3. Row 1 right: dried bay leaves: five flat, oval, grey-green dry leaves fanned out. Backdrop: deep burgundy.
4. Row 2 left: loose dried Chinese tea leaves: a heap of dark, twisted dry leaves on a small wooden scoop. Backdrop: cool grey.
5. Row 2 centre: Japanese curry roux: a brown block divided into squares with one piece broken off, and a little yellow curry powder. Backdrop: deep burgundy.
6. Row 2 right: miso: a wooden spoon with a thick mound of light-brown soybean paste. Backdrop: dark teal green.
7. Row 3 left: honey: a glass jar of golden honey with a wooden dipper dripping honey. Backdrop: deep burgundy.
8. Row 3 centre: mayonnaise: an open glass jar with a spoon lifting a thick, creamy off-white peak. Backdrop: dark teal green.
9. Row 3 right: a rectangular block of pale-yellow butter with two slices cut off. Backdrop: mid brown.
```

### Grid 6: 香草同蔥薑蒜

Files, in tile order: 蔥 `b-springonion`, 芫荽 `b-coriander`, 菠菜 `b-spinach`, 薑 `b-ginger`, 蒜頭 `b-garlic`, 乾蔥 `b-shallot`, 洋蔥 `b-onion`, 辣椒 `b-chili`, 檸檬 `b-lemon`

```
1. Row 1 left: one bunch of spring onions: long green tubes, white ends and roots. Backdrop: deep burgundy.
2. Row 1 centre: one bunch of fresh coriander: thin stems and flat, jagged fan-shaped leaves. Backdrop: warm beige.
3. Row 1 right: one bunch of spinach: smooth dark-green spade-shaped leaves with pinkish-red root ends. Backdrop: cool grey.
4. Row 2 left: one large knobbly branched ginger root with one end sliced to show yellow flesh. Backdrop: dark teal green.
5. Row 2 centre: one whole white garlic bulb with two loose cloves. Backdrop: deep burgundy.
6. Row 2 right: three small teardrop-shaped shallots with purple-red papery skin, one cut in half to show purple rings. Backdrop: warm beige.
7. Row 3 left: one large round onion with golden-brown skin and one half showing white rings. Backdrop: cool grey.
8. Row 3 centre: three long, thin, shiny fresh red chillies with green stems. Backdrop: warm beige.
9. Row 3 right: one whole bright yellow lemon and one cut half. Backdrop: cool grey.
```

### Grid 7: 瓜菜

Files, in tile order: 番茄 `b-tomato`, 薯仔 `b-potato`, 紅蘿蔔 `b-carrot`, 西蘭花 `b-broccoli`, 粟米 `b-corn`, 青椒 `b-greenpepper`, 青瓜 `b-cucumber`, 茄子 `b-eggplant`, 南瓜 `b-pumpkin`

```
1. Row 1 left: one ripe red tomato with its green star-shaped stem. Backdrop: warm beige.
2. Row 1 centre: two whole yellow-brown potatoes with earthy skin. Backdrop: dark teal green.
3. Row 1 right: one large whole orange carrot with a short green top. Backdrop: cool grey.
4. Row 2 left: one whole dark-green broccoli head with thick stalk. Backdrop: deep burgundy.
5. Row 2 centre: one yellow corn cob with the green husk partly peeled back. Backdrop: mid brown.
6. Row 2 right: one whole shiny green bell pepper. Backdrop: warm beige.
7. Row 3 left: one long dark-green cucumber with bumpy skin and three slices. Backdrop: warm beige.
8. Row 3 centre: two long, slender, bright-purple Chinese eggplants. Backdrop: cool grey.
9. Row 3 right: one ribbed orange pumpkin with a wedge cut out to show orange flesh and seeds, no carving. Backdrop: dark teal green.
```

### Grid 8: 肉類（生）

Files, in tile order: 雞翼 `b-chickenwing`, 雞髀 `b-chickenleg`, 雞胸 `b-chickenbreast`, 豬肉 `b-pork`, 免治豬肉 `b-mincedpork`, 排骨 `b-spareribs`, 牛肉 `b-beef`, 牛腩 `b-brisket`, 午餐肉 `b-spam`

```
1. Row 1 left: three raw mid-joint chicken wings with pale skin. Backdrop: dark teal green.
2. Row 1 centre: one whole raw chicken leg, thigh and drumstick joined, with pale skin. Backdrop: deep burgundy.
3. Row 1 right: one raw skinless chicken breast fillet, pale pink and smooth. Backdrop: cool grey.
4. Row 2 left: one thick piece of raw pork shoulder: light pink meat with white fat marbling. Backdrop: cool grey.
5. Row 2 centre: a mound of raw minced pork: pink and white strands. Backdrop: mid brown.
6. Row 2 right: four raw chopped pork spare rib pieces with the cut bone clearly visible. Backdrop: dark teal green.
7. Row 3 left: one piece of lean, deep-red raw beef with three thin slices cut from it. Backdrop: warm beige.
8. Row 3 centre: three thick cubes of raw beef brisket with clear layers of red meat, white fat and tendon. Backdrop: dark teal green.
9. Row 3 right: a pink rectangular block of luncheon meat with two slices cut, beside a plain unlabelled rectangular tin. Backdrop: cool grey.
```

### Grid 9: 海鮮、蛋同豆製品

Files, in tile order: 魚 `b-fish`, 三文魚 `b-salmon`, 蝦 `b-shrimp`, 魷魚 `b-squid`, 蜆 `b-clam`, 腸仔 `b-sausage`, 雞蛋 `b-egg`, 豆腐 `b-tofu`, 腐竹 `b-beancurdskin`

```
1. Row 1 left: one whole raw red sea bream, head and tail on, side view. Backdrop: cool grey.
2. Row 1 centre: one raw salmon fillet: bright orange flesh with white fat lines and silver skin edge. Backdrop: dark teal green.
3. Row 1 right: two large raw grey-blue prawns with heads, shells and long feelers. Backdrop: deep burgundy.
4. Row 2 left: one whole raw squid: pale speckled tube body, fins and tentacles. Backdrop: dark teal green.
5. Row 2 centre: five raw clams with patterned beige-brown shells, one opened to show the meat. Backdrop: cool grey.
6. Row 2 right: four short plump reddish-brown sausages, no bun. Backdrop: warm beige.
7. Row 3 left: three whole brown eggs. Backdrop: deep burgundy.
8. Row 3 centre: one white block of fresh firm tofu with one corner cube cut off. Backdrop: dark teal green.
9. Row 3 right: several long, dry, wrinkled golden-yellow tofu skin sticks. Backdrop: cool grey.
```

### Grid 10: 米、麵、包、奶

Files, in tile order: 米 `b-rice`, 麵 `b-noodles`, 意粉 `b-spaghetti`, 烏冬 `b-udon`, 粉絲 `b-vermicelli`, 杯麵 `s-cupnoodle`, 麵包 `b-bread`, 牛奶 `b-milk`, 芝士 `b-cheese`

```
1. Row 1 left: raw white rice: a wooden scoop heaped with long uncooked grains. Backdrop: dark teal green.
2. Row 1 centre: two round nests of dry yellow Chinese egg noodles. Backdrop: deep burgundy.
3. Row 1 right: one tied bundle of straight dry yellow spaghetti. Backdrop: dark teal green.
4. Row 2 left: one block of thick, soft, white round udon noodles, uncooked, no bowl. Backdrop: mid brown.
5. Row 2 centre: one folded bundle of very thin, dry, semi-transparent white glass noodles tied with thread. Backdrop: dark teal green.
6. Row 2 right: one plain white and red paper instant-noodle cup with the lid peeled back to show dry noodles. Backdrop: cool grey.
7. Row 3 left: a white square sandwich loaf with three slices in front. Backdrop: dark teal green.
8. Row 3 centre: a clear glass bottle of white milk and a full glass of milk. Backdrop: deep burgundy.
9. Row 3 right: one yellow wedge of cheese with holes. Backdrop: dark teal green.
```

### Grid 11: 沖涼、清潔用品

Files, in tile order: 洗手液 `h-handsoap`, 沖涼液 `h-bodywash`, 洗頭水 `h-shampoo`, 護髮素 `h-conditioner`, 洗潔精 `h-dishsoap`, 洗衣液 `h-laundry`, 牙膏 `h-toothpaste`, 番梘 `h-soap`, 保鮮紙 `h-clingwrap`

```
1. Row 1 left: hand soap: a short, round pump bottle with clear green liquid and a blob of white foam on the pump tip. Backdrop: warm beige.
2. Row 1 centre: body wash: a large, wide white pump bottle leaning against a white mesh bath sponge. Backdrop: dark teal green.
3. Row 1 right: shampoo: a tall, slim amber pump bottle with a pool of clear golden gel in front. Backdrop: cool grey.
4. Row 2 left: hair conditioner: a pink squeeze tube standing on its cap, with a thick swirl of white cream in front. Backdrop: dark teal green.
5. Row 2 centre: dish soap: a clear squeeze bottle of bright-green liquid with a yellow and green kitchen sponge. Backdrop: deep burgundy.
6. Row 2 right: laundry detergent: a big blue plastic jug with a handle, and a measuring cap filled with blue liquid. Backdrop: warm beige.
7. Row 3 left: one white toothpaste tube with a stripe of white and blue paste squeezed out, no toothbrush. Backdrop: deep burgundy.
8. Row 3 centre: one oval cream-coloured bar of soap with a few bubbles. Backdrop: dark teal green.
9. Row 3 right: cling film: a long narrow plain box with a shiny, wrinkled sheet of clear plastic film pulled out. Backdrop: mid brown.
```

### Grid 12: 紙品、袋同飲品

Files, in tile order: 廚房紙 `h-papertowel`, 廁紙 `h-toiletpaper`, 紙巾 `h-tissue`, 垃圾袋 `h-garbagebag`, 蒸餾水 `s-water`, 汽水 `s-soda`, 果汁 `s-juice`, 檸檬茶 `s-lemontea`, 豆奶 `s-soymilk`

```
1. Row 1 left: one tall, thick roll of embossed white kitchen paper standing upright, with one sheet hanging loose. Backdrop: dark teal green.
2. Row 1 centre: three short, wide toilet rolls stacked in a pyramid, cardboard cores visible. Backdrop: deep burgundy.
3. Row 1 right: one plain blue rectangular tissue box with a white tissue pulled up from the top. Backdrop: warm beige.
4. Row 2 left: one roll of black plastic bin bags with one bag pulled out. Backdrop: cool grey.
5. Row 2 centre: one clear plastic bottle of water with a white cap. Backdrop: dark teal green.
6. Row 2 right: one plain red aluminium drink can covered in water drops. Backdrop: cool grey.
7. Row 3 left: one clear bottle of orange juice with half an orange. Backdrop: dark teal green.
8. Row 3 centre: one small plain yellow drink carton with a bent straw, and one lemon slice. Backdrop: mid brown.
9. Row 3 right: one small glass bottle of creamy beige soy milk with a small pile of yellow soybeans. Backdrop: deep burgundy.
```

### Grid 13: 零食、咖啡同酒

Files, in tile order: 咖啡 `s-coffee`, 茶包 `s-teabag`, 啤酒 `s-beer`, 薯片 `s-chips`, 朱古力 `s-choc`, 餅乾 `s-biscuit`, 雪糕 `s-icecream`, 果仁 `s-nuts`, 糖果 `s-candy`

```
1. Row 1 left: a heap of shiny dark-brown roasted coffee beans with a metal scoop. Backdrop: warm beige.
2. Row 1 centre: one tea bag with a string and a blank paper tag. Backdrop: dark teal green.
3. Row 1 right: one brown beer bottle and one glass of golden beer with white foam. Backdrop: cool grey.
4. Row 2 left: a heap of golden ridged potato chips. Backdrop: deep burgundy.
5. Row 2 centre: one dark chocolate bar with one corner snapped off, segments visible. Backdrop: warm beige.
6. Row 2 right: a stack of five rectangular golden butter biscuits with scalloped edges. Backdrop: dark teal green.
7. Row 3 left: two scoops of vanilla ice cream in a small glass cup. Backdrop: dark teal green.
8. Row 3 centre: a heap of mixed nuts: cashews, almonds and walnuts. Backdrop: deep burgundy.
9. Row 3 right: four hard candies in twisted clear wrappers: red, yellow, green and orange. Backdrop: cool grey.
```

## 7. Finished when

- `item-photos/` holds exactly 117 `.jpg` files, one for each id in section 4, and all of them are square.
- `grids/` holds 13 grids and `check/` holds 13 check images.
- `git diff --stat` against the starting branch shows changes only under `item-photos/`.
- Your summary lists any item you are unsure about.
