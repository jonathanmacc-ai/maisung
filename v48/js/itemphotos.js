import { CATEGORIES, SAMPLE_DISHES } from './seed.js';
// v33: built-in item pictures from Codex set 1, one file per item id in item-photos/.
// A photo the user uploaded always wins; items not listed here keep their emoji.
export const ITEM_PHOTOS = new Set(["b-bayleaf", "b-beancurdskin", "b-beef", "b-blackbean", "b-bokchoy", "b-bread", "b-brisket", "b-broccoli", "b-butter", "b-carrot", "b-cheese", "b-chickenbreast", "b-chickenleg", "b-chickenwing", "b-chili", "b-chilioil", "b-choysum", "b-chuhou", "b-cinnamon", "b-clam", "b-coriander", "b-corn", "b-cucumber", "b-curry", "b-darksoy", "b-doubanjiang", "b-egg", "b-eggplant", "b-enoki", "b-fermtofu", "b-fish", "b-fishsauce", "b-garlic", "b-ginger", "b-greenpepper", "b-hoisin", "b-honey", "b-jpsoy", "b-ketchup", "b-lemon", "b-lettuce", "b-lightsoy", "b-mayo", "b-milk", "b-mincedpork", "b-mirin", "b-miso", "b-mushroom", "b-noodles", "b-oil", "b-oliveoil", "b-onion", "b-oyster", "b-peanutoil", "b-pork", "b-potato", "b-pumpkin", "b-redvinegar", "b-rice", "b-salmon", "b-satay", "b-sausage", "b-sesameoil", "b-shallot", "b-shaoxing", "b-shrimp", "b-spaghetti", "b-spam", "b-spareribs", "b-spinach", "b-springonion", "b-squid", "b-staranise", "b-tea", "b-tofu", "b-tomato", "b-udon", "b-vermicelli", "b-vinegar", "b-woodear", "h-bodywash", "h-clingwrap", "h-conditioner", "h-dishsoap", "h-garbagebag", "h-handsoap", "h-laundry", "h-papertowel", "h-shampoo", "h-soap", "h-tissue", "h-toiletpaper", "h-toothpaste", "s-beer", "s-biscuit", "s-candy", "s-chips", "s-choc", "s-coffee", "s-cupnoodle", "s-icecream", "s-juice", "s-lemontea", "s-nuts", "s-soda", "s-soymilk", "s-teabag", "s-water"]);
// v43: Codex batches 2 and 3, 256×256 WebP. An id here uses item-photos/<id>.webp, also when an older .jpg exists
// (new file name = phones never show the old cached picture). Keep the same names in SHELL in sw.js.
export const WEBP_PHOTOS = new Set(['b-darksoy', 'b-satay', 'b-sausage', 'h-conditioner', 'b-salt', 'b-sugar', 'b-rocksugar', 'b-cornstarch', 'b-chickenpowder', 'b-whitepepper', 'b-fivespice', 'b-blackpepper', 'b-sesame', 'b-beefroll', 'b-lambroll', 'b-porkroll', 'b-friedbeancurd', 'b-natto', 'b-yogurt', 'h-zipbag', 'h-sponge', 'b-peanut', 'b-daikon', 's-gum']);
export const builtinPhoto = (it) => {
  if (!it || !it.id) return null;
  if (WEBP_PHOTOS.has(it.id)) return `item-photos/${it.id}.webp`;
  return ITEM_PHOTOS.has(it.id) ? `item-photos/${it.id}.jpg` : null;
};
export const photoOf = (it) => (it && it.photo) || builtinPhoto(it);

// v47: film-style pictures for the home buttons, the 菜式 categories and the three sample dishes: menu-photos/*.webp (400×400;
// the three home ones are cut out, transparent).
// All of them are in SHELL in sw.js. No lazy loading: the 菜式 grid is redrawn often and lazy pictures would blink.
const CAT_PHOTOS = new Set(['all', ...CATEGORIES.map((c) => c.id), 'rated']);
export const homePhoto = (name) => `menu-photos/home-${name}.webp`;
export const catPhoto = (id) => `menu-photos/cat-${CAT_PHOTOS.has(id) ? id : 'other'}.webp`;
export const catPic = (id) => `<img class="cat-pic" src="${catPhoto(id)}" alt="" draggable="false">`;
/** A sample dish keeps its own picture until it is renamed; every other dish without a photo shows its category. */
export const dishPhoto = (d, catId) => (SAMPLE_DISHES.some((s) => s.id === d.id && s.name === d.name)
  ? `menu-photos/dish-${d.id}.webp` : catPhoto(catId));
