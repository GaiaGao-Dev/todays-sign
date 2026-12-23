/* Today's Sign: real places near the person (TSNearby).
 *
 * The three picture cards say where to go, what to eat and what to drink. With this module, and once the person has
 * let the page use their location, each says it of a real place nearby: the kind of place is chosen by the card's own
 * rules (what they said 60, the chart 40), and among the places of that kind and the others around them, by how far
 * they are, which way they lie from the person (today's lucky direction), and whether they are open.
 *
 * It stands alone: one object on window (TSNearby), or module.exports under Node. No dependencies. It reads the card
 * that the engine has already drawn (TSEngine.drawCard) and a few of the engine's tables; it never changes them.
 *
 *   KINDS                       the kinds of place, for the three slots (go, eat, drink)
 *   radiusFor(energy)           how far to look, by what they have left
 *   readTile(bytes, layers)     a map tile (Mapbox Vector Tile) -> its named points
 *   parse(json, lat, lon)       OSM elements -> normalised places, each with its kind
 *   openAt(hours, date)         OSM opening_hours at a moment: true, false, or null (unknown)
 *   pick(input, places, ctx)    one place for each slot, or null where the card keeps its own pick
 *   titles(place, zh, en)       the two lines written large under a card: its name once, the one on its sign always among them
 *   lacking(card, kept)         the slots of a turned card that still want a place, and the kinds that will do for each
 *   search(opt)                 one person's search, for as long as the page is open: the position, the tiles, the opening
 *                               hours, the pick. What goes wrong is told (state, why, miss), never passed over
 *   overlay(card, kept, E, have) lays kept places over a drawn card, for the page
 *   ask(nav, cb)                the phone's own location dialog, no gesture needed
 *   SOURCES                     where the places come from; each source has a switch (on)
 *
 * Where the places come from (OpenStreetMap, by three doors; SOURCES below has the addresses, the terms and the switches):
 * public map tiles, which hold every shop and place with its name and its kind, a square of about two kilometres at a time;
 * and, once a person has asked for their cards, one question to Nominatim about the few places that lead, for their opening
 * hours, which no tile has. The public Overpass server that was asked at first (until 12-22) is overloaded and turns apps
 * away: the shop names never came. It is not used any more.
 *
 * Privacy. The position is used on the device and held only in this page's memory, never stored or logged. The tile servers
 * learn which squares of the map were fetched (about two kilometres a side), Nominatim the numbers of the places that lead;
 * nobody is sent the position. What the page keeps is the chosen place itself, with the turned card, for the card day (keep()).
 *
 * pick() is a pure function of its arguments, as in the engine: the same person, day, half-day, mood and places give the
 * same three places. */
(function (root) {
  'use strict';

  var M = 'morning', L = 'lunch', A = 'afternoon', D = 'dinner', N = 'late';
  var SLOTS = ['go', 'eat', 'drink'];

  /* ---------- kinds ----------
     K(id, slot, zh, en, osm, google, o)
       osm     how OpenStreetMap tags it: a list of alternatives, each an object of key -> pattern. A pattern is matched
               against each of the tag's values (split on ';', as OSM writes several cuisines), whole and without regard to
               case. '~name' matches the name anywhere in it. 'not' is an object of key -> pattern that must NOT match ('~name' too).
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
  var STAGE = 'performing|theat(er|re)|playhouse|\\bhall\\b|opera|concert|\\bstage\\b|剧院|剧场|劇院|劇場'; // an arts centre that is a house for concerts and plays (Carnegie Hall), and no gallery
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
    K('dessert', 'eat', '甜品店', 'Dessert shop', [{ shop: 'pastry|patisserie|cake|chocolate|confectionery' }, { amenity: RC, cuisine: 'dessert|desserts|cake|cakes|crepes?|donuts?|doughnuts?|pastry|patisserie|chocolate|macarons?|churros|mochi|bingsu|shaved_ice|waffles?', not: { cuisine: 'coffee_shop|coffee|tea|bubble_tea' } }], ['dessert_shop', 'dessert_restaurant', 'pastry_shop', 'cake_shop', 'donut_shop'],
      { parts: { lunch: 0.3, afternoon: 1, dinner: 0.4, late: 0.8 }, effort: 1, has: ['dairy', 'gluten', 'egg'], flavor: ['sweet'], color: ['red', 'dark'], temp: 'cool', styles: ['indulgent', 'playful'], icon: 'g-chocolate-tart' }),
    K('ice_cream', 'eat', '冰淇淋', 'Ice cream', [{ amenity: 'ice_cream' }, { shop: 'ice_cream|frozen_yogurt' }, { amenity: RC, cuisine: 'ice_cream|gelato|frozen_yogurt|frozen_yoghurt|soft_serve|sorbet' }], ['ice_cream_shop'],
      { parts: { lunch: 0.4, afternoon: 1, dinner: 0.3, late: 0.7 }, effort: 1, has: ['dairy'], flavor: ['sweet'], color: ['white'], temp: 'cold', styles: ['playful', 'classic'], icon: 'g-pistachio-gelato' }),
    K('tea_house', 'drink', '茶馆', 'Tea house', [{ amenity: 'cafe', cuisine: 'tea|tea_house|teahouse|chinese_tea|matcha|chai', not: { cuisine: 'coffee_shop|coffee|sandwich|bagel|bakery' } }, { amenity: 'cafe', '~name': '\\btea\\b|茶', not: { '~name': 'coffee|espresso|roast|咖啡' } }], ['tea_house'],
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
    // ---- two outings that are mapped as bars: asked for before the bars ----
    K('live_music', 'go', '现场音乐', 'Live music', [{ amenity: 'music_venue' }, { amenity: 'bar|pub|nightclub|restaurant|cafe|theatre', '~name': '\\bjazz\\b|\\bblues (club|bar|note)\\b|music (hall|club)|live ?house|\\bconcert' }], ['live_music_venue'],
      { parts: { dinner: 1, late: 1 }, effort: 4, el: 'fire', wel: 'fire', color: ['red'], styles: ['adventurous', 'bold'], icon: 'a-live-show' }),
    K('karaoke', 'go', 'KTV 包厢', 'Karaoke', [{ amenity: 'karaoke_box' }, { leisure: 'karaoke' }, { amenity: 'bar|restaurant|pub', karaoke: 'yes|only' }, { amenity: 'bar|restaurant|pub|nightclub', '~name': 'karaoke|ktv|カラオケ' }], ['karaoke'],
      { parts: { afternoon: 0.5, dinner: 1, late: 1 }, effort: 4, el: 'fire', wel: 'fire', color: ['red'], styles: ['playful', 'share', 'bold'], share: true, icon: 'a-karaoke' }),
    // ---- drink, the general ones ----
    K('cocktail_bar', 'drink', '鸡尾酒吧', 'Cocktail bar', [{ amenity: 'bar|pub|nightclub|restaurant', 'drink:cocktail': 'yes|served|only' }, { amenity: 'bar|pub', cocktails: 'yes' }, { amenity: 'bar|pub', cuisine: 'cocktails?' }, { amenity: 'bar|pub', '~name': 'cocktail|mixolog|speakeasy|tiki' }], ['cocktail_bar', 'lounge_bar'],
      { parts: { dinner: 1, late: 1 }, effort: 2, alcohol: true, flavor: ['bitter', 'sour'], color: ['red'], temp: 'cold', styles: ['signature', 'indulgent', 'classic'], icon: 'a-cocktail-bar' }),
    K('wine_bar', 'drink', '葡萄酒吧', 'Wine bar', [{ amenity: 'bar|pub', 'drink:wine': 'yes|served|only' }, { amenity: 'bar|pub', cuisine: 'wine|wine_bar' }, { amenity: 'restaurant', cuisine: 'wine_bar' }, { amenity: 'bar|pub', '~name': '\\bwine|\\bvino\\b|\\bvin\\b|enoteca|cave à vin|vinoteca' }], ['wine_bar'],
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
    K('park', 'go', '公园', 'Park', [{ leisure: 'park|nature_reserve', not: { '~name': 'playground|play ?area|tot ?lot|dog (run|park)|ball ?field|\\bfields?\\b|parking' } }], ['park', 'city_park'],
      { parts: { morning: 1, lunch: 1, afternoon: 1, dinner: 0.5, late: 0.15 }, effort: 2, inside: false, el: 'wood', wel: 'earth', color: ['green'], styles: ['quiet', 'clean', 'comforting'],
        icon: 'k-park', stand: 'a-picnic', draw: '圆形徽章里：一棵圆冠大树，树下一张铸铁长椅，一盏老式路灯，白天的淡蓝天和一小片草地。' }),
    K('garden', 'go', '花园·植物园', 'Garden', [{ leisure: 'garden' }], ['botanical_garden', 'garden'],
      { parts: { morning: 1, lunch: 1, afternoon: 1, dinner: 0.3 }, effort: 2, inside: false, el: 'wood', wel: 'earth', color: ['green'], styles: ['quiet', 'clean', 'classic'], icon: 'a-botanical' }),
    K('waterfront', 'go', '水边', 'Waterfront', [{ man_made: 'pier' }, { leisure: 'marina|beach_resort', not: { '~name': '\\bclub\\b' } }, { natural: 'beach' }], ['marina', 'beach', 'fishing_pier'],
      { parts: { morning: 1, lunch: 1, afternoon: 1, dinner: 0.7, late: 0.3 }, effort: 2, inside: false, el: 'water', wel: 'water', color: ['dark'], styles: ['quiet', 'clean'], icon: 'a-water-walk' }),
    K('viewpoint', 'go', '观景点', 'Viewpoint', [{ tourism: 'viewpoint' }], ['observation_deck', 'scenic_spot'],
      { parts: { morning: 0.6, lunch: 0.8, afternoon: 1, dinner: 1, late: 0.4 }, effort: 2, inside: false, el: 'fire', wel: 'air', color: ['red'], styles: ['quiet', 'signature', 'adventurous'], icon: 'a-rooftop' }),
    K('ferry', 'go', '渡轮', 'Ferry', [{ amenity: 'ferry_terminal' }], ['ferry_terminal'],
      { parts: { morning: 1, lunch: 1, afternoon: 1, dinner: 0.6 }, effort: 2, inside: false, el: 'water', wel: 'water', color: ['dark'], styles: ['adventurous', 'quiet'], icon: 'a-ferry' }),
    K('museum', 'go', '博物馆', 'Museum', [{ tourism: 'museum' }], ['museum', 'art_museum', 'history_museum'],
      { parts: { morning: 0.6, lunch: 1, afternoon: 1, dinner: 0.3 }, effort: 2, el: 'metal', wel: 'air', color: ['white'], styles: ['quiet', 'classic'], icon: 'a-museum' }),
    K('gallery', 'go', '画廊·艺术中心', 'Gallery & arts centre', [{ tourism: 'gallery' }, { amenity: 'arts_centre', not: { '~name': STAGE } }, { shop: 'art' }], ['art_gallery', 'art_studio', 'cultural_center'],
      { parts: { lunch: 1, afternoon: 1, dinner: 0.5 }, effort: 2, el: 'metal', wel: 'air', color: ['white'], styles: ['classic', 'adventurous'], icon: 'a-gallery' }),
    K('aquarium', 'go', '水族馆', 'Aquarium', [{ tourism: 'aquarium' }], ['aquarium'],
      { parts: { morning: 0.5, lunch: 1, afternoon: 1 }, effort: 2, el: 'water', wel: 'water', color: ['dark'], styles: ['quiet', 'playful'], icon: 'a-aquarium' }),
    K('cinema', 'go', '电影院', 'Cinema', [{ amenity: 'cinema' }], ['movie_theater'],
      { parts: { lunch: 0.6, afternoon: 1, dinner: 1, late: 0.8 }, effort: 1, el: 'water', wel: 'water', color: ['dark'], styles: ['comforting', 'quiet', 'indulgent'], icon: 'a-late-movie' }),
    K('theatre', 'go', '剧场', 'Theatre', [{ amenity: 'theatre' }, { amenity: 'arts_centre', '~name': STAGE }], ['performing_arts_theater', 'opera_house', 'concert_hall'],
      { parts: { afternoon: 0.5, dinner: 1, late: 0.4 }, effort: 2, el: 'fire', wel: 'fire', color: ['red'], styles: ['classic', 'signature'],
        icon: 'k-theatre', stand: 'a-comedy', draw: '一座小舞台的拱形台框，两边垂着红丝绒大幕，台口正中挂一对一哭一笑的金色面具。' }),
    K('nightclub', 'go', '夜店', 'Club', [{ amenity: 'nightclub' }], ['night_club'],
      { parts: { late: 1 }, effort: 5, alcohol: true, el: 'fire', wel: 'fire', color: ['red'], styles: ['bold', 'playful'], icon: 'a-dance' }),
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
    K('pool', 'go', '游泳馆', 'Swimming pool', [{ leisure: 'swimming_pool|sports_centre|water_park', sport: 'swimming', not: { access: 'private|no|members', '~name': '\\bclub\\b|school|academy' } }, { leisure: 'swimming_pool', access: 'yes|public|customers|permissive' }], ['swimming_pool'],
      { parts: { morning: 1, lunch: 1, afternoon: 1, dinner: 0.5 }, effort: 4, el: 'water', wel: 'water', color: ['dark'], styles: ['clean', 'bold'], icon: 'a-swim' }),
    K('gym', 'go', '健身房', 'Gym', [{ leisure: 'fitness_centre' }, { leisure: 'sports_centre', sport: 'fitness|weightlifting|boxing|crossfit|martial_arts' }], ['gym', 'fitness_center'],
      { parts: { morning: 1, lunch: 0.8, afternoon: 1, dinner: 0.8, late: 0.2 }, effort: 4, el: 'fire', wel: 'fire', color: ['red'], styles: ['bold', 'clean'],
        icon: 'k-gym', stand: 'a-run', draw: '一只铸铁壶铃立在一小块木地板上，把手缠一圈皮条，旁边斜靠一根跳绳。' }),
    K('spa', 'go', '水疗·汗蒸', 'Spa & sauna', [{ leisure: 'sauna|spa' }, { amenity: 'public_bath|spa' }, { shop: 'beauty', beauty: 'spa|facial|skin_care|day_spa|wellness' }, { shop: 'beauty', '~name': '\\bspa\\b|sauna|hammam|bath ?house|facial|skin ?care|水疗|水療|美容|汗蒸', not: { beauty: 'nails|hair|tanning|waxing|eyelashes|brows|tattoo|makeup', '~name': '\\bnails?\\b|manicure|\\blash|\\bbrows?\\b|\\bwax|美甲' } }], ['spa', 'sauna', 'massage_spa', 'wellness_center', 'skin_care_clinic'],
      { parts: { lunch: 0.8, afternoon: 1, dinner: 1, late: 0.4 }, effort: 1, el: 'water', wel: 'water', color: ['dark'], styles: ['indulgent', 'comforting', 'quiet'], icon: 'a-spa' }),
    K('massage', 'go', '按摩', 'Massage', [{ shop: 'massage' }, { amenity: 'massage' }, { healthcare: 'massage' }], ['massage'],
      { parts: { lunch: 1, afternoon: 1, dinner: 1 }, effort: 1, el: 'earth', wel: 'earth', color: ['yellow'], styles: ['comforting', 'quiet', 'indulgent'], icon: 'a-massage' }),
    K('nails', 'go', '美甲', 'Nails', [{ shop: 'beauty', beauty: 'nails' }, { shop: 'nails|nail_salon' }, { shop: 'beauty', '~name': '\\bnails?\\b|manicure|美甲' }], ['nail_salon'],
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

  /* ---------- where the places come from ----------
     All of it is OpenStreetMap's data (ODbL: "© OpenStreetMap" stands wherever a place is shown), by three doors. Each has a switch: `on:
     false` here, and the page does without it from its next load.
       openfreemap  every named place, made afresh every week, a file behind a CDN: no key, no limit it names. It gives the kind of place and
                    the names in many languages, but no cuisine. Its credit: OpenFreeMap © OpenMapTiles. The address of the week's tiles is read
                    from `json` first.
       versatiles   the same places with the cuisine written on them, some weeks older. A free service with terms of its own
                    (https://versatiles.org/terms/).
       osmf         the OpenStreetMap Foundation's own tiles, made within minutes: asked only when versatiles does not answer. Its policy
                    (https://operations.osmfoundation.org/policies/vector/): a true Referer, the credit, no fetching ahead in bulk, and it may be
                    withdrawn at any time. Its points carry no OSM number, so they are matched by name and place.
       nominatim    the OpenStreetMap Foundation's search server, asked for one thing: the opening hours and the website of the few places that
                    lead, by their numbers. Its policy (https://operations.osmfoundation.org/policies/nominatim/) allows AT MOST ONE REQUEST A
                    SECOND FOR THE WHOLE APP, all its users together, only for what a person has just asked for, never in bulk, with the credit,
                    and it wants to be possible to switch off. So: one request a deal, at most fifty numbers in it, only after a person has asked
                    for their cards, never repeated when it fails. A page of files cannot count its users' requests for them, so this is good for
                    trying it out with friends. A public launch needs a cache of our own in front of it, or a paid source of places. */
  var SOURCES = {
    openfreemap: { on: true, json: 'https://tiles.openfreemap.org/planet', layers: ['poi', 'park', 'aerodrome_label'] },
    versatiles: { on: true, url: 'https://tiles.versatiles.org/tiles/osm/{z}/{x}/{y}', layers: ['pois'] },
    osmf: { on: true, url: 'https://vector.openstreetmap.org/shortbread_v1/{z}/{x}/{y}.mvt', layers: ['pois'] },
    nominatim: { on: true, url: 'https://nominatim.openstreetmap.org/lookup', most: 48 }
  };
  var CREDIT = '© OpenStreetMap', CREDIT_FULL = '© OpenStreetMap contributors (ODbL) · OpenFreeMap © OpenMapTiles · VersaTiles';

  /* ---------- the squares of the map ---------- */
  var Z = 14, SIDE = 16384; // at this depth a square is 2.4 km across at the equator, 1.9 km in New York, 1.5 km in London
  function tileAt(lat, lon) { var s = Math.sin(Math.max(-85, Math.min(85, lat)) * RAD); return { x: (lon + 180) / 360 * SIDE, y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * SIDE }; }
  function latAt(y) { var n = Math.PI * (1 - 2 * y / SIDE); return Math.atan((Math.exp(n) - Math.exp(-n)) / 2) / RAD; }
  function lonAt(x) { return x / SIDE * 360 - 180; }
  function square(x, y) { return [((x % SIDE) + SIDE) % SIDE, y]; }
  function ownSquares(lat, lon) { // the square one stands in, then its three nearest neighbours: beside it, above or below it, and across the corner
    var p = tileAt(lat, lon), X = Math.floor(p.x), Y = Math.floor(p.y), dx = p.x - X < 0.5 ? -1 : 1, dy = p.y - Y < 0.5 ? -1 : 1;
    return [square(X, Y), square(X + dx, Y), square(X, Y + dy), square(X + dx, Y + dy)];
  }
  function ringSquares(lat, lon, n) { // the ring n squares out from the one stood in
    var p = tileAt(lat, lon), X = Math.floor(p.x), Y = Math.floor(p.y), out = [], i, j;
    for (j = -n; j <= n; j++) for (i = -n; i <= n; i++) if (Math.max(Math.abs(i), Math.abs(j)) === n) out.push(square(X + i, Y + j));
    return out;
  }
  function towards(lat, lon, b, m) { // the point m metres off in the direction b
    var d = m / 6371008.8, la = lat * RAD, sa = Math.sin(la) * Math.cos(d) + Math.cos(la) * Math.sin(d) * Math.cos(b * RAD), l2 = Math.asin(sa);
    return { lat: l2 / RAD, lon: lon + Math.atan2(Math.sin(b * RAD) * Math.sin(d) * Math.cos(la), Math.cos(d) - Math.sin(la) * sa) / RAD };
  }
  var FAR_AT = [[10000, [4000, 6500, 9000]], [5000, [3800]]]; // [radius, how far out along the lucky direction a square is fetched]: what a person with that much left would travel for today
  function luckySquares(lat, lon, lucky, radius) {
    if (!lucky || lucky.centre || typeof lucky.b !== 'number') return [];
    for (var i = 0; i < FAR_AT.length; i++) if (radius >= FAR_AT[i][0]) return FAR_AT[i][1].map(function (m) { var q = towards(lat, lon, lucky.b, m), p = tileAt(q.lat, q.lon); return square(Math.floor(p.x), Math.floor(p.y)); });
    return [];
  }

  /* ---------- reading a tile ----------
     A Mapbox Vector Tile is a protobuf: layers, each with its features and a table of the keys and values they use. Only the points of the
     layers asked for are read, and of those only the named ones; everything else (streets, houses, water) is stepped over unread.
     readTile(bytes, layers) -> { layer: [{ id, x, y, t }] }: x and y in squares from the tile's upper left corner (a point a little outside it is
     below 0 or above 1), t the point's own keys and values. It throws where the bytes are not a tile. */
  var UTF8 = typeof TextDecoder === 'function' ? new TextDecoder('utf-8') : null;
  function readTile(bytes, layers) {
    var b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes), p = 0, out = {}, end = b.length;
    function bad(why) { return new Error('not a tile: ' + why); }
    function varint(e) { var r = 0, m = 1, c; do { if (p >= e) throw bad('cut short'); c = b[p++]; r += (c & 127) * m; m *= 128; } while (c & 128); return r; }
    function step(w, e) { if (w === 0) varint(e); else if (w === 1) p += 8; else if (w === 2) { var n = varint(e); p += n; } else if (w === 5) p += 4; else throw bad('wire type ' + w); if (p > e) throw bad('cut short'); }
    function str(from, to) { return UTF8 ? UTF8.decode(b.subarray(from, to)) : decodeURIComponent(escape(String.fromCharCode.apply(null, b.subarray(from, to)))); }
    function value(at) { // one entry of the table of values: a string, a number or a boolean
      var e = at[1], v = null; p = at[0];
      while (p < e) { var k = varint(e), f = Math.floor(k / 8), w = k % 8, n;
        if (f === 1 && w === 2) { n = varint(e); if (p + n > e) throw bad('cut short'); v = str(p, p + n); p += n; }
        else if (f === 2 && w === 5) { v = new DataView(b.buffer, b.byteOffset + p, 4).getFloat32(0, true); p += 4; }
        else if (f === 3 && w === 1) { v = new DataView(b.buffer, b.byteOffset + p, 8).getFloat64(0, true); p += 8; }
        else if ((f === 4 || f === 5) && w === 0) v = varint(e);
        else if (f === 6 && w === 0) { n = varint(e); v = n % 2 ? -(n + 1) / 2 : n / 2; }
        else if (f === 7 && w === 0) v = varint(e) !== 0;
        else step(w, e); }
      return v;
    }
    function layer(e) {
      var name = '', keys = [], vals = [], feats = [], extent = 4096, pts = [], known = {}, i, n, nameKey;
      while (p < e) { var k = varint(e), f = Math.floor(k / 8), w = k % 8;
        if (w === 2 && f >= 1 && f <= 4) { n = varint(e); if (p + n > e) throw bad('cut short'); if (f === 1) name = str(p, p + n); else if (f === 2) feats.push([p, p + n]); else if (f === 3) keys.push(str(p, p + n)); else vals.push([p, p + n]); p += n; }
        else if (f === 5 && w === 0) extent = varint(e) || 4096; else step(w, e); }
      if (layers.indexOf(name) < 0) return;
      nameKey = keys.indexOf('name'); if (nameKey < 0) { out[name] = out[name] || []; return; }
      for (i = 0; i < feats.length; i++) {
        var e2 = feats[i][1], id = 0, type = 0, tags = [], geo = null, named = false; p = feats[i][0];
        while (p < e2) { var k2 = varint(e2), f2 = Math.floor(k2 / 8), w2 = k2 % 8, q;
          if (f2 === 1 && w2 === 0) id = varint(e2); else if (f2 === 3 && w2 === 0) type = varint(e2);
          else if (f2 === 2 && w2 === 2) { q = varint(e2) + p; if (q > e2) throw bad('cut short'); while (p < q) { var tk = varint(q), tv = varint(q); tags.push(tk, tv); if (tk === nameKey) named = true; } }
          else if (f2 === 4 && w2 === 2) { q = varint(e2) + p; if (q > e2) throw bad('cut short'); geo = [p, q]; p = q; }
          else step(w2, e2); }
        if (type !== 1 || !named || !geo) continue;
        p = geo[0]; var cmd = varint(geo[1]); if (cmd % 8 !== 1 || cmd < 8) continue; // MoveTo, at least one point: the first is the place
        var dx = varint(geo[1]), dy = varint(geo[1]), t = {}, j; dx = dx % 2 ? -(dx + 1) / 2 : dx / 2; dy = dy % 2 ? -(dy + 1) / 2 : dy / 2;
        for (j = 0; j < tags.length; j += 2) { var vi = tags[j + 1]; if (tags[j] >= keys.length || vi >= vals.length) throw bad('a value that is not in its table'); if (!(vi in known)) known[vi] = value(vals[vi]); t[keys[tags[j]]] = known[vi]; }
        pts.push({ id: id, x: dx / extent, y: dy / extent, t: t });
      }
      p = e; out[name] = (out[name] || []).concat(pts);
    }
    while (p < end) { var key = varint(end), fl = Math.floor(key / 8), wt = key % 8; if (fl === 3 && wt === 2) { var len = varint(end), stop = p + len; if (stop > end) throw bad('cut short'); layer(stop); p = stop; } else step(wt, end); }
    return out;
  }

  /* ---------- each source's words into OSM's own tags ---------- */
  var OMT = {}; // OpenFreeMap says "class" and "subclass"; the subclass is the value of the OSM tag it was made from: here is which tag that was, for what has a kind below
  (function () {
    var from = { amenity: 'restaurant fast_food cafe bar pub biergarten nightclub ice_cream food_court marketplace arts_centre cinema theatre library ferry_terminal music_venue karaoke_box public_bath spa',
      shop: 'bakery pastry deli books art beauty massage hairdresser barber florist garden_centre mall department_store second_hand charity vintage chocolate confectionery coffee tea juice cake patisserie nails',
      tourism: 'museum gallery viewpoint aquarium', leisure: 'park garden marina escape_game sauna fitness_centre sports_centre bowling_alley amusement_arcade nature_reserve stadium beach_resort',
      sport: 'yoga pilates climbing bouldering' };
    for (var k in from) from[k].split(' ').forEach(function (v) { OMT[v] = [k, v]; });
    OMT['10pin'] = OMT['9pin'] = ['leisure', 'bowling_alley'];
  })();
  function plainNames(t, out) { // the names, as OSM writes them: name, name:zh ...
    for (var k in t) { var m = /^name[:_]([A-Za-z][A-Za-z-]*)$/.exec(k); if (k === 'name') out.name = String(t[k]); else if (m && m[1] !== 'int' && m[1] !== 'de' || /^name:de$/.test(k)) out['name:' + m[1]] = String(t[k]); }
    if (out['name:en'] !== undefined && out['name:en'] === out.name && t['name:en'] === undefined) delete out['name:en']; // a tile fills name_en with the name itself where there is no English one
    return out;
  }
  function fromOpenFreeMap(layer, t) { // -> tags, or null where it is no kind of ours
    var cls = String(t['class'] || ''), sub = String(t.subclass || ''), out = {}, m;
    if (layer === 'aerodrome_label') out.aeroway = 'aerodrome';
    else if (layer === 'park') { if (!/^(nature_reserve|national_park|state_park|conservation|forest_reserve)$/.test(cls)) return null; out.leisure = 'nature_reserve'; }
    else if (cls === 'place_of_worship') { out.amenity = 'place_of_worship'; if (sub) out.religion = sub; }
    else { m = OMT[sub]; if (!m) return null; out[m[0]] = m[1]; }
    if (t.iata) out.iata = String(t.iata);
    return plainNames(t, out);
  }
  function fromShortbread(layer, t) { // it keeps OSM's own keys; only the names are written otherwise
    if (!(OMT[t.amenity] || OMT[t.shop] || OMT[t.leisure] || OMT[t.tourism] || OMT[t.sport])) return null;
    var out = {}, k; for (k in t) if (!/^name/.test(k)) out[k === 'housenumber' ? 'addr:housenumber' : k] = String(t[k]);
    return plainNames(t, out);
  }
  /* A cuisine that is missing, where the name of the place says it outright ("Lucia Pizza", "TAI ER SICHUAN CUISINE"). The kinds below
     read some words in a name for themselves (ramen, sushi, pizza ...); these are the rest. A name that only hints is left alone. */
  var SAYS = [['korean', 'korean|한식|韩国|韓國|bulgogi|kimchi'], ['chinese', 'sichuan|szechuan|szechwan|hunan|cantonese|shanghai|chinese|四川|川菜|湘菜|粤菜|中餐|东北菜|兰州|西安|xi.an famous'], ['thai', '\\bthai\\b|泰国|泰國'], ['vietnamese', 'vietnam|banh mi|bánh mì|越南'],
    ['indian', '\\bindian?\\b|tandoor|biryani|masala|\\bdosa\\b|curry house'], ['italian', 'trattoria|osteria|ristorante|\\bitalian\\b|\\bpasta\\b'], ['burger', 'burger|fried chicken|\\bwings\\b|hot ?dog'], ['mexican', 'mexican|taqueria|taquer[ií]a|\\btacos?\\b|burrito|cantina'],
    ['mediterranean', 'falafel|kebab|kabob|gyros?\\b|shawarma|souvlaki|\\bgreek\\b|turkish|lebanese|mediterranean'], ['seafood', 'seafood|oyster|lobster|\\bcrab\\b|fish ?(&|and) ?chips|海鲜|海鮮'], ['steak_house', 'steak ?house|\\bsteaks?\\b|barbecue|\\bbbq\\b|smokehouse|churrascaria'],
    ['french', 'brasserie|\\bfrench\\b|cr[eê]perie'], ['breakfast', '\\bdiner\\b|pancake|\\bbrunch\\b|breakfast'], ['sandwich', '\\bdeli\\b|delicatessen|bagels?\\b|sandwich|\\bsubs\\b'], ['bakery', '\\bbakery\\b|boulangerie|p[aâ]tisserie|面包|麵包'],
    ['japanese', '\\bjapanese\\b|yakitori|tonkatsu|donburi|日本料理|日料'], ['juice', '\\bjuice|smoothie'], ['dessert', 'dessert|\\bdonuts?\\b|doughnut|\\bmochi\\b|甜品'], ['ice_cream', 'ice ?cream|gelato|frozen yogurt|creamery'], ['wine', '\\bwine bar\\b']];
  function saidByName(t) { // -> the cuisine its name says, or ''
    if (t.cuisine || !/^(restaurant|fast_food|cafe)$/.test(t.amenity || '') || !t.name) return '';
    for (var i = 0; i < SAYS.length; i++) if (rx(SAYS[i][1], true).test(t.name)) return SAYS[i][0];
    return '';
  }

  /* ---------- what is in hand ----------
     The points of every tile that has come, put together by their OSM number (a tile's number is the OSM number times ten, plus 1 for a node, 2 for a
     way, 3 for a relation: the same in openfreemap and versatiles). A square that openfreemap has answered for is held to what it says exists
     there, since it is the fresher: a shop only the older tiles still show has gone. */
  var TYPE = ['', 'node', 'way', 'relation'];
  function Store() { this.by = {}; this.loose = []; this.told = {}; this.version = 0; }
  Store.prototype.add = function (source, x, y, points) { // points: { layer: [...] } from readTile
    var me = this, layer, read = source === 'openfreemap' ? fromOpenFreeMap : fromShortbread;
    if (source === 'openfreemap') this.told[x + '/' + y] = true;
    for (layer in points) points[layer].forEach(function (q) {
      var t = read(layer, q.t); if (!t || !t.name) return;
      var gx = x + q.x, gy = y + q.y, kind = q.id % 10, e, k;
      var one = { type: '', id: 0, lat: latAt(gy), lon: lonAt(gx), tags: t, square: Math.floor(gx) + '/' + Math.floor(gy), from: {} };
      if (!q.id || kind < 1 || kind > 3) { one.from[source] = true; me.loose.push(one); return; }
      one.type = TYPE[kind]; one.id = Math.floor(q.id / 10); k = one.type.charAt(0) + one.id; e = me.by[k];
      if (!e) e = me.by[k] = one; else for (var tag in t) if (e.tags[tag] === undefined) { e.tags[tag] = t[tag]; e.out = null; }
      e.from[source] = true;
    });
    this.version++;
  };
  Store.prototype.learn = function (rows, asked) { // what Nominatim said of the places asked about: more tags; and a place it no longer knows has gone
    var me = this, seen = {};
    (rows || []).forEach(function (r) { var k = String(r.osm_type || '').charAt(0) + r.osm_id, e = me.by[k], x = r.extratags || {}, t; if (!e) return; seen[k] = true; for (t in x) if (LEARN.test(t)) e.tags[t] = String(x[t]); e.known = true; e.out = null; });
    asked.forEach(function (k) { if (!seen[k] && me.by[k]) me.by[k].gone = true; });
    this.version++;
  };
  var LEARN = /^(opening_hours|website|contact:website|phone|contact:phone|cuisine|wikidata|wikipedia|beauty|access|microbrewery|drink:(wine|cocktail)|cocktails|karaoke|diet:[a-z_]+|name:zh(-Han[st])?|name:en|disused|fee|sport|brand|brand:wikidata)$/;
  function sameName(a, b) { a = String(a || '').toLowerCase().replace(/[^a-z0-9\u00c0-\u024f\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]+/g, ''); b = String(b || '').toLowerCase().replace(/[^a-z0-9\u00c0-\u024f\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]+/g, ''); return !!a && a === b; }
  Store.prototype.elements = function () { // as OSM elements, for parse(); what was worked out of a point (its kind) is kept until its tags change
    var me = this, out = [], k, names = {}, e;
    function made(e) {
      if (e.out) return e.out; var t = e.tags, said = saidByName(t);
      if (said) { t = {}; for (var key in e.tags) t[key] = e.tags[key]; t.cuisine = said; }
      var kind = t.aeroway || t.leisure === 'stadium' ? null : kindOf(t); return (e.out = { type: e.type, id: e.id, lat: e.lat, lon: e.lon, tags: t, known: !!e.known, kind: kind ? kind.id : '' });
    }
    if (this.loose.length) { // points with no number (osmf): their cuisine goes to the numbered place of the same name on the same spot; the rest stand for themselves
      for (k in this.by) { e = this.by[k]; (names[e.tags.name.toLowerCase()] = names[e.tags.name.toLowerCase()] || []).push(e); }
      this.loose = this.loose.filter(function (l) {
        var twin = (names[l.tags.name.toLowerCase()] || []).filter(function (x) { return distance(x.lat, x.lon, l.lat, l.lon) < 60; })[0]; if (!twin) return true;
        for (var t in l.tags) if (twin.tags[t] === undefined) { twin.tags[t] = l.tags[t]; twin.out = null; } return false;
      });
    }
    for (k in this.by) { e = this.by[k]; if (!e.gone && (e.from.openfreemap || !me.told[e.square])) out.push(made(e)); }
    this.loose.forEach(function (l, i) { if (me.told[l.square]) return; l.type = 'x'; l.id = i + 1; out.push(made(l)); });
    return { elements: out };
  };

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
    if (alt.not) for (var nk in alt.not) if (nk === '~name' ? rx(alt.not[nk], true).test(name) : valueMatch(tags, nk, alt.not[nk])) return false;
    return any;
  }
  /* The name says more than the tag: the map files tea chains, cake shops and matcha bars all alike as "café", and a temple's canteen as a food court. */
  var BOBA = /\b(hey ?tea|machi machi|mixue|biao sugar|gong ?cha|tea ?pulse|coco fresh|yi ?fang|tiger sugar|kung ?fu tea|xing fu tang|the alley|happy lemon|vivi bubble|m[oö]ge|chihiro|wanpo|onezo|tbaar|teazzi|chagee|share ?tea|chatime|quickly|truedan|jenjudan|molly tea|nayuki|naisnow|feng ?cha|presotea|yaya tea|teado|debutea|jooy|boba|bubble ?tea|milk ?tea)\b|奶茶|茶饮|喜茶|蜜雪|奈雪|霸王茶姬|贡茶|貢茶|一芳|幸福堂|鹿角巷/i;
  var CAKES = /cup ?cakes?\b|\bcakes?\b|p[aâ]tisserie|\bpastr|\bdesserts?\b|mango mango|cocohodo|蛋糕|甜品/i, BREAD = /\bbakery\b|\bbakeshop\b|tous les jours|paris baguette|面包|麵包|베이커리/i, LEAVES = /\bmatcha\b|\bchai\b|\btea ?(house|room|makers?|garden)\b|茶[馆館室舍]/i, STALLS = /\b(hall|court|market|food|eatery|plaza|gallery|mall)\b|[广廣][场場]|食/i;
  var COFFEE = /coffee|caf[eé]|caff|espresso|roast|brew|\bbeans?\b|grind|starbucks|blue bottle|stumptown|bluestone|blank street|luckin|devoci[oó]n|la colombe|la cabra|gregory.?s|qahwah|咖啡|카페|珈琲/i;
  function speaksOfCoffee(pl) { return COFFEE.test((pl.name || '') + ' ' + (pl.tags && pl.tags.cuisine || '')); }
  function byName(tags, name) {
    if (tags.amenity === 'food_court') return STALLS.test(name) ? '' : 'none'; if (tags.amenity !== 'cafe') return '';
    return BOBA.test(name) ? 'bubble_tea' : /coffee|espresso|咖啡/i.test(name) ? '' : CAKES.test(name) ? 'dessert' : BREAD.test(name) ? 'bakery' : LEAVES.test(name) ? 'tea_house' : '';
  }
  function kindOf(tags) {
    var name = tags.name || '', said = byName(tags, name); if (said) return BY_ID[said] || null;
    for (var i = 0; i < KINDS.length; i++) for (var j = 0; j < KINDS[i].osm.length; j++) if (altMatch(tags, name, KINDS[i].osm[j])) return KINDS[i];
    return null;
  }
  var KEEP_TAGS = ['cuisine', 'diet:vegetarian', 'diet:vegan', 'diet:halal', 'diet:kosher', 'diet:gluten_free', 'diet:lactose_free', 'opening_hours', 'website', 'contact:website', 'phone', 'contact:phone', 'wikidata', 'wikipedia', 'amenity', 'shop', 'leisure', 'tourism', 'sport', 'access', 'fee', 'wheelchair'];
  /* How good a place is, 0 to 1. OpenStreetMap holds nobody's opinion of a place, so this is A STAND-IN AND SAYS NOTHING OF HOW GOOD THE FOOD IS. Half
     of it is how many languages the place is named in: people far away have written about it (the Empire State Building 65, a famous restaurant 35, a
     park everyone knows 34, most places none). The other half is how fully it is written down: an entry in Wikidata or Wikipedia, a website, its opening
     hours, a phone, its cuisine or a kind more particular than "restaurant", "café" or "bar". A chain's branch is written down fully for being a chain,
     so that half counts less for one. A paid source with people's marks would supply its own (providers.google.quality) and the scoring would not change. */
  var GENERAL = { restaurant: 1, cafe: 1, bar: 1 }, LANGS_FULL = 15, NOTED = 5, CHAIN = 3; // fifteen languages count in full; five make a place "well known"; a name found three times nearby, or one the map gives a brand to, is a chain
  /* The big chains, by name: a tile does not say what is a chain, and in a suburb each may have only one branch about. One is let through, but a place of its own goes before it. */
  var BIG = /^(mc ?donald|burger king|wendy.?s\b|kfc\b|kentucky fried|taco bell|chipotle|subway\b|domino.?s|pizza hut|papa john|little caesar|sbarro|starbucks|dunkin|panera|panda express|popeyes|chick.fil.a|five guys|shake shack|white castle|checkers\b|arby.?s|sonic drive|jack in the box|carl.?s jr|del taco|qdoba|moe.?s southwest|bojangles|raising cane|whataburger|culver.?s|jollibee|wingstop|buffalo wild|applebee|ihop\b|denny.?s\b|olive garden|(tgi )?friday.?s\b|chili.?s\b|outback steak|red lobster|red robin|ruby tuesday|cracker barrel|waffle house|texas roadhouse|longhorn steak|cheesecake factory|p\.? ?f\.? chang|benihana|baskin.robbins|h[aä]agen|ben (&|and) jerry|cold stone|carvel\b|dairy queen|krispy kreme|auntie anne|cinnabon|jamba|smoothie king|tim hortons|costa coffee|pret a manger|au bon pain|einstein bro|jimmy john|jersey mike|firehouse subs|quiznos|blimpie|potbelly|lindt\b|7.eleven|capital one)/i;
  function langCount(t) { var seen = {}, n = 0, key, m; for (key in t) if ((m = /^name:([a-z]{2,3})(?:-[A-Za-z]+)?$/.exec(key)) && !seen[m[1]]) { seen[m[1]] = 1; n++; } return n; }
  var PAVED = /\b(square|plaza|triangle|circle|corner|junction)$|广场$|廣場$/i; // a square among the traffic is mapped as a park like any other: it does not lead for its fame (Herald Square)
  function osmQuality(t, k, chain) {
    var docs = 0, langs = Math.min(1, Math.log(1 + langCount(t)) / Math.log(1 + LANGS_FULL));
    if (t.wikidata || t.wikipedia) docs += 0.3;
    if (t.website || t['contact:website']) docs += 0.2;
    if (t.opening_hours) docs += 0.2;
    if (t.phone || t['contact:phone']) docs += 0.1;
    if (t.cuisine || (k && !GENERAL[k.id])) docs += 0.2;
    return Math.round((0.5 * langs + 0.5 * docs * (chain ? 0.4 : 1)) * (k && k.id === 'park' && PAVED.test(String(t.name || '').trim()) ? 0.4 : 1) * 100) / 100;
  }
  var HAN = /[\u3400-\u9fff]/, KANA = /[\u3040-\u30ff\uac00-\ud7af]/, LATIN = /[A-Za-z\u00c0-\u024f]/;
  function namesOf(t) { // its name, and what it is called in Chinese and in English: as the map has them, or the two halves of a name written in both ("南翔小笼包 Nan Xiang Xiao Long Bao")
    var name = String(t.name || '').split(';')[0].replace(/\s+/g, ' ').trim(), zh = t['name:zh'] || t['name:zh-Hans'] || t['name:zh-Hant'] || '', en = t['name:en'] || '';
    if (HAN.test(name) && LATIN.test(name) && !KANA.test(name)) {
      var a = [], b = []; name.split(' ').forEach(function (w) { (HAN.test(w) ? a : LATIN.test(w) || b.length ? b : a).push(w); });
      var z2 = a.join(' ').replace(/^[\s\-–|/·(（]+|[\s\-–|/·)）]+$/g, ''), e2 = b.join(' ').replace(/^[\s\-–|/·(（]+|[\s\-–|/·)）]+$/g, '');
      if ((z2.match(/[\u3400-\u9fff]/g) || []).length >= 2 && (e2.match(/[A-Za-z]/g) || []).length >= 3) { zh = zh || z2; en = en || e2; }
    }
    if (!en && !LATIN.test(name) && t['name:latin']) en = t['name:latin'];
    zh = String(zh).split(';')[0].trim(); if (/^.{2,}\s*[(（][^)）]*[)）]$/.test(zh)) zh = zh.replace(/\s*[(（][^)）]*[)）]$/, ''); // "王宮劇院 (紐約)": what an encyclopedia adds to tell two apart
    return { name: name, zh: zh, en: String(en).split(';')[0].trim() };
  }
  /* The Chinese name of a thing to eat or drink counts where it is the shop's own: on its sign, or written down for it on the map (喜茶, 西安名吃). A shop named in five
     languages has its Chinese one from an encyclopedia, and nobody calls it that (The Bitter End, a bar: "痛苦之地"); it goes by its sign. A museum or a park keeps such a
     name (现代艺术博物馆); some of them are plainly wrong (one theatre comes out as "美國－伊朗關係"), which is one more reason why the card always says the sign's name too. */
  function ownZh(nm, k, t) { return k.slot !== 'go' && nm.zh && !HAN.test(nm.name) && langCount(t) >= NOTED ? '' : nm.zh; }
  function widthOf(str) { var n = 0; for (var i = 0; i < str.length; i++) n += str.charCodeAt(i) >= 0x2e80 ? 2 : 1; return n; }
  var LINE = 46; // what one line of the card holds, counting a Chinese character as two
  function headOf(str, most) { // a name that would not fit on one line, without what trails it ("… - Union Square", "… (Main St)")
    var s = String(str || ''), head = widthOf(s) <= (most || LINE) ? s : s.split(/\s+[-–—|/]\s+|\s*[(（]/)[0].trim(); return head.length >= 4 ? head : s;
  }
  function shortName(str, most) { // and if it still does not fit, cut at a word
    var s = headOf(str, most), i; most = most || LINE; if (widthOf(s) <= most) return s;
    for (i = s.length; i > 0 && widthOf(s.slice(0, i)) > most - 1; i--); var cut = s.slice(0, i), sp = cut.lastIndexOf(' '); return (sp > cut.length * 0.6 ? cut.slice(0, sp) : cut).replace(/[\s,;:&-]+$/, '') + '…';
  }
  /* titles(place, zh, en): what is written large under a card that shows a place, in the languages that are on: two lines, the second smaller. A name is said once; the Chinese
     one stands over the name on the sign, and does so in Chinese only too, for the sign is what one looks for in the street; a single name too long for a line goes on
     in the second. */
  function titles(p, zh, en) {
    var sign = p.nameEn || p.name, a = zh ? p.nameZh || p.name : '', b = en || sign !== a ? sign : '', one, i, best = 0, mid; if (a === b) b = '';
    if (a && b) return [shortName(a), shortName(b)];
    one = headOf(a || b); if (widthOf(one) <= LINE) return a ? [one, ''] : ['', one];
    for (i = 1, mid = one.length / 2; i < one.length; i++) if (one.charAt(i) === ' ' && Math.abs(i - mid) < Math.abs(best - mid)) best = i;
    if (!best || widthOf(one.slice(0, best)) > LINE) best = Math.min(Math.round(mid), LINE / 2);
    return [one.slice(0, best).trim(), shortName(one.slice(best).trim())];
  }
  var AIRPORT = 1500, ARENA = 200; // metres
  var ADULT = /gentlem[ae]n.{0,2}s club|strip ?club|topless|\bhooters\b|\bsex\b|erotic|\badult (club|store|shop|video)/i, GRAVES = /burial|cemeter|graveyard|mausoleum|crematori|墓|陵园|陵園/i, OPEN_AIR = { park: 1, garden: 1, viewpoint: 1, waterfront: 1 }; // not offered to anyone: what is for adults only (the page is open to all ages); and no picnic among graves
  function parse(json, lat, lon) {
    var els = json && json.elements || [], out = [], seenId = {}, seenName = {}, airports = [], arenas = [], often = {};
    for (var i = 0; i < els.length; i++) {
      var el = els[i], t = el.tags || {}, nm = namesOf(t);
      if (!nm.name) continue; // a place with no name cannot be pointed to
      var id = (el.type || 'node').charAt(0) + el.id; if (seenId[id]) continue; seenId[id] = 1;
      if (/^(private|no)$/.test(t.access || '') || t['disused'] === 'yes' || /^(closed|off)$/i.test(t.opening_hours || '')) continue;
      var plat = el.lat !== undefined ? el.lat : el.center && el.center.lat, plon = el.lon !== undefined ? el.lon : el.center && el.center.lon;
      if (typeof plat !== 'number' || typeof plon !== 'number') continue;
      if (t.aeroway === 'aerodrome') { if (t.iata) airports.push([plat, plon]); continue; }
      if (t.leisure === 'stadium') { arenas.push([plat, plon]); continue; }
      var k = el.kind !== undefined ? BY_ID[el.kind] : kindOf(t); if (!k || ADULT.test(nm.name) || (OPEN_AIR[k.id] && GRAVES.test(nm.name))) continue;
      var key = k.id + '|' + nm.name.toLowerCase(), twin = (seenName[key] || []).some(function (q) { return distance(q[0], q[1], plat, plon) < 60; }); // the same name and kind within sixty metres: one place mapped twice
      if (twin) continue; (seenName[key] = seenName[key] || []).push([plat, plon]); often[nm.name.toLowerCase()] = (often[nm.name.toLowerCase()] || 0) + 1;
      var tags = {}; KEEP_TAGS.forEach(function (kt) { if (t[kt] !== undefined) tags[kt] = t[kt]; });
      var d = typeof lat === 'number' ? distance(lat, lon, plat, plon) : null;
      out.push({ id: id, name: nm.name, nameZh: ownZh(nm, k, t), nameEn: nm.en, kind: k.id, lat: plat, lon: plon,
        dist: d === null ? null : Math.round(d), bearing: d === null ? null : Math.round(bearing(lat, lon, plat, plon)), hours: t.opening_hours || '', tags: tags, langs: langCount(t), known: !!el.known, all: t });
    }
    function close(list, pl, m) { return list.some(function (q) { return distance(q[0], q[1], pl.lat, pl.lon) < m; }); }
    out = out.filter(function (pl) { // the counters inside an airport and the bars of a stadium are no use to someone passing by: the first are behind the gates, the second open for a match
      var slot = BY_ID[pl.kind].slot; return !close(airports, pl, AIRPORT) && !(slot !== 'go' && !pl.hours && close(arenas, pl, ARENA));
    });
    out.forEach(function (pl) {
      pl.big = BIG.test(pl.name); pl.chain = pl.big || often[pl.name.toLowerCase()] >= CHAIN || !!(pl.all.brand || pl.all['brand:wikidata']); pl.quality = osmQuality(pl.all, BY_ID[pl.kind], pl.chain); pl.qualityFrom = 'osm-stand-in';
      pl.notable = !pl.chain && (!!pl.tags.wikipedia || pl.langs >= NOTED); delete pl.all; // someone has written an article on it, or it has a name in five languages (a number in Wikidata alone says little: every small square of a city has one)
    });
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
  function elsewhen(rule, date) { // a rule that cannot be read ("Nov Th[4] off"), but plainly speaks of another month than this one
    var m = String(rule).toLowerCase().match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\b/g); return !!m && m.length === 1 && MON[m[0]] !== date.getMonth() && /\b(off|closed)\s*$/i.test(rule);
  }
  function openAt(hours, date) {
    if (typeof hours !== 'string') return null;
    var s = hours.split('||')[0].trim(); if (!s) return null;
    if (/^24\/7$/.test(s)) return true;
    if (/^(off|closed)$/i.test(s)) return false;
    var parts = splitRules(s), rules = [], i;
    for (i = 0; i < parts.length; i++) { var r = parseRule(parts[i].text); if (!r) { if (elsewhen(parts[i].text, date)) continue; return null; } if (r.skip) continue; r.add = parts[i].add; rules.push(r); }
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

  /* On a great holiday the hours a place keeps on other days say little. Christmas Eve (from three in the afternoon), Christmas, New Year's Eve (the same) and
     New Year's Day, and the American Thanksgiving: a place that has not written down what it does on that day is not said to be open. */
  function feast(date) { var m = date.getMonth(), d = date.getDate(), h = date.getHours(); return m === 11 && (d === 25 || ((d === 24 || d === 31) && h >= 15)) || m === 0 && d === 1 || m === 10 && date.getDay() === 4 && d >= 22 && d <= 28; }
  function saysOf(hours, date) { return new RegExp('\\b' + Object.keys(MON)[date.getMonth()] + '\\s+' + date.getDate() + '\\b|\\bph\\b|24/7', 'i').test(hours || ''); }

  /* ---------- the engine's pieces ---------- */
  function engineOf(E) {
    if (E) return E;
    if (root.TSEngine) return root.TSEngine;
    if (typeof require === 'function') { try { return require('./engine.js'); } catch (err) { return null; } }
    return null;
  }
  var WEIGHT = { user: 60, natal: 15, today: 25 }; // the engine's WEIGHT, and the shares here until 2026-12-22 (ctx.weigh === 'old' still counts so)
  /* The shares now, of a hundred: the chart sixty, half of it the birth chart and half today's sky over it; what the person said forty, mood and energy alike (with
     little left, energy takes more of the forty, as before). They are shares of what really sets one shop apart from the next, not of a sum on paper: each of the
     four is first brought to the same spread (SPREAD: its standard deviation among the places round two real public spots, over many made-up births, days, hours,
     moods and energies: lab8/nearby/weights.js measures it) and then weighed by the root of its share. SCALE sets the whole against what is counted in plain points
     (hours not known, a chain, the part of the day). */
  var SHARE = { natal: 30, today: 30, mood: 20, energy: 20 }, SCALE = 1.4;
  var SPREAD = { go: { natal: 0.095, today: 0.104, mood: 0.18, energy: 0.142, full: 0.221 }, eat: { natal: 0.095, today: 0.109, mood: 0.213, energy: 0.09, full: 0.186 }, drink: { natal: 0.066, today: 0.085, mood: 0.15, energy: 0.073, full: 0.235 } };
  var TODAY_MIX = { duty: 0.40, house: 0.33, lever: 0.16, dir: 0.11 }; // how today's thirty are shared
  var DICE = 3; // the day's own choice among near equals, in points: far less than it was, since the sky now moves the cards from day to day
  var REST = 16, REST_DAYS = 10; // a shop that came up on this phone lately steps back, most of all yesterday's, and is let in again over ten days: a birth chart is the same every day, and would bring the same shop back
  var INSIDE = { mood: 0.95, energy: 0.8, full: 0.75 }, CUT = { part: 0.2, least: 5, owes: 40 };
  function gain(slot, what) { return SCALE * (INSIDE[what] || 1) * Math.sqrt(SHARE[what === 'full' ? 'energy' : what]) / SPREAD[slot][what]; }
  var TODAY_SPLIT = { lever: 0.45, dir: 0.30, lean: 0.25 }; // how the twenty-five for today are shared: the slot's lever, the lucky direction, the transits' lean
  var PRIOR = 6; // the engine's PRIOR: one old unit is six of the new
  var MARGIN = { go: 13.2, eat: 9.6, drink: 9.6 }; // the engine's MARGIN: how far under the best a thing may stand and still be chosen. Here it is the spread of the day's own tie-break
  var CHAIN_COST = 5, BIG_COST = 10; // a chain's branch, among things to eat and drink: five of a hundred less than a place of its own; one of the big chains (BIG) ten
  var UNKNOWN_HOURS = 8, UNKNOWN_AT_NIGHT = 20, UNKNOWN_OUTDOORS = 1; // a place whose hours nobody has written down loses eight of a hundred, so that one known to be open comes first; from ten at night to eight in the morning, when most are shut, twenty, a park too; by day a park or a pier hardly any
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
      var p = card.person, ctx = card.ctx, T = E.transitsOf(p, ctx, natal || E.planets(p.jd)), home = E.mod(ctx.moonSign - (p.houseSign === undefined ? p.sunSign : p.houseSign), 12) + 1, out = {}, h, row, k; // houseSign: the rising sign, in an engine that knows it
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
  var NEARER = 0.25; // what the edge of the circle costs against the doorstep, as a share of what energy means
  var QUALITY = { prior: 8, full: 0.85 }; // how much how good a place is weighs: eight points of a hundred at any energy; with a full tank it is most of what energy means (85%, the rest is nearness)

  /* ---------- the chart's say ----------
     The owner, 2026-12-22: so far only the energy and the mood seemed to count, the chart did not weigh much. She was right. On paper the chart had forty of a
     hundred; measured on real streets it decided a fifth to a quarter of what set one shop apart from the next, the birth chart itself 4 to 9 in a hundred, because
     it spoke only through ten coarse tags (quiet, bold ...) that half the shops share. So the chart now leads (SHARE), and every kind of place has ties of its own:

     TIES: p, the bodies that rule that sort of place, food or drink, the first in full, the second by half; h, the houses of the chart it belongs to. They follow the
     usual rulerships of the tradition (the Moon over broth, milk, baths and the home; Mercury over books, talk, markets and short errands; Venus over sweets, flowers,
     gardens and beauty; Mars over fire, iron, chilli and strain; Jupiter over feasts, foreign parts and wide open places; Saturn over old, plain and quiet things;
     the Sun over stages, high places and whatever is out in front; Uranus over the odd, Neptune over the sea, wine, music and pictures that move, Pluto over cellars,
     second lives, steam and what is black and strong) and the houses' usual matters (2 taste, 3 the neighbourhood and talk, 4 home, 5 play, 6 the body and daily life,
     7 two people, 8 secrets, 9 travel and study, 10 what is seen, 11 friends, 12 being left in peace). A house is tied to a kind only where the reason can be said in one
     plain clause, and that clause is what the card says (AT_HOME). They are a reading, not a finding. */
  function tie(p, h) { return { p: p, h: h }; }
  var TIES = {
    ramen: tie({ moon: 1, mars: 0.5 }, { 4: 1, 12: 0.5 }), dumplings: tie({ moon: 1, jupiter: 0.5 }, { 4: 1, 11: 0.5 }), dimsum: tie({ mercury: 1, jupiter: 0.5 }, { 11: 1, 3: 0.6 }), hotpot: tie({ mars: 1, jupiter: 0.5 }, { 11: 1 }),
    noodles: tie({ mercury: 1, moon: 0.5 }, { 6: 1 }), sushi: tie({ neptune: 1, venus: 0.5 }, { 2: 1 }), dessert: tie({ venus: 1, moon: 0.4 }, { 5: 1, 2: 0.6 }), ice_cream: tie({ moon: 1, venus: 0.6 }, { 5: 1 }),
    japanese: tie({ saturn: 1, neptune: 0.5 }, { 6: 1, 9: 0.5 }), korean: tie({ mars: 1, pluto: 0.6 }, { 11: 1, 9: 0.5 }), chinese: tie({ jupiter: 1, moon: 0.5 }, { 4: 1, 11: 0.6 }), thai: tie({ mars: 1, venus: 0.5 }, { 9: 1 }),
    vietnamese: tie({ moon: 1, mercury: 0.5 }, { 9: 1, 6: 0.5 }), indian: tie({ jupiter: 1, mars: 0.6 }, { 9: 1 }), italian: tie({ venus: 1, jupiter: 0.5 }, { 7: 1 }), pizza: tie({ mercury: 1, mars: 0.5 }, { 11: 1 }),
    burger: tie({ mars: 1, sun: 0.5 }, { 5: 1 }), mexican: tie({ mars: 1, uranus: 0.5 }, { 9: 1, 5: 0.6 }), mediterranean: tie({ sun: 1, jupiter: 0.6 }, { 9: 1, 11: 0.5 }), seafood: tie({ neptune: 1 }, { 2: 1 }),
    grill: tie({ mars: 1, sun: 0.6 }, { 2: 1 }), french: tie({ venus: 1, sun: 0.5 }, { 7: 1, 10: 0.6 }), salad: tie({ mercury: 1, venus: 0.4 }, { 6: 1 }), vegetarian: tie({ saturn: 1, venus: 0.5 }, { 6: 1 }),
    brunch: tie({ sun: 1, moon: 0.5 }, { 5: 1, 7: 0.5 }), deli: tie({ mercury: 1, saturn: 0.4 }, { 6: 1 }), bakery: tie({ moon: 1, venus: 0.6 }, { 4: 1 }), food_hall: tie({ mercury: 1, jupiter: 0.6 }, { 11: 1 }),
    restaurant: tie({}, {}),
    izakaya: tie({ neptune: 1, jupiter: 0.5 }, { 11: 1, 3: 0.5 }), bubble_tea: tie({ venus: 1, moon: 0.6 }, { 5: 1 }), juice: tie({ sun: 1, venus: 0.5 }, { 6: 1 }), tea_house: tie({ saturn: 1, moon: 0.5 }, { 12: 1, 3: 0.5 }),
    cocktail_bar: tie({ neptune: 1, venus: 0.6 }, { 5: 1, 8: 0.6 }), wine_bar: tie({ venus: 1, neptune: 0.6 }, { 7: 1 }), pub: tie({ jupiter: 1, neptune: 0.4 }, { 11: 1, 3: 0.5 }), bar: tie({ pluto: 1, neptune: 0.5 }, { 8: 1, 11: 0.4 }),
    cafe: tie({ mercury: 1, pluto: 0.5 }, { 3: 1, 6: 0.6 }),
    live_music: tie({ neptune: 1, uranus: 0.5 }, { 5: 1, 11: 0.6 }), karaoke: tie({ sun: 1, venus: 0.6 }, { 11: 1, 5: 0.6 }), park: tie({ jupiter: 1, venus: 0.5 }, { 6: 1 }), garden: tie({ venus: 1, moon: 0.5 }, { 12: 1, 5: 0.4 }),
    waterfront: tie({ moon: 1, neptune: 0.6 }, { 12: 1 }), viewpoint: tie({ sun: 1, jupiter: 0.5 }, { 9: 1 }), ferry: tie({ neptune: 1, mercury: 0.6 }, { 9: 1 }), museum: tie({ saturn: 1, jupiter: 0.5 }, { 9: 1 }),
    gallery: tie({ venus: 1, uranus: 0.5 }, { 5: 1 }), aquarium: tie({ neptune: 1, moon: 0.6 }, { 5: 1 }), cinema: tie({ neptune: 1, sun: 0.4 }, { 5: 1, 12: 0.6 }), theatre: tie({ sun: 1, venus: 0.5 }, { 5: 1 }),
    nightclub: tie({ pluto: 1, venus: 0.5 }, { 5: 1, 11: 0.5 }), bowling: tie({ jupiter: 1, mars: 0.6 }, { 11: 1, 5: 0.6 }), arcade: tie({ uranus: 1, mercury: 0.5 }, { 5: 1, 11: 0.5 }), escape_room: tie({ mercury: 1, pluto: 0.6 }, { 8: 1, 11: 0.6 }),
    climbing: tie({ mars: 1, saturn: 0.5 }, { 6: 1, 1: 0.6 }), yoga: tie({ saturn: 1, moon: 0.5 }, { 6: 1, 12: 0.6 }), pool: tie({ moon: 1, mars: 0.5 }, { 6: 1 }), gym: tie({ mars: 1 }, { 6: 1, 1: 0.6 }),
    spa: tie({ moon: 1, pluto: 0.6 }, { 12: 1, 6: 0.6 }), massage: tie({}, {}), nails: tie({ venus: 1 }, { 1: 1 }), hair: tie({ sun: 1, venus: 0.6 }, { 1: 1, 10: 0.6 }),
    bookstore: tie({ mercury: 1, saturn: 0.5 }, { 9: 1, 3: 0.6 }), library: tie({ saturn: 1, mercury: 0.6 }, { 12: 1, 9: 0.6 }), market: tie({ mercury: 1, moon: 0.6 }, { 3: 1, 2: 0.6 }), mall: tie({ jupiter: 1, venus: 0.6 }, { 2: 1 }),
    thrift: tie({ pluto: 1, saturn: 0.6 }, { 8: 1, 2: 0.5 }), flowers: tie({ venus: 1, moon: 0.4 }, { 7: 1, 5: 0.6 }), worship: tie({ jupiter: 1, saturn: 0.5 }, { 12: 1 }), stay: tie({}, {})
  };
  var BODIES = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
  var RULES = ['mars', 'venus', 'mercury', 'moon', 'sun', 'mercury', 'venus', 'pluto', 'jupiter', 'saturn', 'uranus', 'neptune'], RULED = { 7: 'mars', 10: 'saturn', 11: 'jupiter' }; // who rules each sign, as the owner's own table has it; and who ruled the three before the far planets were found, who keep a part
  var OWN = { sun: [4], moon: [3], mercury: [2, 5], venus: [1, 6], mars: [0, 7], jupiter: [8, 11], saturn: [9, 10] }, EXALTED = { sun: 0, moon: 1, mercury: 5, venus: 11, mars: 9, jupiter: 3, saturn: 6 }; // where a body is at home, and where it is honoured. Not for the three far ones: they stay in a sign for years, and would only say how old a person is
  /* How strong each body stands in this person's chart, 0 to 1, and why, the weightiest reason first: rules the rising sign (asc) or, where no hour is known, the
     Sun sign (sunr); is the Sun or the Moon; stands in the first, tenth, seventh or fourth house (h1 ...), which wants the hour; is in its own sign or honoured. */
  function bornWith(E, card, natal) {
    var p = card.person, nat = natal, out = { s: {}, why: {}, sign: {}, house: {}, timed: false, asc: null }, top = 0; if (!p) return null;
    try { nat = nat || E.planets(p.jd); } catch (err) { return null; } if (!nat || !nat.length) return null;
    var timed = p.ascLon !== null && p.ascLon !== undefined, home = p.houseSign === undefined ? p.sunSign : p.houseSign, sum = {}; out.timed = timed; out.asc = timed ? home : null;
    BODIES.forEach(function (b) { sum[b] = 0; out.why[b] = []; });
    function add(b, n, why) { if (!b) return; sum[b] += n; out.why[b].push({ k: why, n: n }); }
    nat.forEach(function (b) { out.sign[b.name] = b.sign; out.house[b.name] = mod12(b.sign - home) + 1; });
    if (p.moonSign === null && !timed) out.sign.moon = null; // the Moon changed sign that day and the hour is not known: nothing is said of her sign
    if (timed) { add(RULES[home], 3, 'asc'); add(RULED[home], 1.2, 'asc'); }
    add(RULES[p.sunSign], timed ? 1.6 : 3, 'sunr'); add(RULED[p.sunSign], timed ? 0.7 : 1.2, 'sunr'); add('sun', 1.2, 'self'); add('moon', 1.2, 'self'); if (out.sign.moon !== null) add(RULES[out.sign.moon], 1, 'moonr');
    BODIES.forEach(function (b) {
      var sg = out.sign[b], h = out.house[b]; if (sg === undefined || sg === null) return;
      if (timed) { if (h === 1) add(b, 2.2, 'h1'); else if (h === 10) add(b, 1.6, 'h10'); else if (h === 7) add(b, 1.1, 'h7'); else if (h === 4) add(b, 1.1, 'h4'); }
      if (OWN[b] && OWN[b].indexOf(sg) >= 0) add(b, 1.2, 'own'); else if (EXALTED[b] === sg) add(b, 0.8, 'exalt');
    });
    BODIES.forEach(function (b) { if (b === 'sun' || b === 'moon') out.why[b] = out.why[b].filter(function (r) { return r.k !== b + 'r'; }); out.why[b].sort(function (x, y) { return y.n - x.n; }); if (sum[b] > top) top = sum[b]; }); // the Sun in Leo and the Moon in Cancer rule their own sign: that is said once, as their own sign
    BODIES.forEach(function (b) { out.s[b] = top ? sum[b] / top : 0; });
    return out;
  }
  function mod12(n) { return ((n % 12) + 12) % 12; }
  // What each sign likes. moon: what settles a person, at table; venus: what pleases them; mars: how they go out. f flavours, t warmth, s tags of the kinds, el its element.
  var LIKES = {
    moon: [{ f: ['spicy', 'salty'], t: 'hot', s: ['bold', 'playful'] }, { f: ['sweet', 'salty'], t: 'warm', s: ['indulgent', 'classic'] }, { f: ['sour', 'sweet'], t: 'cool', s: ['playful', 'share'] }, { f: ['salty', 'sweet'], t: 'hot', s: ['comforting', 'classic'] },
      { f: ['sweet', 'salty'], t: 'warm', s: ['signature', 'indulgent'] }, { f: ['bitter', 'sour'], t: 'cool', s: ['clean', 'classic'] }, { f: ['sweet', 'sour'], t: 'cool', s: ['quiet', 'classic'] }, { f: ['bitter', 'spicy'], t: 'hot', s: ['bold', 'indulgent'] },
      { f: ['spicy', 'sour'], t: 'hot', s: ['adventurous', 'share'] }, { f: ['salty', 'bitter'], t: 'warm', s: ['classic', 'quiet'] }, { f: ['sour', 'bitter'], t: 'cold', s: ['adventurous', 'playful'] }, { f: ['sweet', 'salty'], t: 'warm', s: ['comforting', 'quiet'] }],
    venus: [{ f: ['spicy'], t: 'hot', s: ['bold', 'playful'], el: 'fire' }, { f: ['sweet'], t: 'warm', s: ['indulgent', 'classic'], el: 'earth' }, { f: ['sour'], t: 'cool', s: ['playful', 'share'], el: 'air' }, { f: ['salty', 'sweet'], t: 'warm', s: ['comforting', 'classic'], el: 'water' },
      { f: ['sweet'], t: 'hot', s: ['signature', 'indulgent'], el: 'fire' }, { f: ['bitter', 'sour'], t: 'cool', s: ['clean', 'quiet'], el: 'earth' }, { f: ['sweet'], t: 'cool', s: ['classic', 'share'], el: 'air' }, { f: ['bitter', 'spicy'], t: 'hot', s: ['bold', 'signature'], el: 'water' },
      { f: ['spicy'], t: 'hot', s: ['adventurous', 'share'], el: 'fire' }, { f: ['bitter', 'salty'], t: 'warm', s: ['classic', 'quiet'], el: 'earth' }, { f: ['sour'], t: 'cold', s: ['adventurous', 'playful'], el: 'air' }, { f: ['sweet', 'salty'], t: 'cold', s: ['quiet', 'comforting'], el: 'water' }],
    mars: [{ s: ['bold', 'playful'], el: 'fire' }, { s: ['indulgent', 'comforting'], el: 'earth' }, { s: ['playful', 'adventurous'], el: 'air' }, { s: ['comforting', 'quiet'], el: 'water' }, { s: ['signature', 'playful'], el: 'fire' }, { s: ['clean', 'quiet'], el: 'earth' },
      { s: ['share', 'classic'], el: 'air' }, { s: ['bold', 'adventurous'], el: 'water' }, { s: ['adventurous', 'share'], el: 'fire' }, { s: ['classic', 'signature'], el: 'earth' }, { s: ['adventurous', 'playful'], el: 'air' }, { s: ['quiet', 'comforting'], el: 'water' }]
  };
  var NEAR_TEMP = { hot: 'warm', warm: 'hot', cool: 'cold', cold: 'cool' };
  function liking(row, k, slot) { // how far a kind answers what one sign likes, 0 to 1
    if (!row) return 0.4;
    var st = carried(k.styles, row.s) / 2;
    if (slot === 'go') return 0.65 * st + 0.35 * (k.wel === row.el ? 1 : 0);
    var fl = 0.3; if (k.flavor.length) { fl = 0; row.f.forEach(function (f, i) { var at = k.flavor.indexOf(f); if (at >= 0) fl = Math.max(fl, (at ? 0.6 : 1) * (i ? 0.7 : 1)); }); }
    return 0.42 * fl + 0.23 * (k.temp === row.t ? 1 : NEAR_TEMP[k.temp] === row.t ? 0.5 : 0) + 0.35 * st;
  }
  /* Some kinds would please almost every chart (sweet things: the Moon is strong in everybody), and some swing far wider than others. What counts is what is special to
     this one, so each kind is held against how it does over three thousand made-up births: [average, spread] with the hour, without it, and for the sky of the day.
     Made by `node lab8/nearby/weights.js base`. */
  var BASE = { ramen: [0.423, 0.164, 0.362, 0.137, 0.392, 0.119], dumplings: [0.449, 0.165, 0.383, 0.137, 0.393, 0.117], dimsum: [0.381, 0.185, 0.275, 0.179, 0.386, 0.101], hotpot: [0.331, 0.191, 0.255, 0.18, 0.378, 0.105], noodles: [0.403, 0.19, 0.303, 0.184, 0.392, 0.112], sushi: [0.267, 0.156, 0.196, 0.144, 0.376, 0.091], izakaya: [0.313, 0.173, 0.229, 0.164, 0.374, 0.083], bubble_tea: [0.383, 0.198, 0.311, 0.194, 0.393, 0.113], juice: [0.397, 0.156, 0.35, 0.125, 0.383, 0.103], dessert: [0.363, 0.198, 0.294, 0.197, 0.386, 0.096], ice_cream: [0.45, 0.162, 0.388, 0.135, 0.396, 0.124], tea_house: [0.396, 0.167, 0.313, 0.156, 0.381, 0.094], japanese: [0.326, 0.175, 0.244, 0.161, 0.373, 0.085], korean: [0.366, 0.193, 0.276, 0.188, 0.377, 0.098], chinese: [0.395, 0.179, 0.311, 0.167, 0.388, 0.099], thai: [0.339, 0.176, 0.262, 0.166, 0.381, 0.105], vietnamese: [0.468, 0.152, 0.394, 0.126, 0.396, 0.117], indian: [0.377, 0.188, 0.288, 0.175, 0.383, 0.105], italian: [0.386, 0.181, 0.3, 0.178, 0.383, 0.103], pizza: [0.408, 0.184, 0.296, 0.177, 0.385, 0.11], burger: [0.351, 0.168, 0.277, 0.161, 0.379, 0.105], mexican: [0.329, 0.183, 0.25, 0.171, 0.376, 0.095], mediterranean: [0.471, 0.142, 0.401, 0.111, 0.386, 0.099], seafood: [0.222, 0.152, 0.166, 0.145, 0.363, 0.084], grill: [0.384, 0.167, 0.303, 0.16, 0.381, 0.107], french: [0.405, 0.202, 0.324, 0.199, 0.384, 0.097], salad: [0.325, 0.202, 0.237, 0.19, 0.385, 0.106], vegetarian: [0.332, 0.171, 0.255, 0.159, 0.376, 0.095], brunch: [0.468, 0.158, 0.412, 0.123, 0.388, 0.103], deli: [0.339, 0.188, 0.245, 0.181, 0.382, 0.106], bakery: [0.463, 0.175, 0.396, 0.148, 0.398, 0.125], food_hall: [0.391, 0.186, 0.283, 0.18, 0.389, 0.11], live_music: [0.229, 0.172, 0.15, 0.166, 0.372, 0.08], karaoke: [0.436, 0.158, 0.373, 0.134, 0.387, 0.098], cocktail_bar: [0.302, 0.154, 0.225, 0.145, 0.378, 0.087], wine_bar: [0.332, 0.197, 0.255, 0.193, 0.381, 0.103], pub: [0.313, 0.174, 0.24, 0.162, 0.376, 0.089], bar: [0.251, 0.166, 0.175, 0.152, 0.37, 0.082], cafe: [0.351, 0.198, 0.251, 0.183, 0.383, 0.098], restaurant: [0.297, 0.039, 0.305, 0.036, 0.33, 0], park: [0.314, 0.184, 0.23, 0.169, 0.381, 0.101], garden: [0.356, 0.204, 0.279, 0.206, 0.39, 0.103], waterfront: [0.374, 0.156, 0.307, 0.132, 0.391, 0.122], viewpoint: [0.419, 0.143, 0.359, 0.113, 0.385, 0.103], ferry: [0.264, 0.159, 0.176, 0.152, 0.382, 0.097], museum: [0.296, 0.167, 0.213, 0.16, 0.378, 0.096], gallery: [0.306, 0.192, 0.224, 0.19, 0.381, 0.102], aquarium: [0.294, 0.159, 0.217, 0.156, 0.384, 0.101], cinema: [0.269, 0.17, 0.198, 0.165, 0.373, 0.08], theatre: [0.393, 0.142, 0.334, 0.114, 0.384, 0.104], nightclub: [0.263, 0.17, 0.173, 0.156, 0.377, 0.085], bowling: [0.316, 0.18, 0.227, 0.169, 0.381, 0.097], arcade: [0.279, 0.17, 0.188, 0.152, 0.378, 0.087], escape_room: [0.355, 0.209, 0.247, 0.198, 0.384, 0.101], climbing: [0.289, 0.185, 0.206, 0.182, 0.374, 0.094], yoga: [0.301, 0.175, 0.223, 0.167, 0.381, 0.093], pool: [0.372, 0.151, 0.307, 0.128, 0.39, 0.121], gym: [0.231, 0.171, 0.164, 0.167, 0.366, 0.091], spa: [0.406, 0.168, 0.336, 0.145, 0.39, 0.115], massage: [0.287, 0.093, 0.288, 0.093, 0.33, 0], nails: [0.295, 0.19, 0.229, 0.193, 0.372, 0.099], hair: [0.386, 0.143, 0.323, 0.115, 0.385, 0.099], bookstore: [0.324, 0.193, 0.222, 0.185, 0.385, 0.099], library: [0.291, 0.168, 0.2, 0.155, 0.382, 0.093], market: [0.398, 0.189, 0.297, 0.177, 0.395, 0.109], mall: [0.309, 0.169, 0.221, 0.154, 0.384, 0.103], thrift: [0.295, 0.178, 0.202, 0.167, 0.373, 0.085], flowers: [0.363, 0.191, 0.289, 0.192, 0.386, 0.098], worship: [0.296, 0.178, 0.212, 0.165, 0.378, 0.098], stay: [0.237, 0.063, 0.237, 0.063, 0.33, 0] };
  var WIDE = 0.12; function above(k, what, v) { var b = BASE[k.id]; return b ? 0.4 + WIDE * Math.max(-3, Math.min(3, (v - b[what * 2]) / Math.max(b[what * 2 + 1], 0.04))) : v; } // so many spreads over or under its own average
  function natalSay(k, slot, born) { // what the birth chart says of a kind: { v: 0 to 1, body, likes: which of the two it leans on, and how much of each }
    var t = TIES[k.id] || tie({}, {}), best = null, sum = 0, n = 0, b; if (!born) return { v: 0.4, plain: 0.4, planet: 0.4, taste: 0.4, body: null, lead: null };
    for (b in t.p) { var x = t.p[b] * (born.s[b] || 0); sum += (n ? 0.5 : 1) * x; n++; if (!best || x > best.x) best = { b: b, x: x }; }
    var planet = n ? clamp01(sum / 1.25) : 0.3, two = slot === 'go' ? ['mars', 'venus'] : ['moon', 'venus'], a = liking(born.sign[two[0]] === null || born.sign[two[0]] === undefined ? null : LIKES[two[0]][born.sign[two[0]]], k, slot), c = liking(LIKES.venus[born.sign.venus], k, slot);
    var v = 0.6 * planet + 0.4 * (0.5 * a + 0.5 * c); return { v: above(k, born.timed ? 0 : 1, v), plain: v, planet: planet, taste: 0.5 * a + 0.5 * c, body: best && best.b, x: best ? best.x : 0, lead: born.sign[two[0]] !== null && born.sign[two[0]] !== undefined && a >= c ? two[0] : 'venus', first: a, second: c };
  }
  /* Today's sky over this chart. duty: the closest contact between a body in today's sky and one of theirs, the same that puts a guardian on duty on the page. On a kind
     angle (sextile, trine, or a kindly body right on theirs) one goes where the moving body rules; on a hard one, where the body of theirs that is hit is looked after,
     and not where the moving one rules. house: the house today's Moon is in counts in full, a house that stands well for a half, one that stands badly against. */
  var ORB = { moon: 6, sun: 3, mercury: 3, venus: 3, mars: 3, jupiter: 2, saturn: 2, uranus: 1.5, neptune: 1.5, pluto: 1.5 }, HEAVY_ON = { mars: 1, saturn: 1, uranus: 1, neptune: 1, pluto: 1 }; // the engine's TR_ORB and TR_ON
  function skyNow(E, card, natal) {
    var p = card.person, ctx = card.ctx, T, h, best = null, near = Infinity, out = { duty: null, follow: {}, house: [0], tone: [null], moon: 0 }; if (!p) return null;
    try { T = E.transitsOf(p, ctx, natal || E.planets(p.jd)); } catch (err) { return null; } if (!T || T.length < 13) return null;
    out.moon = mod12(ctx.moonSign - (p.houseSign === undefined ? p.sunSign : p.houseSign)) + 1;
    for (h = 1; h <= 12; h++) {
      (T[h].hits || []).forEach(function (x) { if (x.kind !== 'angle') return; var d = x.orb / (ORB[x.t] || 2); if (d < near) { near = d; best = x; } });
      var lean = T[h].tone === 'g' ? Math.min(1, T[h].score / 2.5) : T[h].tone === 't' ? -Math.min(1, -T[h].score / 2.5) : 0; out.tone.push(T[h].tone); out.house.push(Math.max(-1, Math.min(1, (h === out.moon ? 0.9 : 0) + 0.55 * lean)));
    }
    if (best) {
      var kind = best.angle === 60 || best.angle === 120 || (best.angle === 0 && !HEAVY_ON[best.t]); out.duty = { t: best.t, n: best.n, angle: best.angle, orb: best.orb, kind: kind };
      if (kind) { out.follow[best.n] = 0.4; out.follow[best.t] = 1; } else { out.follow[best.t] = -0.7; out.follow[best.n] = 1; }
    } else out.follow.moon = 0.6; // a quiet sky: the Moon is on duty, as on the page
    return out;
  }
  function skySay(k, sky) { // what today's sky says of a kind: { duty: 0 to 1, house: 0 to 1, body, at }
    var t = TIES[k.id] || tie({}, {}), d = 0, best = null, b, h, s = 0, w = 0, top = null; if (!sky) return { v: 0.4, plain: 0.33, duty: 0.41, house: 0.5, body: null, at: 0 };
    for (b in t.p) if (sky.follow[b]) { var x = t.p[b] * sky.follow[b]; d += x; if (x > 0 && (!best || x > best.x)) best = { b: b, x: x }; }
    for (h in t.h) { s += t.h[h] * sky.house[h]; w += t.h[h]; if (sky.house[h] > 0.2 && (!top || t.h[h] * sky.house[h] > top.x)) top = { h: +h, x: t.h[h] * sky.house[h] }; }
    var duty = clamp01((d + 0.7) / 1.7), house = w ? (s / w + 1) / 2 : 0.5, plain = TODAY_MIX.duty * duty + TODAY_MIX.house * house; return { v: above(k, 2, plain), plain: plain, duty: duty, house: house, body: best && best.b, at: top ? top.h : 0 };
  }

  /* ---------- mood and energy draw the circle, the chart picks inside it ----------
     How far each kind answers each mood, in the order great, calm, tired, low, restless, celebrating: 0 not at all, 1 partly, 2 well. For outings it is strict, at table
     easier. What does not answer the mood at all is not in the running (floors(), in pick), whatever the chart says of it: a gym for somebody who said they are
     celebrating reads as a mistake, and so it was one. A restaurant of which the map does not say what it cooks answers none: nothing true could be said for it. */
  var MOOD_NAMES = ['great', 'calm', 'tired', 'low', 'restless', 'celebrating'], ANSWERS = {
    live_music: '200022', karaoke: '200012', park: '121210', garden: '121200', waterfront: '121210', viewpoint: '220111', ferry: '211121', museum: '220100', gallery: '220110', aquarium: '221201', cinema: '212201',
    theatre: '201002', nightclub: '200022', bowling: '200022', arcade: '200022', escape_room: '200022', climbing: '100020', yoga: '021100', pool: '110120', gym: '000020', spa: '012201', nails: '101101',
    hair: '100100', bookstore: '021100', library: '021100', market: '200021', mall: '100011', thrift: '200020', flowers: '210201', worship: '021200', ramen: '112210', dumplings: '112201', dimsum: '210102',
    hotpot: '200022', noodles: '112210', sushi: '220001', dessert: '210202', ice_cream: '210101', japanese: '122100', korean: '201122', chinese: '111212', thai: '200021', vietnamese: '122200', indian: '101121',
    italian: '211201', pizza: '201112', burger: '201111', mexican: '200022', mediterranean: '210002', seafood: '210002', grill: '200022', french: '210002', salad: '120000', vegetarian: '120000', brunch: '211201',
    deli: '101000', bakery: '112200', food_hall: '200012', restaurant: '000000', izakaya: '201012', bubble_tea: '100101', juice: '211111', tea_house: '122210', cocktail_bar: '210022', wine_bar: '221002', pub: '201012',
    bar: '210022', cafe: '122221', massage: '000000', stay: '022200'
  };
  function answers(k, mood) { var i = MOOD_NAMES.indexOf(mood), a = ANSWERS[k.id]; return a ? +a.charAt(i < 0 ? 1 : i) : 1; }
  var NEED = { go: [12, 4], eat: [12, 4], drink: [6, 2] }; // so many places, of so many kinds, must be left for the chart to choose among; with fewer, the floor goes down a step
  function enough(list, slot) { var kinds = {}, n = 0; list.forEach(function (c) { if (!kinds[c.k.id]) { kinds[c.k.id] = 1; n++; } }); return list.length >= NEED[slot][0] && n >= NEED[slot][1]; }

  /* ---------- a card turned before its shop was known ----------
     The dish, the drink or the outing on a turned card stays what it is; what it still wants is a place of that same kind. Here is which kinds
     will do for each of the engine's own entries: the first ones where it is what the place is for. 'kind~words' wants the words in the name
     too. An empty list: a thing of one's own kitchen or one's own home, for which no shop is owed. null: an outing the kinds here have no name for. */
  var ITEM_KINDS = {
    'g-shakshuka': ['brunch', 'mediterranean'], 'g-pancakes': ['brunch'], 'g-bagel': ['deli'], 'g-croissant': ['bakery'], 'g-breakfast-tacos': ['mexican'], 'g-avocado-toast': ['brunch', 'cafe'], 'g-congee': ['dimsum', 'chinese'], 'g-chilaquiles': ['mexican'],
    'g-yogurt-figs': ['brunch', 'cafe'], 'g-miso-soup-rice': ['japanese'], 'g-grapefruit': ['brunch'], 'g-dimsum': ['dimsum'], 'g-pho': ['vietnamese'], 'g-spicy-tuna': ['japanese', 'sushi'], 'g-chopped-salad': ['salad'], 'g-soup-dumplings': ['dumplings'],
    'g-grilled-cheese': ['deli', 'brunch'], 'g-falafel': ['mediterranean'], 'g-bitter-greens': ['italian'], 'g-al-pastor': ['mexican'], 'g-ramen': ['ramen'], 'g-poke': ['salad'], 'g-pepper-noodles': ['noodles'], 'g-lentil-soup': ['mediterranean'], 'g-banh-mi': ['vietnamese'],
    'g-kimchi-stew': ['korean'], 'g-dark-mole': ['mexican'], 'g-pistachio-gelato': ['ice_cream'], 'g-pretzel': ['bakery'], 'g-dark-chocolate': ['dessert'], 'g-shortbread': ['tea_house', 'bakery'], 'g-salted-caramel': ['dessert', 'ice_cream'], 'g-chili-mango': ['mexican', 'juice'],
    'g-olives': ['mediterranean'], 'g-green-apple': [], 'g-egg-tart': ['bakery', 'dimsum'], 'g-wasabi-peas': [], 'g-oysters': ['seafood'], 'g-hot-pot': ['hotpot'], 'g-margherita': ['pizza'], 'g-steak-frites': ['grill', 'french'], 'g-omakase': ['sushi'], 'g-kbbq': ['korean'],
    'g-cacio-e-pepe': ['italian'], 'g-whole-fish': ['seafood'], 'g-mapo': ['chinese'], 'g-broccoli-rabe': ['italian', 'vegetarian'], 'g-dal': ['indian'], 'g-onion-soup': ['french'], 'g-hand-rolls': ['sushi'], 'g-green-curry': ['thai'], 'g-ceviche': ['seafood'],
    'g-mushroom-risotto': ['italian'], 'g-radicchio': ['italian'], 'g-squid-ink': ['italian'], 'g-sour-soup': ['chinese'], 'g-mezze': ['mediterranean'], 'g-slice': ['pizza'], 'g-late-dumplings': ['dumplings'], 'g-fries': ['burger'], 'g-kimchi-rice': ['korean'],
    'g-instant-noodles': [], 'g-toast-jam': [], 'g-pickles': [], 'g-soft-serve': ['ice_cream'], 'g-chocolate-tart': ['dessert', 'bakery'], 'g-miso-soup-late': ['japanese'], 'g-ginger-candy': [],
    'g-black-coffee': ['cafe'], 'g-matcha': ['cafe', 'tea_house'], 'g-flat-white': ['cafe'], 'g-espresso-tonic': ['cafe'], 'g-chai': ['tea_house', 'cafe'], 'g-turmeric-latte': ['cafe'], 'g-hibiscus': ['tea_house', 'cafe'], 'g-jasmine': ['tea_house'], 'g-salted-lassi': ['indian'],
    'g-cold-brew-black': ['cafe'], 'g-lemonade': ['juice', 'cafe'], 'g-ginger-beer': ['juice', 'cafe'], 'g-salted-lime': ['vietnamese', 'thai', 'juice'], 'g-cherry-spritz': ['cafe', 'juice'], 'g-tonic-bitters': ['cafe'], 'g-chamomile': ['tea_house', 'cafe'],
    'g-seaweed-broth': ['japanese', 'noodles'], 'g-black-sesame-milk': ['bubble_tea', 'dessert'], 'g-dirty-martini': ['cocktail_bar', 'bar'], 'g-negroni': ['cocktail_bar', 'bar'], 'g-spicy-marg': ['cocktail_bar', 'bar', 'mexican'], 'g-aperol': ['cocktail_bar', 'wine_bar', 'bar'],
    'g-old-fashioned': ['cocktail_bar', 'bar'], 'g-white-wine': ['wine_bar', 'bar'], 'g-espresso-martini': ['cocktail_bar', 'bar'], 'g-hot-sake': ['izakaya', 'sushi', 'japanese'], 'g-mezcal': ['cocktail_bar', 'bar', 'mexican'], 'g-champagne': ['wine_bar', 'cocktail_bar', 'bar'],
    'g-gin-tonic': ['cocktail_bar', 'bar'], 'g-mule': ['cocktail_bar', 'bar'], 'g-volcano-red': ['wine_bar', 'bar'], 'g-hot-toddy': ['cocktail_bar', 'pub', 'bar'], 'g-stout': ['pub'], 'g-michelada': ['mexican', 'bar', 'pub'], 'g-green-chartreuse': ['cocktail_bar', 'bar'],
    'a-amusement': null, 'a-flower-market': ['flowers'], 'a-museum': ['museum'], 'a-flea': ['market~flea|antique|vintage|bazaar|swap|跳蚤|旧货', 'thrift'], 'a-hike': ['viewpoint', 'park~\\bhills?\\b|\\bmount\\b|\\bmountain|\\bpeak\\b|\\bridge\\b|\\bcliffs?\\b|palisades|summit|overlook|\\btrail|\\bforest\\b|reservation|preserve|山|岭|嶺|峰'], 'a-water-walk': ['waterfront', 'park~river|water|pier|bay|lake|beach|shore|harbou?r|河|湖|海'], 'a-pottery': null, 'a-picnic': ['park'],
    'a-bookstore': ['bookstore'], 'a-arcade': ['arcade'], 'a-botanical': ['garden~botanic|conservator|arboretum|horticultur|greenhouse|glasshouse|植物|温室'], 'a-climb': ['climbing'], 'a-aquarium': ['aquarium'], 'a-thrift': ['thrift'], 'a-matinee': ['cinema'], 'a-farmers-market': ['market'], 'a-run': ['park'], 'a-gallery': ['gallery'], 'a-ferry': ['ferry'],
    'a-blowout': ['hair'], 'a-manicure': ['nails'], 'a-sunbath': ['park', 'garden'], 'a-bake': [], 'a-swim': ['pool'], 'a-spa': ['spa'], 'a-cocktail-bar': ['cocktail_bar', 'bar'], 'a-karaoke': ['karaoke'], 'a-jazz': ['live_music~jazz|blue', 'bar~jazz', 'nightclub~jazz'], 'a-night-market': ['market~night|夜', 'food_hall'],
    'a-late-movie': ['cinema'], 'a-comedy': ['theatre~comedy', 'bar~comedy', 'live_music~comedy'], 'a-rooftop': ['viewpoint', 'bar~roof|sky|terrace', 'cocktail_bar~roof|sky|terrace'], 'a-bathhouse': ['spa~bath|sauna|banya|hammam|onsen|jjim|汗蒸|浴|澡|温泉|溫泉'], 'a-dance': ['nightclub'], 'a-massage': ['spa'], 'a-facial': ['spa'],
    'a-wine-bar': ['wine_bar'], 'a-bowling': ['bowling'], 'a-bridge-walk': ['waterfront', 'park~river|bridge|water|pier|bay|harbou?r'], 'a-dinner-party': [], 'a-live-show': ['live_music', 'theatre~playhouse|workshop|studio|little|repertory|\\blab\\b|cellar|loft|black box|小剧场'], 'a-night-garden': ['park'], 'a-plant-shop': ['flowers'], 'a-speakeasy': ['bar', 'cocktail_bar']
  };
  function fits(want, pl) { var i = want.indexOf('~'); return i < 0 ? pl.kind === want : pl.kind === want.slice(0, i) && rx(want.slice(i + 1), true).test(pl.name); }
  /* lacking(card, kept): the slots of a drawn card with no place of their own yet, and which kinds will do for each: { eat: ['ramen'] }. A slot whose
     thing is had at home, or that says to stay in, is not in it; one whose outing has no kind here has an empty list. null where nothing is wanted. */
  function lacking(card, kept) {
    var out = {}, any = false; if (!card || !card.picks) return null;
    SLOTS.forEach(function (sl) {
      var it = card.picks[sl]; if (!it || (kept && kept[sl]) || it.near || it.kind === 'stay' || !Object.prototype.hasOwnProperty.call(ITEM_KINDS, it.id)) return;
      var w = ITEM_KINDS[it.id]; if (w && !w.length) return; out[sl] = w || []; any = true;
    });
    return any ? out : null;
  }

  /* Out of doors only while there is light. A park, a garden, the water's edge or a look-out is suggested only where the Sun is still up, or not long down, when
     they get there and half an hour later; whatever the clock says, since in December it is dark at half past four. */
  var BY_LIGHT = /^(park|garden|waterfront|viewpoint)$/, DUSK = -3; // degrees: the end of a clear dusk, some fifteen minutes after sunset
  /* Not everything that is on the map is somewhere to send a stranger. unfit() gives the reason, or '' where there is none:
     a market stands on some days, or in some months: only where the map says it will be there; a strip of grass between two lanes ("… Mall", "… Triangle") is no
     outing, unless it is a famous one; a place of worship is suggested as a sight, so only a well-known one, never the congregation round the corner; a massage
     parlour is never suggested, and a spa only where it has a site of its own to look at first. asking: while the opening hours, which bring the site too, are still being asked for. */
  var PLOT = /\b(malls?|triangle|median|strip|sitting area)$/i;
  var STORE = /\b(home depot|lowe'?s|target|wal-?mart|costco|sam'?s club|bj'?s wholesale|best buy|kohl'?s|marshalls|t\.?j\.? ?maxx|burlington|ross dress|dollar (tree|general)|family dollar|five below|big lots|staples|petco|petsmart)\b/i; // errands, whatever the map files them under
  function unfit(k, pl, open, asking, sure) { // sure: how many of the cafés about have a name that speaks of coffee; with a few such, the rest (a billiard room, a florist) are not offered as cafés
    var t = pl.tags || {}; if (k.slot === 'go' && STORE.test(pl.name)) return 'an errand';
    if (k.id === 'cafe') return sure >= 4 && !speaksOfCoffee(pl) ? 'its name says something else' : ''; if (k.id === 'bubble_tea') return /chicken|bbq|grill|kitchen|restaurant|noodle|burger|sushi/i.test(pl.name) ? 'its name says something else' : '';
    if (k.id === 'market') return open === true || asking ? '' : 'not its day';
    if (k.id === 'park') return PLOT.test(pl.name) && !pl.notable ? 'a strip of green' : '';
    if (k.id === 'worship') return pl.notable ? '' : 'a congregation';
    if (k.id === 'massage') return 'not vouched for';
    if (k.id === 'spa') return asking || t.website || t['contact:website'] || t.wikidata || t.amenity === 'public_bath' ? '' : 'not vouched for';
    return '';
  }
  function sunHeight(date, lat, lon) { // degrees above the horizon, good to about a fifth of a degree
    var d = date.getTime() / 86400000 - 10957.5, g = (357.529 + 0.98560028 * d) * RAD, l = (280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD, e = (23.439 - 3.6e-7 * d) * RAD;
    var dec = Math.asin(Math.sin(e) * Math.sin(l)), ha = ((18.697374558 + 24.06570982441908 * d) * 15 + lon) * RAD - Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l));
    return Math.asin(Math.sin(lat * RAD) * Math.sin(dec) + Math.cos(lat * RAD) * Math.cos(dec) * Math.cos(ha)) / RAD;
  }
  function inTheDark(from, to, lat, lon) { return typeof lat === 'number' && typeof lon === 'number' && (sunHeight(from, lat, lon) < DUSK || sunHeight(to, lat, lon) < DUSK); }

  /* ---------- the weather, for an outing ----------
     On a day that is wet, windy, freezing or scorching nothing out of doors is offered: neither a place of such a kind, nor (the page sees to that, by leaving OUT_ITEMS out of
     what the engine may offer) an outing of the engine's own. sky: as wear.js reads it, { src: 'nws' or 'month' (none came: the month's ordinary day), t, feels, wet, windy, month }.
     A market counts as open air unless the map or its name says that it is under a roof. */
  var OUTSIDE = /^(park|garden|waterfront|viewpoint|ferry|market)$/, ROOFED = /\b(hall|indoors?|covered|shops|arcade|mall)\b|室内|大厅/i, COLD = 5, HOT = 33;
  var OUT_ITEMS = ['a-amusement', 'a-flea', 'a-hike', 'a-water-walk', 'a-picnic', 'a-botanical', 'a-farmers-market', 'a-run', 'a-ferry', 'a-sunbath', 'a-night-market', 'a-rooftop', 'a-bridge-walk', 'a-night-garden'];
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function roughSky(sky) { // -> null on a day for being out of doors; otherwise what is the matter with it: [Chinese, English]
    if (!sky || typeof sky.feels !== 'number') return null; var F = function (c) { return Math.round(c * 1.8 + 32); }, real = sky.src === 'nws', far = sky.feels <= COLD || sky.feels >= HOT;
    if (real && sky.wet) return sky.wet === 'snow' ? ['今天有雪', 'snow today'] : ['今天有雨', 'rain today'];
    if (far && !real) return ['按' + sky.month + '月的平常天算', 'as on an ordinary ' + MONTHS[sky.month - 1] + ' day'];
    if (far) return sky.t <= COLD || sky.t >= HOT ? ['今天外面' + sky.t + '度', 'it is ' + F(sky.t) + ' °F outside'] : ['今天体感' + sky.feels + '度', 'it feels like ' + F(sky.feels) + ' °F'];
    return real && sky.windy ? ['今天风大', 'windy today'] : null;
  }
  function outOfDoors(k, pl) { if (!OUTSIDE.test(k.id)) return false; if (k.id !== 'market') return true; var t = pl.tags || {}; return !(t.indoor === 'yes' || t.covered === 'yes' || (t.building && t.building !== 'no') || ROOFED.test(pl.name || '')); }

  /* ---------- the pick ----------
     input: { card: the engine's drawn card (drawCard), restrictions: the diet (as given to the engine), natal: planets (optional) }
     places: from parse() (each with dist and bearing from the person)
     ctx: { at: Date of the turn, radius (optional: radiusFor(card.energy)), engine (optional: TSEngine), have (optional: ids that have a picture),
            sky (optional: the weather of the next hours, roughSky()),
            only (optional: { slot: [kinds] }, from lacking(): a card that was turned before its places came. What was picked stays; only these slots are
              filled, each with a place of one of its own kinds, and the words keep the dish, the drink or the outing that was picked),
            debug (optional: also give back every candidate ranked, and every place set aside with the gate that did it) }
     Gives back { go, eat, drink, radius, stayIn, lucky, counts }. A slot is null where nothing near passes the gates: the card then keeps its own
     pick for that slot, as it is today. */
  function pick(input, places, ctx) {
    ctx = ctx || {}; input = input || {};
    var E = engineOf(ctx.engine), card = input.card, out = { go: null, eat: null, drink: null, radius: 0, stayIn: false, lucky: null, counts: { go: 0, eat: 0, drink: 0 } };
    if (!card || !card.ctx || !card.attrs) return out;
    var e = card.energy === undefined ? null : card.energy, radius = ctx.radius !== undefined ? ctx.radius : radiusFor(e), at = ctx.at || new Date(), part = card.ctx.part, mood = card.mood || 'calm';
    out.radius = radius;
    if (radius <= 0 || (card.stayIn && !ctx.only)) { out.stayIn = true; return out; } // nothing left in them: the card stays in, as the engine said
    if (!places || !places.length || !E) return out;
    var R = input.restrictions || {}, noAlc = card.noAlcohol || (E.alcoholRule ? E.alcoholRule([card.age], R, mood, part) : 'time'), at0 = card.attrs, west = at0.system === 'west';
    var moodStyles = (E.MOODS && E.MOODS[mood] ? E.MOODS[mood].styles : []), es = energyShare(e), target = e === null ? null : 1 + 4 * e, share = mood === 'celebrating' ? 0.5 : -1.5;
    var old = ctx.weigh === 'old', born = old ? null : bornWith(E, card, input.natal), sky = old ? null : skyNow(E, card, input.natal), seen = input.seen || {};
    var lean = old ? leanOfDay(E, card, input.natal) : null, lucky = luckyDir(E, card), person = card.person ? card.person.key : '', seed = [person, card.ctx.key, halfOf(part), mood].join('|');
    var hash = E.hash || function (s) { var h = 0x811c9dc5; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0; } return h >>> 0; };
    out.lucky = lucky;
    var low = e !== null && e <= 0.4, full = e !== null && e > FULL; // with little left, nothing that takes more than two (the engine's ENERGY.easy); with a full tank, the better place leads
    var goByEngine = card.picks && card.picks.go, sure = places.filter(function (p) { return p.kind === 'cafe' && p.dist <= radius && speaksOfCoffee(p); }).length;
    var scored = { go: [], eat: [], drink: [] }, left = ctx.debug ? [] : null, tally = {}; SLOTS.forEach(function (sl) { tally[sl] = { all: 0, shut: 0, hour: 0, diet: 0, drink: 0, energy: 0, sky: 0, dark: 0, unfit: 0, mood: 0, plain: 0 }; }); var rgh = roughSky(ctx.sky); // tally: how many places of each sort were looked at within the radius, and how many each gate set aside, for the words
    function out_(pl, why) { if (left) left.push({ id: pl.id, name: pl.name, kind: pl.kind, dist: pl.dist, gate: why }); }
    places.forEach(function (pl) {
      var k = BY_ID[pl.kind]; if (!k || k.id === 'stay') return;
      if (ctx.only) { SLOTS.forEach(function (sl) { if (ctx.only[sl] && ctx.only[sl].some(function (w) { return fits(w, pl); })) consider(pl, k, sl); }); return; }
      consider(pl, k, k.slot);
    });
    function consider(pl, k, slot) {
      var pw = k.parts[part] || 0, inside = pl.dist !== null && pl.dist <= radius, ty = tally[slot]; if (inside) ty.all++;
      function no_(which, why) { if (inside) ty[which]++; out_(pl, why); }
      if (slot === 'go' && !ctx.only && goByEngine && goByEngine.kind === 'stay') return out_(pl, 'stay in'); // the engine said stay in: it is not argued with
      if (!pw) return no_('hour', 'hour'); // not at this time of day
      if (!inside) return out_(pl, 'too far');
      if (k.alcohol && noAlc) return no_('drink', 'alcohol: ' + noAlc);
      if (blocked(k, pl, R)) return no_('diet', 'diet');
      if (low && slot === 'go' && effortOfKind(k) > 2) return no_('energy', 'energy');
      var tv = travel(pl.dist), arrive = new Date(at.getTime() + tv.min * 60000), stay = new Date(arrive.getTime() + 30 * 60000);
      var o1 = openAt(pl.hours, arrive), o2 = openAt(pl.hours, stay);
      if (o1 === false || o2 === false) return no_('shut', 'shut'); // shut when they would get there, or soon after
      if (rgh && slot === 'go' && outOfDoors(k, pl)) return no_('sky', 'sky'); // nor out of doors in the rain, in a wind or in the frost
      if (BY_LIGHT.test(k.id) && inTheDark(arrive, stay, pl.lat, pl.lon)) return no_('dark', 'dark'); // nobody is sent to a park at night
      var open = o1 === true && o2 === true ? true : null, fest = open && feast(arrive) && !saysOf(pl.hours, arrive), dark = arrive.getHours() >= 22 || arrive.getHours() < 8; if (fest) open = null;
      var no = unfit(k, pl, open, ctx.asking, sure); if (no) return no_('unfit', no);
      // what they said: sixty
      var fit = moodStyles.length ? carried(k.styles, moodStyles) / Math.min(2, moodStyles.length) : 0.5;
      if (k.share) fit += share < 0 ? -0.5 : 0.25;
      fit = clamp01(fit);
      var ke = effortOfKind(k), te = travelEffort(pl.dist, radius, full), efit = 0.5, qual = typeof pl.quality === 'number' ? clamp01(pl.quality) : 0.3, near = 1 - Math.min(1, pl.dist / Math.max(radius, 1));
      if (full) efit = QUALITY.full * qual + (1 - QUALITY.full) * near; // "只要好就行": with a full tank, how good the place is leads and distance hardly counts
      else if (target !== null) efit = 1 - (Math.max(0, ke + te - target) + (slot === 'go' && !low ? Math.max(0, target - ke) : 0)) / 4 - NEARER * (1 - near); // more than they have in them counts against it, the way there included; an outing that asks much less than they have, too; and of two alike the nearer is the better
      efit = clamp01(efit);
      var user = target === null ? fit : (1 - es) * fit + es * efit;
      var lv = levelOf(k, slot, at0, west), ds = dirScore(lucky, pl, radius), hourW = k.alcohol && (part === 'dinner' || part === 'late') ? pw * (COCKTAIL[mood] === undefined ? 3 : COCKTAIL[mood]) / 3 : pw;
      var priors = PRIOR * hourW - (open === null ? dark ? UNKNOWN_AT_NIGHT : k.inside ? UNKNOWN_HOURS : UNKNOWN_OUTDOORS : 0) - (slot === 'go' ? k.id === 'park' && PAVED.test(pl.name) ? BIG_COST : 0 : pl.big ? BIG_COST : pl.chain ? CHAIN_COST : 0) + (full ? 0 : QUALITY.prior * qual);
      var luck = hash(seed + '|' + pl.id) / 4294967296; // the day's own choice among near equals: a number of the place's own, so a place that does not win never moves the one that does
      if (!old) {
        fit = answers(k, mood) / 2;
        var nt = natalSay(k, slot, born), sk = skySay(k, sky), tod = sk.v + TODAY_MIX.lever * lv + TODAY_MIX.dir * ds;
        var gn = gain(slot, 'natal'), gt = gain(slot, 'today'), pts = { natal: gn * nt.v, planet: gn * 0.6 * nt.planet, taste: gn * 0.4 * nt.taste, today: gt * tod, duty: gt * TODAY_MIX.duty * sk.duty, house: gt * TODAY_MIX.house * sk.house, lever: gt * TODAY_MIX.lever * lv, dir: gt * TODAY_MIX.dir * ds };
        pts.mood = gain(slot, 'mood') * fit * (target === null ? Math.SQRT2 : (1 - es) / 0.5); pts.quality = full ? gain(slot, 'full') * es / 0.5 * QUALITY.full * qual : QUALITY.prior * qual;
        pts.energy = target === null ? 0 : full ? gain(slot, 'full') * es / 0.5 * (1 - QUALITY.full) * near : gain(slot, 'energy') * es / 0.5 * efit;
        if (seen[pl.id] > 0) priors -= REST * Math.max(0, 1 - (seen[pl.id] - 1) / REST_DAYS);
        var sum4 = pts.natal + pts.today + pts.mood + pts.energy + (full ? pts.quality : 0), dice = DICE * luck;
        scored[slot].push({ pl: pl, k: k, open: open, fest: fest, dark: dark, tv: tv, total: sum4 + priors + dice, parts: pts, natal: nt, sky: sk, fit: fit, qual: qual, lv: lv, ds: ds,
          raw: { natal: nt.v, today: tod, mood: fit, energy: efit }, score: { taste: sum4, priors: priors, tie: dice } });
        return;
      }
      // as it was until 2026-12-22. The chart they were born with: fifteen
      var natal = 0.65 * carried(k.styles, at0.styles) / 2 + 0.35 * carried(k.styles, at0.chapterStyles) / 2;
      // today: twenty-five
      var ln = 0.5;
      if (lean) { var sum = 0; k.styles.forEach(function (x) { sum += lean[x] || 0; }); ln = clamp01(0.5 + sum / 3); }
      var today = TODAY_SPLIT.lever * lv + TODAY_SPLIT.dir * ds + TODAY_SPLIT.lean * ln;
      var taste = WEIGHT.user * user + WEIGHT.natal * natal + WEIGHT.today * today, tie_ = MARGIN[slot] * luck;
      scored[slot].push({ pl: pl, k: k, open: open, fest: fest, dark: dark, tv: tv, total: taste + priors + tie_,
        parts: { mood: WEIGHT.user * (target === null ? fit : (1 - es) * fit), energy: target === null ? 0 : WEIGHT.user * es * (full ? (1 - QUALITY.full) * near : efit),
          quality: full ? WEIGHT.user * es * QUALITY.full * qual : QUALITY.prior * qual, natal: WEIGHT.natal * natal, lever: WEIGHT.today * TODAY_SPLIT.lever * lv, dir: WEIGHT.today * TODAY_SPLIT.dir * ds, lean: WEIGHT.today * TODAY_SPLIT.lean * ln },
        score: { user: user, natal: natal, today: today, taste: taste, priors: priors, tie: tie_ } });
    }
    /* The floors. Mood: only kinds that answer it at least partly. A full tank: "只要好就行", so only the better part, by what the map knows of them: first those it knows more about
       than their name and kind, then any place of its own (no chain), then all; and among those that stay, how good each is counts by its rank, so that one very famous place
       does not outweigh a whole chart. Each floor goes down a step where it would leave too few (NEED). Not for a card that was turned before its shop was known. */
    var step = {}; if (!old) SLOTS.forEach(function (slot) {
      var list = scored[slot], st = step[slot] = { mood: false, good: 0 }; if (!list.length) return;
      if (!ctx.only) {
        var fitting = list.filter(function (c) { return c.fit > 0; }); if (enough(fitting, slot)) { st.mood = true; list.forEach(function (c) { if (c.fit <= 0) { tally[slot].mood++; out_(c.pl, 'mood'); } }); list = fitting; }
        if (full) { var gates = [0.11, 0.05], g; for (g = 0; g < 2; g++) { var better = list.filter(function (c) { return c.qual >= gates[g]; }); if (enough(better, slot)) { st.good = 2 - g; list.forEach(function (c) { if (c.qual < gates[g]) { tally[slot].plain++; out_(c.pl, 'plain'); } }); list = better; break; } } }
      }
      if (full) { var up = list.map(function (c) { return c.qual; }).sort(function (a, b) { return a - b; }), gq = gain(slot, 'full') * es / 0.5 * QUALITY.full; list.forEach(function (c) { var lo = 0, hi; while (up[lo] < c.qual) lo++; hi = lo; while (hi < up.length && up[hi] === c.qual) hi++; var was = c.parts.quality; c.parts.quality = gq * (list.length > 1 ? (lo + hi - 1) / 2 / (list.length - 1) : 0.5); c.raw.energy = QUALITY.full * c.parts.quality / gq + (1 - QUALITY.full) * (c.parts.energy / (gq / QUALITY.full * (1 - QUALITY.full))); c.total += c.parts.quality - was; c.score.taste += c.parts.quality - was; }); }
      var by = list.slice().sort(function (a, b) { return b.parts.natal + b.parts.today - a.parts.natal - a.parts.today; }), few = Math.max(CUT.least, Math.ceil(list.length * CUT.part)), ask = leadOf(list, full), any = false;
      if (enough(list, slot)) by.forEach(function (c, i) { c.led = i < few && ask(c, true)[0] >= CUT.owes; if (c.led) any = true; }); if (!any) by.forEach(function (c, i) { c.led = i < few; }); // the chart keeps its own part of the list; and of those, the ones that owe it at least two fifths of their lead, where there are any
      scored[slot] = list;
    });
    function first(a, b) { return (b.led ? 1 : 0) - (a.led ? 1 : 0) || b.total - a.total; } // the chart's own part of the list, then the sum of points
    if (left) { out.left = left; out.ranked = {}; SLOTS.forEach(function (s) { out.ranked[s] = scored[s].slice().sort(old ? function (a, b) { return b.total - a.total; } : first).map(function (c) { return { id: c.pl.id, name: c.pl.name, kind: c.k.id, dist: c.pl.dist, bearing: c.pl.bearing, open: c.open, quality: c.pl.quality, notable: !!c.pl.notable, total: Math.round(c.total * 10) / 10, parts: c.parts, score: c.score, raw: c.raw }; }); }); }
    var used = {}, sk0 = sky || skyNow(E, card, input.natal), born0 = born || bornWith(E, card, input.natal); if (left) out.tally = tally;
    SLOTS.forEach(function (slot) {
      var list = scored[slot]; out.counts[slot] = list.length; if (!list.length) return;
      var best = list[0], again = 0; list.forEach(function (c) { if (seen[c.pl.id] > 0) again++; });
      for (var i = 1; i < list.length; i++) { var c = list[i]; if (!old && !c.led !== !best.led) { if (c.led) best = c; continue; } if (c.total > best.total + 1e-9 || Math.abs(c.total - best.total) <= 1e-9 && c.pl.id < best.pl.id) best = c; }
      var item = ctx.only ? card.picks[slot] : null, sp = out[slot] = slotOf(best, list, card, lucky, low, ctx.have, full, item);
      var w = tell(best, list, { slot: slot, card: card, born: born0, sky: sk0, lucky: lucky, used: used, radius: radius, tally: tally[slot], step: step[slot], seenN: again, full: full, item: item, rough: rgh }); sp.fit = w.fit; sp.full = w.full; sp.split = w.split;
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
  function howFar(tv) { return tv.walk ? [(/^(8|11|18|8\\d)$/.test(tv.min) ? 'an ' : 'a ') + tv.min + '-minute walk', '走 ' + tv.min + ' 分钟', tv.min + '-minute walk'] : ['about ' + tv.min + ' minutes by car or train', '坐车约 ' + tv.min + ' 分钟', '~' + tv.min + '-minute ride']; } // in a sentence, in Chinese, and for the note; a ride is a rough guess (RIDE), and is said with "about"
  var NIGH = 1200; // metres: what may be called near, about a quarter of an hour on foot is the most
  function why(best, list, card, lucky, low, full) { // the one reason that set this place apart from the others in its slot, in both languages
    var keys = ['dir', 'lever', 'mood', 'energy', 'natal', 'quality'], mean = {}, adv = {}, top = null;
    keys.forEach(function (k) { var s = 0; list.forEach(function (c) { s += c.parts[k]; }); mean[k] = s / list.length; adv[k] = best.parts[k] - mean[k]; if (adv[k] > 0.5 && (top === null || adv[k] > adv[top])) top = k; });
    var k = best.k, at = card.attrs, far = howFar(best.tv), m = MOOD_WORD[card.mood] || MOOD_WORD.calm, rough = best.tv.walk ? ['', ''] : [' (a rough guess)', '（粗估）'];
    if ((low && best.k.slot === 'go' || low && top === 'energy') && best.pl.dist <= NIGH) return { en: 'Not much left in you: this one is ' + far[0] + '.', zh: '劲不多，挑了近的：' + far[1] + '就到。' };
    if (low && best.k.slot === 'go') return { en: 'Not much left in you, and this asks little: ' + far[0] + '.', zh: '劲不多，这里不费劲：' + far[1] + '。' };
    if (top === 'quality' || full && best.pl.notable && top !== 'dir') {
      if (best.pl.notable) return { en: 'A well-known place, ' + far[0] + rough[0] + '.', zh: '有名的地方，' + far[1] + rough[1] + '。' };
      return { en: 'The one the map knows most about, of its kind near you: ' + far[0] + rough[0] + '.', zh: '这一类里，地图上资料最全的一家：' + far[1] + rough[1] + '。' };
    }
    if (top === 'dir' && lucky && !lucky.centre && dirScore(lucky, best.pl, 1) >= 1) { var bang = dirWords(best.pl.bearing).en === lucky.en; // "roughly" where the place lies toward it but the card's own word for its direction is another
      return { en: far[0][0].toUpperCase() + far[0].slice(1) + rough[0] + (bang ? '' : ', roughly') + ' toward today’s lucky direction, ' + lucky.en + '.', zh: (bang ? '' : '大致') + '往今天的幸运方位' + lucky.zh + (best.tv.walk ? '' : '，') + far[1] + rough[1] + '。' }; }
    if (top === 'dir' && lucky && lucky.centre) return { en: 'Today favours staying close: ' + far[0] + '.', zh: '今天宜就近：' + far[1] + '就到。' };
    if (top === 'lever') {
      if (k.slot === 'eat' && at.flavor && k.flavor.indexOf(at.flavor) >= 0) return { en: 'Today’s flavour is ' + FLAVOR_WORD[at.flavor][0] + ': ' + k.en.toLowerCase() + ', ' + far[0] + '.', zh: '今天宜吃' + FLAVOR_WORD[at.flavor][1] + '的：' + k.zh + '，' + far[1] + '。' };
      if (k.slot === 'drink' && at.luckyTag && k.color.indexOf(at.luckyTag) >= 0) return { en: 'Today’s lucky colour is ' + COLOR_WORD[at.luckyTag][0] + ', and so is this: ' + far[0] + '.', zh: '今天的幸运色是' + COLOR_WORD[at.luckyTag][1] + '，这一杯也是：' + far[1] + '。' };
      if (k.slot === 'go' && at.luckyEl && (k.el === at.luckyEl || k.wel === at.luckyEl)) return { en: 'Today’s lucky element is ' + EL_WORD[at.luckyEl][0] + ', and a ' + k.en.toLowerCase() + ' is ' + EL_WORD[at.luckyEl][0] + ': ' + far[0] + '.', zh: '今天的幸运五行是' + EL_WORD[at.luckyEl][1] + '，' + k.zh + '属' + EL_WORD[at.luckyEl][1] + '：' + far[1] + '。' };
    }
    var st = k.styles.filter(function (s) { return (card.mood && ((MOOD_STYLES[card.mood] || []).indexOf(s) >= 0)) && STYLE_WORD[s]; })[0];
    if ((top === 'mood' || top === null) && st) return { en: 'You said ' + m[0] + ', and this one is ' + STYLE_WORD[st][0] + ': ' + far[0] + '.', zh: '你说' + m[1] + '，' + (k.slot === 'go' ? '这里' : '这家') + STYLE_WORD[st][1] + '：' + far[1] + '。' };
    if (top === 'energy') return { en: 'Right for the energy you have today: ' + far[0] + '.', zh: '你今天的精力，' + (k.slot === 'go' ? '去这里' : '这家') + '正好：' + far[1] + '。' };
    if (top === 'natal') return { en: 'Your own chart leans this way: ' + far[0] + '.', zh: '你本命盘偏爱这一类：' + far[1] + '。' };
    return { en: 'All told, the one that came out ahead near you: ' + far[0] + '.', zh: '合起来看，附近数它最合适：' + far[1] + '。' };
  }
  var MOOD_STYLES = { great: ['signature', 'playful'], calm: ['quiet', 'clean'], tired: ['comforting', 'quiet'], low: ['comforting'], restless: ['bold', 'adventurous'], celebrating: ['playful', 'share', 'indulgent'] }; // the engine's MOODS styles, for the words when no engine is at hand
  /* ---------- why this shop, said in full ----------
     The owner, 2026-12-22: every card with a shop carries a short line on how that shop goes with the person (fit: always under the name), and the whole reason
     (full: on the back of the card), in four blocks: your birth chart, today's sky, what you said, how it was picked. The rules of the words:
       - only what was really counted in this pick is said, and what did not match is said to have added nothing;
       - only what the map really says of the shop: its kind, how far, which way, its hours where they are written down. Never that it is good, cheap or friendly;
       - plain sentences, as one would tell a friend, with the terms in brackets; no riddles and no maxims.
     IS: what every such place is, whoever keeps it. n: what it is called in a sentence; t: what one gets there; then, for each body it is tied to (TIES), what in it is
     that body's. [Chinese, English] each. */
  var IS = {
    ramen: { n: ['拉面店', 'a ramen shop'], t: ['一碗热汤加面', 'noodles in hot broth'], moon: ['一碗热汤面，正是这一口', 'noodles in hot broth, just that'], mars: ['汤是滚的，要趁热吃', 'a bowl that comes scalding hot'] },
    dumplings: { n: ['饺子馆', 'a dumpling house'], t: ['热乎的皮包着馅', 'hot dough round a filling'], moon: ['皮包着馅，家里也常做', 'dough round a filling, a thing made in kitchens at home'], jupiter: ['论盘上，一桌人分着吃', 'it comes by the plate, for a table to share'] },
    dimsum: { n: ['早茶点心店', 'a dim sum place'], t: ['一笼一笼的小点心，分着吃', 'small baskets, shared round the table'], mercury: ['小份、样数多，边吃边聊', 'many small things, eaten over talk'], jupiter: ['小碟小笼摆满一桌', 'a table covered with little dishes'] },
    hotpot: { n: ['火锅店', 'a hot pot place'], t: ['一锅滚汤，大家围着涮', 'a boiling pot with everyone round it'], mars: ['火就在桌上，现涮现吃', 'the fire is on the table and you cook in it'], jupiter: ['菜摆一大桌，人多才好点', 'a big spread, better with company'] },
    noodles: { n: ['面馆', 'a noodle shop'], t: ['一碗热面，坐下就吃', 'a bowl of hot noodles and no fuss'], mercury: ['一碗面，来得快，吃得也快', 'one bowl, quick to come and quick to eat'], moon: ['一碗热面，家常吃法', 'a hot bowl, the everyday kind'] },
    sushi: { n: ['寿司店', 'a sushi place'], t: ['一口一个，清淡，偏凉', 'one cool, clean bite at a time'], neptune: ['鱼和米，海里来的', 'fish and rice, food from the sea'], venus: ['一口一个，看着也好看', 'one bite at a time, and pretty to look at'] },
    dessert: { n: ['甜品店', 'a dessert shop'], t: ['专门吃甜的', 'sweet things, and little else'], venus: ['专门做甜的', 'sweet things are all it does'], moon: ['甜的、软的，哄人的那种', 'sweet and soft, the soothing kind'] },
    ice_cream: { n: ['冰淇淋店', 'an ice cream shop'], t: ['又凉又甜，拿着就能吃', 'cold and sweet, eaten as you go'], moon: ['多半是奶做的，又凉又甜', 'milk, mostly, made cold and sweet'], venus: ['甜的，还能挑颜色', 'sweet, and you pick the colour'] },
    japanese: { n: ['日料店', 'a Japanese place'], t: ['米饭、汤和鱼，味道偏清', 'rice, soup and fish, on the light side'], saturn: ['讲规矩的做法，不靠重口', 'cooking with rules, plain in taste'], neptune: ['鱼、海带，味道是海里来的', 'fish and seaweed, a taste of the sea'] },
    korean: { n: ['韩餐馆', 'a Korean place'], t: ['泡菜、辣酱、热锅', 'kimchi, chilli paste and hot pots'], mars: ['辣酱和铁板，又红又烫', 'chilli paste and hot iron'], pluto: ['泡菜、大酱，都是发酵的重味', 'kimchi and soybean paste, deep and fermented'] },
    chinese: { n: ['中餐馆', 'a Chinese place'], t: ['热菜上桌，大家分', 'hot dishes in the middle, for sharing'], jupiter: ['一桌菜，人多好点', 'a table of dishes, better with company'], moon: ['热菜配米饭，家常吃法', 'hot dishes with rice, everyday food'] },
    thai: { n: ['泰餐馆', 'a Thai place'], t: ['又酸又辣，味道冲', 'sour, hot and sharp'], mars: ['辣椒打底', 'chilli is at the bottom of it'], venus: ['辣里带甜，有椰奶', 'hot, but sweet too, with coconut milk'] },
    vietnamese: { n: ['越南菜馆', 'a Vietnamese place'], t: ['清汤河粉，加一把香草', 'rice noodles in clear broth, with herbs'], moon: ['清汤河粉，热的、软的', 'soft rice noodles in hot clear broth'], mercury: ['香草和小碟，自己动手配', 'herbs and little dishes you mix yourself'] },
    indian: { n: ['印度菜馆', 'an Indian place'], t: ['香料炖的菜，配饼配饭', 'spiced stews with bread and rice'], jupiter: ['香料味从远处来，几样分着吃', 'spices from far off, several dishes to share'], mars: ['香料下得重，吃着发热', 'plenty of spice, and you feel the heat'] },
    italian: { n: ['意大利菜馆', 'an Italian place'], t: ['面、番茄、橄榄油', 'pasta, tomato and olive oil'], venus: ['适合坐下慢慢吃，两个人也好', 'food to sit over, and good for two'], jupiter: ['大盘的面往桌子中间一放', 'big plates of pasta in the middle of the table'] },
    pizza: { n: ['披萨店', 'a pizza place'], t: ['一张饼切开，一人一块', 'one pie, a slice each'], mercury: ['一人一块，吃得快', 'a slice each, and quick to eat'], mars: ['高温炉子里烤出来的', 'baked in a very hot oven'] },
    burger: { n: ['汉堡炸鸡店', 'a burger or chicken place'], t: ['肉和油炸的，上手就吃', 'meat and fries, eaten with your hands'], mars: ['煎肉、热油，上手就吃', 'seared meat and hot oil, eaten by hand'], sun: ['一个汉堡，就是一顿的主角', 'one burger is the whole show'] },
    mexican: { n: ['墨西哥菜馆', 'a Mexican place'], t: ['辣椒、青柠、玉米饼', 'chilli, lime and corn tortillas'], mars: ['辣椒带头', 'chilli leads'], uranus: ['酸的辣的甜的一起来', 'hot, sour and sweet all at once'] },
    mediterranean: { n: ['地中海菜馆', 'a Mediterranean place'], t: ['鹰嘴豆泥、烤肉、柠檬', 'hummus, grilled things and lemon'], sun: ['橄榄、柠檬、番茄，颜色亮堂', 'olives, lemon and tomato, bright on the plate'], jupiter: ['小碟铺一桌，味道从远处来', 'small plates, from far away'] },
    seafood: { n: ['海鲜馆', 'a seafood place'], t: ['鱼、虾、贝', 'fish, prawns and shellfish'], neptune: ['吃的就是海', 'the sea is the whole idea'] },
    grill: { n: ['烤肉牛排馆', 'a steak and barbecue place'], t: ['火上烤的肉', 'meat cooked over fire'], mars: ['肉在火上烤', 'meat over fire'], sun: ['大块肉，端上来就是主角', 'one big cut, and it takes the stage'] },
    french: { n: ['法餐馆', 'a French place'], t: ['黄油、酱汁，坐下慢慢吃', 'butter, sauces and time to sit'], venus: ['黄油和酱汁，慢慢吃', 'butter, sauce and time'], sun: ['一道一道端上来，有点正式', 'one course after another, a little formal'] },
    salad: { n: ['轻食店', 'a salad and bowl place'], t: ['生的、凉的，自己配', 'cold and green, put together as you like'], mercury: ['一样一样挑，拼成一碗', 'you pick the bits, and they make one bowl'], venus: ['一碗里好几种颜色', 'several colours in one bowl'] },
    vegetarian: { n: ['素食馆', 'a vegetarian place'], t: ['没有肉，味道清', 'no meat, and light'], saturn: ['不沾肉，往朴素里走', 'no meat, and kept plain'], venus: ['菜的颜色本来就好看', 'vegetables, in all their colours'] },
    brunch: { n: ['早午餐店', 'a brunch place'], t: ['蛋、松饼、咖啡，不赶时间', 'eggs, pancakes and coffee, no hurry'], sun: ['蛋黄、橙汁，亮堂的一顿', 'egg yolk and orange juice, a bright sort of meal'], moon: ['蛋和牛奶，暖胃', 'eggs and milk, easy on the stomach'] },
    deli: { n: ['三明治贝果店', 'a deli'], t: ['夹好了，拿着就能走', 'quick, and fine to take away'], mercury: ['夹好了就走，路上也能吃', 'quick, and you can eat it on the way'], saturn: ['面包夹点东西，老样子', 'bread and a filling, the old way'] },
    bakery: { n: ['面包房', 'a bakery'], t: ['面包和糕点，烤出来的', 'bread and pastry out of the oven'], moon: ['面粉、奶、蛋，家里厨房那几样', 'flour, milk and eggs, what a home kitchen has'], venus: ['糕点带点甜，样子也好看', 'pastry, a little sweet and pretty too'] },
    food_hall: { n: ['美食广场', 'a food hall'], t: ['好多摊位，各点各的', 'many stalls, and everyone picks their own'], mercury: ['一个摊一个摊逛着挑', 'stall after stall to pick from'], jupiter: ['好多家凑在一处，样样都有', 'many kitchens under one roof'] },
    restaurant: { n: ['餐馆', 'a restaurant'], t: ['地图上没写是哪国菜', 'the map does not say what it cooks'] },
    izakaya: { n: ['居酒屋', 'an izakaya'], t: ['小菜配酒，慢慢坐', 'small plates with a drink, taken slowly'], neptune: ['清酒配小菜', 'sake with small plates'], jupiter: ['一桌小菜，人多热闹', 'a table of small plates, good with company'] },
    bubble_tea: { n: ['奶茶店', 'a bubble tea shop'], t: ['甜的、凉的，还能嚼', 'sweet, cold and something to chew'], venus: ['甜的，加什么自己挑', 'sweet, with whatever you want in it'], moon: ['奶打底的一杯甜的', 'a sweet cup with milk underneath'] },
    juice: { n: ['果汁店', 'a juice bar'], t: ['水果打的，酸甜、凉的', 'fruit, blended and cold'], sun: ['晒足太阳的果子，颜色亮', 'fruit that has had its sun, bright in the cup'], venus: ['果子的甜，颜色也好看', 'the sweetness of fruit, and the colour too'] },
    tea_house: { n: ['茶馆', 'a tea house'], t: ['一杯茶，慢慢喝', 'tea, and no hurry'], saturn: ['茶是苦的，得慢慢喝', 'tea is bitter and wants time'], moon: ['一杯热的，歇一会儿', 'something warm in a cup, and a rest'] },
    cocktail_bar: { n: ['鸡尾酒吧', 'a cocktail bar'], t: ['一杯一杯现调', 'each glass mixed to order'], neptune: ['灯不亮，酒是调出来的', 'low light and mixed drinks'], venus: ['颜色和香气跟酒一样要紧', 'colour and scent matter as much as the drink'] },
    wine_bar: { n: ['葡萄酒吧', 'a wine bar'], t: ['一杯酒，坐着说话', 'a glass of wine and room to talk'], venus: ['一杯酒，两个人坐着说话', 'a glass of wine, and two people talking'], neptune: ['一杯葡萄酒，慢慢喝', 'a glass of wine, taken slowly'] },
    pub: { n: ['啤酒馆', 'a pub'], t: ['一大杯啤酒，随便坐', 'a pint and any seat you like'], jupiter: ['大杯，人多热闹', 'big glasses and company'], neptune: ['啤酒加闲聊', 'beer and idle talk'] },
    bar: { n: ['酒吧', 'a bar'], t: ['吧台、一杯酒、灯不太亮', 'a counter, a drink and not much light'], pluto: ['灯暗，酒浓', 'low light and strong drinks'], neptune: ['一杯酒，暗一点的灯', 'a drink in low light'] },
    cafe: { n: ['咖啡馆', 'a café'], t: ['一杯咖啡，坐一会儿', 'a coffee and a seat'], mercury: ['咖啡提神，也好说话', 'coffee, for a clear head and a talk'], pluto: ['咖啡，黑的、苦的、浓的', 'coffee: black, bitter and strong'] },
    live_music: { n: ['听现场的地方', 'a live music place'], t: ['有人在台上现场演', 'someone playing, there and then'], neptune: ['有人在台上现场演', 'music, played there and then'], uranus: ['现场的，回回不一样', 'live, so no two nights are the same'] },
    karaoke: { n: ['KTV', 'a karaoke place'], t: ['拿起话筒自己唱', 'a microphone, and you are the one singing'], sun: ['话筒在你手里', 'the microphone is in your hand'], venus: ['唱歌也算艺术，图个开心', 'singing is an art too, and good fun'] },
    park: { n: ['公园', 'a park'], t: ['有树有草，走一走', 'trees, grass and somewhere to walk'], jupiter: ['露天的，走得开', 'open air, and room to walk'], venus: ['有花草树木看', 'trees and greenery to look at'] },
    garden: { n: ['花园', 'a garden'], t: ['花草树木，慢慢走', 'a planted place, for walking slowly'], venus: ['种着花草树木', 'flowers, plants and trees'], moon: ['土和草木，让人静下来', 'soil and growing things, and quiet'] },
    waterfront: { n: ['水边', 'the waterfront'], t: ['走一走，看看水', 'a walk with water to look at'], moon: ['有水看，能歇歇', 'water to look at, and a rest'], neptune: ['一片水，可以发呆', 'open water to stare at'] },
    viewpoint: { n: ['看风景的地方', 'a viewpoint'], t: ['往远处看', 'somewhere to look a long way out'], sun: ['站在亮处，往远看', 'out in the open, with a long view'], jupiter: ['看得远', 'you see a long way from it'] },
    ferry: { n: ['渡轮码头', 'a ferry landing'], t: ['坐船过水', 'a boat across the water'], neptune: ['上了船，人就在水上', 'on the boat, you are out on the water'], mercury: ['从这边到那边，正是短途', 'a short trip across the water'] },
    museum: { n: ['博物馆', 'a museum'], t: ['留下来的东西，慢慢看', 'things that were kept, to look at slowly'], saturn: ['留下来的东西，一件一件看', 'things that were kept, one at a time'], jupiter: ['长见识的地方', 'a place to learn something'] },
    gallery: { n: ['看展的地方', 'a gallery or arts centre'], t: ['看别人做出来的东西', 'things people have made, on show'], venus: ['看的就是艺术', 'art is what you go to see'], uranus: ['看别人怎么想出新花样', 'other people’s odd ideas, on show'] },
    aquarium: { n: ['水族馆', 'an aquarium'], t: ['玻璃后面都是水和鱼', 'water and fish behind glass'], neptune: ['把海搬进了屋里', 'the sea, brought indoors'], moon: ['一屋子水，什么都慢', 'rooms of water, and everything slow'] },
    cinema: { n: ['电影院', 'a cinema'], t: ['灯一关，坐两个小时', 'the lights go down for a couple of hours'], neptune: ['黑着灯看银幕，先不管外面', 'a dark room and a screen, and the world outside'], sun: ['暗屋子里最亮的一块幕', 'the one bright thing in a dark room'] },
    theatre: { n: ['剧场', 'a theatre'], t: ['台上真人演', 'real people on a stage'], sun: ['有台、有灯、有人演', 'a stage, lights, and people on it'], venus: ['看人演戏，图个乐', 'a show, for the pleasure of it'] },
    nightclub: { n: ['夜店', 'a club'], t: ['音乐大，能跳舞', 'loud music and a floor to dance on'], pluto: ['夜里、低音、灯暗', 'late, dark and heavy on the bass'], venus: ['能跳舞，能打扮', 'dancing, and a reason to dress up'] },
    bowling: { n: ['保龄球馆', 'a bowling alley'], t: ['几个人轮着扔球', 'you take turns and knock things over'], jupiter: ['场子大，几个人一起玩', 'a big room, for a group'], mars: ['用力一扔，十个瓶子', 'one hard throw at ten pins'] },
    arcade: { n: ['电玩城', 'an arcade'], t: ['一台台机器，玩几局', 'machines, lights and a few quick games'], uranus: ['全是机器和灯', 'nothing but machines and lights'], mercury: ['一局几分钟，脑子要快', 'a few minutes a game, with quick wits'] },
    escape_room: { n: ['密室逃脱', 'an escape room'], t: ['关在一间屋里一起解谜', 'a locked room and a puzzle to solve together'], mercury: ['一屋子谜题', 'a room full of puzzles'], pluto: ['关上门，找藏起来的东西', 'a closed door, and hidden things to find'] },
    climbing: { n: ['攀岩馆', 'a climbing gym'], t: ['往上爬，出一身汗', 'you climb, and you sweat'], mars: ['靠力气往上爬', 'you go up by your own strength'], saturn: ['一个点一个点来，急不得', 'one hold at a time, and no rushing'] },
    yoga: { n: ['瑜伽普拉提馆', 'a yoga or pilates studio'], t: ['在垫子上慢慢拉开', 'a mat and slow stretching'], saturn: ['练的是骨架和耐心', 'it works on bones and patience'], moon: ['呼吸先慢下来', 'the breath slows down first'] },
    pool: { n: ['游泳馆', 'a swimming pool'], t: ['下水游几圈', 'a few lengths in the water'], moon: ['整个人泡在水里', 'all of you in water'], mars: ['游几圈，用得上力气', 'a few hard lengths'] },
    gym: { n: ['健身房', 'a gym'], t: ['出一身汗', 'a proper sweat'], mars: ['铁和汗', 'iron and sweat'] },
    spa: { n: ['水疗汗蒸馆', 'a spa'], t: ['躺着，有人照顾你', 'you lie down and are looked after'], moon: ['身子交给别人照顾', 'your body is looked after for you'], pluto: ['关上门，谁也找不到你', 'a closed door, and nobody can find you'] },
    massage: { n: ['按摩店', 'a massage place'], t: ['躺着，松一松', 'you lie down and let go'] },
    nails: { n: ['美甲店', 'a nail salon'], t: ['坐着，手交给别人', 'you sit, and someone does your hands'], venus: ['把手收拾好看', 'your hands, made pretty'] },
    hair: { n: ['理发店', 'a hair salon'], t: ['剪一剪，吹一吹', 'a cut or a blow-dry'], sun: ['收拾好，出门露脸', 'tidied up, and ready to be seen'], venus: ['收拾自己，图个好看', 'seeing to your looks'] },
    bookstore: { n: ['书店', 'a bookshop'], t: ['翻书，不用说话', 'pages to turn, and no need to talk'], mercury: ['一屋子书，随便翻', 'a shop full of books to leaf through'], saturn: ['安静，待得住', 'quiet, and you can stay a while'] },
    library: { n: ['图书馆', 'a library'], t: ['安静，有座，不花钱', 'quiet, with seats and nothing to pay'], saturn: ['安静，有规矩，没人催', 'quiet, with rules, and nobody hurrying you'], mercury: ['一屋子书', 'a building full of books'] },
    market: { n: ['市集', 'a market'], t: ['一摊一摊逛', 'stall after stall'], mercury: ['买卖和说话，一摊一摊逛', 'buying, selling and talk, stall by stall'], moon: ['吃的用的，过日子的东西', 'food, and things for the house'] },
    mall: { n: ['商场', 'a mall'], t: ['店都在一处，随便逛', 'shops under one roof, to wander in'], jupiter: ['店多，样样都有一点', 'many shops, and a bit of everything'], venus: ['逛一逛，买点喜欢的', 'a wander, and something you like'] },
    thrift: { n: ['二手店', 'a second-hand shop'], t: ['别人用过的，翻着找', 'things with a past, to rummage through'], pluto: ['旧东西的第二条命', 'a second life for old things'], saturn: ['老东西，留得住的', 'old things that have lasted'] },
    flowers: { n: ['花草店', 'a flower and plant shop'], t: ['花和植物，光看看也行', 'flowers and plants, even just to look at'], venus: ['卖的就是花草', 'it sells flowers and plants'], moon: ['能带一盆活的回家', 'something alive to take home'] },
    worship: { n: ['有名的寺庙或教堂', 'a well-known temple or church'], t: ['当建筑看，安静', 'go for the building and the quiet'], jupiter: ['去长个见识', 'a building to learn from'], saturn: ['安静，急不得', 'quiet, and in no hurry'] },
    stay: { n: ['家', 'home'], t: ['在家', 'home'] }
  };
  /* Why a kind belongs to a house, in one plain clause: [Chinese, English]. A house that could only be named and not explained was taken out of TIES. */
  var AT_HOME = {
    ramen: { 4: ['一碗热汤，像回到家里', 'a bowl of hot broth feels like home'], 12: ['一碗面，一个人吃正好', 'a bowl of noodles is fine on your own'] },
    dumplings: { 4: ['饺子本来就是家里包的', 'dumplings are what people make at home'], 11: ['饺子论盘上，朋友一起分', 'dumplings come by the plate, for friends to share'] },
    dimsum: { 11: ['一笼一笼的，正好朋友一桌分', 'small baskets are made for a table of friends'], 3: ['早茶就是边吃边聊', 'dim sum is half talk'] },
    hotpot: { 11: ['一口锅，朋友一桌围着吃', 'one pot is made for friends round a table'] },
    noodles: { 6: ['一碗面，就是日常的一顿', 'a bowl of noodles is an everyday meal'] },
    sushi: { 2: ['寿司吃的就是口味', 'sushi is all about taste'] },
    dessert: { 5: ['甜品就是给自己找乐子', 'dessert is for the pleasure of it'], 2: ['甜品满足的就是嘴', 'dessert is all about taste'] },
    ice_cream: { 5: ['冰淇淋就是图个开心', 'ice cream is for fun'] },
    japanese: { 6: ['日料清淡，身体轻松', 'light Japanese food is easy on the body'], 9: ['吃日料，换个国家的口味', 'Japanese food is a taste of another country'] },
    korean: { 11: ['韩餐正适合朋友一桌分', 'Korean food is made for a table of friends'], 9: ['吃韩餐，换个国家的口味', 'Korean food is a taste of another country'] },
    chinese: { 4: ['热菜配米饭，像在家吃饭', 'hot dishes with rice are like eating at home'], 11: ['一桌菜，朋友来了好点', 'a table of dishes is easy to order with friends'] },
    thai: { 9: ['吃泰国菜，算出一小趟远门', 'Thai food is a small trip abroad'] },
    vietnamese: { 9: ['吃越南菜，算出一小趟远门', 'Vietnamese food is a small trip abroad'], 6: ['清汤河粉，身体轻松', 'noodles in clear broth are easy on the body'] },
    indian: { 9: ['吃印度菜，算出一小趟远门', 'Indian food is a small trip abroad'] },
    italian: { 7: ['意大利菜，正好两个人慢慢吃', 'Italian food suits two people taking their time'] },
    pizza: { 11: ['一张披萨，朋友一人一块', 'one pizza is a slice for each friend'] },
    burger: { 5: ['汉堡炸鸡，图的就是痛快', 'burgers and fried chicken are for fun'] },
    mexican: { 9: ['吃墨西哥菜，算出一小趟远门', 'Mexican food is a small trip abroad'], 5: ['墨西哥菜吃着热闹', 'Mexican food is good fun'] },
    mediterranean: { 9: ['吃地中海菜，算出一小趟远门', 'Mediterranean food is a small trip abroad'], 11: ['小碟铺一桌，朋友一起分', 'small plates are for friends to share'] },
    seafood: { 2: ['海鲜吃的就是味道', 'seafood is all about taste'] },
    grill: { 2: ['大块肉，吃得实在', 'a big piece of meat is a solid pleasure'] },
    french: { 7: ['法餐，正好两个人慢慢吃', 'a French meal suits two people and time'], 10: ['法餐正式，适合露脸', 'a French meal is a dressed-up one'] },
    salad: { 6: ['轻食清爽，身体轻松', 'a light meal is easy on the body'] },
    vegetarian: { 6: ['素食清淡，身体轻松', 'a meal without meat is easy on the body'] },
    brunch: { 5: ['早午餐就是边玩边吃', 'brunch is a meal at play'], 7: ['早午餐，常是两个人约着吃', 'brunch is often a date for two'] },
    deli: { 6: ['三明治就是日常的一顿', 'a sandwich is an everyday meal'] },
    bakery: { 4: ['烤面包的味道，像家里厨房', 'baking bread smells like a kitchen at home'] },
    food_hall: { 11: ['一帮朋友，各点各的', 'a group of friends can each pick their own'] },
    izakaya: { 11: ['居酒屋就是朋友坐一桌', 'an izakaya is for a table of friends'], 3: ['居酒屋就是坐着说话的地方', 'an izakaya is a place to sit and talk'] },
    bubble_tea: { 5: ['奶茶就是图个开心', 'bubble tea is for fun'] },
    juice: { 6: ['果汁清爽，身体轻松', 'juice is light on the body'] },
    tea_house: { 12: ['一壶茶，一个人也坐得住', 'a pot of tea is good company on your own'], 3: ['茶馆就是坐着说话的地方', 'a tea house is a place to sit and talk'] },
    cocktail_bar: { 5: ['鸡尾酒就是出来玩的', 'cocktails are for going out'], 8: ['灯暗，好说心里话', 'low light is good for what you keep to yourself'] },
    wine_bar: { 7: ['一杯葡萄酒，正好两个人坐着', 'a glass of wine suits two'] },
    pub: { 11: ['啤酒馆就是跟朋友去的', 'a pub is where friends go'], 3: ['啤酒馆就是说话的地方', 'a pub is a place to talk'] },
    bar: { 8: ['酒吧灯暗，好说心里话', 'a bar is dim, and good for what you keep to yourself'], 11: ['酒吧，跟朋友喝一杯', 'a bar is for a drink with friends'] },
    cafe: { 3: ['咖啡馆就是说话的地方', 'a café is a place to talk'], 6: ['一杯咖啡，就是每天的事', 'a coffee is an everyday thing'] },
    live_music: { 5: ['听现场就是出去玩', 'live music is a night of play'], 11: ['听现场，跟朋友去才热闹', 'live music is better with friends'] },
    karaoke: { 11: ['唱歌就是跟朋友去的', 'karaoke is for friends'], 5: ['唱歌就是出去玩', 'singing is play'] },
    park: { 6: ['去公园走走，身体舒服', 'a walk in the park is good for the body'] },
    garden: { 12: ['花园里，一个人也待得住', 'a garden is good on your own'], 5: ['逛花园，适合约会', 'a garden is a place for a date'] },
    waterfront: { 12: ['水边，一个人发呆正好', 'the water is good to be alone by'] },
    viewpoint: { 9: ['往远处看，像出了趟门', 'a long view is a little like travel'] },
    ferry: { 9: ['坐船就是出门', 'a boat is a trip'] },
    museum: { 9: ['博物馆就是长见识的地方', 'a museum is for learning'] },
    gallery: { 5: ['看展，适合约会', 'a show makes a good date'] },
    aquarium: { 5: ['水族馆就是去玩的', 'an aquarium is a day out'] },
    cinema: { 5: ['看电影就是出去玩', 'a film is a night of play'], 12: ['黑着灯，一个人看也行', 'in the dark you can go alone'] },
    theatre: { 5: ['看戏就是出去玩', 'a show is a night of play'] },
    nightclub: { 5: ['跳舞就是出去玩', 'dancing is play'], 11: ['跳舞，跟朋友去才热闹', 'dancing is better with friends'] },
    bowling: { 11: ['打保龄球就是跟朋友去的', 'bowling is for friends'], 5: ['打保龄球就是出去玩', 'bowling is play'] },
    arcade: { 5: ['电玩城就是去玩的', 'an arcade is play'], 11: ['跟朋友比两局正好', 'it is good for a game or two with friends'] },
    escape_room: { 8: ['密室就是找秘密', 'an escape room is all secrets'], 11: ['密室要几个朋友一起解', 'an escape room takes a few friends'] },
    climbing: { 6: ['攀岩练的是身体', 'climbing works the body'], 1: ['往上爬，靠的是你自己', 'climbing is up to you alone'] },
    yoga: { 6: ['练瑜伽就是照顾身体', 'yoga is care for the body'], 12: ['练瑜伽，一个人就能静下来', 'yoga is quiet time of your own'] },
    pool: { 6: ['游泳练的是身体', 'swimming works the body'] },
    gym: { 6: ['健身练的是身体', 'a gym works the body'], 1: ['健身是给自己练的', 'a gym is something you do for yourself'] },
    spa: { 12: ['做水疗就是歇着', 'a spa is rest'], 6: ['做水疗，照顾的是身体', 'a spa looks after the body'] },
    nails: { 1: ['做指甲就是收拾自己', 'your nails are about yourself'] },
    hair: { 1: ['理发就是收拾自己', 'your hair is about yourself'], 10: ['头发理好，出门有样子', 'tidy hair is for being seen'] },
    bookstore: { 9: ['逛书店就是长见识', 'a bookshop is for learning'], 3: ['书里都是别人的话', 'books are other people talking'] },
    library: { 12: ['图书馆，一个人待着正好', 'a library is good on your own'], 9: ['图书馆就是学东西的地方', 'a library is for learning'] },
    market: { 3: ['逛市集就是边走边聊', 'a market is half talk'], 2: ['逛市集就是买东西', 'a market is for buying things'] },
    mall: { 2: ['商场就是花钱的地方', 'a mall is for spending'] },
    thrift: { 8: ['二手店里都是别人的过去', 'a second-hand shop is full of other people’s past'], 2: ['二手店就是淘东西的', 'a second-hand shop is for finding things'] },
    flowers: { 7: ['买束花，可以送人', 'flowers are for giving to someone'], 5: ['约会带的就是花', 'flowers are what one brings to a date'] },
    worship: { 12: ['寺庙教堂，是静下来的地方', 'a temple or church is for being quiet'] }
  };
  // Where a sign's liking and a kind share a tag, what in the kind answers it: one of the clauses above by its name ('t' where nothing is said here), a clause of its own, or 0: counted, but better not said.
  var ANSWER = {
    dumplings: { classic: 'moon', comforting: 'moon', share: 'jupiter' }, dimsum: { playful: 'mercury' }, hotpot: { bold: 'mars', playful: 'mars' }, noodles: { comforting: 'moon', classic: 'moon' }, sushi: { quiet: 0, signature: 'venus' }, izakaya: { share: 'jupiter' },
    juice: { playful: 'venus' }, japanese: { quiet: 0, classic: 'saturn' }, korean: { share: ['肉和小菜摆一桌，一起吃', 'meat and side dishes, eaten together'], bold: 'mars', playful: 0 }, chinese: { classic: 'moon', comforting: 'moon' }, thai: { comforting: 'venus' }, vietnamese: { comforting: 'moon' },
    indian: { bold: 'mars', share: 'jupiter' }, mexican: { playful: 'uranus', bold: 'mars' }, mediterranean: { share: 'jupiter', clean: 'sun' }, grill: { indulgent: 'sun', share: ['一大块肉，切开分', 'one big cut, to carve and share'] }, french: { classic: 'sun' }, salad: { classic: 0 }, vegetarian: { quiet: 0 },
    brunch: { comforting: 'moon' }, deli: { classic: 'saturn' }, bakery: { comforting: 'moon' }, food_hall: { playful: 'mercury', adventurous: 'jupiter' }, live_music: { adventurous: 'uranus' }, karaoke: { share: ['几个人轮着唱', 'you take turns at the microphone'], bold: 'sun' }, cocktail_bar: { signature: 'venus' }, pub: { share: 'jupiter' },
    bar: { signature: 0 }, restaurant: { classic: 0 }, viewpoint: { signature: 'sun', adventurous: 'jupiter' }, ferry: { quiet: 'neptune' }, museum: { classic: 'saturn' }, gallery: { adventurous: 'uranus' }, aquarium: { quiet: 'moon', playful: 'neptune' }, cinema: { comforting: 'neptune', quiet: 'neptune' }, theatre: { signature: 'sun' },
    bowling: { share: 'jupiter' }, arcade: { share: ['几个人一起比两局', 'you can play each other'] }, escape_room: { adventurous: 'pluto', playful: 'mercury' }, climbing: { bold: 'mars' }, yoga: { quiet: 'moon' }, pool: { clean: 'moon', bold: 'mars' }, gym: { bold: 'mars', clean: 0 }, spa: { comforting: 'moon', quiet: 'pluto' },
    nails: { signature: 'venus' }, hair: { signature: 'venus' }, bookstore: { classic: 'saturn' }, library: { quiet: 'saturn' }, market: { adventurous: 'mercury', share: 0 }, mall: { indulgent: 'venus' }, thrift: { signature: 'pluto' }, flowers: { comforting: 'moon' }
  };
  var NO_TASTE = { bar: 1, cocktail_bar: 1, wine_bar: 1, izakaya: 1, french: 1, italian: 1, vegetarian: 1, food_hall: 1, hotpot: 1 }; // kinds whose flavour tag is counted, but is not true of every such place, and so is not said
  function answerOf(id, tag) { var a = ANSWER[id] && ANSWER[id][tag], is = IS[id] || IS.restaurant; return a === 0 ? null : !a ? is.t : typeof a === 'string' ? is[a] : a; }
  // What each body rules, by what the card is for: [eat], [drink], [go], Chinese and English.
  var RULE = {
    sun: { eat: ['亮堂、上台面的菜', 'bright food made to be shown', 1], drink: ['果子和亮颜色', 'fruit and bright colours'], go: ['舞台、高处和露脸的事', 'stages, heights and being seen'] },
    moon: { eat: ['热汤、奶和家常味', 'broth, milk and home cooking'], drink: ['奶和温热的东西', 'milk and warm things'], go: ['水边、能歇、像家的地方', 'water, rest and anything like home'] },
    mercury: { eat: ['小份的、快手的', 'small, quick things'], drink: ['咖啡和聊天', 'coffee and talk'], go: ['动脑子、动嘴、跑短途', 'thinking, talking and short trips'] },
    venus: { eat: ['甜的、好看的、吃着舒服的', 'sweet, pretty food', 1], drink: ['甜的和好看的', 'sweet and pretty things'], go: ['花、艺术和打扮', 'flowers, art and dressing up'] },
    mars: { eat: ['火、辣和烤的', 'fire, chilli and the grill'], drink: ['冲的、烈的', 'strong things'], go: ['出力出汗的事', 'whatever takes strength', 1] },
    jupiter: { eat: ['大桌菜和外国味道', 'feasts and dishes from abroad'], drink: ['热闹的大杯', 'big cheerful rounds'], go: ['大的、长见识的地方', 'big open places and learning'] },
    saturn: { eat: ['朴素、讲规矩的饭', 'plain food made by the rules', 1], drink: ['清苦的、慢慢喝的', 'bitter things taken slowly'], go: ['老的、安静的、急不得的', 'old, quiet, patient things'] },
    uranus: { eat: ['不按套路的味道', 'food that breaks the rules', 1], drink: ['没喝过的', 'whatever you have not tried', 1], go: ['新奇的、带电的', 'whatever is odd or electric', 1] },
    neptune: { eat: ['海里的东西', 'whatever comes from the sea', 1], drink: ['小酌一杯', 'one slow glass', 1], go: ['音乐、电影和海', 'music, films and the sea'] },
    pluto: { eat: ['发酵的、重口的', 'strong, fermented food', 1], drink: ['黑的、浓的', 'whatever is dark and strong', 1], go: ['藏起来的、旧的、夜里的', 'hidden, old and late-night things'] }
  };
  // The short line is about the person, so what a body rules is said as what suits them. Three endings for each sort of card, no two alike on one table: [Chinese, English for many, English for one].
  var SUITS = {
    eat: [['最对你胃口', 'suit you best', 'suits you best'], ['正合你口味', 'are your kind of food', 'is your kind of food'], ['你最吃得惯', 'are what you like best', 'is what you like best']],
    drink: [['最合你口味', 'suit you', 'suits you'], ['跟你最搭', 'go well with you', 'goes well with you'], ['正对你的味', 'are to your taste', 'is to your taste']],
    go: [['最对你的路', 'do you good', 'does you good'], ['跟你最合', 'suit you well', 'suits you well'], ['你最吃这一套', 'are your kind of outing', 'is your kind of outing']]
  };
  /* What each sign likes, in words: one saying for each of the tags LIKES gives it, in the same order, so that a saying is used only where the place carries that tag.
     Chinese follows 吃东西 / 喝东西 (the Moon), 喜欢…的 (Venus), 出门 (Mars); English follows "you like your food (drink) …", "you like …", "going out, you …". */
  var SAYS_LIKE = {
    moon: [[['要够味', 'with a kick'], ['图个痛快', 'quick and fun']], [['要满足，不凑合', 'to feel like a treat'], ['认老样子，要实在', 'the way it has always been']], [['要花样多', 'full of variety'], ['要能分着来，边吃边聊', 'easy to share over talk']], [['图热乎、踏实', 'warm and homely'], ['认熟悉的老味道', 'the way you have always known it']],
      [['要有点排场', 'with a little show'], ['爱犒劳自己', 'to feel like a reward']], [['要清爽、干净', 'clean and light'], ['要简单、不出错', 'simple and sure']], [['要坐得舒服、不吵', 'in peace, with a good seat'], ['要体面、不夸张', 'proper, and not overdone']], [['要浓、要够劲', 'strong and deep'], ['要吃得过瘾', 'to go all the way']],
      [['爱试没吃过的', 'to be something new'], ['要热闹、一起分', 'shared, in good company']], [['认老做法，不爱花哨', 'made the old way, no frills'], ['要安静、不应酬', 'in quiet, with no small talk']], [['偏要试别人不点的', 'to be what others do not order'], ['要有点怪、有点好玩', 'a little odd and fun']], [['要软和、能放空', 'soft, so your mind can drift'], ['要安静、没人催', 'in quiet, with nobody hurrying you']]],
    venus: [[['直接、带劲', 'things direct and lively'], ['热闹、好玩', 'things loud and fun']], [['舒服、享受', 'comfort and a treat'], ['耐看、经得起时间', 'things that wear well']], [['轻巧、好玩', 'things light and playful'], ['能一起分', 'things you can share']], [['让人安心', 'whatever makes you feel safe'], ['有旧日子味道', 'things that feel like old times']],
      [['亮眼、拿得出手', 'things with some shine'], ['有点奢侈', 'a bit of luxury']], [['干净、素净', 'things clean and plain'], ['安静、不张扬', 'things that keep quiet']], [['好看、有分寸', 'things pretty and well judged'], ['两个人一起', 'things done as two']], [['浓烈', 'things intense'], ['有个性、不讨好人', 'things with a will of their own']],
      [['远处来、没见过', 'things from far off'], ['人多热闹', 'good company and noise']], [['老派、耐用', 'things old-fashioned and lasting'], ['低调、不吵', 'things low-key']], [['少见、不随大流', 'things few others pick'], ['有点怪、好玩', 'things a bit odd and fun']], [['安静、能放空', 'quiet places to drift off in'], ['温柔、能躲一会儿', 'things gentle, and somewhere to hide']]],
    mars: [[['就想动起来', 'want to move'], ['坐不住，得有得玩', 'cannot sit still, and want to play']], [['要享受，不赶路', 'want a treat and no rush'], ['要舒服，慢慢来', 'want comfort, and take it slowly']], [['图好玩，爱东看西看', 'want fun, and look at everything'], ['哪儿新去哪儿', 'go wherever is new']], [['要待得安心', 'want to feel at ease'], ['不爱往人堆里挤', 'stay out of crowds']],
      [['要去有看头的地方', 'want something worth seeing'], ['爱玩、爱热闹', 'want fun and a bit of noise']], [['喜欢清爽、有条理的地方', 'like places clean and in order'], ['爱安静做一件事', 'like to do one thing, quietly']], [['喜欢有人一起', 'like to have someone along'], ['去体面、不出错的地方', 'pick somewhere proper and sure']], [['要么不去，要么玩透', 'do it all the way or not at all'], ['爱往没去过的地方钻', 'like to get into places you do not know']],
      [['想看没看过的', 'want to see something new'], ['喜欢叫上一帮人', 'like to bring a crowd']], [['讲究有来头', 'like a place with some history'], ['要去值得去的地方', 'want it to be worth the trip']], [['偏爱冷门的', 'like what others skip'], ['爱玩点不一样的', 'like to play at something different']], [['想找个安静地方放空', 'look for a quiet place to drift off'], ['想找个软和的地方待着', 'look for somewhere soft to be']]]
  };
  var ANGLE = { 0: ['合相', 'a conjunction'], 60: ['六合', 'a sextile'], 90: ['相刑', 'a square'], 120: ['相拱', 'a trine'], 180: ['相冲', 'an opposition'] };
  var MOOD_ASKS = { // what each mood asks for, by what the card is for: it is true of every kind that answers that mood (ANSWERS)
    great: { go: ['有看头、好玩', 'places worth seeing, or fun'], eat: ['吃着高兴', 'cheerful food'], drink: ['喝着高兴', 'a cheerful drink'] }, calm: { go: ['安静、慢一点', 'quiet, slow places'], eat: ['清淡或不折腾', 'light food, or no fuss'], drink: ['不闹、能慢慢喝', 'a quiet, unhurried drink'] },
    tired: { go: ['不费劲、能歇着', 'places that ask little of you'], eat: ['热乎、省事', 'warm food and no fuss'], drink: ['能歇口气', 'a drink to catch your breath over'] }, low: { go: ['温和、不闹', 'gentle, quiet places'], eat: ['让人踏实', 'comforting food'], drink: ['暖和或带点甜', 'something warm or a little sweet'] },
    restless: { go: ['能动起来、新鲜', 'places to move, or see something new'], eat: ['味道重、吃着带劲', 'food with some kick'], drink: ['提神、带劲', 'a drink to wake you up'] }, celebrating: { go: ['热闹、或者犒劳自己', 'places for fun, or a treat for yourself'], eat: ['能一起分、算犒劳', 'food to share, or a treat'], drink: ['能碰个杯', 'something to raise a glass with'] }
  };
  var YOU_FEEL = { great: ['今天心情很好', 'feel great'], calm: ['今天平静', 'feel calm'], tired: ['今天累', 'are tired'], low: ['今天低落', 'feel low'], restless: ['今天有点躁', 'are restless'], celebrating: ['今天想庆祝', 'want to celebrate'] };
  var ABOUT = [null, ['你自己', 'yourself'], ['口味和花钱', 'taste and money'], ['说话和消息', 'talk and messages'], ['家', 'home'], ['玩和恋爱', 'play and romance'], ['身体和日常', 'the body and daily life'], ['身边的人', 'those close to you'], ['秘密和心里话', 'secrets'], ['出门和学习', 'travel and study'], ['事业和名声', 'work and name'], ['朋友', 'friends'], ['独处和休息', 'time alone']]; // the houses, much as the page itself explains them (BEAD_HOUSE in the engine)
  var NTH = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'], HAN_N = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
  var SIGN = [['白羊', 'Aries'], ['金牛', 'Taurus'], ['双子', 'Gemini'], ['巨蟹', 'Cancer'], ['狮子', 'Leo'], ['处女', 'Virgo'], ['天秤', 'Libra'], ['天蝎', 'Scorpio'], ['射手', 'Sagittarius'], ['摩羯', 'Capricorn'], ['水瓶', 'Aquarius'], ['双鱼', 'Pisces']];
  var BODY = { sun: ['太阳', 'the Sun'], moon: ['月亮', 'the Moon'], mercury: ['水星', 'Mercury'], venus: ['金星', 'Venus'], mars: ['火星', 'Mars'], jupiter: ['木星', 'Jupiter'], saturn: ['土星', 'Saturn'], uranus: ['天王星', 'Uranus'], neptune: ['海王星', 'Neptune'], pluto: ['冥王星', 'Pluto'] };
  var TASTE = { sweet: ['甜', 'sweet'], salty: ['咸', 'salty'], spicy: ['辣', 'spicy'], sour: ['酸', 'sour'], bitter: ['苦', 'bitter'] };
  var FOR = { eat: ['家吃的', 'places to eat', '家'], drink: ['家喝的', 'places to drink', '家'], go: ['个去处', 'places to go', '个'] };
  var STRONG = 0.42, MATCH = 0.45; // from here on a body is called strong for a kind (its tie times its strength), and a sign's liking is called met
  function capital(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function yours(b) { return 'your ' + BODY[b][1].replace('the ', ''); }
  function dayOf(card) { var m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(card.ctx && card.ctx.key || ''); return m ? Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86400000) : Math.round(card.ctx && card.ctx.jd || 0); }
  function spaced(zh) { return zh.replace(/([\u4e00-\u9fff])([A-Za-z0-9])/g, '$1 $2').replace(/([A-Za-z0-9%])([\u4e00-\u9fff])/g, '$1 $2'); } // a thin gap between Chinese and figures, as everywhere on the page
  // The reasons a body stands strong in this chart (the codes of bornWith), as a first sentence that ends on the person: what suits them, since that body rules it. Each in two ways (i), taken day about, so that two days running never read the same: [Chinese, English].
  function opening(code, b, born, rule, i, suit) {
    var B = BODY[b], S = function (x) { return SIGN[born.sign[x]]; }, up = born.asc === null ? null : SIGN[born.asc], old, C = capital(B[1]), h = /^h\d+$/.test(code) ? +code.slice(1) : 0, z = '，' + rule[0] + suit[0] + '。', e = ', so ' + rule[1] + ' ' + (rule[2] ? suit[2] : suit[1]) + '.', r;
    if (code === 'asc') { old = RULES[born.asc] !== b; r = i ? ['你这张盘' + (old ? '老规矩' : '') + '由' + B[0] + '带头（上升' + up[0] + '）', C + ' leads your chart' + (old ? ' by the old rules' : '') + ' (' + up[1] + ' rising)'] : ['你上升' + up[0] + '，' + (old ? '老规矩由' : '') + B[0] + '带头', up[1] + ' rising puts ' + B[1] + ' in the lead' + (old ? ' by the old rules' : '')]; }
    else if (code === 'sunr' || code === 'moonr') { var who = code === 'sunr' ? 'sun' : 'moon', W = BODY[who], sg = S(who); old = RULES[born.sign[who]] !== b; r = i ? [(old ? '老规矩里，' : '') + '管你' + W[0] + '座' + sg[0] + '的是' + B[0], C + ' rules your ' + W[1].slice(4) + ' sign, ' + sg[1] + (old ? ', of old' : '')] : ['你' + W[0] + '在' + sg[0] + '，' + (old ? '老规矩' : '') + '归' + B[0] + '管', 'Your ' + W[1].slice(4) + ' is in ' + sg[1] + ', which ' + B[1] + ' rules' + (old ? ' of old' : '')]; }
    else if (code === 'self') r = i ? ['你的盘里' + B[0] + '很重', 'Your chart leans on ' + B[1]] : [B[0] + '在你盘里分量很重', C + ' counts for a lot in your chart'];
    else if (h) r = i ? [B[0] + '坐在你第' + HAN_N[h] + '宫（' + ABOUT[h][0] + '）', 'In your ' + NTH[h] + ' house (' + ABOUT[h][1] + ') sits ' + B[1]] : ['你第' + HAN_N[h] + '宫（' + ABOUT[h][0] + '）里坐着' + B[0], C + ' sits in your ' + NTH[h] + ' house (' + ABOUT[h][1] + ')'];
    else if (code === 'own') r = i ? ['你' + B[0] + '落在自己的座' + S(b)[0] + '，劲很足', C + ' is at home in your chart, in ' + S(b)[1]] : ['你' + B[0] + '在' + S(b)[0] + '，是它自己的座，很有劲', capital(yours(b)) + ' is in ' + S(b)[1] + ', its own sign'];
    else r = i ? [S(b)[0] + '是' + B[0] + '得势的座，你' + B[0] + '就在那儿', C + ' does well in ' + S(b)[1] + ', and yours is there'] : ['你' + B[0] + '在' + S(b)[0] + '，很得势', capital(yours(b)) + ' is in ' + S(b)[1] + ', where it does well'];
    return [r[0] + z, r[1] + e];
  }
  function because(code, b, born) { // the same reasons, short, for the back of the card
    var S = function (x) { return SIGN[born.sign[x]]; }, up = born.asc === null ? null : SIGN[born.asc], old, h;
    if (code === 'asc') { old = RULES[born.asc] !== b; return ['你上升' + up[0] + '，' + (old ? '老规矩由它带头' : '由它带头'), up[1] + ' rising puts it in the lead' + (old ? ' by the old rules' : '')]; }
    if (code === 'sunr') { old = RULES[born.sign.sun] !== b; return ['它管着你的太阳座' + S('sun')[0], 'it rules your Sun sign, ' + S('sun')[1] + (old ? ', of old' : '')]; }
    if (code === 'moonr') return ['它管着你的月亮座' + S('moon')[0], 'it rules your Moon sign, ' + S('moon')[1]];
    if (code === 'self') return ['它在谁的盘里都要紧', 'it matters in every chart'];
    if (/^h\d+$/.test(code)) { h = +code.slice(1); return ['它坐在第' + HAN_N[h] + '宫（' + ABOUT[h][0] + '）', 'it sits in your ' + NTH[h] + ' house (' + ABOUT[h][1] + ')']; }
    if (code === 'own') return ['它在' + S(b)[0] + '，是自己的座', 'it is in ' + S(b)[1] + ', its own sign'];
    return ['它在' + S(b)[0] + '，很得势', 'it is in ' + S(b)[1] + ', where it does well'];
  }
  // What a sign of theirs likes, and whether this kind answers it: { zh, en: the opening; hit: the kind carries it; tail: what in the kind answers, where it is a flavour or an element }
  function likeOf(who, k, slot, born, met) { // met: only what the kind answers
    var sg = born.sign[who], row = sg === null || sg === undefined ? null : LIKES[who][sg], S = SIGN[sg], out = []; if (!row) return out;
    var go = slot === 'go', verb = who === 'venus' ? ['喜欢', 'you like '] : who === 'mars' ? ['出门', 'going out, you '] : slot === 'drink' ? ['喝东西', 'you like your drink '] : ['吃东西', 'you like your food '];
    row.s.forEach(function (tag, i) { var say = SAYS_LIKE[who][sg][i], hit = k.styles.indexOf(tag) >= 0; if (hit || !met && !i) out.push({ hit: hit, tag: tag, key: who + tag, zh: '你' + BODY[who][0] + '在' + S[0] + '，' + verb[0] + say[0] + (who === 'venus' ? '的' : ''), en: capital(yours(who)) + ' is in ' + S[1] + ': ' + verb[1] + say[1], zh2: '你' + verb[0] + say[0] + (who === 'venus' ? '的' : '') + '（' + BODY[who][0] + S[0] + '）', en2: capital(verb[1]) + say[1] + ' (' + BODY[who][1].replace('the ', '') + ' in ' + S[1] + ')', w: go ? 0.33 : 0.18 }); });
    if (!go && !NO_TASTE[k.id] && k.flavor.length && row.f.indexOf(k.flavor[0]) >= 0) out.push({ hit: true, key: who + 'f', zh: '你' + BODY[who][0] + '在' + S[0] + '，口味偏' + TASTE[k.flavor[0]][0], en: capital(yours(who)) + ' is in ' + S[1] + ', which leans to ' + TASTE[k.flavor[0]][1] + ' things', zh2: '你口味偏' + TASTE[k.flavor[0]][0] + '（' + BODY[who][0] + S[0] + '）', en2: 'Your taste leans to ' + TASTE[k.flavor[0]][1] + ' things (' + BODY[who][1].replace('the ', '') + ' in ' + S[1] + ')', tail: ['正好' + (k.flavor[0] === 'sweet' || k.flavor[0] === 'salty' ? TASTE[k.flavor[0]][0] + '口' : '带' + TASTE[k.flavor[0]][0]), 'and ' + TASTE[k.flavor[0]][1] + ' it is'], w: row.f[0] === k.flavor[0] ? 0.3 : 0.2 });
    if (go && k.wel && row.el === k.wel) out.push({ hit: true, key: who + 'e', zh: '你' + BODY[who][0] + '在' + S[0] + '，属' + EL_WORD[row.el][1], en: capital(yours(who)) + ' is in ' + S[1] + ', a sign of ' + row.el, zh2: '你' + BODY[who][0] + '那个座' + S[0] + '属' + EL_WORD[row.el][1], en2: S[1] + ', where ' + yours(who) + ' is, is a sign of ' + row.el, tail: ['也属' + EL_WORD[row.el][1], 'which goes with ' + row.el + ' too'], w: 0.16 });
    return out;
  }
  /* The short line: two sentences, from the birth chart only. The first says which body or sign of theirs, the second what in this shop answers it. Of the reasons that
     weigh nearly alike the day chooses one, and one already said on another card of the same day gives way (used), so that it does not read the same every time. */
  var FIT = [96, 150]; // the longest a short line may be, where there is a choice: Chinese counted double, English in letters
  function fitWords(k, slot, born, nt, day, used, card, sky, sk, pl) { // day: a number that goes up by one each day
    var turn = day + SLOTS.indexOf(slot), way = turn % 2;
    var filed = pl && (k.id === 'cafe' ? !speaksOfCoffee(pl) : k.id === 'hair' && /beauty|skin|esthetic|aesthetic|\bspa\b|lash|nail|美容|皮肤/i.test(pl.name || '') && !/hair|salon|barber|cuts?\b|发|髮/i.test(pl.name || '')); // the map files many a shop under a kind its own name does not speak of: then it is said that the map says so
    var is = IS[k.id] || IS.restaurant, here = filed ? '地图上记的是' : slot === 'go' ? '这里是' : '这家是', thisIs = filed ? ' The map lists it as ' : ' This is ', can = [], t = TIES[k.id] || tie({}, {}), b;
    if (born) {
      for (b in t.p) { var x = t.p[b] * born.s[b]; if (x >= 0.28 && is[b]) born.why[b].slice(0, 3).forEach(function (r, i) { if (x >= STRONG || /^(own|exalt|h1|h10)$/.test(r.k)) can.push({ key: r.k + b, w: 0.6 * x * (i ? 0.62 + 0.3 * r.n / born.why[b][0].n : 1), say: opening(r.k, b, born, RULE[b][slot], way, SUITS[slot][Math.floor(turn / 2) % 3]), ans: is[b] }); }); }
      (slot === 'go' ? ['mars', 'venus'] : ['moon', 'venus']).forEach(function (who) { likeOf(who, k, slot, born, true).forEach(function (l) { var a = l.tag ? answerOf(k.id, l.tag) : is.t; if (a) can.push({ key: l.key, w: l.w * 1.7, say: way && l.zh2 ? [l.zh2 + '。', l.en2 + '.'] : [l.zh + '。', l.en + '.'], ans: l.tail ? [l.tail[0] + '，' + is.t[0], l.tail[1] + ': ' + is.t[1]] : a, tail: !!l.tail }); }); });
    }
    if (!can.length) { // the birth chart has no word of its own for this kind: then today's sky over that chart, or what they said
      var end = [here + is.n[0] + '，' + is.t[0] + '。', thisIs + is.n[1] + ': ' + is.t[1] + '.'], h = born && born.timed && sky && sk && sk.at, d = sky && sky.duty, ask = (MOOD_ASKS[card.mood] || MOOD_ASKS.calm)[slot], feel = YOU_FEEL[card.mood] || YOU_FEEL.calm;
      if (h) { var hs = houseSays(k, h, sky, null); return { zh: spaced(hs[0] + here + is.n[0] + '。'), en: hs[1] + thisIs + is.n[1] + '.' }; }
      if (d && d.kind && t.p[d.t] > 0) return { zh: spaced('今天' + BODY[d.t][0] + '跟你的' + BODY[d.n][0] + '处得顺，就跟着' + BODY[d.t][0] + '走：' + RULE[d.t][slot][0] + '。' + end[0]), en: capital(BODY[d.t][1]) + ' gets on well with ' + yours(d.n) + ' today, so follow it: ' + RULE[d.t][slot][1] + '.' + end[1] };
      return { zh: spaced('你说' + feel[0] + '，就在' + ask[0] + '的里挑。' + end[0]), en: 'You said you ' + feel[1] + ', so it looked for ' + ask[1] + '.' + end[1] };
    }
    can.forEach(function (c) { c.zh = spaced(c.say[0] + here + is.n[0] + '，' + c.ans[0] + '。'); c.en = c.say[1] + thisIs + is.n[1] + (c.tail ? ', ' : ': ') + c.ans[1] + '.'; });
    var brief = can.filter(function (c) { return widthOf(c.zh) <= FIT[0] && c.en.length <= FIT[1]; }); if (brief.length) can = brief;
    var most = 0; can.forEach(function (c) { if (used && used[c.key]) c.w *= 0.35; if (c.w > most) most = c.w; }); can = can.filter(function (c) { return c.w >= 0.55 * most; }).sort(function (x, y) { return y.w - x.w || (x.key < y.key ? -1 : 1); });
    var c = can[Math.floor(turn / 2 + turn % 2 * 1.5) % can.length]; if (used) { used[c.key] = 1; used[c.key.replace(/^(asc|sunr|moonr|self|own|exalt|h\d+)/, '')] = 1; }
    return { zh: c.zh, en: c.en };
  }
  function join(parts, most, i) { // the sentences that fit, in their order; the first always
    var s = ''; parts.forEach(function (p, n) { if (!p) return; var add = p[i]; if (!add) return; if (n && widthOf(s) + widthOf(add) > most) return; s += (s && i ? ' ' : '') + add; }); return i ? s : spaced(s);
  }
  var ROOM = [168, 250]; // what a block of the back holds: Chinese counted double, English in letters
  function block(zh, en, parts) { return { t: { zh: zh, en: en }, zh: join(parts, ROOM[0], 0), en: join(parts, ROOM[1], 1) }; }
  function natalBlock(k, slot, born, nt) {
    var is = IS[k.id] || IS.restaurant, parts = [], b = nt && nt.body, here = slot === 'go' ? '这里' : '这家';
    if (born && b && born.s[b] >= 0.3) {
      var s = born.s[b], R = RULE[b][slot], why = born.why[b].filter(function (r) { return r.k !== 'self'; }).slice(0, 2).map(function (r) { return because(r.k, b, born); }), B = BODY[b], C = capital(B[1]);
      parts.push(why.length ? [R[0] + '归' + B[0] + '管。' + B[0] + '在你盘里' + (s >= 0.8 ? '最重' : s >= 0.55 ? '分量很重' : '也有分量') + '：' + why.map(function (w) { return w[0]; }).join('；') + '。',
        C + ' rules ' + R[1] + (s >= 0.8 ? ', and nothing weighs more in your chart: ' : s >= 0.55 ? ', and it weighs a lot in your chart: ' : ', and it has weight in your chart: ') + why.map(function (w) { return w[1]; }).join('; ') + '.']
        : [R[0] + '归' + B[0] + '管，' + B[0] + '在谁的盘里都要紧，在你盘里也一样。', C + ' rules ' + R[1] + '. It matters in every chart, and it does in yours.']);
    }
    var last = ''; if (born) (slot === 'go' ? ['mars', 'venus'] : ['moon', 'venus']).forEach(function (who) {
      var l = likeOf(who, k, slot, born, true).sort(function (x, y) { return y.w - x.w; })[0], a = l && l.tag ? answerOf(k.id, l.tag) : null; if (!l) return;
      var again = l.tail && l.tail[0] === last, S = SIGN[born.sign[who]]; last = l.tail ? l.tail[0] : '';
      parts.push(again ? ['你' + BODY[who][0] + '在' + S[0] + '，也是这一路。', capital(yours(who)) + ', in ' + S[1] + ', leans the same way.'] : l.tail ? [l.zh + '，' + here + l.tail[0] + '。', l.en + ', ' + l.tail[1] + '.'] : a ? [l.zh + '：' + a[0] + '。', l.en + '. Here: ' + a[1] + '.'] : [l.zh + '，' + here + '对得上。', l.en + ', and this answers it.']);
    });
    if (!parts.length) parts.push(['你的本命盘不挑这一类，这次靠的是今天的天象和你说的。', 'Your birth chart is easy about this kind of place; today’s sky and what you said decided it.']);
    return block('你的本命盘', 'Your birth chart', parts);
  }
  function houseSays(k, h, sky, born) { // why today's Moon, or a house that stands well today, speaks for this kind: said with the plain clause that ties the two (AT_HOME)
    var c = AT_HOME[k.id][h], from = born && !born.timed ? ['（没有上升，宫位从太阳座数起）', ' (with no rising sign, houses are counted from your Sun sign)'] : ['', ''];
    return h === sky.moon ? ['今天的月亮走到你第' + HAN_N[h] + '宫（' + ABOUT[h][0] + '），' + c[0] + from[0] + '。', 'Today’s Moon is in your ' + NTH[h] + ' house (' + ABOUT[h][1] + '), and ' + c[1] + from[1] + '.']
      : ['你第' + HAN_N[h] + '宫（' + ABOUT[h][0] + '）今天很顺，' + c[0] + from[0] + '。', 'Your ' + NTH[h] + ' house (' + ABOUT[h][1] + ') stands well today, and ' + c[1] + from[1] + '.'];
  }
  function skyBlock(k, slot, card, born, sky, sk, best, lucky) {
    var parts = [], at = card.attrs, d = sky && sky.duty, t = TIES[k.id] || tie({}, {}), here = slot === 'go' ? '这里' : '这家';
    if (d) {
      var T = BODY[d.t], N = BODY[d.n], A = ANGLE[d.angle] || ANGLE[0], deg = Math.round(d.orb), off = deg < 1 ? ['差不到1度', 'under 1° off'] : ['差' + deg + '度', deg + '° off'], f = d.kind ? d.t : d.n, F = BODY[f];
      var head = d.angle === 0 ? d.kind ? ['今天' + T[0] + '正走到你的' + N[0] + '上', capital(T[1]) + ' is passing over ' + yours(d.n) + ' today'] : ['今天' + T[0] + '正压着你的' + N[0], capital(T[1]) + ' is pressing on ' + yours(d.n) + ' today']
        : d.kind ? ['今天天上的' + T[0] + '跟你的' + N[0] + '处得顺', capital(T[1]) + ' gets on well with ' + yours(d.n) + ' today'] : ['今天天上的' + T[0] + '跟你的' + N[0] + '顶着', capital(T[1]) + ' pulls against ' + yours(d.n) + ' today'];
      var tail = t.p[f] > 0 ? d.kind ? ['，就跟着' + F[0] + '走：' + RULE[f][slot][0] + '，' + here + '正归它。', ', so follow ' + F[1] + ': ' + RULE[f][slot][1] + '. This is one of its places.'] : ['，先照顾好' + F[0] + '：' + RULE[f][slot][0] + '，' + here + '正归它。', ', so look after ' + yours(f) + ': ' + RULE[f][slot][1] + '. This is one of its places.']
        : d.kind && t.p[d.n] > 0 ? ['，' + N[0] + '也跟着有劲：' + RULE[d.n][slot][0] + '，' + here + '正归它。', ', which helps ' + yours(d.n) + ': ' + RULE[d.n][slot][1] + '. This is one of its places.'] : null;
      if (tail) parts.push([head[0] + '（' + A[0] + '，' + off[0] + '）' + tail[0], head[1] + ' (' + A[1] + ', ' + off[1] + ')' + tail[1]]);
    } else if (sky && t.p.moon > 0) parts.push(['今天没有行星贴着你的盘，由月亮值班：' + RULE.moon[slot][0] + '，' + here + '正归它。', 'No planet is close to your chart today, so the Moon is on duty: ' + RULE.moon[slot][1] + '. This is one of its places.']);
    if (sk && sk.at) parts.push(houseSays(k, sk.at, sky, born));
    var lev = slot === 'eat' && at.flavor && !NO_TASTE[k.id] && k.flavor.indexOf(at.flavor) >= 0 ? ['今天的幸运口味是' + TASTE[at.flavor][0] + (k.flavor[0] === at.flavor ? '，这家正是。' : '，这家也有一点。'), 'Today’s flavour is ' + TASTE[at.flavor][1] + (k.flavor[0] === at.flavor ? ', and so is this.' : ', and this has some of it.')] : slot === 'drink' && at.luckyTag && k.color.indexOf(at.luckyTag) >= 0 ? ['今天的幸运色是' + COLOR_WORD[at.luckyTag][1] + '，这一杯也是。', 'Today’s lucky colour is ' + COLOR_WORD[at.luckyTag][0] + ', and so is the drink.']
      : slot === 'go' && at.luckyEl && (at.system === 'west' ? k.wel : k.el) === at.luckyEl ? ['今天的幸运' + (at.system === 'west' ? '元素' : '五行') + '是' + EL_WORD[at.luckyEl][1] + '，这里也属' + EL_WORD[at.luckyEl][1] + '。', 'Today’s lucky element is ' + EL_WORD[at.luckyEl][0].toLowerCase() + ', and this place has it.'] : null;
    if (lev) parts.push(lev);
    if (lucky && best.pl && best.pl.dist !== undefined) { if (!lucky.centre && dirScore(lucky, best.pl, 1) >= 1) parts.push(['它就在今天的幸运方位，' + lucky.zh + '边。', 'It lies ' + lucky.en + ', today’s lucky direction.']); else if (lucky.centre && best.pl.dist <= NIGH) parts.push(['今天宜就近，它不远。', 'Today favours staying close, and it is close.']); }
    if (!parts.length) parts.push(['今天的天象没偏向哪一家，这次靠的是你的本命盘和你说的。', 'Today’s sky leaned toward no place in particular; this came from your birth chart and what you said.']);
    return block('今天的天象', 'Today’s sky', parts);
  }
  function saidBlock(k, slot, card, step, radius) {
    var m = card.mood || 'calm', ask = (MOOD_ASKS[m] || MOOD_ASKS.calm)[slot], feel = YOU_FEEL[m] || YOU_FEEL.calm, is = IS[k.id] || IS.restaurant, e = card.energy === undefined ? null : card.energy, km = Math.round((radius || radiusFor(e)) / 1000), here = slot === 'go' ? '这里是' : '这家是', yes_ = answers(k, m) > 0, parts = [];
    parts.push(yes_ ? ['你说' + feel[0] + '，就' + (step && step.mood ? '只' : '') + '在' + ask[0] + '的里挑；' + here + is.n[0] + '，' + is.t[0] + '。', 'You said you ' + feel[1] + ', so it ' + (step && step.mood ? 'only ' : '') + 'looked for ' + ask[1] + '. This is ' + is.n[1] + ': ' + is.t[1] + '.']
      : ['你说' + feel[0] + '，附近合这个心情的太少，就放宽了找。', 'You said you ' + feel[1] + '; too few places nearby go with that, so it looked wider.']);
    if (e === null) parts.push(['精力你没说，就在' + km + '公里里找。', 'You did not say how much energy you have, so it looked within ' + km + ' km.']);
    else if (e <= 0.4) parts.push(['精力不到一半，只看' + km + '公里内、不费劲的，近的靠前。', 'With less than half your energy, only easy places within ' + km + ' km counted, the near ones first.']);
    else if (e <= FULL) parts.push(['精力一半左右，看' + km + '公里以内，省力的靠前。', 'With about half your energy it looked within ' + km + ' km, the easier ones first.']);
    else parts.push(step && step.good === 2 ? ['精力很足，' + km + '公里内都看，只留地图上记得详细的，再由星盘来挑。', 'With plenty of energy it looked within ' + km + ' km, kept the places the map knows most about, and let your chart choose.'] : step && step.good === 1 ? ['精力很足，' + km + '公里内都看，不要连锁店，再由星盘来挑。', 'With plenty of energy it looked within ' + km + ' km, left out the chains, and let your chart choose.'] : ['精力很足，' + km + '公里内都看，远近不要紧。', 'With plenty of energy it looked within ' + km + ' km, near or far.']);
    return block('你说的', 'What you said', parts);
  }
  var SET_ASIDE = [['shut', '关门的', 'shut'], ['hour', '这个点不合适的', 'wrong for this hour'], ['diet', '不合忌口的', 'off your diet'], ['drink', '卖酒的', 'serving alcohol'], ['energy', '太费劲的', 'too tiring'], ['sky', '户外的', 'outdoors'], ['dark', '天黑在户外的', 'outdoors after dark'], ['unfit', '不适合推荐的', 'not fit to suggest'], ['mood', '跟心情不合的', 'wrong for your mood'], ['plain', '地图上记得太少的', 'the map knows little about']];
  function countBlock(k, slot, best, tally, radius, left, seenN, item, rgh) { // rgh: what is the matter with the weather, where it set places aside
    var is = IS[k.id] || IS.restaurant, tv = best.tv, dw = dirWords(best.pl.bearing), km = Math.round(radius / 1000), parts = [], full = false;
    if (item) parts.push(['卡片先抽到了' + item.zh + '，再去地图上找能对上的店，这家排第一。', 'The card came first (' + item.en + '); then a place for it was looked for on the map, and this one led.']);
    else if (tally && tally.all) {
      var gone = SET_ASIDE.filter(function (g) { return tally[g[0]] > 0; }).sort(function (a, b) { return tally[b[0]] - tally[a[0]]; }), show = gone.slice(0, 3), rest = 0;
      if (rgh && tally.sky && !show.some(function (g) { return g[0] === 'sky'; })) show[2] = gone.filter(function (g) { return g[0] === 'sky'; })[0]; // the weather is always named
      gone.forEach(function (g) { if (show.indexOf(g) < 0) rest += tally[g[0]]; });
      var but = function (g, i) { return g[0] === 'sky' && rgh ? i ? ' (' + rgh[1] + ')' : '（' + rgh[0] + '）' : ''; };
      parts.push(['从地图上看了' + km + '公里内' + tally.all + FOR[slot][0] + (show.length ? '，去掉' + show.map(function (g) { return g[1] + tally[g[0]] + FOR[slot][2] + but(g, 0); }).join('、') + (rest ? '、别的' + rest + FOR[slot][2] : '') : '') + (show.length ? '，剩' + left + FOR[slot][2] : '') + '，它排第一。',
        'It looked at ' + tally.all + ' ' + FOR[slot][1] + ' within ' + km + ' km on the map' + (show.length ? ', set aside ' + show.map(function (g) { return tally[g[0]] + ' ' + g[2] + but(g, 1); }).join(', ') + (rest ? ' and ' + rest + ' more' : '') + ', and of the ' + left + ' left this one led.' : ', and this one led.')]);
    } else parts.push(['这家是在附近的地图上挑出来的。', 'It was picked from the map around you.']);
    parts.push([(tv.walk ? '走过去' + tv.min + '分钟' : '坐车约' + tv.min + '分钟（粗估）') + '，往' + dw.zh + '。', capital(tv.walk ? (/^(8|11|18|8\d)$/.test(tv.min) ? 'an ' : 'a ') + tv.min + '-minute walk' : 'about ' + tv.min + ' minutes by car or train, roughly') + ', ' + dw.en + '.']);
    if (best.fest) parts.push(['今天过节，去之前先问一声。', 'It is a holiday: ask before you go.']); else if (best.open === true) parts.push(['营业时间地图上有，到的时候开着。', 'By the hours on the map it will be open when you get there.']); else if (k.inside || best.dark) parts.push(['营业时间地图上没写，去之前查一下。', 'The map does not give its hours: check before you go.']);
    if (seenN) parts.push(['这十天给过你的' + seenN + FOR[slot][2] + '往后排了。', seenN + ' you were given in the last ten days stepped back.']);
    return block('怎么挑出来的', 'How it was picked', parts);
  }
  function leadOf(list, full) { // -> a function that says, for one of the list, where its lead over the rest comes from, of a hundred: [chart, mood, energy]
    var get = [function (c) { return c.parts.natal + c.parts.today; }, function (c) { return c.parts.mood; }, function (c) { return c.parts.energy + (full ? c.parts.quality : 0); }], mean = get.map(function (g) { var s = 0; list.forEach(function (c) { s += g(c); }); return s / list.length; });
    return function (c, strict) { // strict: a place that has no lead owes nothing to anybody
      var v = get.map(function (g, i) { return Math.max(0, g(c) - mean[i]); }), sum = v[0] + v[1] + v[2]; if (sum <= 1e-9 && strict) return [0, 0, 0]; if (sum <= 1e-9) { v = get.map(function (g) { return Math.max(0, g(c)); }); sum = v[0] + v[1] + v[2] || 1; }
      var out = v.map(function (x) { return Math.round(100 * x / sum); }), off = 100 - out[0] - out[1] - out[2]; out[out.indexOf(Math.max.apply(null, out))] += off; return out;
    };
  }
  function splitOf(best, list, full) { return leadOf(list, full)(best); }
  function splitWords(s) { // what had no say is left out: a mood that only drew the circle would read as "0%"
    function say(names) { return names.map(function (n, i) { return s[i] > 0 ? n + ' ' + s[i] + '%' : ''; }).filter(Boolean).join(' · '); }
    return s ? { zh: '这次谁说了算：' + say(['星盘', '心情', '精力']), en: 'What put it ahead: ' + say(['chart', 'mood', 'energy']) } : null;
  }
  // Everything said of one pick: { fit, full: four blocks, split }.
  function tell(best, list, o) {
    var k = best.k, slot = o.slot, nt = best.natal || natalSay(k, slot, o.born), sk = best.sky || skySay(k, o.sky);
    return { fit: fitWords(k, slot, o.born, nt, dayOf(o.card), o.used, o.card, o.sky, sk, best.pl), full: [natalBlock(k, slot, o.born, nt), skyBlock(k, slot, o.card, o.born, o.sky, sk, best, o.lucky), saidBlock(k, slot, o.card, o.step, o.radius), countBlock(k, slot, best, o.tally, o.radius, list ? list.length : 0, o.seenN, o.item, o.rough)],
      split: o.item || !list ? null : splitOf(best, list, o.full) };
  }
  /* For a place kept by a page that did not write these words yet: the same, from what was kept (its kind, how far, which way). No counts and no split: they were not kept. */
  function explain(card, kept, E, natal) {
    E = engineOf(E); if (!card || !kept || !E) return kept; var born = bornWith(E, card, natal), sky = skyNow(E, card, natal), lucky = luckyDir(E, card), used = {};
    SLOTS.forEach(function (s) {
      var p = kept[s], k = p && BY_ID[p.kind]; if (!p || !k || p.fit && p.full) return; var item = p.item && card.picks && card.picks[s] ? card.picks[s] : null;
      var w = tell({ k: k, pl: { dist: p.dist, bearing: p.bearing }, tv: p.walk ? { walk: true, min: p.walk } : { walk: false, min: p.ride }, open: p.open, dark: false }, null, { slot: s, card: card, born: born, sky: sky, lucky: lucky, used: used, radius: radiusFor(card.energy === undefined ? null : card.energy), item: item });
      p.fit = w.fit; p.full = w.full; p.split = null;
    });
    return kept;
  }
  function iconOf(k, have) { return !have || have[k.icon] ? k.icon : k.stand; }
  var UNSURE = [' · 营业时间没查到', ' · hours not found'], FEAST = [' · 节日，去前先问一声', ' · holiday: ask first']; // said where nobody has written down when it is open, or the question about it was not answered; and on a great holiday
  function slotOf(best, list, card, lucky, low, have, full, item) { // item: what a card already turned says (a late filling); its own name then stands where the kind of shop would
    var pl = best.pl, k = best.k, dw = dirWords(pl.bearing), far = howFar(best.tv), unsure = best.fest ? FEAST : best.open === null && (k.inside || best.dark) ? UNSURE : null, lead = item ? [item.zh, item.en] : [k.zh, k.en];
    return { id: pl.id, name: pl.name, nameZh: pl.nameZh || '', nameEn: pl.nameEn || '', kind: k.id, kindZh: k.zh, kindEn: k.en, lat: pl.lat, lon: pl.lon,
      dist: pl.dist, walk: best.tv.walk ? best.tv.min : null, ride: best.tv.walk ? null : best.tv.min, bearing: pl.bearing, dir: dw, lucky: lucky && !lucky.centre ? dirScore(lucky, pl, 1) >= 1 : false, open: best.open,
      quality: pl.quality, qualityFrom: pl.qualityFrom || '', notable: !!pl.notable, icon: iconOf(k, have), alcohol: k.alcohol, item: item ? item.id : '',
      note: { zh: lead[0] + ' · ' + far[1] + ' · ' + dw.zh + (unsure ? unsure[0] : ''), en: lead[1] + ' · ' + far[2] + ' · ' + dw.en + (unsure ? unsure[1] : '') },
      why: why(best, list, card, lucky, low, full), score: best.score };
  }
  var BARE = /^(sushi|japanese|korean|chinese|thai|vietnamese|indian|italian|pizza|mexican|mediterranean|seafood|french|vegetarian)$/, WHAT = { go: ['去处', 'nowhere to go'], eat: ['吃的', 'nothing to eat'], drink: ['喝的', 'nothing to drink'] };
  var SOME = { garden: ['植物园', 'botanical garden'], theatre: ['脱口秀场', 'comedy club'], live_music: ['爵士酒吧', 'jazz bar'], spa: ['澡堂', 'bathhouse'] }; // where only some of a kind will do, what those are called
  function noneWords(miss, slot, radius) { // for a card with no place: what was not found, and how far it was looked for: [Chinese, English, nothing to try again]
    if (miss === 'dark') return ['天黑着，先不推荐户外的地方', 'dark out: no outdoor places for now', true];
    var id = String(miss || '').split(':')[1] || '', k = BY_ID[id.replace('~', '')], own = /~$/.test(id) && SOME[k && k.id], zh = own ? own[0] : k && k.zh, km = Math.round(radius / 100) / 10;
    return ['地图上 ' + km + ' 公里内没有合适的' + (k ? (/^[A-Za-z]/.test(zh) ? ' ' : '') + zh : WHAT[slot][0]), (k ? 'no ' + (own ? own[1] : k.en.toLowerCase() + (BARE.test(k.id) ? ' place' : '')) : WHAT[slot][1]) + ' found within ' + km + ' km'];
  }
  function title(slotPick, lang) { if (!slotPick) return ''; return headOf(lang === 'zh' ? slotPick.nameZh || slotPick.name : slotPick.nameEn || slotPick.name); } // its name in a sentence, never cut (under a card: titles())

  /* ---------- what the page keeps ----------
     With the turned card, for the card day only: the chosen place itself (a public place and its public position), how far it was and which
     way, and the words. Never the person's own position. */
  function keep(res) {
    if (!res) return null; var out = { v: 1 }, any = false;
    SLOTS.forEach(function (s) { var p = res[s]; if (!p) return; any = true; out[s] = { id: p.id, name: p.name, nameZh: p.nameZh, nameEn: p.nameEn, kind: p.kind, dist: p.dist, walk: p.walk, ride: p.ride, bearing: p.bearing, dir: p.dir, lucky: p.lucky, icon: p.icon, alcohol: p.alcohol, item: p.item || '', open: p.open, note: p.note, why: p.why, fit: p.fit, full: p.full, split: p.split || null, from: 'OpenStreetMap' }; });
    return any ? out : null;
  }
  /* The kept places laid over a drawn card, for the page: each kept slot's pick becomes the picture that stands for its kind (one of hers),
     carrying the place's name and its note, so that the card's own words and pictures need no other change. A place found late (p.item: what the
     card had already said) changes the name and the note only: the picture, its colours and all it stands for stay as they were turned. */
  function overlay(card, kept, E, have) {
    E = engineOf(E); if (!card || !kept || !card.picks || !E) return card;
    var list = (E.GEN || []).concat(E.DO || []), byId = {}; list.forEach(function (it) { byId[it.id] = it; });
    SLOTS.forEach(function (s) {
      var p = kept[s]; if (!p) return; var k = BY_ID[p.kind]; if (!k) return;
      if (p.item) { var was = card.picks[s], now = {}, wk; if (!was || was.id !== p.item) return; for (wk in was) now[wk] = was[wk]; now.en = title(p, 'en'); now.zh = title(p, 'zh'); now.nEn = p.note.en; now.nZh = p.note.zh; now.near = p; card.picks[s] = now; return; }
      var icon = have && !have[p.icon] ? k.stand : p.icon, base = byId[icon] || byId[k.stand] || card.picks[s], it = {}, key;
      if (!base) return;
      for (key in base) it[key] = base[key];
      it.id = byId[icon] ? icon : base.id; it.kind = s === 'go' ? 'do' : s; it.en = title(p, 'en'); it.zh = title(p, 'zh'); it.nEn = p.note.en; it.nZh = p.note.zh;
      it.has = k.has.slice(); it.styles = k.styles.slice(); it.flavor = k.flavor.slice(); it.color = k.color.length ? k.color.slice() : base.color; it.near = p;
      if (k.el) { it.el = k.el; it.wel = k.wel; }
      card.picks[s] = it;
    });
    card.nearby = kept;
    return card;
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
     ask(nav, cb, again): the phone's own dialog, with no gesture needed. Where the browser says the location is refused (Permissions API:
     'denied') nothing is asked, as no dialog could come; where it is already allowed, the position comes with no dialog. again: a person has
     tapped to try once more, so it is asked for even where it was refused. cb(err, fix): err is 'none' (no geolocation here), 'denied',
     'timeout' or 'unavailable'; fix is { lat, lon }, never to be stored. */
  var GEO = { enableHighAccuracy: false, timeout: 8000, maximumAge: 600000 }; // a rough fix is enough; eight seconds; one up to ten minutes old will do
  function ask(nav, cb, again) {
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
    if (perm && typeof perm.then === 'function') perm.then(function (s) { if (s && s.state === 'denied' && !again) say('denied'); else call(); }, call);
    else call();
  }

  /* ---------- one person's search ----------
     search(opt) -> an object that lives as long as the page. opt (all optional): now() -> Date; fetch; ask(again, cb) for the position (ask() above); tell(): called
     whenever its state changes; late(): called when a position came after all, long after it was asked for, and its places are in; wait: other limits of time (WAIT).
       .start(again)      asks for the position, then fetches the square stood in, its three nearest neighbours, and wider only while there is little about.
                          -> Promise of the state it ends in
       .find(input, ctx)  what a deal needs: waits for what is on its way (and tries once more what failed for a passing reason), adds a few squares along today's
                          lucky direction where the energy reaches five kilometres or ten, widens while too few places pass the card's own gates, asks once
                          about the opening hours of the places that lead, and picks. input and ctx as for pick() (ctx.only for a late filling), and besides:
                          ctx.deal, any name for this deal: one question about the hours is asked for each; ctx.off, set by the caller: no longer wanted.
                          -> Promise of { near: what to keep or null, miss: { slot: 'position' | 'answer' | 'none' | 'none:<kind>' (a late filling: no place of that kind; 'none:<kind>~' where only some of that kind would do; 'dark': an outing out of doors, after dark) }, radius, stay }. It never fails
       .now(input, ctx)   the same from what is in hand at this moment, asking nobody: for when the wait is over. null where nothing is in hand
       .state             'idle', 'asking' (the dialog is up), 'looking', 'ready', 'no-position' (.why: denied, timeout, unavailable, none, silent), 'no-answer'
       .answered, .failed how many tiles each source gave, or did not; .hours: '' | 'checked' | 'not checked'; .places(): everything in hand, nearest first */
  var WAIT = { tile: 20000, list: 15000, hours: 3000, second: 600, other: 2500, dialog: 25000 }, FEW = 40, ENOUGH = 6, WIDEST = 2, HEAVY = 8e6, STALE = 600000;
  // WAIT, in milliseconds: tile and list: how long one file may take (a slow telephone line gets its places late, not never: the page itself waits seven seconds at most and fills the card in
  // afterwards); hours: the question about opening hours; second: when the neighbours are sent for if the first square is slow; other: how long the second door is waited for once the first has answered
  // dialog: how long the phone may say nothing at all before that is told ('silent'). The dialog may still be up, and its answer, when it comes, is used all the same; but some browsers inside other apps never ask and never answer
  // FEW: with fewer places than this within three kilometres it looks one ring wider; ENOUGH: as many must pass the gates for each card (two of the kind wanted, for a card turned before its shop was known); WIDEST: rings; HEAVY: bytes of tiles after which it does not widen; STALE: a position older than ten minutes is asked for again at a deal
  function settled(list) { return Promise.all(list.map(function (q) { return q.then(function () { return true; }, function () { return false; }); })); }
  function pause(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function search(opt) {
    opt = opt || {};
    var clock = opt.now || function () { return new Date(); }, fetchFn = opt.fetch || (typeof fetch === 'function' ? function (u, o) { return fetch(u, o); } : null), wait = {};
    for (var wk in WAIT) wait[wk] = opt.wait && opt.wait[wk] !== undefined ? opt.wait[wk] : WAIT[wk];
    var askFn = opt.ask || function (again, cb) { ask(opt.nav, cb, again); }, store = new Store(), squares = {}, bytes = 0, week = null, fix = null, going = null, list = [], listOf = '', dealt = {};
    var me = { state: 'idle', why: '', answered: {}, failed: {}, hours: '', asked: 0 };
    function be(state, why) { me.state = state; me.why = why || ''; if (opt.tell) opt.tell(me); }
    function get(url, json, ms) { // one GET with a limit on how long it may take
      if (!fetchFn) return Promise.reject(new Error('no fetch'));
      var ctl = typeof AbortController === 'function' ? new AbortController() : null, timer, late = new Promise(function (_, no) { timer = setTimeout(function () { no(new Error('no answer in time')); if (ctl) ctl.abort(); }, ms); });
      var run = fetchFn(url, { signal: ctl ? ctl.signal : undefined, credentials: 'omit', referrerPolicy: 'no-referrer-when-downgrade' }) // the page's address goes along: these services ask to be told who calls
        .then(function (r) { if (r.status === 204) return json ? null : new ArrayBuffer(0); if (!r.ok) throw new Error('status ' + r.status); return json ? r.json() : r.arrayBuffer(); });
      return Promise.race([run, late]).then(function (v) { clearTimeout(timer); return v; }, function (e) { clearTimeout(timer); throw e; });
    }
    function addressOf(source) {
      if (!SOURCES[source].json) return Promise.resolve(SOURCES[source].url);
      if (!week) { week = get(SOURCES[source].json, true, wait.list).then(function (j) { if (!j || !j.tiles || !j.tiles[0]) throw new Error('no address'); return j.tiles[0]; }); week.catch(function () { week = null; }); }
      return week;
    }
    function tile(source, x, y) {
      if (!SOURCES[source].on) return Promise.reject(new Error('switched off'));
      return addressOf(source).then(function (u) { return get(u.replace('{z}', Z).replace('{x}', x).replace('{y}', y), false, wait.tile); })
        .then(function (buf) { var points = readTile(buf, SOURCES[source].layers); bytes += buf.byteLength || 0; store.add(source, x, y, points); me.answered[source] = (me.answered[source] || 0) + 1; })
        .catch(function (e) { if (SOURCES[source].on) me.failed[source] = (me.failed[source] || 0) + 1; throw e; });
    }
    function squareIn(q, light) { // by both doors at once; one that no door answered for may be asked for again. light: for the squares far out, the names only (the places that lead get their cuisine with their opening hours)
      var key = q[0] + '/' + q[1]; if (q[1] < 0 || q[1] >= SIDE) return Promise.resolve(); if (squares[key]) return squares[key];
      if (light === true && SOURCES.openfreemap.on) return (squares[key] = tile('openfreemap', q[0], q[1]).catch(function () { return tile('versatiles', q[0], q[1]); }).catch(function (e) { delete squares[key]; throw e; }));
      var a = tile('openfreemap', q[0], q[1]), b = tile('versatiles', q[0], q[1]).catch(function () { return tile('osmf', q[0], q[1]); });
      var both = settled([a, b]), one = squares[key] = Promise.race([both, a.then(function () { return pause(wait.other); }).then(function () { return [true]; }, function () { return both; })]) // the names are in the first; the cuisines, if they are late, join them when they come
        .then(function (r) { if (!r[0] && !r[1]) { delete squares[key]; throw new Error('no answer'); } });
      return one;
    }
    function allIn(qs, light) { return settled(qs.map(function (q) { return squareIn(q, light); })); }
    me.spot = function () { return fix ? { lat: Math.round(fix.lat * 100) / 100, lon: Math.round(fix.lon * 100) / 100 } : null; }; // where the person is to about a kilometre, for the weather (wear.js); null until it is known
    me.places = function () { if (!fix) return []; var v = store.version + '|' + fix.lat + ',' + fix.lon; if (v !== listOf) { list = parse(store.elements(), fix.lat, fix.lon); listOf = v; } return list; };
    function about() { var n = 0; me.places().forEach(function (pl) { if (pl.dist <= RADIUS_UNASKED) n++; }); return n; }
    function position(again) {
      return new Promise(function (yes, no) {
        var over = false, timer = setTimeout(function () { over = true; if (fix) yes(); else no('silent'); }, wait.dialog);
        askFn(again, function (err, f) {
          clearTimeout(timer); if (f) fix = { lat: f.lat, lon: f.lon, at: Date.now() };
          if (over) { if (f) me.start(false, true).then(function () { if (opt.late) opt.late(); }); else if (me.state === 'no-position') be('no-position', err || 'unavailable'); return; } // the dialog was answered after all
          if (fix) yes(); /* the last one will do */ else no(err || 'unavailable');
        });
      });
    }
    function around() { // the square stood in first; its three neighbours when it has come, or a moment later; then wider, while there is little about
      var qs = ownSquares(fix.lat, fix.lon), own = squareIn(qs[0]);
      return Promise.race([own.catch(function () {}), pause(wait.second)]).then(function () { return allIn(qs); }).then(function (r) {
        if (!r.some(Boolean)) throw new Error('no answer');
        function wider(n) { return n > WIDEST || about() >= FEW ? null : allIn(ringSquares(fix.lat, fix.lon, n), n > 1).then(function () { return wider(n + 1); }); }
        return wider(1);
      });
    }
    me.start = function (again, known) { // known: the position is in hand, only what is around it is wanted
      if (going) return going;
      if (!known) be('asking'); if (SOURCES.openfreemap.on && fetchFn) addressOf('openfreemap').catch(function () { /* asked for again with the first tile */ }); // the week's address, meanwhile
      going = (known ? Promise.resolve() : position(again)).then(function () { be('looking'); return around().then(function () { going = null; be('ready'); }, function () { going = null; be(Object.keys(store.by).length ? 'ready' : 'no-answer'); }); },
        function (why) { going = null; be('no-position', why); }).then(function () { return me.state; });
      return going;
    };
    function ready() { // for a deal: what is on its way is waited for; what failed for a passing reason is tried once more, now that the person has asked
      if (going) return going;
      if (me.state === 'idle' || me.state === 'no-answer' || (me.state === 'no-position' && me.why !== 'denied' && me.why !== 'none')) return me.start();
      if (me.state === 'ready' && Date.now() - fix.at > STALE) return me.start();
      return Promise.resolve(me.state);
    }
    function wants(input, ctx) { if (ctx.only) return Object.keys(ctx.only); var g = input.card && input.card.picks && input.card.picks.go; return SLOTS.filter(function (sl) { return sl !== 'go' || !g || g.kind !== 'stay'; }); }
    function withDebug(ctx) { var c = {}; for (var k in ctx) c[k] = ctx[k]; c.debug = true; c.at = c.at || clock(); return c; }
    function result(input, ctx, why) {
      var r = why ? null : pick(input, me.places(), withDebug(ctx)), out = { near: r ? keep(r) : null, miss: {}, radius: radiusFor(input.card.energy), stay: false };
      wants(input, ctx).forEach(function (sl) { if (!out.near || !out.near[sl]) out.miss[sl] = why || (r && r.left && ctx.only && ctx.only[sl].length && r.left.some(function (l) { return l.gate === 'dark' && ctx.only[sl].some(function (w) { return fits(w, l); }); }) ? 'dark' : ctx.only && ctx.only[sl].length ? 'none:' + ctx.only[sl][0].replace(/~.*$/, '~') : 'none'); });
      return out;
    }
    function leaders(r, input, ctx) { // the numbers of the places that lead for each card, taken in turn, as many as one question may hold
      var ids = [], seen = {}, i, any = true, names = wants(input, ctx);
      for (i = 0; any && ids.length < SOURCES.nominatim.most; i++) { any = false; names.forEach(function (sl) { var c = r.ranked[sl][i]; if (!c) return; any = true; if (ids.length < SOURCES.nominatim.most && /^[nwr]\d+$/.test(c.id) && !seen[c.id] && !(store.by[c.id] || {}).known) { seen[c.id] = 1; ids.push(c.id); } }); }
      return ids;
    }
    function askHours(input, ctx) { // the one question of this deal (SOURCES.nominatim says why there is only one)
      if (ctx.off || (ctx.deal !== undefined && dealt[ctx.deal])) return null; if (!SOURCES.nominatim.on) { me.hours = 'not checked'; return null; }
      var c = withDebug(ctx); c.asking = true; var r = pick(input, me.places(), c), ids = r.ranked ? leaders(r, input, ctx) : []; if (!ids.length) return null;
      me.asked++; me.hours = 'not checked'; if (ctx.deal !== undefined) dealt[ctx.deal] = true;
      return get(SOURCES.nominatim.url + '?osm_ids=' + ids.map(function (k) { return k.charAt(0).toUpperCase() + k.slice(1); }).join(',') + '&format=jsonv2&extratags=1&addressdetails=0', true, wait.hours)
        .then(function (rows) { store.learn(rows || [], ids); me.hours = 'checked'; }, function () { /* not asked again: the card says the hours are not checked */ });
    }
    me.find = function (input, ctx) {
      ctx = ctx || {}; var card = input.card, radius = radiusFor(card.energy), E = engineOf(ctx.engine);
      if (radius <= 0 || (card.stayIn && !ctx.only)) return Promise.resolve({ near: null, miss: {}, radius: 0, stay: true });
      return ready().then(function () {
        if (!fix) return result(input, ctx, 'position'); if (me.state === 'no-answer') return result(input, ctx, 'answer');
        function few() { var r = pick(input, me.places(), withDebug(ctx)); return wants(input, ctx).some(function (sl) { return r.counts[sl] < (ctx.only ? 2 : ENOUGH) && !(ctx.only && !ctx.only[sl].length); }); }
        function wider(n) { return n > WIDEST || bytes > HEAVY || !few() ? null : allIn(ringSquares(fix.lat, fix.lon, n), n > 1).then(function () { return wider(n + 1); }); }
        var far = luckySquares(fix.lat, fix.lon, E ? luckyDir(E, card) : null, radius); if (!far.length && radius > 5000 && bytes < HEAVY / 4) far = ringSquares(fix.lat, fix.lon, 1); // a day with no direction (stay close), and a full tank: more to choose from all round, where the map is light
        return allIn(far).then(function () { return wider(1); })
          .then(function () { return askHours(input, ctx); }).then(function () { return result(input, ctx); });
      }).catch(function () { return result(input, ctx, 'answer'); });
    };
    me.now = function (input, ctx) { return fix && me.places().length ? result(input, ctx || {}) : null; };
    return me;
  }

  /* A paid source of places, for later. Real marks (rating, 1 to 5, and userRatingCount: Nearby Search Enterprise fields) would take the place of osmQuality(): a good
     mark from many people counts for most. Written down, not used. */
  var providers = {
    google: { name: 'Google Places (New), not enabled', types: googleTypes, kindOf: googleKindOf,
      quality: function (place) { var r = place && place.rating, n = place && place.userRatingCount || 0; if (typeof r !== 'number') return 0.3; return Math.round(clamp01((r - 3) / 2) * clamp01(Math.log(n + 1) / Math.log(500)) * 100) / 100; },
      search: function () { return Promise.reject(new Error('Google Places is not enabled: it needs a key and is paid')); } }
  };

  var api = {
    roughSky: roughSky, outOfDoors: outOfDoors, OUT_ITEMS: OUT_ITEMS, COLD: COLD, HOT: HOT, KINDS: KINDS, kind: function (id) { return BY_ID[id] || null; }, SLOTS: SLOTS, RADIUS: RADIUS, RADIUS_UNASKED: RADIUS_UNASKED, WALK: WALK, TODAY_SPLIT: TODAY_SPLIT, MARGIN: MARGIN, FULL: FULL, QUALITY: QUALITY, UNKNOWN_HOURS: UNKNOWN_HOURS,
    radiusFor: radiusFor, walkMinutes: walkMinutes, rideMinutes: rideMinutes, travel: travel, round3: round3, distance: distance, bearing: bearing, dirWords: dirWords,
    SOURCES: SOURCES, CREDIT: CREDIT, CREDIT_FULL: CREDIT_FULL, tileAt: tileAt, latAt: latAt, lonAt: lonAt, ownSquares: ownSquares, ringSquares: ringSquares, towards: towards, luckySquares: luckySquares, readTile: readTile, Store: Store, search: search,
    kindOf: kindOf, parse: parse, osmQuality: osmQuality, langCount: langCount, namesOf: namesOf, shortName: shortName, openAt: openAt,
    blocked: blocked, sunHeight: sunHeight, dirScore: dirScore, luckyDir: luckyDir, pick: pick, ITEM_KINDS: ITEM_KINDS, fits: fits, lacking: lacking, noneWords: noneWords, title: title, titles: titles, keep: keep, overlay: overlay, iconOf: iconOf,
    bornWith: bornWith, skyNow: skyNow, natalSay: natalSay, skySay: skySay, TIES: TIES, ANSWERS: ANSWERS, MOOD_NAMES: MOOD_NAMES, answers: answers, NEED: NEED, AT_HOME: AT_HOME, IS: IS, RULE: RULE, SUITS: SUITS, SAYS_LIKE: SAYS_LIKE, LIKES: LIKES, ROOM: ROOM, FIT: FIT, tell: tell, explain: explain, splitWords: splitWords, SHARE: SHARE, INSIDE: INSIDE, CUT: CUT, SPREAD: SPREAD, BASE: BASE, REST_DAYS: REST_DAYS,
    providers: providers, googleTypes: googleTypes, googleKindOf: googleKindOf, halfOf: halfOf, ask: ask, GEO: GEO
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TSNearby = api;
})(typeof window !== 'undefined' ? window : this);
