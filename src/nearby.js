/* Today's Sign: real places near the person (TSNearby).
 *
 * The three picture cards say where to go, what to eat and what to drink. With this module, and once the person has
 * tapped to let the page use their location, each says it of a real place nearby: the kind of place is chosen by the
 * card's own rules (what they said 60, the chart 40), and among the places of that kind and the others around them, by
 * how far they are, which way they lie from the person (today's lucky direction), and whether they are open.
 *
 * It stands alone: one object on window (TSNearby), or module.exports under Node. No dependencies. It reads the card
 * that the engine has already drawn (TSEngine.drawCard) and a few of the engine's tables; it never changes them.
 *
 *   KINDS                            the kinds of place, for the three slots (go, eat, drink)
 *   radiusFor(energy)                how far to look, by what they have left
 *   overpassQuery(lat, lon, r, kinds) one Overpass request for every kind
 *   parse(json, lat, lon)            Overpass JSON -> normalised places, each with its kind
 *   openAt(hours, date)              OSM opening_hours at a moment: true, false, or null (unknown)
 *   pick(input, places, ctx)         one place for each slot, or null where the card keeps its own pick
 *   providers.overpass.search(...)   the network, behind an adapter (providers.google is written down, not used)
 *   overlay(card, kept, E, have)     lays kept places over a drawn card, for the page
 *   ask(nav, cb)                     the phone's own location dialog, once, no gesture needed (not where it is refused)
 *   quality: place.quality, 0 to 1   how good a place is; from OSM a stand-in (osmQuality), from a paid source its ratings
 *
 * Privacy. The position is used on the device, at once, and not kept. Only the place provider is told where the person
 * is, and only to three decimals (about a hundred metres). Nothing here stores or logs the position; what the page keeps
 * is the chosen place itself, with the turned card, for the card day (keep()). The places found stay in memory only.
 *
 * Every result is a pure function of its arguments, as in the engine: the same person, day, half-day, mood and places
 * give the same three places. */
(function (root) {
  'use strict';

  var M = 'morning', L = 'lunch', A = 'afternoon', D = 'dinner', N = 'late';
  var SLOTS = ['go', 'eat', 'drink'];

  /* ---------- kinds ----------
     K(id, slot, zh, en, osm, google, o)
       osm     how OpenStreetMap tags it: a list of alternatives, each an object of key -> pattern. A pattern is matched
               against each of the tag's values (split on ';', as OSM writes several cuisines), whole and without regard to
               case. '~name' matches the name anywhere in it. 'not' is an object of key -> pattern that must NOT match.
               The first alternative of the first kind that matches decides: the list runs from the particular to the general.
       google  the Places API (New) Nearby Search includedTypes for this kind (not used: written down for a later source).
       o.parts how fitting the kind is at each part of the day, 0 to 1; a part not named is closed to it (a hard gate).
       o.effort what it takes out of a person, 1 (a chair) to 5 (a hill), as the engine's EFFORT.
       o.inside indoors (true) or out.  o.alcohol: what it is for is drinking alcohol (the alcohol rule shuts it).
       o.has   what it is centred on that a diet may forbid (the engine's words: pork, beef, chicken, lamb, meat, fish,
               shellfish, egg, dairy, gluten, nuts, sesame, soy, spicy, alcohol).
       o.flavor, o.color, o.temp, o.styles, o.share: as the engine's catalogue entries (I()), so its scoring carries over.
       o.el, o.wel: the element and western element of an outing (A_()).
       o.icon  the picture: one of her 152 (docs/pic/<id>.webp) that stands for this kind, or 'k-<id>' where a new one is
               to be drawn; then o.stand is the one of hers shown until it comes, and o.draw says what to draw. */
  function K(id, slot, zh, en, osm, google, o) {
    var k = { id: id, slot: slot, zh: zh, en: en, osm: osm, google: google, parts: o.parts, effort: o.effort || 2, inside: o.inside !== false, alcohol: !!o.alcohol,
      has: o.has || [], flavor: o.flavor || [], color: o.color || [], temp: o.temp || 'warm', styles: o.styles || [], share: !!o.share, el: o.el || null, wel: o.wel || null,
      icon: o.icon, stand: o.stand || o.icon, draw: o.draw || '' };
    if (o.alcohol && k.has.indexOf('alcohol') < 0) k.has.push('alcohol');
    return k;
  }
  var R_ = 'restaurant|fast_food', RC = 'restaurant|fast_food|cafe';
  var KINDS = [
    // ---- eat: by cuisine and form, the particular first ----
    K('ramen', 'eat', '拉面店', 'Ramen shop', [{ amenity: R_, cuisine: 'ramen' }, { amenity: R_, '~name': 'ramen|ラーメン|拉麺|らーめん' }], ['ramen_restaurant'],
      { parts: { lunch: 1, afternoon: 0.3, dinner: 1, late: 1 }, effort: 2, has: ['pork', 'egg', 'gluten', 'soy'], flavor: ['salty'], color: ['yellow'], temp: 'hot', styles: ['comforting', 'indulgent'], icon: 'g-ramen' }),
    K('dumplings', 'eat', '饺子馆', 'Dumpling house', [{ amenity: R_, cuisine: 'dumplings?|jiaozi|xiaolongbao|soup_dumplings?|gyoza|momo|pierogi|mandu|baozi' }, { amenity: R_, '~name': 'dumpling|饺子|包子|小笼' }], ['dumpling_restaurant'],
      { parts: { morning: 0.4, lunch: 1, afternoon: 0.4, dinner: 1, late: 1 }, effort: 2, has: ['pork', 'gluten'], flavor: ['salty'], color: ['white'], temp: 'hot', styles: ['classic', 'comforting', 'share'], share: true, icon: 'g-late-dumplings' }),
    K('dimsum', 'eat', '早茶点心', 'Dim sum', [{ amenity: R_, cuisine: 'dim_sum|dimsum|yum_cha' }, { amenity: R_, '~name': 'dim sum|dimsum|yum cha|点心|茶楼|飲茶|饮茶' }], ['dim_sum_restaurant'],
      { parts: { morning: 1, lunch: 1, afternoon: 0.6, dinner: 0.5 }, effort: 2, has: ['pork', 'shellfish', 'gluten'], flavor: ['salty'], color: ['white'], temp: 'hot', styles: ['share', 'playful', 'classic'], share: true, icon: 'g-dimsum' }),
    K('hotpot', 'eat', '火锅', 'Hot pot', [{ amenity: R_, cuisine: 'hot_?pot|shabu_?shabu|shabu-shabu|steamboat|malatang|mala' }, { amenity: R_, '~name': 'hot ?pot|火锅|火鍋|shabu|麻辣烫' }], ['hot_pot_restaurant'],
      { parts: { lunch: 0.6, dinner: 1, late: 0.8 }, effort: 3, has: ['meat', 'spicy'], flavor: ['spicy'], color: ['red'], temp: 'hot', styles: ['share', 'bold', 'playful'], share: true, icon: 'g-hot-pot' }),
    K('noodles', 'eat', '面馆', 'Noodle shop', [{ amenity: R_, cuisine: 'noodles?|chinese_noodles?|lanzhou|lamian|hand_pulled_noodles|biangbiang|udon|soba' }, { amenity: R_, '~name': 'noodle|面馆|拉面|麵|udon|soba' }], ['noodle_shop', 'chinese_noodle_restaurant'],
      { parts: { morning: 0.2, lunch: 1, afternoon: 0.3, dinner: 1, late: 0.8 }, effort: 2, has: ['gluten'], flavor: ['salty', 'spicy'], color: ['white'], temp: 'hot', styles: ['comforting', 'classic'], icon: 'g-pepper-noodles' }),
    K('sushi', 'eat', '寿司', 'Sushi', [{ amenity: R_, cuisine: 'sushi|omakase|kaiten_sushi|conveyor_belt_sushi' }, { amenity: R_, '~name': 'sushi|寿司|鮨' }], ['sushi_restaurant'],
      { parts: { lunch: 1, dinner: 1 }, effort: 2, has: ['fish', 'shellfish', 'soy'], flavor: ['salty'], color: ['white'], temp: 'cool', styles: ['clean', 'quiet', 'signature'], icon: 'g-omakase' }),
    // ---- drink, the particular ones that would otherwise be taken for a restaurant or a café ----
    K('izakaya', 'drink', '居酒屋', 'Izakaya', [{ amenity: 'restaurant|bar|pub', cuisine: 'izakaya|sake|yakitori_bar' }, { amenity: 'restaurant|bar|pub', '~name': 'izakaya|居酒屋' }], ['japanese_izakaya_restaurant'],
      { parts: { dinner: 1, late: 1 }, effort: 2, alcohol: true, has: ['fish', 'soy'], flavor: ['salty', 'sweet'], color: ['white'], temp: 'warm', styles: ['share', 'comforting', 'classic'], share: true, icon: 'g-hot-sake' }),
    K('bubble_tea', 'drink', '奶茶店', 'Bubble tea', [{ amenity: 'cafe|fast_food', cuisine: 'bubble_tea|boba|tapioca|taiwanese_tea|milk_tea' }, { amenity: 'cafe|fast_food', '~name': 'boba|bubble ?tea|奶茶|珍珠|tapioca|milk ?tea' }], [], // Google has no type for it: a paid source would find it by name
      { parts: { morning: 0.3, lunch: 1, afternoon: 1, dinner: 0.6, late: 0.4 }, effort: 1, has: ['dairy'], flavor: ['sweet'], color: ['yellow'], temp: 'cold', styles: ['playful', 'indulgent'],
        icon: 'k-bubble_tea', stand: 'g-matcha', draw: '一杯透明塑料杯的珍珠奶茶：杯底一层黑亮的珍珠，杯口封膜，一根粗吸管斜插，杯身一圈金线。' }),
    K('juice', 'drink', '果汁店', 'Juice bar', [{ amenity: 'cafe|fast_food|bar', cuisine: 'juice|smoothies?|acai|juice_bar|fresh_juice' }, { shop: 'juice' }, { amenity: 'cafe|fast_food', '~name': 'juice|smoothie|果汁' }], ['juice_shop', 'acai_shop'],
      { parts: { morning: 1, lunch: 1, afternoon: 1, dinner: 0.3 }, effort: 1, flavor: ['sour'], color: ['green'], temp: 'cold', styles: ['clean', 'playful'], icon: 'g-lemonade' }),
    K('dessert', 'eat', '甜品店', 'Dessert shop', [{ shop: 'pastry|patisserie|cake' }, { amenity: RC, cuisine: 'dessert|desserts|cake|cakes|crepes?|donuts?|doughnuts?|pastry|patisserie|chocolate|macarons?|churros|mochi|bingsu|shaved_ice|waffles?', not: { cuisine: 'coffee_shop|coffee|tea|bubble_tea' } }], ['dessert_shop', 'dessert_restaurant', 'pastry_shop', 'cake_shop', 'donut_shop'],
      { parts: { lunch: 0.3, afternoon: 1, dinner: 0.4, late: 0.8 }, effort: 1, has: ['dairy', 'gluten', 'egg'], flavor: ['sweet'], color: ['red', 'dark'], temp: 'cool', styles: ['indulgent', 'playful'], icon: 'g-chocolate-tart' }),
    K('ice_cream', 'eat', '冰淇淋', 'Ice cream', [{ amenity: 'ice_cream' }, { shop: 'ice_cream|frozen_yogurt' }, { amenity: RC, cuisine: 'ice_cream|gelato|frozen_yogurt|frozen_yoghurt|soft_serve|sorbet' }], ['ice_cream_shop'],
      { parts: { lunch: 0.4, afternoon: 1, dinner: 0.3, late: 0.7 }, effort: 1, has: ['dairy'], flavor: ['sweet'], color: ['white'], temp: 'cold', styles: ['playful', 'classic'], icon: 'g-pistachio-gelato' }),
    K('tea_house', 'drink', '茶馆', 'Tea house', [{ amenity: 'cafe', cuisine: 'tea|tea_house|teahouse|chinese_tea|matcha|chai' }, { amenity: 'cafe', '~name': '\\btea\\b|茶' }], ['tea_house'],
      { parts: { morning: 0.8, lunch: 0.8, afternoon: 1, dinner: 0.4 }, effort: 1, flavor: ['bitter', 'sweet'], color: ['green', 'yellow'], temp: 'hot', styles: ['quiet', 'classic'], icon: 'g-jasmine' }),
    // ---- eat, by cuisine ----
    K('japanese', 'eat', '日料', 'Japanese', [{ amenity: R_, cuisine: 'japanese|tonkatsu|yakitori|japanese_curry|donburi|teishoku|okonomiyaki|takoyaki|tempura|katsu|onigiri|bento' }], ['japanese_restaurant', 'tonkatsu_restaurant', 'yakitori_restaurant', 'japanese_curry_restaurant'],
      { parts: { lunch: 1, dinner: 1, late: 0.5 }, effort: 2, has: ['fish', 'soy'], flavor: ['salty'], color: ['dark'], temp: 'hot', styles: ['clean', 'quiet', 'classic'], icon: 'g-miso-soup-rice' }),
    K('korean', 'eat', '韩餐', 'Korean', [{ amenity: R_, cuisine: 'korean|korean_barbecue|korean_bbq|bibimbap|korean_fried_chicken' }], ['korean_restaurant', 'korean_barbecue_restaurant'],
      { parts: { lunch: 1, dinner: 1, late: 0.8 }, effort: 2, has: ['beef', 'pork', 'spicy', 'soy'], flavor: ['spicy', 'sweet'], color: ['red'], temp: 'hot', styles: ['share', 'bold', 'playful'], share: true, icon: 'g-kbbq' }),
    K('chinese', 'eat', '中餐馆', 'Chinese', [{ amenity: R_, cuisine: 'chinese|sichuan|sichuanese|szechuan|hunan|cantonese|shanghainese|beijing|dongbei|hakka|teochew|xinjiang|uyghur|yunnan|fujian|taiwanese|hong_kong|chinese_regional|chinese_american' }], ['chinese_restaurant', 'cantonese_restaurant', 'taiwanese_restaurant'],
      { parts: { lunch: 1, dinner: 1, late: 0.6 }, effort: 2, has: ['pork', 'soy'], flavor: ['salty', 'spicy'], color: ['red'], temp: 'hot', styles: ['share', 'classic', 'comforting'], share: true,
        icon: 'k-chinese', stand: 'g-mapo', draw: '一只白底红纹的中式外卖纸盒（带金属提手），盒口冒一点热气，旁边斜搁一双筷子。' }),
    K('thai', 'eat', '泰餐', 'Thai', [{ amenity: R_, cuisine: 'thai|isan|lao|laotian' }], ['thai_restaurant'],
      { parts: { lunch: 1, dinner: 1, late: 0.4 }, effort: 2, has: ['spicy', 'fish'], flavor: ['spicy', 'sour'], color: ['green'], temp: 'hot', styles: ['bold', 'comforting'], icon: 'g-green-curry' }),
    K('vietnamese', 'eat', '越南菜', 'Vietnamese', [{ amenity: R_, cuisine: 'vietnamese|pho|banh_mi|bánh_mì' }, { amenity: R_, '~name': '\\bpho\\b|phở' }], ['vietnamese_restaurant'],
      { parts: { morning: 0.4, lunch: 1, dinner: 1, late: 0.4 }, effort: 2, has: ['beef'], flavor: ['sour', 'salty'], color: ['green', 'white'], temp: 'hot', styles: ['comforting', 'classic'], icon: 'g-pho' }),
    K('indian', 'eat', '印度菜', 'Indian', [{ amenity: R_, cuisine: 'indian|north_indian|south_indian|pakistani|nepalese|nepali|bangladeshi|sri_lankan|punjabi|tandoori|biryani|dosa|himalayan' }], ['indian_restaurant', 'north_indian_restaurant', 'south_indian_restaurant', 'pakistani_restaurant'],
      { parts: { lunch: 1, dinner: 1, late: 0.4 }, effort: 2, has: ['dairy', 'spicy'], flavor: ['spicy', 'sweet'], color: ['yellow'], temp: 'hot', styles: ['comforting', 'bold', 'share'], icon: 'g-dal' }),
    K('italian', 'eat', '意大利菜', 'Italian', [{ amenity: R_, cuisine: 'italian|pasta|trattoria|osteria|italian_pizza' }], ['italian_restaurant'],
      { parts: { lunch: 1, dinner: 1 }, effort: 2, has: ['gluten', 'dairy'], flavor: ['sour', 'sweet'], color: ['red'], temp: 'hot', styles: ['classic', 'comforting'], icon: 'g-cacio-e-pepe' }),
    K('pizza', 'eat', '披萨', 'Pizza', [{ amenity: R_, cuisine: 'pizza' }, { amenity: R_, '~name': 'pizz' }], ['pizza_restaurant'],
      { parts: { lunch: 1, afternoon: 0.4, dinner: 1, late: 1 }, effort: 1, has: ['gluten', 'dairy'], flavor: ['salty', 'sour'], color: ['red'], temp: 'hot', styles: ['share', 'playful', 'classic'], share: true, icon: 'g-margherita' }),
    K('burger', 'eat', '汉堡炸鸡', 'Burgers & fried chicken', [{ amenity: R_, cuisine: 'burgers?|hamburgers?|chicken|fried_chicken|wings|chicken_wings|hot_dogs?|american_fast_food' }], ['hamburger_restaurant', 'chicken_restaurant', 'chicken_wings_restaurant', 'hot_dog_restaurant'],
      { parts: { lunch: 1, afternoon: 0.4, dinner: 1, late: 1 }, effort: 1, has: ['beef', 'gluten'], flavor: ['salty'], color: ['yellow'], temp: 'hot', styles: ['indulgent', 'playful'],
        icon: 'k-burger', stand: 'g-fries', draw: '一个侧面看去层次分明的汉堡：芝麻面包、生菜、番茄、肉饼、融化的芝士，插一根小旗签。' }),
    K('mexican', 'eat', '墨西哥菜', 'Mexican', [{ amenity: R_, cuisine: 'mexican|tex-mex|tex_mex|tacos?|burritos?|taqueria|latin_american|salvadoran|pupusas' }], ['mexican_restaurant', 'taco_restaurant', 'burrito_restaurant', 'tex_mex_restaurant'],
      { parts: { morning: 0.3, lunch: 1, dinner: 1, late: 0.8 }, effort: 1, has: ['spicy'], flavor: ['spicy', 'sour'], color: ['red'], temp: 'hot', styles: ['playful', 'bold'], icon: 'g-al-pastor' }),
    K('mediterranean', 'eat', '地中海·中东菜', 'Mediterranean', [{ amenity: R_, cuisine: 'mediterranean|greek|lebanese|turkish|middle_eastern|israeli|persian|iranian|moroccan|levantine|arab|syrian|kebab|doner|döner|falafel|shawarma|gyros?|souvlaki' }], ['mediterranean_restaurant', 'greek_restaurant', 'lebanese_restaurant', 'turkish_restaurant', 'middle_eastern_restaurant', 'falafel_restaurant', 'kebab_shop', 'shawarma_restaurant', 'gyro_restaurant'],
      { parts: { lunch: 1, dinner: 1, late: 0.8 }, effort: 1, has: ['gluten', 'sesame'], flavor: ['sour', 'salty'], color: ['green', 'yellow'], temp: 'warm', styles: ['share', 'classic', 'clean'], share: true, icon: 'g-mezze' }),
    K('seafood', 'eat', '海鲜', 'Seafood', [{ amenity: R_, cuisine: 'seafood|fish|oysters?|fish_and_chips|crab|lobster|crawfish|raw_bar' }], ['seafood_restaurant', 'oyster_bar_restaurant', 'fish_and_chips_restaurant'],
      { parts: { lunch: 0.8, dinner: 1 }, effort: 2, has: ['fish', 'shellfish'], flavor: ['salty'], color: ['white'], temp: 'cold', styles: ['classic', 'indulgent'], icon: 'g-whole-fish' }),
    K('grill', 'eat', '烤肉牛排', 'Steak & barbecue', [{ amenity: R_, cuisine: 'steak_house|steakhouse|steak|barbecue|bbq|grill|churrascaria|brazilian|argentinian|smokehouse' }], ['steak_house', 'barbecue_restaurant', 'brazilian_restaurant', 'bar_and_grill'],
      { parts: { lunch: 0.6, dinner: 1 }, effort: 2, has: ['beef', 'meat'], flavor: ['salty'], color: ['dark', 'red'], temp: 'hot', styles: ['indulgent', 'classic', 'share'], share: true, icon: 'g-steak-frites' }),
    K('french', 'eat', '法餐', 'French', [{ amenity: R_, cuisine: 'french|bistro|brasserie' }], ['french_restaurant', 'bistro'],
      { parts: { morning: 0.4, lunch: 1, dinner: 1 }, effort: 2, has: ['dairy', 'gluten'], flavor: ['sweet', 'salty'], color: ['yellow'], temp: 'warm', styles: ['classic', 'indulgent'], icon: 'g-onion-soup' }),
    K('salad', 'eat', '沙拉·轻食碗', 'Salads & bowls', [{ amenity: RC, cuisine: 'salad|salads|poke|bowls?|healthy|grain_bowl|acai_bowl' }, { amenity: R_, '~name': 'salad|poke|sweetgreen' }], ['salad_shop'],
      { parts: { morning: 0.3, lunch: 1, afternoon: 0.4, dinner: 0.5 }, effort: 1, flavor: ['sour'], color: ['green'], temp: 'cold', styles: ['clean', 'classic'], icon: 'g-chopped-salad' }),
    K('vegetarian', 'eat', '素食', 'Vegetarian', [{ amenity: RC, 'diet:vegetarian': 'only' }, { amenity: RC, 'diet:vegan': 'only' }, { amenity: R_, cuisine: 'vegetarian|vegan|plant_based' }], ['vegetarian_restaurant', 'vegan_restaurant'],
      { parts: { lunch: 1, dinner: 1 }, effort: 2, flavor: ['bitter', 'sour'], color: ['green'], temp: 'warm', styles: ['clean', 'quiet'], icon: 'g-broccoli-rabe' }),
    K('brunch', 'eat', '早午餐', 'Brunch & diner', [{ amenity: RC, cuisine: 'breakfast|brunch|diner|pancakes?|american_breakfast' }], ['breakfast_restaurant', 'brunch_restaurant', 'diner'],
      { parts: { morning: 1, lunch: 1, afternoon: 0.3, late: 0.2 }, effort: 1, has: ['egg', 'dairy', 'gluten'], flavor: ['sweet', 'salty'], color: ['yellow'], temp: 'warm', styles: ['indulgent', 'comforting'], icon: 'g-pancakes' }),
    K('deli', 'eat', '三明治·贝果', 'Deli & bagels', [{ shop: 'deli' }, { amenity: RC, cuisine: 'sandwich|sandwiches|bagels?|deli|delicatessen|sub|subs|hoagies?|wraps?' }], ['deli', 'sandwich_shop', 'bagel_shop'],
      { parts: { morning: 0.8, lunch: 1, afternoon: 0.5 }, effort: 1, has: ['gluten'], flavor: ['salty'], color: ['yellow'], temp: 'cool', styles: ['classic', 'playful'], icon: 'g-bagel' }),
    K('bakery', 'eat', '面包房', 'Bakery', [{ shop: 'bakery' }, { amenity: RC, cuisine: 'bakery|bread|boulangerie|viennoiserie' }], ['bakery'],
      { parts: { morning: 1, lunch: 0.4, afternoon: 0.8 }, effort: 1, has: ['gluten', 'dairy', 'egg'], flavor: ['sweet'], color: ['yellow'], temp: 'warm', styles: ['classic', 'comforting'], icon: 'g-croissant' }),
    K('food_hall', 'eat', '美食广场', 'Food hall', [{ amenity: 'food_court' }, { amenity: 'marketplace', cuisine: '.+' }], ['food_court'],
      { parts: { lunch: 1, afternoon: 0.4, dinner: 1, late: 0.4 }, effort: 2, flavor: ['salty', 'sweet'], color: ['yellow'], temp: 'warm', styles: ['share', 'playful', 'adventurous'], share: true,
        icon: 'k-food_hall', stand: 'a-night-market', draw: '室内美食广场的一个小摊柜台：顶上一排挂灯泡，柜台上并排摆三四样不同的小吃（一碗面、一串烤物、一份甜点）。' }),
    // ---- drink, the general ones ----
    K('cocktail_bar', 'drink', '鸡尾酒吧', 'Cocktail bar', [{ amenity: 'bar|pub|nightclub|restaurant', 'drink:cocktail': 'yes|served|only' }, { amenity: 'bar|pub', cocktails: 'yes' }, { amenity: 'bar|pub', cuisine: 'cocktails?' }, { amenity: 'bar|pub', '~name': 'cocktail|mixolog|speakeasy|tiki' }], ['cocktail_bar', 'lounge_bar'],
      { parts: { dinner: 1, late: 1 }, effort: 2, alcohol: true, flavor: ['bitter', 'sour'], color: ['red'], temp: 'cold', styles: ['signature', 'indulgent', 'classic'], icon: 'a-cocktail-bar' }),
    K('wine_bar', 'drink', '葡萄酒吧', 'Wine bar', [{ amenity: 'bar|pub', 'drink:wine': 'yes|served|only' }, { amenity: 'bar|pub|restaurant', cuisine: 'wine|wine_bar' }, { amenity: 'bar|pub', '~name': '\\bwine|\\bvino\\b|\\bvin\\b|enoteca|cave à vin|vinoteca' }], ['wine_bar'],
      { parts: { afternoon: 0.3, dinner: 1, late: 1 }, effort: 2, alcohol: true, flavor: ['sour'], color: ['red', 'white'], temp: 'cool', styles: ['quiet', 'classic'], icon: 'a-wine-bar' }),
    K('pub', 'drink', '酒馆·啤酒', 'Pub & beer', [{ amenity: 'pub|biergarten' }, { amenity: 'bar', microbrewery: 'yes' }, { craft: 'brewery', amenity: 'bar|pub|restaurant' }, { amenity: 'bar', '~name': 'tap ?room|brew|beer|ale ?house|tavern' }], ['pub', 'irish_pub', 'beer_garden', 'brewpub', 'gastropub', 'sports_bar', 'brewery'],
      { parts: { afternoon: 0.4, dinner: 1, late: 1 }, effort: 2, alcohol: true, has: ['gluten'], flavor: ['bitter'], color: ['yellow', 'dark'], temp: 'cool', styles: ['share', 'classic', 'comforting'], share: true, icon: 'g-stout' }),
    K('bar', 'drink', '酒吧', 'Bar', [{ amenity: 'bar' }], ['bar'],
      { parts: { dinner: 1, late: 1 }, effort: 2, alcohol: true, flavor: ['bitter'], color: ['dark'], temp: 'cold', styles: ['classic', 'signature'], icon: 'a-speakeasy' }),
    K('cafe', 'drink', '咖啡馆', 'Café', [{ amenity: 'cafe' }, { shop: 'coffee', 'cuisine': 'coffee_shop|coffee' }], ['cafe', 'coffee_shop'],
      { parts: { morning: 1, lunch: 0.6, afternoon: 1, dinner: 0.4, late: 0.2 }, effort: 1, flavor: ['bitter'], color: ['dark'], temp: 'hot', styles: ['classic', 'quiet'], icon: 'g-flat-white' }),
    // the restaurant whose cuisine is not written down: last of all, and with nothing on it for the chart to hold to
    K('restaurant', 'eat', '餐馆', 'Restaurant', [{ amenity: 'restaurant' }], ['restaurant'],
      { parts: { lunch: 1, dinner: 1, late: 0.3 }, effort: 2, flavor: [], color: [], temp: 'warm', styles: ['classic'],
        icon: 'k-restaurant', stand: 'a-dinner-party', draw: '一只盖着圆顶银盖的餐盘，盖顶一个小提钮，盘边一副刀叉，盖下漏出一缕热气。' }),

    // ---- go ----
    K('park', 'go', '公园', 'Park', [{ leisure: 'park' }], ['park', 'city_park'],
      { parts: { morning: 1, lunch: 1, afternoon: 1, dinner: 0.5, late: 0.15 }, effort: 2, inside: false, el: 'wood', wel: 'earth', color: ['green'], styles: ['quiet', 'clean', 'comforting'],
        icon: 'k-park', stand: 'a-picnic', draw: '圆形徽章里：一棵圆冠大树，树下一张铸铁长椅，一盏老式路灯，白天的淡蓝天和一小片草地。' }),
    K('garden', 'go', '花园·植物园', 'Garden', [{ leisure: 'garden' }], ['botanical_garden', 'garden'],
      { parts: { morning: 1, lunch: 1, afternoon: 1, dinner: 0.3 }, effort: 2, inside: false, el: 'wood', wel: 'earth', color: ['green'], styles: ['quiet', 'clean', 'classic'], icon: 'a-botanical' }),
    K('waterfront', 'go', '水边', 'Waterfront', [{ man_made: 'pier' }, { leisure: 'marina|beach_resort' }, { natural: 'beach' }], ['marina', 'beach', 'fishing_pier'],
      { parts: { morning: 1, lunch: 1, afternoon: 1, dinner: 0.7, late: 0.3 }, effort: 2, inside: false, el: 'water', wel: 'water', color: ['dark'], styles: ['quiet', 'clean'], icon: 'a-water-walk' }),
    K('viewpoint', 'go', '观景点', 'Viewpoint', [{ tourism: 'viewpoint' }], ['observation_deck', 'scenic_spot'],
      { parts: { morning: 0.6, lunch: 0.8, afternoon: 1, dinner: 1, late: 0.4 }, effort: 2, inside: false, el: 'fire', wel: 'air', color: ['red'], styles: ['quiet', 'signature', 'adventurous'], icon: 'a-rooftop' }),
    K('ferry', 'go', '渡轮', 'Ferry', [{ amenity: 'ferry_terminal' }], ['ferry_terminal'],
      { parts: { morning: 1, lunch: 1, afternoon: 1, dinner: 0.6 }, effort: 2, inside: false, el: 'water', wel: 'water', color: ['dark'], styles: ['adventurous', 'quiet'], icon: 'a-ferry' }),
    K('museum', 'go', '博物馆', 'Museum', [{ tourism: 'museum' }], ['museum', 'art_museum', 'history_museum'],
      { parts: { morning: 0.6, lunch: 1, afternoon: 1, dinner: 0.3 }, effort: 2, el: 'metal', wel: 'air', color: ['white'], styles: ['quiet', 'classic'], icon: 'a-museum' }),
    K('gallery', 'go', '画廊', 'Gallery', [{ tourism: 'gallery' }, { amenity: 'arts_centre' }, { shop: 'art' }], ['art_gallery', 'art_studio', 'cultural_center'],
      { parts: { lunch: 1, afternoon: 1, dinner: 0.5 }, effort: 2, el: 'metal', wel: 'air', color: ['white'], styles: ['classic', 'adventurous'], icon: 'a-gallery' }),
    K('aquarium', 'go', '水族馆', 'Aquarium', [{ tourism: 'aquarium' }], ['aquarium'],
      { parts: { morning: 0.5, lunch: 1, afternoon: 1 }, effort: 2, el: 'water', wel: 'water', color: ['dark'], styles: ['quiet', 'playful'], icon: 'a-aquarium' }),
    K('cinema', 'go', '电影院', 'Cinema', [{ amenity: 'cinema' }], ['movie_theater'],
      { parts: { lunch: 0.6, afternoon: 1, dinner: 1, late: 0.8 }, effort: 1, el: 'water', wel: 'water', color: ['dark'], styles: ['comforting', 'quiet', 'indulgent'], icon: 'a-late-movie' }),
    K('theatre', 'go', '剧场', 'Theatre', [{ amenity: 'theatre' }], ['performing_arts_theater', 'opera_house', 'concert_hall'],
      { parts: { afternoon: 0.5, dinner: 1, late: 0.4 }, effort: 2, el: 'fire', wel: 'fire', color: ['red'], styles: ['classic', 'signature'],
        icon: 'k-theatre', stand: 'a-comedy', draw: '一座小舞台的拱形台框，两边垂着红丝绒大幕，台口正中挂一对一哭一笑的金色面具。' }),
    K('live_music', 'go', '现场音乐', 'Live music', [{ amenity: 'music_venue' }], ['live_music_venue'],
      { parts: { dinner: 1, late: 1 }, effort: 4, el: 'fire', wel: 'fire', color: ['red'], styles: ['adventurous', 'bold'], icon: 'a-live-show' }),
    K('nightclub', 'go', '夜店', 'Club', [{ amenity: 'nightclub' }], ['night_club'],
      { parts: { dinner: 0.3, late: 1 }, effort: 5, alcohol: true, el: 'fire', wel: 'fire', color: ['red'], styles: ['bold', 'playful'], icon: 'a-dance' }),
    K('karaoke', 'go', 'KTV 包厢', 'Karaoke', [{ amenity: 'karaoke_box' }, { leisure: 'karaoke' }, { amenity: 'bar|restaurant|pub', karaoke: 'yes|only' }, { amenity: 'bar|restaurant', '~name': 'karaoke|ktv|カラオケ' }], ['karaoke'],
      { parts: { afternoon: 0.5, dinner: 1, late: 1 }, effort: 4, el: 'fire', wel: 'fire', color: ['red'], styles: ['playful', 'share', 'bold'], share: true, icon: 'a-karaoke' }),
    K('bowling', 'go', '保龄球', 'Bowling', [{ leisure: 'bowling_alley' }], ['bowling_alley'],
      { parts: { lunch: 0.6, afternoon: 1, dinner: 1, late: 0.6 }, effort: 3, el: 'earth', wel: 'fire', color: ['yellow'], styles: ['playful', 'share'], share: true, icon: 'a-bowling' }),
    K('arcade', 'go', '电玩城', 'Arcade', [{ leisure: 'amusement_arcade' }], ['video_arcade', 'amusement_center'],
      { parts: { lunch: 1, afternoon: 1, dinner: 1, late: 0.5 }, effort: 3, el: 'fire', wel: 'fire', color: ['red'], styles: ['playful', 'indulgent', 'share'], share: true, icon: 'a-arcade' }),
    K('escape_room', 'go', '密室逃脱', 'Escape room', [{ leisure: 'escape_game' }], [], // Google has no type of its own for it
      { parts: { lunch: 0.6, afternoon: 1, dinner: 1, late: 0.4 }, effort: 3, el: 'metal', wel: 'air', color: ['white'], styles: ['adventurous', 'playful', 'share'], share: true,
        icon: 'k-escape_room', stand: 'a-arcade', draw: '一把古铜钥匙插在一只带三圈密码转盘的铁挂锁上，锁身刻细花纹。' }),
    K('climbing', 'go', '攀岩馆', 'Climbing gym', [{ leisure: 'sports_centre|fitness_centre|climbing', sport: 'climbing|bouldering' }, { sport: 'climbing|bouldering', '~name': 'climb|boulder|攀岩' }], ['adventure_sports_center'],
      { parts: { morning: 1, lunch: 1, afternoon: 1, dinner: 0.6 }, effort: 5, el: 'wood', wel: 'fire', color: ['green'], styles: ['bold', 'adventurous'], icon: 'a-climb' }),
    K('yoga', 'go', '瑜伽·普拉提', 'Yoga & pilates', [{ sport: 'yoga|pilates' }, { leisure: 'fitness_centre|sports_centre', '~name': 'yoga|pilates|瑜伽' }], ['yoga_studio'],
      { parts: { morning: 1, lunch: 0.8, afternoon: 0.8, dinner: 0.8 }, effort: 3, el: 'wood', wel: 'earth', color: ['green'], styles: ['clean', 'quiet'],
        icon: 'k-yoga', stand: 'a-spa', draw: '一卷半展开的瑜伽垫，垫上压一块瑜伽砖，砖边搭一条叠好的毛巾。' }),
    K('pool', 'go', '游泳馆', 'Swimming pool', [{ leisure: 'swimming_pool|sports_centre|water_park', sport: 'swimming', not: { access: 'private|no|members' } }, { leisure: 'swimming_pool', access: 'yes|public|customers|permissive' }], ['swimming_pool'],
      { parts: { morning: 1, lunch: 1, afternoon: 1, dinner: 0.5 }, effort: 4, el: 'water', wel: 'water', color: ['dark'], styles: ['clean', 'bold'], icon: 'a-swim' }),
    K('gym', 'go', '健身房', 'Gym', [{ leisure: 'fitness_centre' }, { leisure: 'sports_centre', sport: 'fitness|weightlifting|boxing|crossfit|martial_arts' }], ['gym', 'fitness_center'],
      { parts: { morning: 1, lunch: 0.8, afternoon: 1, dinner: 0.8, late: 0.2 }, effort: 4, el: 'fire', wel: 'fire', color: ['red'], styles: ['bold', 'clean'],
        icon: 'k-gym', stand: 'a-run', draw: '一只铸铁壶铃立在一小块木地板上，把手缠一圈皮条，旁边斜靠一根跳绳。' }),
    K('spa', 'go', '水疗·汗蒸', 'Spa & sauna', [{ leisure: 'sauna|spa' }, { amenity: 'public_bath|spa' }, { shop: 'beauty', beauty: 'spa|facial|skin_care|day_spa|wellness' }, { shop: 'beauty', not: { beauty: 'nails|hair|tanning|waxing|eyelashes|brows|tattoo|makeup' } }], ['spa', 'sauna', 'massage_spa', 'wellness_center', 'skin_care_clinic'],
      { parts: { lunch: 0.8, afternoon: 1, dinner: 1, late: 0.4 }, effort: 1, el: 'water', wel: 'water', color: ['dark'], styles: ['indulgent', 'comforting', 'quiet'], icon: 'a-spa' }),
    K('massage', 'go', '按摩', 'Massage', [{ shop: 'massage' }, { amenity: 'massage' }, { healthcare: 'massage' }], ['massage'],
      { parts: { lunch: 1, afternoon: 1, dinner: 1, late: 0.5 }, effort: 1, el: 'earth', wel: 'earth', color: ['yellow'], styles: ['comforting', 'quiet', 'indulgent'], icon: 'a-massage' }),
    K('nails', 'go', '美甲', 'Nails', [{ shop: 'beauty', beauty: 'nails' }, { shop: 'nails|nail_salon' }, { shop: 'beauty', '~name': '\\bnails?\\b|美甲' }], ['nail_salon'],
      { parts: { lunch: 1, afternoon: 1, dinner: 0.6 }, effort: 1, el: 'fire', wel: 'air', color: ['red'], styles: ['indulgent', 'playful', 'signature'], icon: 'a-manicure' }),
    K('hair', 'go', '理发·吹造型', 'Hair', [{ shop: 'hairdresser|barber' }], ['hair_salon', 'barber_shop', 'beauty_salon'],
      { parts: { morning: 0.6, lunch: 1, afternoon: 1, dinner: 0.5 }, effort: 1, el: 'metal', wel: 'air', color: ['white'], styles: ['signature', 'indulgent'], icon: 'a-blowout' }),
    K('bookstore', 'go', '书店', 'Bookshop', [{ shop: 'books' }], ['book_store'],
      { parts: { morning: 0.6, lunch: 1, afternoon: 1, dinner: 0.6, late: 0.2 }, effort: 1, el: 'metal', wel: 'air', color: ['white'], styles: ['quiet', 'classic'], icon: 'a-bookstore' }),
    K('library', 'go', '图书馆', 'Library', [{ amenity: 'library' }], ['library'],
      { parts: { morning: 1, lunch: 1, afternoon: 1, dinner: 0.4 }, effort: 1, el: 'metal', wel: 'air', color: ['white'], styles: ['quiet', 'clean'], icon: 'a-bookstore' }),
    K('market', 'go', '市集', 'Market', [{ amenity: 'marketplace' }], ['market', 'farmers_market', 'flea_market'],
      { parts: { morning: 1, lunch: 1, afternoon: 0.6, dinner: 0.6, late: 0.4 }, effort: 3, inside: false, el: 'earth', wel: 'earth', color: ['yellow'], styles: ['playful', 'adventurous', 'share'], share: true, icon: 'a-farmers-market' }),
    K('mall', 'go', '商场', 'Mall', [{ shop: 'mall|department_store' }], ['shopping_mall', 'department_store'],
      { parts: { morning: 0.4, lunch: 1, afternoon: 1, dinner: 0.6 }, effort: 3, el: 'earth', wel: 'earth', color: ['yellow'], styles: ['indulgent', 'playful'],
        icon: 'k-mall', stand: 'a-thrift', draw: '三只叠在一起的纸质购物袋，丝带提手，袋口露出一角包装纸。' }),
    K('thrift', 'go', '古着·二手', 'Thrift & vintage', [{ shop: 'second_hand|charity|vintage' }], ['thrift_store'],
      { parts: { lunch: 1, afternoon: 1, dinner: 0.3 }, effort: 3, el: 'metal', wel: 'air', color: ['white'], styles: ['adventurous', 'playful', 'signature'], icon: 'a-thrift' }),
    K('flowers', 'go', '花店·植物', 'Flowers & plants', [{ shop: 'florist|garden_centre' }], ['florist', 'garden_center'],
      { parts: { morning: 0.8, lunch: 1, afternoon: 1, dinner: 0.3 }, effort: 1, el: 'wood', wel: 'earth', color: ['green'], styles: ['quiet', 'playful', 'comforting'], icon: 'a-flower-market' }),
    K('worship', 'go', '寺庙·教堂', 'Temple or church', [{ amenity: 'place_of_worship' }], ['church', 'buddhist_temple', 'hindu_temple', 'mosque', 'synagogue', 'shinto_shrine'],
      { parts: { morning: 1, lunch: 1, afternoon: 0.8, dinner: 0.3 }, effort: 1, el: 'earth', wel: 'earth', color: ['yellow'], styles: ['quiet', 'comforting'],
        icon: 'k-worship', stand: 'a-museum', draw: '一扇拱形彩色玻璃窗，窗台上点着一支蜡烛（不画任何一种宗教的标志）。' }),
    // staying in is no place: the engine decides it (its own stay-in entries, s-*), and this kind only names it here
    K('stay', 'go', '在家', 'Stay in', [], [],
      { parts: { morning: 1, lunch: 1, afternoon: 1, dinner: 1, late: 1 }, effort: 1, styles: ['quiet', 'comforting'], icon: 's-earth' })
  ];
  var BY_ID = {}; KINDS.forEach(function (k) { BY_ID[k.id] = k; });

  /* ---------- how far ----------
     What is left in them (0 to 1, the engine's energy) says how far to look; the owner set the distances (12-22): under half, within
     3 km; about half, 5 km; full, 10 km and more, "只要好就行" (as long as it is good: distance hardly counts, how good the place is
     leads). The thresholds are the engine's own (ENERGY.stay 0.15, ENERGY.near 0.4). Distances are straight lines from where they
     stand. Up to 2 km a place is given in minutes on foot (1.3 times the straight line, at 80 metres a minute); beyond that in rough
     minutes by car or train (a guess: 8 minutes of getting going, then 3 minutes a kilometre, about 20 km an hour door to door). */
  var RADIUS = [ // [most energy for this row, metres, what it means]
    [0.15, 0, 'almost empty: stay in, look nowhere'],
    [0.40, 3000, 'under half: within 3 km, and distance counts as effort'],
    [0.70, 5000, 'about half: within 5 km, distance still counts as effort'],
    [1.00, 10000, 'full: 10 km, distance hardly counts, the better place leads']
  ];
  var RADIUS_UNASKED = 3000; // energy not asked: the circle fetched in full
  var FULL = 0.7; // above this, energy is "full"
  var WALK = { detour: 1.3, perMin: 80, most: 2000 }, RIDE = { start: 8, perKm: 3 };
  function radiusFor(energy) {
    var e = typeof energy === 'number' && isFinite(energy) ? (energy < 0 ? 0 : energy > 1 ? 1 : energy) : null;
    if (e === null) return RADIUS_UNASKED;
    for (var i = 0; i < RADIUS.length; i++) if (e <= RADIUS[i][0]) return RADIUS[i][1];
    return RADIUS[RADIUS.length - 1][1];
  }
  function walkMinutes(m) { return Math.max(1, Math.round(m * WALK.detour / WALK.perMin)); }
  function rideMinutes(m) { return Math.round((RIDE.start + RIDE.perKm * m / 1000) / 5) * 5; } // rough, to five minutes
  function travel(m) { return m <= WALK.most ? { walk: true, min: walkMinutes(m) } : { walk: false, min: rideMinutes(m) }; }

  /* ---------- geometry ---------- */
  var RAD = Math.PI / 180;
  function round3(x) { return Math.round(x * 1000) / 1000; }
  function distance(lat1, lon1, lat2, lon2) { // metres, haversine
    var dLat = (lat2 - lat1) * RAD, dLon = (lon2 - lon1) * RAD, a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * RAD) * Math.cos(lat2 * RAD) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 6371008.8 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }
  function bearing(lat1, lon1, lat2, lon2) { // degrees from north, clockwise, 0 to 360
    var y = Math.sin((lon2 - lon1) * RAD) * Math.cos(lat2 * RAD), x = Math.cos(lat1 * RAD) * Math.sin(lat2 * RAD) - Math.sin(lat1 * RAD) * Math.cos(lat2 * RAD) * Math.cos((lon2 - lon1) * RAD);
    return (Math.atan2(y, x) / RAD + 360) % 360;
  }
  var DIR8 = [['north', '北'], ['northeast', '东北'], ['east', '东'], ['southeast', '东南'], ['south', '南'], ['southwest', '西南'], ['west', '西'], ['northwest', '西北']];
  function dirWords(b) { var d = DIR8[Math.round(b / 45) % 8]; return { en: d[0], zh: d[1] }; }

  /* ---------- the Overpass request ---------- */
  var QUERY_KEYS = ['amenity', 'shop', 'leisure', 'tourism', 'man_made', 'natural', 'craft', 'sport', 'healthcare'];
  function wanted(kinds) { // key -> list of value patterns, from the kinds' own rules (only the keys that name what a place is)
    var out = {}, list = kinds || KINDS;
    list.forEach(function (k) {
      (typeof k === 'string' ? BY_ID[k] : k).osm.forEach(function (alt) {
        for (var i = 0; i < QUERY_KEYS.length; i++) { var key = QUERY_KEYS[i]; if (alt[key] && !(key === 'sport' && (alt.leisure || alt.amenity))) { (out[key] = out[key] || []).push(alt[key]); break; } }
      });
    });
    for (var key in out) { var seen = {}; out[key] = out[key].join('|').split('|').filter(function (v) { if (seen[v]) return false; seen[v] = 1; return true; }); }
    return out;
  }
  /* One request, three bounded parts: (1) every kind, named, within CIRCLE (3 km): all of the first half kilometre (at most 300) and at most
     300 more from the rest of the circle; (2) beyond the circle and out to the radius asked (10 km at most), only places worth a trip and
     notable enough to have a Wikidata or Wikipedia entry (TRIP), at most 200. The public Overpass asks an app to stay under about 10,000
     requests and 1 GB a day in all, so the far ring is kept to what a full day would travel for. */
  var NEAR_RING = 500, NEAR_MOST = 300, FAR_MOST = 300, CIRCLE = 3000, TRIP_MOST = 200, TIMEOUT = 25;
  var TRIP = { tourism: 'museum|gallery|viewpoint|aquarium', leisure: 'park|garden', amenity: 'theatre|music_venue|arts_centre|marketplace|restaurant|cafe|bar|pub' };
  function overpassQuery(lat, lon, radius, kinds) {
    var la = round3(lat), lo = round3(lon), r = Math.round(radius), c = Math.min(r, CIRCLE), w = wanted(kinds), near = Math.min(c, NEAR_RING), lines = [], trip = [], key;
    for (key in w) lines.push('  nwr["' + key + '"~"^(' + w[key].join('|') + ')$"]["name"](around:' + c + ',' + la + ',' + lo + ');');
    var q = '/* todays-sign: places near a card */\n[out:json][timeout:' + TIMEOUT + '];\n(\n' + lines.join('\n') + '\n)->.all;\n' +
      'nwr.all(around:' + near + ',' + la + ',' + lo + ')->.near;\n.near out center tags ' + NEAR_MOST + ';\n' +
      '(.all; - .near;)->.far;\n.far out center tags ' + FAR_MOST + ';\n';
    if (r <= c) return q;
    for (key in TRIP) ['wikidata', 'wikipedia'].forEach(function (n) { trip.push('  nwr["' + key + '"~"^(' + TRIP[key] + ')$"]["name"]["' + n + '"](around:' + r + ',' + la + ',' + lo + ');'); });
    return q + '(\n' + trip.join('\n') + '\n)->.trip;\n(.trip; - .all;)->.ring;\n.ring out center tags ' + TRIP_MOST + ';\n';
  }

  /* ---------- reading the answer ---------- */
  var RX = {};
  function rx(p, anywhere) { var k = (anywhere ? '~' : '=') + p; return RX[k] || (RX[k] = new RegExp(anywhere ? p : '^(?:' + p + ')$', 'i')); }
  function valueMatch(tags, key, pattern) {
    var v = tags[key]; if (v === undefined || v === null || v === '') return false;
    var parts = String(v).split(';'); for (var i = 0; i < parts.length; i++) if (rx(pattern).test(parts[i].trim())) return true;
    return false;
  }
  function altMatch(tags, name, alt) {
    var any = false;
    for (var key in alt) {
      if (key === 'not') continue; any = true;
      if (key === '~name') { if (!name || !rx(alt[key], true).test(name)) return false; }
      else if (!valueMatch(tags, key, alt[key])) return false;
    }
    if (alt.not) for (var nk in alt.not) if (valueMatch(tags, nk, alt.not[nk])) return false;
    return any;
  }
  function kindOf(tags) {
    var name = tags.name || '';
    for (var i = 0; i < KINDS.length; i++) for (var j = 0; j < KINDS[i].osm.length; j++) if (altMatch(tags, name, KINDS[i].osm[j])) return KINDS[i];
    return null;
  }
  var KEEP_TAGS = ['cuisine', 'diet:vegetarian', 'diet:vegan', 'diet:halal', 'diet:kosher', 'diet:gluten_free', 'diet:lactose_free', 'opening_hours', 'website', 'contact:website', 'phone', 'contact:phone', 'wikidata', 'wikipedia', 'amenity', 'shop', 'leisure', 'tourism', 'sport', 'access', 'fee', 'wheelchair'];
  /* How good a place is, 0 to 1. OpenStreetMap has no ratings, so this is a STAND-IN, not a rating: a place counts as better the more of
     these it has: an entry in Wikidata or Wikipedia (it is notable), a website, its opening hours, a phone, its cuisine or a kind more
     particular than "restaurant", "café" or "bar", and its name in more than one language. A paid source with real ratings supplies its own
     (providers.google.quality) and the scoring does not change. */
  var GENERAL = { restaurant: 1, cafe: 1, bar: 1 };
  function osmQuality(t, k) {
    var q = 0, langs = 0, key;
    for (key in t) if (/^name:[a-z]{2,3}(-[A-Za-z]+)?$/.test(key)) langs++;
    if (t.wikidata || t.wikipedia) q += 0.35;
    if (t.website || t['contact:website']) q += 0.15;
    if (t.opening_hours) q += 0.15;
    if (t.phone || t['contact:phone']) q += 0.1;
    if (t.cuisine || (k && !GENERAL[k.id])) q += 0.15;
    if (langs >= 1) q += 0.1;
    return Math.round(q * 100) / 100;
  }
  function parse(json, lat, lon) {
    var els = json && json.elements || [], out = [], seenId = {}, seenNear = {};
    for (var i = 0; i < els.length; i++) {
      var el = els[i], t = el.tags || {}, name = (t.name || '').trim();
      if (!name) continue; // a place with no name cannot be pointed to
      var id = (el.type || 'node').charAt(0) + el.id; if (seenId[id]) continue; seenId[id] = 1;
      if (/^(private|no)$/.test(t.access || '') || t['disused'] === 'yes' || /^(closed|off)$/i.test(t.opening_hours || '')) continue;
      var plat = el.lat !== undefined ? el.lat : el.center && el.center.lat, plon = el.lon !== undefined ? el.lon : el.center && el.center.lon;
      if (typeof plat !== 'number' || typeof plon !== 'number') continue;
      var k = kindOf(t); if (!k) continue;
      var dupe = k.id + '|' + name.toLowerCase().replace(/\s+/g, ' ') + '|' + Math.round(plat * 2000) + '|' + Math.round(plon * 2000); // the same name and kind within about fifty metres: one place mapped twice
      if (seenNear[dupe]) continue; seenNear[dupe] = 1;
      var tags = {}; KEEP_TAGS.forEach(function (key) { if (t[key] !== undefined) tags[key] = t[key]; });
      var d = typeof lat === 'number' ? distance(lat, lon, plat, plon) : null;
      out.push({ id: id, name: name, nameZh: t['name:zh'] || t['name:zh-Hans'] || t['name:zh-Hant'] || '', nameEn: t['name:en'] || '', kind: k.id, lat: plat, lon: plon,
        dist: d === null ? null : Math.round(d), bearing: d === null ? null : Math.round(bearing(lat, lon, plat, plon)), hours: t.opening_hours || '', tags: tags,
        quality: osmQuality(t, k), qualityFrom: 'osm-stand-in', notable: !!(t.wikidata || t.wikipedia) });
    }
    out.sort(function (a, b) { return (a.dist - b.dist) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0); });
    return out;
  }

  /* ---------- opening hours ----------
     A small reader for the common forms of OSM's opening_hours: 24/7; days (Mo-Fr, Sa,Su, Fr-Mo); several time spans
     (08:00-12:00,13:00-17:00); spans past midnight (18:00-02:00, 24:00, 26:00); 'off' and 'closed'; month spans in front
     (Apr-Oct); sunrise and sunset, taken as about 06:30 and 18:00 (and unknown near those); rules after ';' override
     earlier ones for the days they name, rules after ',' add to them; PH and SH rules are skipped; after '||' only the
     first part is read. Gives true (open), false (shut) or null (cannot tell). */
  var WD = { mo: 1, tu: 2, we: 3, th: 4, fr: 5, sa: 6, su: 0 }, MON = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
  var SUN = { rise: 390, set: 1080, doubt: 90 }; // minutes of the day; within `doubt` of either, a span that uses them cannot be told
  function minutesOf(s, end) {
    s = s.trim().toLowerCase();
    if (/^(sunrise|dawn)/.test(s)) return { m: SUN.rise, sun: true };
    if (/^(sunset|dusk)/.test(s)) return { m: SUN.set, sun: true };
    var m = /^(\d{1,2})(?::|\.|h)?(\d{2})?$/.exec(s); if (!m) return null;
    var h = +m[1], mi = m[2] ? +m[2] : 0; if (mi > 59 || h > 48) return null;
    return { m: h * 60 + mi };
  }
  function parseSpans(s) { // "08:00-12:00,13:00-02:00" -> [{a, b, sun}] (b may pass 1440); null if it cannot be read
    var out = [], parts = s.split(','), i;
    for (i = 0; i < parts.length; i++) {
      var p = parts[i].trim(); if (!p) continue;
      var plus = /\+$/.test(p); if (plus) p = p.slice(0, -1);
      var ab = p.split('-'); if (ab.length > 2) { var j = p.search(/\)-/); if (j < 0) return null; ab = [p.slice(0, j + 1), p.slice(j + 2)]; }
      var a = minutesOf(ab[0].replace(/[()]/g, '')); if (!a) return null;
      var b = ab.length > 1 ? minutesOf(ab[1].replace(/[()]/g, '')) : plus ? { m: 1440, open: true } : null; if (!b) return null;
      var bm = b.m <= a.m ? b.m + 1440 : b.m; // past midnight
      out.push({ a: a.m, b: bm, sun: !!(a.sun || b.sun), openEnd: !!(plus || b.open) });
    }
    return out;
  }
  function parseDays(s) { // "Mo-Fr,Su" -> {0..6: true}; null if it is not a day list
    var out = {}, parts = s.split(','), i;
    for (i = 0; i < parts.length; i++) {
      var p = parts[i].trim().toLowerCase(); if (!p) continue;
      var m = /^(mo|tu|we|th|fr|sa|su)(?:\s*-\s*(mo|tu|we|th|fr|sa|su))?$/.exec(p); if (!m) return null;
      var a = WD[m[1]], b = m[2] ? WD[m[2]] : a, d = a;
      for (var n = 0; n < 7; n++) { out[d] = true; if (d === b) break; d = (d + 1) % 7; }
    }
    return out;
  }
  function parseMonths(s) { // "Apr-Oct" or "Dec 24" -> {months: {}, day: n|null}; null if it is not that
    var m = /^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)(?:\s*-\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec))?(?:\s+(\d{1,2}))?$/i.exec(s.trim());
    if (!m) return null;
    var a = MON[m[1].toLowerCase()], b = m[2] ? MON[m[2].toLowerCase()] : a, out = {}, d = a;
    for (var n = 0; n < 12; n++) { out[d] = true; if (d === b) break; d = (d + 1) % 12; }
    return { months: out, day: m[3] ? +m[3] : null };
  }
  function parseRule(r) { // one rule -> {days: {}|null (all), months, day, spans: []|null(off), skip}; or null if unreadable
    var s = r.trim(); if (!s) return { skip: true };
    s = s.replace(/"[^"]*"/g, ' ').replace(/\s+/g, ' ').trim(); // comments say nothing a clock can read
    if (!s) return null;
    var low = s.toLowerCase();
    if (/^(ph|sh)\b/.test(low) || /^(mo|tu|we|th|fr|sa|su)\b[^;]*\b(ph|sh)\b/.test(low) && !/^(mo|tu|we|th|fr|sa|su)(\s*[-,]\s*(mo|tu|we|th|fr|sa|su))*\s*,\s*(ph|sh)\b/.test(low)) return { skip: true };
    low = low.replace(/,\s*(ph|sh)\b/g, ''); // "Sa,Su,PH 10:00-14:00": the holidays are skipped, the days kept
    var rule = { days: null, months: null, day: null, spans: [] }, rest = low, m;
    m = /^((?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)(?:\s*-\s*(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec))?(?:\s+\d{1,2}\b)?)\s*:?\s*/.exec(rest);
    if (m) { var mo = parseMonths(m[1]); if (!mo) return null; rule.months = mo.months; rule.day = mo.day; rest = rest.slice(m[0].length); }
    m = /^((?:mo|tu|we|th|fr|sa|su)\b(?:\s*[-,]\s*(?:mo|tu|we|th|fr|sa|su)\b)*)\s*:?\s*/.exec(rest);
    if (m) { rule.days = parseDays(m[1]); if (!rule.days) return null; rest = rest.slice(m[0].length); }
    rest = rest.trim();
    if (rest === '' && (rule.days || rule.months)) return { days: rule.days, months: rule.months, day: rule.day, spans: [{ a: 0, b: 1440 }] }; // "Mo-Fr" alone: open those days, hours not given
    if (/^(off|closed)$/.test(rest)) { rule.spans = null; return rule; }
    if (/^open$/.test(rest)) { rule.spans = [{ a: 0, b: 1440 }]; return rule; }
    rest = rest.replace(/\s+(open)$/, '');
    if (/^24\/7$/.test(rest)) { rule.spans = [{ a: 0, b: 1440 }]; return rule; }
    var sp = parseSpans(rest.replace(/\s+/g, '')); if (!sp || !sp.length) return null;
    rule.spans = sp; return rule;
  }
  function splitRules(s) { // ';' separates rules that override; ',' between a time and a day separates rules that add
    var out = [], hard = s.split(';');
    hard.forEach(function (h, i) {
      var soft = h.split(/,(?=\s*(?:mo|tu|we|th|fr|sa|su|ph|sh|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\b)/i), prev = '';
      soft.forEach(function (x, j) {
        // "Sa,Su 10:00-14:00" is one rule: a comma between two day names is a list, not a new rule
        if (j > 0 && !/\d|off|closed|24\/7/i.test(prev)) { out[out.length - 1].text += ',' + x; prev = out[out.length - 1].text; return; }
        out.push({ text: x, add: j > 0 }); prev = x;
      });
    });
    return out;
  }
  function openAt(hours, date) {
    if (typeof hours !== 'string') return null;
    var s = hours.split('||')[0].trim(); if (!s) return null;
    if (/^24\/7$/.test(s)) return true;
    if (/^(off|closed)$/i.test(s)) return false;
    var parts = splitRules(s), rules = [], i;
    for (i = 0; i < parts.length; i++) { var r = parseRule(parts[i].text); if (!r) return null; if (r.skip) continue; r.add = parts[i].add; rules.push(r); }
    if (!rules.length) return null;
    var t = date.getHours() * 60 + date.getMinutes(), sun = false;
    function applies(r, d) { // does rule r speak for the day d (a Date)
      if (r.months && !r.months[d.getMonth()]) return false;
      if (r.day !== null && r.day !== undefined && d.getDate() !== r.day) return false;
      return !r.days || !!r.days[d.getDay()];
    }
    function spansFor(d) { // the spans in force on day d, by the override rule; null where no rule speaks for that day
      var got = null;
      rules.forEach(function (r) { if (!applies(r, d)) return; if (!r.add || got === null) got = r.spans ? r.spans.slice() : []; else if (r.spans) got = got.concat(r.spans); });
      return got;
    }
    var today = spansFor(date), y = new Date(date.getTime()); y.setDate(y.getDate() - 1); var yest = spansFor(y), open = false;
    (today || []).forEach(function (sp) { if (t >= sp.a && t < sp.b) { open = true; if (sp.sun && (Math.abs(t - sp.a) < SUN.doubt || Math.abs(t - sp.b) < SUN.doubt)) sun = true; } });
    (yest || []).forEach(function (sp) { if (sp.b > 1440 && t + 1440 < sp.b) open = true; }); // a span that ran past midnight
    if (sun) return null; // a day not named by any rule is shut, as OSM reads it
    if (!open) { // shut by a sunset span near its edge is not sure either
      var near = (today || []).some(function (sp) { return sp.sun && (Math.abs(t - sp.a) < SUN.doubt || Math.abs(t - sp.b) < SUN.doubt); });
      if (near) return null;
    }
    return open;
  }

  /* ---------- the engine's pieces ---------- */
  function engineOf(E) {
    if (E) return E;
    if (root.TSEngine) return root.TSEngine;
    if (typeof require === 'function') { try { return require('./engine.js'); } catch (err) { return null; } }
    return null;
  }
  var WEIGHT = { user: 60, natal: 15, today: 25 }; // the engine's WEIGHT
  var TODAY_SPLIT = { lever: 0.45, dir: 0.30, lean: 0.25 }; // how the twenty-five for today are shared: the slot's lever, the lucky direction, the transits' lean
  var PRIOR = 6; // the engine's PRIOR: one old unit is six of the new
  var MARGIN = { go: 13.2, eat: 9.6, drink: 9.6 }; // the engine's MARGIN: how far under the best a thing may stand and still be chosen. Here it is the spread of the day's own tie-break
  var UNKNOWN_HOURS = 3; // a place whose hours cannot be read loses three of a hundred
  var COCKTAIL = { great: 5, celebrating: 5, restless: 5, calm: 3, tired: 1.5, low: 0 }; // the engine's cocktailW by mood: how much a drinking place weighs at night, over 3
  var EFFORT_STYLE = { bold: 1, adventurous: 1, share: 0.7, playful: 0.5, signature: 0.3, classic: 0, indulgent: -0.2, clean: -0.4, comforting: -1, quiet: -1 };
  var MEATS = ['pork', 'beef', 'chicken', 'lamb', 'meat', 'fish', 'shellfish'];
  function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function carried(styles, list) { var n = 0; for (var i = 0; i < (list || []).length && n < 2; i++) if (styles.indexOf(list[i]) >= 0) n++; return n; }
  function energyShare(e) { return e === null || e === undefined ? 0 : 0.5 + 0.4 * clamp01(1 - e / 0.4); } // the engine's energyShare
  function halfOf(part) { return part === 'dinner' || part === 'late' ? 'night' : 'day'; }
  function yes(v) { return /^(yes|only)$/i.test(v || ''); }
  function blocked(k, place, R) { // the diet, as the engine's blocked(); a place that says it caters for the diet is let through
    R = R || {}; var t = place && place.tags || {}, has = function (x) { return k.has.indexOf(x) >= 0; }, any = function (l) { return l.some(has); };
    var veg = yes(t['diet:vegetarian']) || yes(t['diet:vegan']), vegan = yes(t['diet:vegan']);
    if (R.alcohol && k.alcohol) return true;
    if (R.vegan && !vegan && (any(MEATS) || has('egg') || has('dairy'))) return true;
    if (R.vegetarian && !veg && any(MEATS)) return true;
    if (R.pork && !veg && !yes(t['diet:halal']) && !yes(t['diet:kosher']) && (has('pork') || has('meat'))) return true;
    if (R.beef && !veg && (has('beef') || has('meat'))) return true;
    if (R.seafood && !veg && (has('fish') || has('shellfish'))) return true;
    if (R.nuts && (has('nuts') || has('sesame'))) return true;
    if (R.gluten && !yes(t['diet:gluten_free']) && has('gluten')) return true;
    if (R.dairy && !vegan && !yes(t['diet:lactose_free']) && has('dairy')) return true;
    if (R.spicy && (has('spicy') || k.flavor[0] === 'spicy')) return true;
    return false;
  }
  function leanOfDay(E, card, natal) { // how today's transits lean (the engine's leanOfDay, which it does not export)
    try {
      var p = card.person, ctx = card.ctx, T = E.transitsOf(p, ctx, natal || E.planets(p.jd)), home = E.mod(ctx.moonSign - p.sunSign, 12) + 1, out = {}, h, row, k;
      if (!T || T.length < 13 || !E.TR_STYLE) return null;
      for (h = 1; h <= 12; h++) { row = T[h] && E.TR_STYLE[h] ? E.TR_STYLE[h][h === home ? 'h' : T[h].tone] : null; if (row) for (k in row) out[k] = (out[k] || 0) + row[k]; }
      return out;
    } catch (err) { return null; }
  }
  var LUCK_BEARING = { East: 90, South: 180, West: 270, North: 0 };
  function luckyDir(E, card) { // today's lucky direction as a compass bearing; {centre: true} for earth (stay close); null where it cannot be had
    try { var L = E.todayLuck(card.person, card.ctx); if (!L || !L.dir) return null; if (L.dir.angle === null || L.dir.angle === undefined) return { centre: true, en: L.dir.en, zh: L.dir.zh }; return { b: LUCK_BEARING[L.dir.en], en: L.dir.en.toLowerCase(), zh: L.dir.zh }; }
    catch (err) { return null; }
  }
  function dirScore(lucky, place, radius) { // 0 to 1: a quarter of the compass round the lucky direction is full, a further eighth fades out
    if (!lucky) return 0.5;
    if (lucky.centre) return clamp01(1 - place.dist / Math.max(radius, 1));
    if (place.dist < 60) return 0.5; // too close for a bearing to mean anything
    var d = Math.abs(((place.bearing - lucky.b) % 360 + 540) % 360 - 180);
    return d <= 45 ? 1 : d >= 67.5 ? 0 : (67.5 - d) / 22.5;
  }
  function levelOf(k, slot, at, west) { // the slot's lever, as the engine's leverOf: got over most
    var got = 0, most = 0, fl = k.flavor, co = k.color;
    function flavor(f, w) { most += w; if (!f) return; if (fl[0] === f) got += w; else if (fl.indexOf(f) > 0) got += w * 0.6; }
    function colour(c, w) { most += w; if (!c) return; if (co.indexOf(c) >= 0) got += w * (co[0] === c ? 1 : 0.7); }
    if (slot === 'go') { most += 5; if ((west ? k.wel : k.el) === at.luckyEl) got += 5; }
    else if (slot === 'eat') { flavor(at.flavor, 5); most += 1.5; if (k.temp === at.temp) got += 1.5; else if ({ hot: 'warm', warm: 'hot', cool: 'cold', cold: 'cool' }[k.temp] === at.temp) got += 0.5; colour(at.color, 1); }
    else { flavor(at.luckyFlavor, 2.5); colour(at.luckyTag, 4.5); }
    return most ? got / most : 0.5;
  }
  function effortOfKind(k) { if (k.effort) return k.effort; var s = 3; k.styles.forEach(function (x) { s += EFFORT_STYLE[x] || 0; }); return s < 1 ? 1 : s > 5 ? 5 : s; }
  function travelEffort(dist, radius, full) { var f = Math.min(1, dist / Math.max(radius, 1)); return full ? 0.3 * f : 2 * f; } // the edge of the circle is two more points of effort; with a full tank, hardly any
  var QUALITY = { prior: 4, full: 0.85 }; // how much how good a place is weighs: four points of a hundred at any energy; with a full tank it is most of what energy means (85%, the rest is nearness)

  /* ---------- the pick ----------
     input: { card: the engine's drawn card (drawCard), restrictions: the diet (as given to the engine), natal: planets (optional) }
     places: from parse() (each with dist and bearing from the person)
     ctx: { at: Date of the turn, radius (optional: radiusFor(card.energy)), engine (optional: TSEngine), have (optional: ids that have a picture),
            debug (optional: also give back every candidate ranked, and every place set aside with the gate that did it) }
     Gives back { go, eat, drink, radius, stayIn, lucky, counts }. A slot is null where nothing near passes the gates: the card then keeps its own
     pick for that slot, as it is today. */
  function pick(input, places, ctx) {
    ctx = ctx || {}; input = input || {};
    var E = engineOf(ctx.engine), card = input.card, out = { go: null, eat: null, drink: null, radius: 0, stayIn: false, lucky: null, counts: { go: 0, eat: 0, drink: 0 } };
    if (!card || !card.ctx || !card.attrs) return out;
    var e = card.energy === undefined ? null : card.energy, radius = ctx.radius !== undefined ? ctx.radius : radiusFor(e), at = ctx.at || new Date(), part = card.ctx.part, mood = card.mood || 'calm';
    out.radius = radius;
    if (radius <= 0 || card.stayIn) { out.stayIn = true; return out; } // nothing left in them: the card stays in, as the engine said
    if (!places || !places.length || !E) return out;
    var R = input.restrictions || {}, noAlc = card.noAlcohol || (E.alcoholRule ? E.alcoholRule([card.age], R, mood, part) : 'time'), at0 = card.attrs, west = at0.system === 'west';
    var moodStyles = (E.MOODS && E.MOODS[mood] ? E.MOODS[mood].styles : []), es = energyShare(e), target = e === null ? null : 1 + 4 * e, share = mood === 'celebrating' ? 0.5 : -1.5;
    var lean = leanOfDay(E, card, input.natal), lucky = luckyDir(E, card), person = card.person ? card.person.key : '', seed = [person, card.ctx.key, halfOf(part), mood].join('|');
    var hash = E.hash || function (s) { var h = 0x811c9dc5; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0; } return h >>> 0; };
    out.lucky = lucky;
    var low = e !== null && e <= 0.4, full = e !== null && e > FULL; // with little left, nothing that takes more than two (the engine's ENERGY.easy); with a full tank, the better place leads
    var goByEngine = card.picks && card.picks.go;
    var scored = { go: [], eat: [], drink: [] }, left = ctx.debug ? [] : null;
    function out_(pl, why) { if (left) left.push({ id: pl.id, name: pl.name, kind: pl.kind, dist: pl.dist, gate: why }); }
    places.forEach(function (pl) {
      var k = BY_ID[pl.kind]; if (!k || k.id === 'stay') return;
      var slot = k.slot, pw = k.parts[part] || 0;
      if (slot === 'go' && goByEngine && goByEngine.kind === 'stay') return out_(pl, 'stay in'); // the engine said stay in: it is not argued with
      if (!pw) return out_(pl, 'hour'); // not at this time of day
      if (pl.dist === null || pl.dist > radius) return out_(pl, 'too far');
      if (k.alcohol && noAlc) return out_(pl, 'alcohol: ' + noAlc);
      if (blocked(k, pl, R)) return out_(pl, 'diet');
      if (low && slot === 'go' && effortOfKind(k) > 2) return out_(pl, 'energy');
      var tv = travel(pl.dist), arrive = new Date(at.getTime() + tv.min * 60000), stay = new Date(arrive.getTime() + 30 * 60000);
      var o1 = openAt(pl.hours, arrive), o2 = openAt(pl.hours, stay);
      if (o1 === false || o2 === false) return out_(pl, 'shut'); // shut when they would get there, or soon after
      var open = o1 === true && o2 === true ? true : null;
      // what they said: sixty
      var fit = moodStyles.length ? carried(k.styles, moodStyles) / Math.min(2, moodStyles.length) : 0.5;
      if (k.share) fit += share < 0 ? -0.5 : 0.25;
      fit = clamp01(fit);
      var effort = Math.min(5, effortOfKind(k) + travelEffort(pl.dist, radius, full)), efit = 0.5, qual = typeof pl.quality === 'number' ? clamp01(pl.quality) : 0.3, near = 1 - Math.min(1, pl.dist / Math.max(radius, 1));
      if (full) efit = QUALITY.full * qual + (1 - QUALITY.full) * near; // "只要好就行": with a full tank, how good the place is leads and distance hardly counts
      else if (target !== null) efit = slot === 'go' ? 1 - Math.abs(effort - target) / 4 : 1 - (Math.max(0, effort - target) + 0.25 * Math.max(0, target - effort)) / 4;
      efit = clamp01(efit);
      var user = target === null ? fit : (1 - es) * fit + es * efit;
      // the chart they were born with: fifteen
      var natal = 0.65 * carried(k.styles, at0.styles) / 2 + 0.35 * carried(k.styles, at0.chapterStyles) / 2;
      // today: twenty-five
      var lv = levelOf(k, slot, at0, west), ds = dirScore(lucky, pl, radius), ln = 0.5;
      if (lean) { var sum = 0; k.styles.forEach(function (x) { sum += lean[x] || 0; }); ln = clamp01(0.5 + sum / 3); }
      var today = TODAY_SPLIT.lever * lv + TODAY_SPLIT.dir * ds + TODAY_SPLIT.lean * ln;
      var taste = WEIGHT.user * user + WEIGHT.natal * natal + WEIGHT.today * today;
      var hourW = k.alcohol && (part === 'dinner' || part === 'late') ? pw * (COCKTAIL[mood] === undefined ? 3 : COCKTAIL[mood]) / 3 : pw;
      var priors = PRIOR * hourW - (open === null ? UNKNOWN_HOURS : 0) + (full ? 0 : QUALITY.prior * qual);
      var tie = MARGIN[slot] * (hash(seed + '|' + pl.id) / 4294967296); // the day's own choice among near equals: a number of the place's own, so a place that does not win never moves the one that does
      scored[slot].push({ pl: pl, k: k, open: open, tv: tv, total: taste + priors + tie,
        parts: { mood: WEIGHT.user * (target === null ? fit : (1 - es) * fit), energy: target === null ? 0 : WEIGHT.user * es * (full ? (1 - QUALITY.full) * near : efit),
          quality: full ? WEIGHT.user * es * QUALITY.full * qual : QUALITY.prior * qual, natal: WEIGHT.natal * natal, lever: WEIGHT.today * TODAY_SPLIT.lever * lv, dir: WEIGHT.today * TODAY_SPLIT.dir * ds, lean: WEIGHT.today * TODAY_SPLIT.lean * ln },
        score: { user: user, natal: natal, today: today, taste: taste, priors: priors, tie: tie } });
    });
    if (left) { out.left = left; out.ranked = {}; SLOTS.forEach(function (s) { out.ranked[s] = scored[s].slice().sort(function (a, b) { return b.total - a.total; }).map(function (c) { return { id: c.pl.id, name: c.pl.name, kind: c.k.id, dist: c.pl.dist, bearing: c.pl.bearing, open: c.open, quality: c.pl.quality, notable: !!c.pl.notable, total: Math.round(c.total * 10) / 10, parts: c.parts, score: c.score }; }); }); }
    SLOTS.forEach(function (slot) {
      var list = scored[slot]; out.counts[slot] = list.length; if (!list.length) return;
      var best = list[0];
      for (var i = 1; i < list.length; i++) { var c = list[i]; if (c.total > best.total + 1e-9 || Math.abs(c.total - best.total) <= 1e-9 && c.pl.id < best.pl.id) best = c; }
      out[slot] = slotOf(best, list, card, lucky, low, ctx.have, full);
    });
    return out;
  }

  /* ---------- words ---------- */
  var MOOD_WORD = { great: ['great', '很好'], calm: ['calm', '平静'], tired: ['tired', '累'], low: ['low', '低落'], restless: ['restless', '躁'], celebrating: ['celebrating', '想庆祝'] }; // as the engine says them ('You said {M}.')
  var STYLE_WORD = { quiet: ['quiet', '安静'], clean: ['light and clean', '清爽'], comforting: ['comforting', '暖和、不折腾'], bold: ['bold', '带劲'], adventurous: ['something new', '新鲜'], playful: ['playful', '好玩'],
    share: ['good with company', '适合有人一起'], indulgent: ['a treat', '是犒劳'], signature: ['a house favourite', '有招牌'], classic: ['a classic', '经典、不出错'] };
  var FLAVOR_WORD = { sour: ['sour', '酸'], bitter: ['bitter', '苦'], sweet: ['sweet', '甜'], spicy: ['spicy', '辣'], salty: ['salty', '咸'] };
  var COLOR_WORD = { green: ['green', '青绿'], red: ['red', '朱红'], yellow: ['ochre', '赭黄'], white: ['moon white', '月白'], dark: ['ink blue', '墨蓝'] };
  var EL_WORD = { wood: ['Wood', '木'], fire: ['Fire', '火'], earth: ['Earth', '土'], metal: ['Metal', '金'], water: ['Water', '水'], air: ['Air', '风'] };
  function howFar(tv) { return tv.walk ? [tv.min + ' minutes’ walk', '走 ' + tv.min + ' 分钟'] : ['about ' + tv.min + ' minutes by car or train', '坐车约 ' + tv.min + ' 分钟']; } // a ride is a rough guess (RIDE), and is said with "about"
  function why(best, list, card, lucky, low, full) { // the one reason that set this place apart from the others in its slot, in both languages
    var keys = ['dir', 'lever', 'mood', 'energy', 'natal', 'quality'], mean = {}, adv = {}, top = null;
    keys.forEach(function (k) { var s = 0; list.forEach(function (c) { s += c.parts[k]; }); mean[k] = s / list.length; adv[k] = best.parts[k] - mean[k]; if (adv[k] > 0.5 && (top === null || adv[k] > adv[top])) top = k; });
    var k = best.k, at = card.attrs, far = howFar(best.tv), m = MOOD_WORD[card.mood] || MOOD_WORD.calm, rough = best.tv.walk ? ['', ''] : [' (a rough guess)', '（粗估）'];
    if (low && best.k.slot === 'go' || low && top === 'energy') return { en: 'Not much left in you: this one is ' + far[0] + '.', zh: '劲不多，挑了近的：' + far[1] + '就到。' };
    if (top === 'quality' || full && best.pl.notable && top !== 'dir') {
      if (best.pl.notable) return { en: 'A well-known place, ' + far[0] + rough[0] + '.', zh: '有名的地方，' + far[1] + rough[1] + '。' };
      return { en: 'The best-documented of its kind near you (hours, website and all): ' + far[0] + rough[0] + '.', zh: '这一类里资料最全、看着最靠谱的一家：' + far[1] + rough[1] + '。' };
    }
    if (top === 'dir' && lucky && !lucky.centre && dirScore(lucky, best.pl, 1) >= 1) return { en: far[0][0].toUpperCase() + far[0].slice(1) + rough[0] + ' toward today’s lucky direction, ' + lucky.en + '.', zh: '往今天的幸运方位' + lucky.zh + (best.tv.walk ? '' : '，') + far[1] + rough[1] + '。' };
    if (top === 'dir' && lucky && lucky.centre) return { en: 'Today favours staying close: ' + far[0] + '.', zh: '今天宜就近：' + far[1] + '就到。' };
    if (top === 'lever') {
      if (k.slot === 'eat' && at.flavor && k.flavor.indexOf(at.flavor) >= 0) return { en: 'Today’s flavour is ' + FLAVOR_WORD[at.flavor][0] + ': ' + k.en.toLowerCase() + ', ' + far[0] + '.', zh: '今天宜吃' + FLAVOR_WORD[at.flavor][1] + '的：' + k.zh + '，' + far[1] + '。' };
      if (k.slot === 'drink' && at.luckyTag && k.color.indexOf(at.luckyTag) >= 0) return { en: 'Today’s lucky colour is ' + COLOR_WORD[at.luckyTag][0] + ', and so is this: ' + far[0] + '.', zh: '今天的幸运色是' + COLOR_WORD[at.luckyTag][1] + '，这一杯也是：' + far[1] + '。' };
      if (k.slot === 'go' && at.luckyEl && (k.el === at.luckyEl || k.wel === at.luckyEl)) return { en: 'Today’s lucky element is ' + EL_WORD[at.luckyEl][0] + ', and a ' + k.en.toLowerCase() + ' is ' + EL_WORD[at.luckyEl][0] + ': ' + far[0] + '.', zh: '今天的幸运五行是' + EL_WORD[at.luckyEl][1] + '，' + k.zh + '属' + EL_WORD[at.luckyEl][1] + '：' + far[1] + '。' };
    }
    var st = k.styles.filter(function (s) { return (card.mood && ((MOOD_STYLES[card.mood] || []).indexOf(s) >= 0)) && STYLE_WORD[s]; })[0];
    if ((top === 'mood' || top === null) && st) return { en: 'You said ' + m[0] + ', and this one is ' + STYLE_WORD[st][0] + ': ' + far[0] + '.', zh: '你说' + m[1] + '，' + (k.slot === 'go' ? '这里' : '这家') + STYLE_WORD[st][1] + '：' + far[1] + '。' };
    if (top === 'energy') return { en: 'About the effort you have in you today: ' + far[0] + '.', zh: '跟你今天剩的劲刚好：' + far[1] + '。' };
    if (top === 'natal') return { en: 'Your own chart leans this way: ' + far[0] + '.', zh: '你本命盘偏爱这一类：' + far[1] + '。' };
    return { en: 'You said ' + m[0] + ': ' + far[0] + '.', zh: '你说' + m[1] + '：' + far[1] + '。' };
  }
  var MOOD_STYLES = { great: ['signature', 'playful'], calm: ['quiet', 'clean'], tired: ['comforting', 'quiet'], low: ['comforting'], restless: ['bold', 'adventurous'], celebrating: ['playful', 'share', 'indulgent'] }; // the engine's MOODS styles, for the words when no engine is at hand
  function iconOf(k, have) { return !have || have[k.icon] ? k.icon : k.stand; }
  function slotOf(best, list, card, lucky, low, have, full) {
    var pl = best.pl, k = best.k, dw = dirWords(pl.bearing), far = howFar(best.tv);
    return { id: pl.id, name: pl.name, nameZh: pl.nameZh || '', nameEn: pl.nameEn || '', kind: k.id, kindZh: k.zh, kindEn: k.en, lat: pl.lat, lon: pl.lon,
      dist: pl.dist, walk: best.tv.walk ? best.tv.min : null, ride: best.tv.walk ? null : best.tv.min, bearing: pl.bearing, dir: dw, lucky: lucky && !lucky.centre ? dirScore(lucky, pl, 1) >= 1 : false, open: best.open,
      quality: pl.quality, qualityFrom: pl.qualityFrom || '', notable: !!pl.notable, icon: iconOf(k, have), alcohol: k.alcohol,
      note: { zh: k.zh + ' · ' + far[1] + ' · ' + dw.zh, en: k.en + ' · ' + far[0] + ' · ' + dw.en },
      why: why(best, list, card, lucky, low, full), score: best.score };
  }
  function title(slotPick, lang) { if (!slotPick) return ''; return lang === 'zh' ? slotPick.nameZh || slotPick.name : slotPick.nameEn || slotPick.name; }

  /* ---------- what the page keeps ----------
     With the turned card, for the card day only: the chosen place itself (a public place and its public position), how far it was and which
     way, and the words. Never the person's own position. */
  function keep(res) {
    if (!res) return null; var out = { v: 1 }, any = false;
    SLOTS.forEach(function (s) { var p = res[s]; if (!p) return; any = true; out[s] = { id: p.id, name: p.name, nameZh: p.nameZh, nameEn: p.nameEn, kind: p.kind, dist: p.dist, walk: p.walk, ride: p.ride, bearing: p.bearing, dir: p.dir, lucky: p.lucky, icon: p.icon, alcohol: p.alcohol, note: p.note, why: p.why, from: 'OpenStreetMap' }; });
    return any ? out : null;
  }
  /* The kept places laid over a drawn card, for the page: each kept slot's pick becomes the picture that stands for its kind (one of hers),
     carrying the place's name and its note, so that the card's own words and pictures need no other change. */
  function overlay(card, kept, E, have) {
    E = engineOf(E); if (!card || !kept || !card.picks || !E) return card;
    var list = (E.GEN || []).concat(E.DO || []), byId = {}; list.forEach(function (it) { byId[it.id] = it; });
    SLOTS.forEach(function (s) {
      var p = kept[s]; if (!p) return; var k = BY_ID[p.kind]; if (!k) return;
      var icon = have && !have[p.icon] ? k.stand : p.icon, base = byId[icon] || byId[k.stand] || card.picks[s], it = {}, key;
      if (!base) return;
      for (key in base) it[key] = base[key];
      it.id = byId[icon] ? icon : base.id; it.kind = s === 'go' ? 'do' : s; it.en = p.nameEn || p.name; it.zh = p.nameZh || p.name; it.nEn = p.note.en; it.nZh = p.note.zh;
      it.has = k.has.slice(); it.styles = k.styles.slice(); it.flavor = k.flavor.slice(); it.color = k.color.length ? k.color.slice() : base.color; it.near = p;
      if (k.el) { it.el = k.el; it.wel = k.wel; }
      card.picks[s] = it;
    });
    card.nearby = kept;
    return card;
  }

  /* ---------- providers ----------
     provider.search(lat, lon, radius, kinds) -> Promise of normalised places (parse()). lat and lon are the person's own; a provider sends them
     on rounded to three decimals, and works distances out here from the unrounded ones. */
  var OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
  var CACHE = {}; // in memory only, for this page's life: rounded position, radius and day -> the answer
  function overpassSearch(lat, lon, radius, kinds, opt) {
    opt = opt || {};
    var q = overpassQuery(lat, lon, radius, kinds), key = round3(lat) + ',' + round3(lon) + '|' + radius + '|' + (opt.day || '');
    if (CACHE[key]) return CACHE[key].then(function (json) { return parse(json, lat, lon); });
    var fetchFn = opt.fetch || (typeof fetch === 'function' ? fetch : null);
    if (!fetchFn) return Promise.reject(new Error('no fetch'));
    var urls = opt.urls || OVERPASS, ms = opt.timeout || 20000;
    function ask(i) {
      var ctl = typeof AbortController === 'function' ? new AbortController() : null, timer = ctl ? setTimeout(function () { ctl.abort(); }, ms) : null;
      return fetchFn(urls[i], { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' }, body: 'data=' + encodeURIComponent(q), signal: ctl ? ctl.signal : undefined, credentials: 'omit', referrerPolicy: 'origin' })
        .then(function (r) { if (timer) clearTimeout(timer); if (!r.ok) throw new Error('overpass ' + r.status); return r.json(); })
        .catch(function (err) { if (timer) clearTimeout(timer); if (i + 1 < urls.length) return ask(i + 1); throw err; });
    }
    var p = ask(0); CACHE[key] = p; p.catch(function () { delete CACHE[key]; });
    return p.then(function (json) { return parse(json, lat, lon); });
  }
  /* Google Places API (New), Nearby Search: written down for when a paid source is wanted; not called, no key here.
     POST https://places.googleapis.com/v1/places:searchNearby, header X-Goog-Api-Key and X-Goog-FieldMask
     (places.id,places.displayName,places.location,places.types,places.primaryType,places.regularOpeningHours,places.servesVegetarianFood,...),
     body { includedTypes: [...at most 50...], maxResultCount: 20 (the most it gives), rankPreference: 'DISTANCE',
     locationRestriction: { circle: { center: { latitude, longitude }, radius } } }. Twenty results a request: one request a slot, three a card. */
  function googleTypes(slot) { var out = []; KINDS.forEach(function (k) { if ((!slot || k.slot === slot)) k.google.forEach(function (g) { if (out.indexOf(g) < 0) out.push(g); }); }); return out; }
  function googleKindOf(types) { // a Google result's types -> our kind: the first kind (in our order) that names one of them
    for (var i = 0; i < KINDS.length; i++) for (var j = 0; j < KINDS[i].google.length; j++) if ((types || []).indexOf(KINDS[i].google[j]) >= 0) return KINDS[i];
    return null;
  }
  /* ---------- asking for the position ----------
     ask(nav, cb): the phone's own dialog, once, with no gesture needed. Where the browser says the location is refused (Permissions API:
     'denied') nothing is asked, as no dialog could come; where it is already allowed, the position comes with no dialog. cb(err, fix): err is
     'none' (no geolocation here), 'denied', 'timeout' or 'unavailable'; fix is { lat, lon }, to be used at once and not kept. */
  var GEO = { enableHighAccuracy: false, timeout: 8000, maximumAge: 600000 }; // a rough fix is enough; eight seconds; one up to ten minutes old will do
  function ask(nav, cb) {
    nav = nav || (typeof navigator !== 'undefined' ? navigator : null);
    var said = false, say = function (err, fix) { if (!said) { said = true; cb(err, fix); } };
    if (!nav || !nav.geolocation || typeof nav.geolocation.getCurrentPosition !== 'function') return say('none');
    function call() {
      try {
        nav.geolocation.getCurrentPosition(function (p) { say(null, { lat: p.coords.latitude, lon: p.coords.longitude }); },
          function (e) { say(e && e.code === 1 ? 'denied' : e && e.code === 3 ? 'timeout' : 'unavailable'); }, GEO);
      } catch (err) { say('unavailable'); }
    }
    var perm = null;
    try { perm = nav.permissions && typeof nav.permissions.query === 'function' ? nav.permissions.query({ name: 'geolocation' }) : null; } catch (err) { perm = null; }
    if (perm && typeof perm.then === 'function') perm.then(function (s) { if (s && s.state === 'denied') say('denied'); else call(); }, call);
    else call();
  }

  var providers = {
    overpass: { name: 'OpenStreetMap (Overpass)', search: overpassSearch, query: overpassQuery, quality: function (place) { return place && typeof place.quality === 'number' ? place.quality : osmQuality(place && place.tags || {}, place && BY_ID[place.kind]); } }, // set by parse(), from all the tags
    google: { name: 'Google Places (New), not enabled', types: googleTypes, kindOf: googleKindOf,
      // real ratings, where a paid source is used: rating (1 to 5) and userRatingCount (both Nearby Search Enterprise fields): a good mark
      // from many people counts for most. Written down, not used.
      quality: function (place) { var r = place && place.rating, n = place && place.userRatingCount || 0; if (typeof r !== 'number') return 0.3; return Math.round(clamp01((r - 3) / 2) * clamp01(Math.log(n + 1) / Math.log(500)) * 100) / 100; },
      search: function () { return Promise.reject(new Error('Google Places is not enabled: it needs a key and is paid')); } }
  };

  var api = {
    KINDS: KINDS, kind: function (id) { return BY_ID[id] || null; }, SLOTS: SLOTS, RADIUS: RADIUS, RADIUS_UNASKED: RADIUS_UNASKED, WALK: WALK, TODAY_SPLIT: TODAY_SPLIT, MARGIN: MARGIN,
    radiusFor: radiusFor, walkMinutes: walkMinutes, rideMinutes: rideMinutes, travel: travel, FULL: FULL, CIRCLE: CIRCLE, TRIP: TRIP, QUALITY: QUALITY, osmQuality: osmQuality, round3: round3, distance: distance, bearing: bearing, dirWords: dirWords,
    overpassQuery: overpassQuery, wanted: wanted, kindOf: kindOf, parse: parse, openAt: openAt,
    blocked: blocked, dirScore: dirScore, luckyDir: luckyDir, pick: pick, title: title, keep: keep, overlay: overlay, iconOf: iconOf,
    providers: providers, googleTypes: googleTypes, googleKindOf: googleKindOf, halfOf: halfOf, ask: ask, GEO: GEO
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TSNearby = api;
})(typeof window !== 'undefined' ? window : this);
