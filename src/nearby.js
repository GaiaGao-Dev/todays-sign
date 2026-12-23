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
  function kindOf(tags) {
    var name = tags.name || '';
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
  var SPREAD = { go: { natal: 0.105, today: 0.109, mood: 0.331, energy: 0.153, full: 0.097 }, eat: { natal: 0.104, today: 0.113, mood: 0.279, energy: 0.099, full: 0.053 }, drink: { natal: 0.073, today: 0.094, mood: 0.213, energy: 0.073, full: 0.07 } };
  var TODAY_MIX = { duty: 0.40, house: 0.33, lever: 0.16, dir: 0.11 }; // how today's thirty are shared
  var DICE = 3; // the day's own choice among near equals, in points: far less than it was, since the sky now moves the cards from day to day
  var REST = 16, REST_DAYS = 10; // a shop that came up on this phone lately steps back, most of all yesterday's, and is let in again over ten days: a birth chart is the same every day, and would bring the same shop back
  function gain(slot, what) { return SCALE * Math.sqrt(SHARE[what === 'full' ? 'energy' : what]) / SPREAD[slot][what]; }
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
     second lives, steam and what is black and strong) and the houses' usual matters (2 taste, 3 the neighbourhood and talk, 4 home, 5 play, 6 the body's daily care,
     7 two people, 8 what is deep or strong, 9 far places, 10 what is seen, 11 friends, 12 being left in peace). They are a reading, not a finding. */
  function tie(p, h) { return { p: p, h: h }; }
  var TIES = {
    ramen: tie({ moon: 1, mars: 0.5 }, { 4: 1, 12: 0.5 }), dumplings: tie({ moon: 1, jupiter: 0.5 }, { 4: 1, 11: 0.5 }), dimsum: tie({ mercury: 1, jupiter: 0.5 }, { 11: 1, 3: 0.6 }), hotpot: tie({ mars: 1, jupiter: 0.5 }, { 11: 1, 8: 0.6 }),
    noodles: tie({ mercury: 1, moon: 0.5 }, { 6: 1, 3: 0.6 }), sushi: tie({ neptune: 1, venus: 0.5 }, { 2: 1, 10: 0.6 }), dessert: tie({ venus: 1, moon: 0.4 }, { 5: 1, 2: 0.6 }), ice_cream: tie({ moon: 1, venus: 0.6 }, { 5: 1, 4: 0.4 }),
    japanese: tie({ saturn: 1, neptune: 0.5 }, { 6: 1, 9: 0.5 }), korean: tie({ mars: 1, pluto: 0.6 }, { 11: 1, 8: 0.5 }), chinese: tie({ jupiter: 1, moon: 0.5 }, { 4: 1, 11: 0.6 }), thai: tie({ mars: 1, venus: 0.5 }, { 9: 1, 8: 0.5 }),
    vietnamese: tie({ moon: 1, mercury: 0.5 }, { 9: 1, 6: 0.5 }), indian: tie({ jupiter: 1, mars: 0.6 }, { 9: 1, 2: 0.4 }), italian: tie({ venus: 1, jupiter: 0.5 }, { 7: 1, 4: 0.5 }), pizza: tie({ mercury: 1, mars: 0.5 }, { 3: 1, 11: 0.6 }),
    burger: tie({ mars: 1, sun: 0.5 }, { 1: 1, 5: 0.6 }), mexican: tie({ mars: 1, uranus: 0.5 }, { 9: 1, 5: 0.6 }), mediterranean: tie({ sun: 1, jupiter: 0.6 }, { 9: 1, 7: 0.5 }), seafood: tie({ neptune: 1, moon: 0.4 }, { 2: 1, 8: 0.5 }),
    grill: tie({ mars: 1, sun: 0.6 }, { 10: 1, 2: 0.6 }), french: tie({ venus: 1, sun: 0.5 }, { 7: 1, 10: 0.6 }), salad: tie({ mercury: 1, venus: 0.4 }, { 6: 1, 1: 0.5 }), vegetarian: tie({ saturn: 1, venus: 0.5 }, { 6: 1, 12: 0.6 }),
    brunch: tie({ sun: 1, moon: 0.5 }, { 5: 1, 7: 0.5 }), deli: tie({ mercury: 1, saturn: 0.4 }, { 3: 1, 6: 0.6 }), bakery: tie({ moon: 1, venus: 0.6 }, { 4: 1, 3: 0.5 }), food_hall: tie({ mercury: 1, jupiter: 0.6 }, { 11: 1, 3: 0.6 }),
    restaurant: tie({}, {}),
    izakaya: tie({ neptune: 1, jupiter: 0.5 }, { 11: 1, 3: 0.5 }), bubble_tea: tie({ venus: 1, moon: 0.6 }, { 5: 1, 3: 0.5 }), juice: tie({ sun: 1, venus: 0.5 }, { 6: 1, 1: 0.6 }), tea_house: tie({ saturn: 1, moon: 0.5 }, { 12: 1, 4: 0.5 }),
    cocktail_bar: tie({ neptune: 1, venus: 0.6 }, { 5: 1, 8: 0.6 }), wine_bar: tie({ venus: 1, neptune: 0.6 }, { 7: 1, 12: 0.4 }), pub: tie({ jupiter: 1, neptune: 0.4 }, { 11: 1, 3: 0.5 }), bar: tie({ pluto: 1, neptune: 0.5 }, { 8: 1, 11: 0.4 }),
    cafe: tie({ mercury: 1, pluto: 0.5 }, { 3: 1, 6: 0.6 }),
    live_music: tie({ neptune: 1, uranus: 0.5 }, { 5: 1, 11: 0.6 }), karaoke: tie({ sun: 1, venus: 0.6 }, { 11: 1, 5: 0.6 }), park: tie({ jupiter: 1, venus: 0.5 }, { 6: 1, 4: 0.5 }), garden: tie({ venus: 1, moon: 0.5 }, { 12: 1, 5: 0.4 }),
    waterfront: tie({ moon: 1, neptune: 0.6 }, { 12: 1, 4: 0.5 }), viewpoint: tie({ sun: 1, jupiter: 0.5 }, { 10: 1, 9: 0.6 }), ferry: tie({ neptune: 1, mercury: 0.6 }, { 9: 1, 3: 0.6 }), museum: tie({ saturn: 1, jupiter: 0.5 }, { 9: 1, 10: 0.4 }),
    gallery: tie({ venus: 1, uranus: 0.5 }, { 5: 1, 2: 0.4 }), aquarium: tie({ neptune: 1, moon: 0.6 }, { 12: 1, 5: 0.5 }), cinema: tie({ neptune: 1, sun: 0.4 }, { 5: 1, 12: 0.6 }), theatre: tie({ sun: 1, venus: 0.5 }, { 5: 1, 10: 0.6 }),
    nightclub: tie({ pluto: 1, venus: 0.5 }, { 5: 1, 8: 0.6 }), bowling: tie({ jupiter: 1, mars: 0.6 }, { 11: 1, 5: 0.6 }), arcade: tie({ uranus: 1, mercury: 0.5 }, { 5: 1, 11: 0.5 }), escape_room: tie({ mercury: 1, pluto: 0.6 }, { 8: 1, 11: 0.6 }),
    climbing: tie({ mars: 1, saturn: 0.5 }, { 1: 1, 6: 0.6 }), yoga: tie({ saturn: 1, moon: 0.5 }, { 6: 1, 12: 0.6 }), pool: tie({ moon: 1, mars: 0.5 }, { 6: 1, 4: 0.4 }), gym: tie({ mars: 1, sun: 0.5 }, { 6: 1, 1: 0.6 }),
    spa: tie({ moon: 1, pluto: 0.6 }, { 12: 1, 8: 0.6 }), massage: tie({}, {}), nails: tie({ venus: 1, mercury: 0.5 }, { 1: 1, 2: 0.6 }), hair: tie({ sun: 1, venus: 0.6 }, { 1: 1, 10: 0.6 }),
    bookstore: tie({ mercury: 1, saturn: 0.5 }, { 3: 1, 9: 0.6 }), library: tie({ saturn: 1, mercury: 0.6 }, { 12: 1, 3: 0.6 }), market: tie({ mercury: 1, moon: 0.6 }, { 3: 1, 2: 0.6 }), mall: tie({ jupiter: 1, venus: 0.6 }, { 2: 1, 11: 0.4 }),
    thrift: tie({ pluto: 1, saturn: 0.6 }, { 8: 1, 2: 0.5 }), flowers: tie({ venus: 1, moon: 0.4 }, { 7: 1, 5: 0.6 }), worship: tie({ jupiter: 1, saturn: 0.5 }, { 12: 1, 9: 0.6 }), stay: tie({}, {})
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
    BODIES.forEach(function (b) { out.why[b].sort(function (x, y) { return y.n - x.n; }); if (sum[b] > top) top = sum[b]; });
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
  var BASE = { ramen: [0.423, 0.164, 0.362, 0.137, 0.392, 0.119], dumplings: [0.449, 0.165, 0.383, 0.137, 0.393, 0.117], dimsum: [0.381, 0.185, 0.275, 0.179, 0.386, 0.101], hotpot: [0.331, 0.191, 0.255, 0.18, 0.377, 0.097], noodles: [0.403, 0.19, 0.303, 0.184, 0.392, 0.104], sushi: [0.267, 0.156, 0.196, 0.144, 0.375, 0.084], izakaya: [0.313, 0.173, 0.229, 0.164, 0.374, 0.083], bubble_tea: [0.383, 0.198, 0.311, 0.194, 0.392, 0.107], juice: [0.397, 0.156, 0.35, 0.125, 0.383, 0.096], dessert: [0.363, 0.198, 0.294, 0.197, 0.386, 0.096], ice_cream: [0.45, 0.162, 0.388, 0.135, 0.396, 0.119], tea_house: [0.396, 0.167, 0.313, 0.156, 0.382, 0.095], japanese: [0.326, 0.175, 0.244, 0.161, 0.373, 0.085], korean: [0.366, 0.193, 0.276, 0.188, 0.376, 0.097], chinese: [0.395, 0.179, 0.311, 0.167, 0.388, 0.099], thai: [0.339, 0.176, 0.262, 0.166, 0.38, 0.098], vietnamese: [0.468, 0.152, 0.394, 0.126, 0.396, 0.117], indian: [0.377, 0.188, 0.288, 0.175, 0.382, 0.098], italian: [0.386, 0.181, 0.3, 0.178, 0.384, 0.095], pizza: [0.408, 0.184, 0.296, 0.177, 0.385, 0.102], burger: [0.351, 0.168, 0.277, 0.161, 0.378, 0.097], mexican: [0.329, 0.183, 0.25, 0.171, 0.376, 0.095], mediterranean: [0.471, 0.142, 0.401, 0.111, 0.386, 0.099], seafood: [0.274, 0.155, 0.209, 0.147, 0.376, 0.083], grill: [0.384, 0.167, 0.303, 0.16, 0.38, 0.1], french: [0.405, 0.202, 0.324, 0.199, 0.384, 0.097], salad: [0.325, 0.202, 0.237, 0.19, 0.385, 0.1], vegetarian: [0.332, 0.171, 0.255, 0.159, 0.377, 0.087], brunch: [0.468, 0.158, 0.412, 0.123, 0.388, 0.103], deli: [0.339, 0.188, 0.245, 0.181, 0.382, 0.097], bakery: [0.463, 0.175, 0.396, 0.148, 0.397, 0.119], food_hall: [0.391, 0.186, 0.283, 0.18, 0.389, 0.103], live_music: [0.229, 0.172, 0.15, 0.166, 0.372, 0.08], karaoke: [0.436, 0.158, 0.373, 0.134, 0.387, 0.098], cocktail_bar: [0.302, 0.154, 0.225, 0.145, 0.378, 0.087], wine_bar: [0.332, 0.197, 0.255, 0.193, 0.382, 0.097], pub: [0.313, 0.174, 0.24, 0.162, 0.376, 0.089], bar: [0.251, 0.166, 0.175, 0.152, 0.37, 0.082], cafe: [0.351, 0.198, 0.251, 0.183, 0.383, 0.098], restaurant: [0.297, 0.039, 0.305, 0.036, 0.33, 0], park: [0.314, 0.184, 0.23, 0.169, 0.382, 0.094], garden: [0.356, 0.204, 0.279, 0.206, 0.39, 0.103], waterfront: [0.374, 0.156, 0.307, 0.132, 0.391, 0.117], viewpoint: [0.419, 0.143, 0.359, 0.113, 0.382, 0.096], ferry: [0.264, 0.159, 0.176, 0.152, 0.381, 0.089], museum: [0.296, 0.167, 0.213, 0.16, 0.377, 0.088], gallery: [0.306, 0.192, 0.224, 0.19, 0.38, 0.095], aquarium: [0.294, 0.159, 0.217, 0.156, 0.384, 0.095], cinema: [0.269, 0.17, 0.198, 0.165, 0.373, 0.08], theatre: [0.393, 0.142, 0.334, 0.114, 0.384, 0.097], nightclub: [0.263, 0.17, 0.173, 0.156, 0.376, 0.084], bowling: [0.316, 0.18, 0.227, 0.169, 0.381, 0.097], arcade: [0.279, 0.17, 0.188, 0.152, 0.378, 0.087], escape_room: [0.355, 0.209, 0.247, 0.198, 0.384, 0.101], climbing: [0.289, 0.185, 0.206, 0.182, 0.374, 0.094], yoga: [0.301, 0.175, 0.223, 0.167, 0.381, 0.093], pool: [0.372, 0.151, 0.307, 0.128, 0.39, 0.117], gym: [0.295, 0.173, 0.218, 0.173, 0.378, 0.097], spa: [0.406, 0.168, 0.336, 0.145, 0.39, 0.116], massage: [0.287, 0.093, 0.288, 0.093, 0.33, 0], nails: [0.341, 0.19, 0.255, 0.194, 0.386, 0.097], hair: [0.386, 0.143, 0.323, 0.115, 0.385, 0.099], bookstore: [0.324, 0.193, 0.222, 0.185, 0.384, 0.098], library: [0.291, 0.168, 0.2, 0.155, 0.381, 0.092], market: [0.398, 0.189, 0.297, 0.177, 0.395, 0.109], mall: [0.309, 0.169, 0.221, 0.154, 0.384, 0.097], thrift: [0.295, 0.178, 0.202, 0.167, 0.373, 0.085], flowers: [0.363, 0.191, 0.289, 0.192, 0.386, 0.098], worship: [0.296, 0.178, 0.212, 0.165, 0.379, 0.09], stay: [0.237, 0.063, 0.237, 0.063, 0.33, 0] };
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
  function unfit(k, pl, open, asking) {
    var t = pl.tags || {}; if (k.slot === 'go' && STORE.test(pl.name)) return 'an errand';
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

  /* ---------- the pick ----------
     input: { card: the engine's drawn card (drawCard), restrictions: the diet (as given to the engine), natal: planets (optional) }
     places: from parse() (each with dist and bearing from the person)
     ctx: { at: Date of the turn, radius (optional: radiusFor(card.energy)), engine (optional: TSEngine), have (optional: ids that have a picture),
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
    var goByEngine = card.picks && card.picks.go;
    var scored = { go: [], eat: [], drink: [] }, left = ctx.debug ? [] : null;
    function out_(pl, why) { if (left) left.push({ id: pl.id, name: pl.name, kind: pl.kind, dist: pl.dist, gate: why }); }
    places.forEach(function (pl) {
      var k = BY_ID[pl.kind]; if (!k || k.id === 'stay') return;
      if (ctx.only) { SLOTS.forEach(function (sl) { if (ctx.only[sl] && ctx.only[sl].some(function (w) { return fits(w, pl); })) consider(pl, k, sl); }); return; }
      consider(pl, k, k.slot);
    });
    function consider(pl, k, slot) {
      var pw = k.parts[part] || 0;
      if (slot === 'go' && !ctx.only && goByEngine && goByEngine.kind === 'stay') return out_(pl, 'stay in'); // the engine said stay in: it is not argued with
      if (!pw) return out_(pl, 'hour'); // not at this time of day
      if (pl.dist === null || pl.dist > radius) return out_(pl, 'too far');
      if (k.alcohol && noAlc) return out_(pl, 'alcohol: ' + noAlc);
      if (blocked(k, pl, R)) return out_(pl, 'diet');
      if (low && slot === 'go' && effortOfKind(k) > 2) return out_(pl, 'energy');
      var tv = travel(pl.dist), arrive = new Date(at.getTime() + tv.min * 60000), stay = new Date(arrive.getTime() + 30 * 60000);
      var o1 = openAt(pl.hours, arrive), o2 = openAt(pl.hours, stay);
      if (o1 === false || o2 === false) return out_(pl, 'shut'); // shut when they would get there, or soon after
      if (BY_LIGHT.test(k.id) && inTheDark(arrive, stay, pl.lat, pl.lon)) return out_(pl, 'dark'); // nobody is sent to a park at night
      var open = o1 === true && o2 === true ? true : null, fest = open && feast(arrive) && !saysOf(pl.hours, arrive), dark = arrive.getHours() >= 22 || arrive.getHours() < 8; if (fest) open = null;
      var no = unfit(k, pl, open, ctx.asking); if (no) return out_(pl, no);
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
        var nt = natalSay(k, slot, born), sk = skySay(k, sky), tod = sk.v + TODAY_MIX.lever * lv + TODAY_MIX.dir * ds;
        var gn = gain(slot, 'natal'), gt = gain(slot, 'today'), pts = { natal: gn * nt.v, planet: gn * 0.6 * nt.planet, taste: gn * 0.4 * nt.taste, today: gt * tod, duty: gt * TODAY_MIX.duty * sk.duty, house: gt * TODAY_MIX.house * sk.house, lever: gt * TODAY_MIX.lever * lv, dir: gt * TODAY_MIX.dir * ds };
        pts.mood = gain(slot, 'mood') * fit * (target === null ? Math.SQRT2 : (1 - es) / 0.5); pts.quality = full ? gain(slot, 'full') * es / 0.5 * QUALITY.full * qual : QUALITY.prior * qual;
        pts.energy = target === null ? 0 : full ? gain(slot, 'full') * es / 0.5 * (1 - QUALITY.full) * near : gain(slot, 'energy') * es / 0.5 * efit;
        if (seen[pl.id] > 0) priors -= REST * Math.max(0, 1 - (seen[pl.id] - 1) / REST_DAYS);
        var sum4 = pts.natal + pts.today + pts.mood + pts.energy + (full ? pts.quality : 0), dice = DICE * luck;
        scored[slot].push({ pl: pl, k: k, open: open, fest: fest, dark: dark, tv: tv, total: sum4 + priors + dice, parts: pts, natal: nt, sky: sk, fit: fit, lv: lv, ds: ds,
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
    if (left) { out.left = left; out.ranked = {}; SLOTS.forEach(function (s) { out.ranked[s] = scored[s].slice().sort(function (a, b) { return b.total - a.total; }).map(function (c) { return { id: c.pl.id, name: c.pl.name, kind: c.k.id, dist: c.pl.dist, bearing: c.pl.bearing, open: c.open, quality: c.pl.quality, notable: !!c.pl.notable, total: Math.round(c.total * 10) / 10, parts: c.parts, score: c.score, raw: c.raw }; }); }); }
    SLOTS.forEach(function (slot) {
      var list = scored[slot]; out.counts[slot] = list.length; if (!list.length) return;
      var best = list[0];
      for (var i = 1; i < list.length; i++) { var c = list[i]; if (c.total > best.total + 1e-9 || Math.abs(c.total - best.total) <= 1e-9 && c.pl.id < best.pl.id) best = c; }
      out[slot] = slotOf(best, list, card, lucky, low, ctx.have, full, ctx.only ? card.picks[slot] : null);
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
    SLOTS.forEach(function (s) { var p = res[s]; if (!p) return; any = true; out[s] = { id: p.id, name: p.name, nameZh: p.nameZh, nameEn: p.nameEn, kind: p.kind, dist: p.dist, walk: p.walk, ride: p.ride, bearing: p.bearing, dir: p.dir, lucky: p.lucky, icon: p.icon, alcohol: p.alcohol, item: p.item || '', open: p.open, note: p.note, why: p.why, from: 'OpenStreetMap' }; });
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
    KINDS: KINDS, kind: function (id) { return BY_ID[id] || null; }, SLOTS: SLOTS, RADIUS: RADIUS, RADIUS_UNASKED: RADIUS_UNASKED, WALK: WALK, TODAY_SPLIT: TODAY_SPLIT, MARGIN: MARGIN, FULL: FULL, QUALITY: QUALITY, UNKNOWN_HOURS: UNKNOWN_HOURS,
    radiusFor: radiusFor, walkMinutes: walkMinutes, rideMinutes: rideMinutes, travel: travel, round3: round3, distance: distance, bearing: bearing, dirWords: dirWords,
    SOURCES: SOURCES, CREDIT: CREDIT, CREDIT_FULL: CREDIT_FULL, tileAt: tileAt, latAt: latAt, lonAt: lonAt, ownSquares: ownSquares, ringSquares: ringSquares, towards: towards, luckySquares: luckySquares, readTile: readTile, Store: Store, search: search,
    kindOf: kindOf, parse: parse, osmQuality: osmQuality, langCount: langCount, namesOf: namesOf, shortName: shortName, openAt: openAt,
    blocked: blocked, sunHeight: sunHeight, dirScore: dirScore, luckyDir: luckyDir, pick: pick, ITEM_KINDS: ITEM_KINDS, fits: fits, lacking: lacking, noneWords: noneWords, title: title, titles: titles, keep: keep, overlay: overlay, iconOf: iconOf,
    bornWith: bornWith, skyNow: skyNow, natalSay: natalSay, skySay: skySay, TIES: TIES, SHARE: SHARE, SPREAD: SPREAD, BASE: BASE, REST_DAYS: REST_DAYS,
    providers: providers, googleTypes: googleTypes, googleKindOf: googleKindOf, halfOf: halfOf, ask: ask, GEO: GEO
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TSNearby = api;
})(typeof window !== 'undefined' ? window : this);
