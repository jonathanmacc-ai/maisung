// v13: every item gets a sensible Cantonese measure word automatically (owner: no unit picking).
// Built-ins by id; anything else is guessed from its name.

const BY_ID = {
  // seasonings, as used in a recipe
  'b-salt': '茶匙', 'b-sugar': '茶匙', 'b-rocksugar': '粒', 'b-oil': '湯匙', 'b-peanutoil': '湯匙', 'b-oliveoil': '湯匙',
  'b-sesameoil': '茶匙', 'b-lightsoy': '湯匙', 'b-darksoy': '湯匙', 'b-oyster': '湯匙', 'b-vinegar': '湯匙', 'b-redvinegar': '湯匙',
  'b-shaoxing': '湯匙', 'b-tea': '茶匙', 'b-whitepepper': '茶匙', 'b-blackpepper': '茶匙', 'b-cornstarch': '茶匙',
  'b-chickenpowder': '茶匙', 'b-fivespice': '茶匙', 'b-staranise': '粒', 'b-cinnamon': '塊', 'b-bayleaf': '片',
  'b-doubanjiang': '湯匙', 'b-chilioil': '茶匙', 'b-blackbean': '湯匙', 'b-hoisin': '湯匙', 'b-chuhou': '湯匙', 'b-satay': '湯匙',
  'b-fermtofu': '磚', 'b-ketchup': '湯匙', 'b-curry': '嚿', 'b-fishsauce': '湯匙', 'b-honey': '湯匙', 'b-mirin': '湯匙',
  'b-jpsoy': '湯匙', 'b-miso': '湯匙', 'b-sesame': '茶匙', 'b-mayo': '湯匙', 'b-butter': '湯匙',
  // ingredients
  'b-rice': '包', 'b-springonion': '條', 'b-ginger': '片', 'b-garlic': '粒', 'b-shallot': '粒', 'b-onion': '個',
  'b-coriander': '棵', 'b-chili': '隻', 'b-tomato': '個', 'b-potato': '個', 'b-carrot': '條', 'b-egg': '隻', 'b-tofu': '磚',
  'b-choysum': '斤', 'b-bokchoy': '斤', 'b-lettuce': '棵', 'b-broccoli': '個', 'b-spinach': '斤', 'b-corn': '條',
  'b-greenpepper': '個', 'b-cucumber': '條', 'b-eggplant': '條', 'b-pumpkin': '個', 'b-mushroom': '隻', 'b-enoki': '包',
  'b-woodear': '包', 'b-lemon': '個', 'b-chickenwing': '隻', 'b-chickenleg': '隻', 'b-chickenbreast': '塊', 'b-pork': '斤',
  'b-mincedpork': '盒', 'b-spareribs': '斤', 'b-beef': '斤', 'b-brisket': '斤', 'b-fish': '條', 'b-salmon': '塊', 'b-shrimp': '隻',
  'b-squid': '隻', 'b-beefroll': '盒', 'b-lambroll': '盒', 'b-porkroll': '盒', 'b-friedbeancurd': '包', 'b-clam': '斤', 'b-sausage': '條', 'b-spam': '罐', 'b-noodles': '個', 'b-spaghetti': '包', 'b-udon': '包',
  'b-vermicelli': '紮', 'b-beancurdskin': '包', 'b-bread': '條', 'b-milk': '盒', 'b-cheese': '片',
  'b-daikon': '條', 'b-natto': '盒', 'b-peanut': '罐', 'b-yogurt': '盒', // v43
  // 生活用品
  'h-handsoap': '支', 'h-bodywash': '支', 'h-shampoo': '支', 'h-conditioner': '支', 'h-papertowel': '卷', 'h-toiletpaper': '卷',
  'h-tissue': '包', 'h-dishsoap': '支', 'h-laundry': '支', 'h-toothpaste': '支', 'h-garbagebag': '卷', 'h-clingwrap': '卷', 'h-soap': '嚿',
  'h-sponge': '個', 'h-zipbag': '盒', // v43
  // 飲品同零食
  's-water': '支', 's-soda': '罐', 's-juice': '盒', 's-lemontea': '盒', 's-soymilk': '盒', 's-coffee': '包', 's-teabag': '盒',
  's-beer': '罐', 's-chips': '包', 's-choc': '排', 's-biscuit': '包', 's-cupnoodle': '個', 's-icecream': '杯', 's-nuts': '包', 's-candy': '包', 's-gum': '樽',
};

const RULES = [
  [/(牙膏|牙刷)/, '支'],
  [/(洗頭水|沖涼液|洗手液|洗潔精|洗衣液|護髮素|漱口水|液|露|乳液|醬油|豉油|油)$/, '支'],
  [/(紙|膠袋|垃圾袋)$/, '卷'],
  [/(紙巾|濕紙巾)$/, '包'],
  [/(水|汽水|可樂)$/, '支'],
  [/(啤酒|罐頭)/, '罐'],
  [/(汁|奶|茶|豆漿)$/, '盒'],
  [/(雪糕)$/, '杯'],
  [/(朱古力)$/, '排'],
  [/(片|條|粉|麵|餅|糖|仁|乾|米)$/, '包'],
  [/(菜|肉|骨|腩)$/, '斤'],
  [/(魚|瓜|蘿蔔|腸|蔥)$/, '條'],
  [/(蛋|翼|髀|蝦)$/, '隻'],
  [/(梘|番梘)$/, '嚿'],
];

/** Measure word for an item: { id?, name, kind? }. Seasonings not listed default to 茶匙. */
export function unitFor(item = {}) {
  if (item.id && BY_ID[item.id]) return BY_ID[item.id];
  const name = (item.name || '').trim();
  for (const [re, u] of RULES) if (re.test(name)) return u;
  return item.kind === 'seasoning' ? '茶匙' : '個';
}


// v31: unit for BUYING one (材料庫 tap adds one): a bottle, jar or pack rather than a spoon (owner: 糖 一包, 麵包 一包, 豉油 一支).
const BUY_BY_ID = {
  'b-salt': '包', 'b-sugar': '包', 'b-rocksugar': '包', 'b-oil': '支', 'b-peanutoil': '支', 'b-oliveoil': '支', 'b-sesameoil': '支',
  'b-lightsoy': '支', 'b-darksoy': '支', 'b-jpsoy': '支', 'b-oyster': '樽', 'b-vinegar': '支', 'b-redvinegar': '支', 'b-shaoxing': '支',
  'b-fishsauce': '支', 'b-mirin': '支', 'b-ketchup': '支', 'b-mayo': '支', 'b-honey': '樽', 'b-chilioil': '樽', 'b-doubanjiang': '樽',
  'b-hoisin': '樽', 'b-chuhou': '樽', 'b-satay': '樽', 'b-fermtofu': '樽', 'b-miso': '盒', 'b-curry': '盒', 'b-butter': '嚿',
  'b-blackbean': '包', 'b-tea': '包', 'b-whitepepper': '樽', 'b-blackpepper': '樽', 'b-cornstarch': '包', 'b-chickenpowder': '樽',
  'b-fivespice': '包', 'b-staranise': '包', 'b-cinnamon': '包', 'b-bayleaf': '包', 'b-sesame': '包',
  // v42: vegetables a recipe counts in slices or cloves are bought whole
  'b-ginger': '嚿', 'b-garlic': '個', 'b-shallot': '包', 'b-cheese': '包', 'b-bread': '條',
  'b-bread': '包', 'b-cheese': '包', 'b-ginger': '嚿', 'b-garlic': '個', 'b-shallot': '個', 'b-sausage': '包', 'b-noodles': '包',
  'b-mincedpork': '盒', 'b-shrimp': '盒', 'b-mushroom': '盒', 'b-clam': '斤',
};
const BUY_RULES = [
  [/(醬油|豉油|油|醋|酒|魚露|味醂|茄汁|沙律醬)$/, '支'],
  [/(醬|腐乳|蜜糖)$/, '樽'],
  [/(鹽|糖|粉|葉|麵包)$/, '包'],
];
/** Unit for buying one of an item (used when 材料庫 adds one). */
export function buyUnitFor(item = {}) {
  if (item.id && BUY_BY_ID[item.id]) return BUY_BY_ID[item.id];
  const name = (item.name || '').trim();
  for (const [re, u] of BUY_RULES) if (re.test(name)) return u;
  const u = unitFor(item);
  return ['茶匙', '湯匙', '片', '粒'].includes(u) ? '包' : u;
}

// v15: packaged drinks can also be counted by the pack (owner: 「一可以變做 pack」).
const PACK_IDS = new Set(['s-water', 's-soda', 's-juice', 's-lemontea', 's-soymilk', 's-beer']);
/** 'pack' when the item is a packaged drink, otherwise null. */
export function packUnit(item = {}) {
  if (item.id && PACK_IDS.has(item.id)) return 'pack';
  if (item.id && /^[bh]-/.test(item.id)) return null;
  return /(水|汽水|可樂|汁|檸檬茶|奶茶|豆奶|豆漿|啤酒|梳打|能量飲品)$/.test((item.name || '').trim()) ? 'pack' : null;
}

// v16: second wheel column — other ways to count the same thing (owner: 廁紙 「卷」 or 「pack」).
const EXTRA_BY_ID = {
  'h-toiletpaper': ['pack'], 'h-papertowel': ['pack'], 'h-tissue': ['pack'], 'h-garbagebag': ['pack'], 'h-clingwrap': ['pack'], 'h-soap': ['pack'],
  's-chips': ['pack'], 's-biscuit': ['pack'], 's-cupnoodle': ['pack'], 's-candy': ['pack'], 's-icecream': ['盒'], 's-teabag': ['包'], 's-coffee': ['盒'],
  'b-egg': ['盒', '打'], 'b-milk': ['支'], 'b-rice': ['斤'], 'b-noodles': ['包'], 'b-bread': ['片'], 'b-cheese': ['包'], 'b-sausage': ['包'],
  'b-chickenwing': ['斤', '盒'], 'b-chickenleg': ['斤'], 'b-shrimp': ['斤', '盒'], 'b-tomato': ['斤'], 'b-potato': ['斤'], 'b-onion': ['斤'],
  'b-garlic': ['個'], 'b-ginger': ['嚿'], 'b-mushroom': ['包'], 'b-tofu': ['盒'], 'b-peanut': ['包'],
};
/** Units the wheel offers for an item; the first is the usual one. */
export function unitChoices(item = {}) {
  const out = [unitFor(item), buyUnitFor(item)];
  for (const u of EXTRA_BY_ID[item.id] || []) out.push(u);
  const p = packUnit(item);
  if (p) out.push(p);
  // own 生活用品／零食 items (not built-in ingredients) can always be counted by the pack too
  if (!(item.id && /^b-/.test(item.id)) && !item.kind) out.push('pack');
  return [...new Set(out)];
}

/* v41 (owner): the shopping list shows what you buy in a shop, in whole numbers.
   Recipes keep cooking amounts (1.5 湯匙); on the list a spoon, cup or ml of 豉油 / 紹興酒 is 1 支,
   things you count are rounded up to whole ones, and things sold by weight keep their weight. */
export const COOK_MEASURES = new Set(['茶匙', '湯匙', '杯', '碗', '少許', '適量', '滴', '撮', 'tsp', 'tbsp', 'cup', 'ml', 'mL', 'ML', 'cc']);
export const WEIGHT_UNITS = new Set(['g', 'kg', '斤', '両', 'lb', 'oz', 'L']);
// v42: slices, cloves and pinches are recipe words, not shop words
export const RECIPE_PIECES = new Set(['片', '粒', '瓣', '絲', '段', '撮', '少許', '適量']);
const JIN_G = 600; // 1 斤 = 600 g
export function buyForm(item = {}, qty, unit) {
  const u = (unit || '').trim();
  const has = !(qty === '' || qty == null || isNaN(qty));
  const bu = buyUnitFor(item);
  // a seasoning is bought by the bottle/jar/pack whatever the recipe says (g, 粒, 茶匙…)
  if (item.kind === 'seasoning' && u !== bu) return { q: 1, u: bu, auto: true };
  if (COOK_MEASURES.has(u)) return { q: 1, u: bu, auto: true };
  if (RECIPE_PIECES.has(u) && u !== bu) return { q: 1, u: bu, auto: true }; // 薑 3 片 → 1 嚿
  if (!has) return { q: '', u };
  let q = Number(qty);
  // grams of something sold by the 斤 → 斤, to the nearest half 斤 above
  if ((u === 'g' || u === 'kg') && bu === '斤') return { q: Math.max(0.5, Math.ceil((u === 'kg' ? q * 1000 : q) / JIN_G * 2) / 2), u: '斤', weight: true };
  if (WEIGHT_UNITS.has(u)) return { q, u, weight: true };
  return { q, u, count: true }; // rounded up once everything on the list is added together
}
/** Units the shopping-list wheel offers: no spoons or cups. */
export function listUnitChoices(item = {}) {
  const bu = buyUnitFor(item);
  const out = [bu, ...unitChoices(item)].filter((u) => !COOK_MEASURES.has(u) && (!RECIPE_PIECES.has(u) || u === bu) && !(item.kind === 'seasoning' && u !== bu && !['pack'].includes(u)));
  return out.length ? [...new Set(out)] : [bu];
}
