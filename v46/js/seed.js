// Built-in data. Built-in items have stable ids (b-…, h-…, sample-…) so that a user's
// edits to them, stored as their own rows, override the built-in by id on every device.

const S = 'seasoning', I = 'ingredient';

// [id, name, emoji, kind]
const RAW_INGREDIENTS = [
  // 柴米油鹽醬醋茶 + common seasonings
  ['b-salt', '鹽', '🧂', S],
  ['b-sugar', '糖', '🍬', S],
  ['b-rocksugar', '冰糖', '🧊', S],
  ['b-oil', '油', '🛢️', S],
  ['b-peanutoil', '花生油', '🥜', S],
  ['b-oliveoil', '橄欖油', '🫒', S],
  ['b-sesameoil', '麻油', '🫙', S],
  ['b-lightsoy', '生抽', '🍶', S],
  ['b-darksoy', '老抽', '🍶', S],
  ['b-oyster', '蠔油', '🦪', S],
  ['b-vinegar', '醋', '🍶', S],
  ['b-redvinegar', '浙醋', '🍶', S],
  ['b-shaoxing', '紹興酒', '🍶', S],
  ['b-tea', '茶葉', '🍵', S],
  ['b-whitepepper', '胡椒粉', '🌫️', S],
  ['b-blackpepper', '黑椒', '⚫', S],
  ['b-cornstarch', '粟粉', '🌽', S],
  ['b-chickenpowder', '雞粉', '🐔', S],
  ['b-fivespice', '五香粉', '✨', S],
  ['b-staranise', '八角', '⭐', S],
  ['b-cinnamon', '桂皮', '🪵', S],
  ['b-bayleaf', '香葉', '🍃', S],
  ['b-doubanjiang', '豆瓣醬', '🌶️', S],
  ['b-chilioil', '辣椒油', '🌶️', S],
  ['b-blackbean', '豆豉', '⚫', S],
  ['b-hoisin', '海鮮醬', '🫙', S],
  ['b-chuhou', '柱侯醬', '🫙', S],
  ['b-satay', '沙茶醬', '🥜', S],
  ['b-fermtofu', '腐乳', '🟥', S],
  ['b-ketchup', '茄汁', '🍅', S],
  ['b-curry', '咖喱', '🍛', S],
  ['b-fishsauce', '魚露', '🐟', S],
  ['b-honey', '蜜糖', '🍯', S],
  ['b-mirin', '味醂', '🍶', S],
  ['b-jpsoy', '日本醬油', '🍶', S],
  ['b-miso', '味噌', '🥣', S],
  ['b-sesame', '芝麻', '⚪', S],
  ['b-mayo', '沙律醬', '🥚', S],
  ['b-butter', '牛油', '🧈', S],

  // 材料
  ['b-rice', '米', '🍚', I],
  ['b-springonion', '蔥', '🌱', I],
  ['b-ginger', '薑', '🫚', I],
  ['b-garlic', '蒜頭', '🧄', I],
  ['b-shallot', '乾蔥', '🧅', I],
  ['b-onion', '洋蔥', '🧅', I],
  ['b-coriander', '芫荽', '🌿', I],
  ['b-chili', '辣椒', '🌶️', I],
  ['b-tomato', '番茄', '🍅', I],
  ['b-potato', '薯仔', '🥔', I],
  ['b-carrot', '紅蘿蔔', '🥕', I],
  ['b-daikon', '白蘿蔔', '🥕', I], // v43 (owner): batch 3
  ['b-egg', '雞蛋', '🥚', I],
  ['b-tofu', '豆腐', '⬜', I],
  ['b-natto', '日式納豆', '🫘', I], // v43
  ['b-choysum', '菜心', '🥬', I],
  ['b-bokchoy', '白菜', '🥬', I],
  ['b-lettuce', '生菜', '🥬', I],
  ['b-broccoli', '西蘭花', '🥦', I],
  ['b-spinach', '菠菜', '🍃', I],
  ['b-corn', '粟米', '🌽', I],
  ['b-greenpepper', '青椒', '🫑', I],
  ['b-cucumber', '青瓜', '🥒', I],
  ['b-eggplant', '茄子', '🍆', I],
  ['b-pumpkin', '南瓜', '🎃', I],
  ['b-mushroom', '冬菇', '🍄', I],
  ['b-enoki', '金菇', '🍄', I],
  ['b-woodear', '雲耳', '🟫', I],
  ['b-lemon', '檸檬', '🍋', I],
  ['b-peanut', '花生', '🥜', I], // v43
  ['b-chickenwing', '雞翼', '🍗', I],
  ['b-chickenleg', '雞髀', '🍗', I],
  ['b-chickenbreast', '雞胸', '🐔', I],
  ['b-pork', '豬肉', '🥩', I],
  ['b-mincedpork', '免治豬肉', '🥩', I],
  ['b-spareribs', '排骨', '🍖', I],
  ['b-beef', '牛肉', '🥩', I],
  ['b-brisket', '牛腩', '🥩', I],
  // v33 (owner): hot-pot rolls and 響鈴
  ['b-beefroll', '肥牛卷', '🥓', I],
  ['b-lambroll', '羊肉卷', '🥓', I],
  ['b-porkroll', '豬肉卷', '🥓', I],
  ['b-fish', '魚', '🐟', I],
  ['b-salmon', '三文魚', '🐟', I],
  ['b-shrimp', '蝦', '🦐', I],
  ['b-squid', '魷魚', '🦑', I],
  ['b-clam', '蜆', '🐚', I],
  ['b-sausage', '腸仔', '🌭', I],
  ['b-spam', '午餐肉', '🥫', I],
  ['b-noodles', '麵', '🍜', I],
  ['b-spaghetti', '意粉', '🍝', I],
  ['b-udon', '烏冬', '🍜', I],
  ['b-vermicelli', '粉絲', '🍜', I],
  ['b-beancurdskin', '腐竹', '🟨', I],
  ['b-friedbeancurd', '響鈴', '🟡', I],
  ['b-bread', '麵包', '🍞', I],
  ['b-milk', '牛奶', '🥛', I],
  ['b-cheese', '芝士', '🧀', I],
  ['b-yogurt', '乳酪', '🥛', I], // v43
];

export const BUILTIN_INGREDIENTS = RAW_INGREDIENTS.map(([id, name, emoji, kind], i) => ({
  id, name, emoji, kind, builtin: true, order: i,
}));

// Household add-on items shown at the bottom of 購買清單. Users can add their own.
export const BUILTIN_HOUSEHOLD = [
  ['h-handsoap', '洗手液', '🧴'],
  ['h-bodywash', '沖涼液', '🫧'],
  ['h-shampoo', '洗頭水', '🧴'],
  ['h-conditioner', '護髮素', '💆'],
  ['h-papertowel', '廚房紙', '🧻'],
  ['h-toiletpaper', '廁紙', '🧻'],
  ['h-tissue', '紙巾', '🤧'],
  ['h-dishsoap', '洗潔精', '🧽'],
  ['h-sponge', '洗碗海綿', '🧽'], // v43
  ['h-laundry', '洗衣液', '🧺'],
  ['h-toothpaste', '牙膏', '🪥'],
  ['h-garbagebag', '垃圾袋', '🗑️'],
  ['h-clingwrap', '保鮮紙', '🎞️'],
  ['h-zipbag', '保鮮袋', '🛍️'], // v43
  ['h-soap', '番梘', '🧼'],
].map(([id, name, emoji], i) => ({ id, name, emoji, builtin: true, order: i, group: 'essential' }));

// 飲品同零食, shown under 生活用品. Same table as household items, group 'snack'.
export const BUILTIN_SNACKS = [
  ['s-water', '蒸餾水', '💧'],
  ['s-soda', '汽水', '🥤'],
  ['s-juice', '果汁', '🧃'],
  ['s-lemontea', '檸檬茶', '🍋'],
  ['s-soymilk', '豆奶', '🥛'],
  ['s-coffee', '咖啡', '☕'],
  ['s-teabag', '茶包', '🍵'],
  ['s-beer', '啤酒', '🍺'],
  ['s-chips', '薯片', '🥔'],
  ['s-choc', '朱古力', '🍫'],
  ['s-biscuit', '餅乾', '🍪'],
  ['s-cupnoodle', '杯麵', '🍜'],
  ['s-icecream', '雪糕', '🍨'],
  ['s-nuts', '果仁', '🥜'],
  ['s-candy', '糖果', '🍬'],
  ['s-gum', '香口膠', '🍬'], // v43
].map(([id, name, emoji], i) => ({ id, name, emoji, builtin: true, order: 100 + i, group: 'snack' }));

// v18: more categories (owner: 雞、鴨、鵝… 蛋、湯、甜品). 'meat' stays for older dishes; 其他 is just 其他.
export const CATEGORIES = [
  { id: 'chicken', label: '雞', emoji: '🐔' },
  { id: 'duck', label: '鴨', emoji: '🦆' },
  { id: 'goose', label: '鵝', emoji: '🪿' },
  { id: 'pork', label: '豬', emoji: '🐷' },
  { id: 'beef', label: '牛', emoji: '🐮' },
  { id: 'lamb', label: '羊', emoji: '🐑' },
  { id: 'meat', label: '其他肉', emoji: '🍖' },
  { id: 'fish', label: '魚', emoji: '🐟' },
  { id: 'seafood', label: '海鮮', emoji: '🦐' },
  { id: 'veg', label: '菜', emoji: '🥬' },
  { id: 'egg', label: '蛋', emoji: '🥚' },
  { id: 'tofu', label: '豆腐', emoji: '🫘' },
  { id: 'soup', label: '湯', emoji: '🍲' },
  { id: 'rice', label: '飯麵', emoji: '🍚' },
  { id: 'dessert', label: '甜品', emoji: '🍮' },
  { id: 'other', label: '其他', emoji: '🍽️' },
];

export const REGIONS = ['香港', '廣東', '中國', '台灣', '日本', '韓國', '泰國', '越南', '星馬', '印度', '意大利', '法國', '美國', '其他'];

// Sample dishes, seeded once for a new account. Stable ids so two devices don't duplicate them.
export const SAMPLE_DISHES = [
  {
    id: 'sample-tomato-egg', name: '番茄炒蛋', category: 'egg', region: '香港', servings: 2, rating: 0,
    ingredients: [
      { ingredient_id: 'b-tomato', name: '番茄', qty: 3, unit: '個' },
      { ingredient_id: 'b-egg', name: '雞蛋', qty: 4, unit: '隻' },
      { ingredient_id: 'b-springonion', name: '蔥', qty: 1, unit: '條' },
      { ingredient_id: 'b-sugar', name: '糖', qty: 1, unit: '茶匙' },
      { ingredient_id: 'b-salt', name: '鹽', qty: 0.5, unit: '茶匙' },
      { ingredient_id: 'b-ketchup', name: '茄汁', qty: 2, unit: '湯匙' },
    ],
    method: '1. 番茄切件，蛋加少少鹽打勻。\n2. 熱油炒蛋至半熟，盛起。\n3. 落番茄炒軟，加茄汁、糖同少少水。\n4. 回鑊落蛋兜勻，灑蔥花上碟。',
  },
  {
    id: 'sample-steamed-egg', name: '蒸水蛋', category: 'egg', region: '廣東', servings: 2, rating: 0,
    ingredients: [
      { ingredient_id: 'b-egg', name: '雞蛋', qty: 3, unit: '隻' },
      { ingredient_id: 'b-salt', name: '鹽', qty: 0.25, unit: '茶匙' },
      { ingredient_id: 'b-lightsoy', name: '生抽', qty: 1, unit: '湯匙' },
      { ingredient_id: 'b-springonion', name: '蔥', qty: 1, unit: '條' },
    ],
    method: '1. 蛋打勻，加 1.5 倍暖水同鹽，隔渣。\n2. 蓋保鮮紙，中細火蒸 10 至 12 分鐘。\n3. 淋生抽、灑蔥花。',
  },
  {
    id: 'sample-soy-wings', name: '豉油雞翼', category: 'chicken', region: '香港', servings: 3, rating: 0,
    ingredients: [
      { ingredient_id: 'b-chickenwing', name: '雞翼', qty: 10, unit: '隻' },
      { ingredient_id: 'b-ginger', name: '薑', qty: 3, unit: '片' },
      { ingredient_id: 'b-lightsoy', name: '生抽', qty: 2, unit: '湯匙' },
      { ingredient_id: 'b-darksoy', name: '老抽', qty: 1, unit: '湯匙' },
      { ingredient_id: 'b-rocksugar', name: '冰糖', qty: 20, unit: 'g' },
      { ingredient_id: 'b-shaoxing', name: '紹興酒', qty: 1, unit: '湯匙' },
    ],
    method: '1. 雞翼飛水，抹乾。\n2. 爆香薑片，煎雞翼至兩面金黃。\n3. 灒酒，加生抽、老抽、冰糖同半碗水。\n4. 細火炆 15 分鐘，大火收汁。',
  },
];

export const AVATARS = ['🐱', '🐶', '🐼', '🦊', '🐸', '🐰', '🐻', '🐥', '🐙', '🦉'];
export const AVATAR_BG = ['#efe6d6', '#e2eadc', '#e3e6ee', '#f3e1dc', '#ece3ef'];

export const THEMES = [
  { id: 'washi', name: '和紙', desc: '米白 · 朱色', colors: ['#f6f3ee', '#fffdf9', '#b5493a', '#2b2926'] },
  { id: 'sumi', name: '墨', desc: '深色', colors: ['#1d1c1a', '#262522', '#d9735f', '#ece8e1'] },
  { id: 'matcha', name: '抹茶', desc: '圓角 · 綠', colors: ['#f1f3ec', '#fbfcf8', '#5f7d3c', '#2a3127'] },
  { id: 'sakura', name: '櫻', desc: '方角 · 粉紅', colors: ['#fbf4f4', '#fffafa', '#c0637a', '#3a2c2e'] },
];
