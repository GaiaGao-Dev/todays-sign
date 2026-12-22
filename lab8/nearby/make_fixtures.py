#!/usr/bin/env python3
"""make_fixtures.py: three MADE-UP neighbourhoods in the shape of an Overpass answer, for test/nearby.test.js and for trying the page.

python3 -I lab8/nearby/make_fixtures.py   writes test/fixtures/nearby-made-up-{city,suburb,rural}.json

Everything in them is invented: the names, the tags, the hours and the positions. Only the centre of each is a real public place (a
square, a town green, a courthouse square), and every place is put at a made-up bearing and distance from it. They are not shops that
exist, and must never be shown as such. Element ids are in a range OSM does not use yet (9 000 000 000 and up)."""
import json, math, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / 'test' / 'fixtures'
NOTE = 'MADE UP for tests: every place, name, tag, hour and position here is invented (lab8/nearby/make_fixtures.py). Only the centre is a real public square.'

CENTRES = {  # real public centres only
    'city': (37.7880, -122.4075, 'Union Square, San Francisco (a public square)'),
    'suburb': (42.4494, -71.2305, 'the Battle Green, Lexington, Massachusetts (a town green)'),
    'rural': (30.3093, -104.0207, 'the courthouse square, Marfa, Texas'),
}


def at(lat, lon, bearing, metres):  # a point at a bearing (degrees from north) and distance from (lat, lon)
    R = 6371008.8; b = math.radians(bearing); d = metres / R; p1 = math.radians(lat); l1 = math.radians(lon)
    p2 = math.asin(math.sin(p1) * math.cos(d) + math.cos(p1) * math.sin(d) * math.cos(b))
    l2 = l1 + math.atan2(math.sin(b) * math.sin(d) * math.cos(p1), math.cos(d) - math.sin(p1) * math.sin(p2))
    return round(math.degrees(p2), 7), round(math.degrees(l2), 7)


# (name or None, bearing, metres, tags, as a way?)  Names all carry the made-up mark in the data (note=made up) and are invented.
CITY = [
    ('Lantern Ramen', 30, 220, {'amenity': 'restaurant', 'cuisine': 'ramen', 'opening_hours': 'Mo-Su 11:30-15:00,17:00-23:00'}),
    ('Midnight Noodle Bar', 200, 640, {'amenity': 'restaurant', 'cuisine': 'noodle', 'opening_hours': 'Mo-Su 18:00-03:00', 'name:zh': '深夜面馆'}),
    ('Twelve Pleats Dumplings', 95, 410, {'amenity': 'restaurant', 'cuisine': 'dumplings', 'opening_hours': 'Mo-Fr 11:00-21:00; Sa-Su 10:00-22:00', 'website': 'https://example.invalid/pleats', 'phone': '+1 555 0102', 'name:zh': '十二褶饺子'}),
    ('Jade Teapot Dim Sum', 120, 900, {'amenity': 'restaurant', 'cuisine': 'dim_sum', 'opening_hours': 'Mo-Su 08:00-15:00', 'name:zh': '玉壶点心'}),
    ('Red Cauldron Hot Pot', 160, 1300, {'amenity': 'restaurant', 'cuisine': 'hot_pot', 'opening_hours': 'Mo-Su 11:30-23:30'}),
    ('Nine Lamps Wok', 250, 350, {'amenity': 'restaurant', 'cuisine': 'chinese', 'opening_hours': 'Mo-Su 11:00-22:00', 'name:zh': '九灯镬'}),
    ('Saltwater Sushi', 10, 760, {'amenity': 'restaurant', 'cuisine': 'sushi', 'opening_hours': 'Tu-Sa 17:30-22:00'}),
    ('Paper Crane Kitchen', 300, 520, {'amenity': 'restaurant', 'cuisine': 'japanese', 'opening_hours': 'Mo-Sa 11:30-14:30,17:30-22:00; Su off'}),
    ('Seoul Garden Grill', 60, 1450, {'amenity': 'restaurant', 'cuisine': 'korean', 'opening_hours': 'Mo-Su 11:00-24:00'}),
    ('Basil Lane Thai', 225, 980, {'amenity': 'restaurant', 'cuisine': 'thai', 'opening_hours': 'Mo-Su 11:00-22:00'}),
    ('Pho Lantern', 140, 300, {'amenity': 'restaurant', 'cuisine': 'vietnamese', 'opening_hours': 'Mo-Su 10:00-21:00'}),
    ('Saffron Room', 330, 1100, {'amenity': 'restaurant', 'cuisine': 'indian', 'opening_hours': 'Mo-Su 11:30-14:30,17:00-22:30', 'diet:vegetarian': 'yes'}),
    ('Via Corta', 75, 690, {'amenity': 'restaurant', 'cuisine': 'italian;pizza', 'opening_hours': 'Mo-Th 17:00-22:00; Fr-Sa 17:00-23:00; Su 16:00-21:00'}),
    ('Slice of Moon', 185, 150, {'amenity': 'fast_food', 'cuisine': 'pizza', 'opening_hours': 'Mo-Su 11:00-02:00'}),
    ('Copper Bun Burgers', 280, 450, {'amenity': 'fast_food', 'cuisine': 'burger', 'opening_hours': 'Mo-Su 10:30-23:00'}),
    ('Little Comet Tacos', 110, 1200, {'amenity': 'fast_food', 'cuisine': 'mexican;tacos', 'opening_hours': 'Mo-Su 10:00-22:00'}),
    ('Olive Steps Mezze', 45, 1600, {'amenity': 'restaurant', 'cuisine': 'lebanese', 'opening_hours': 'Mo-Su 11:00-22:00', 'diet:halal': 'yes'}),
    ('Night Spit Kebab', 210, 380, {'amenity': 'fast_food', 'cuisine': 'kebab', 'opening_hours': 'Mo-Su 12:00-04:00', 'diet:halal': 'yes'}),
    ('Pier Nine Oysters', 15, 2600, {'amenity': 'restaurant', 'cuisine': 'seafood', 'opening_hours': 'Mo-Su 11:30-22:00'}),
    ('Ember & Iron', 340, 1900, {'amenity': 'restaurant', 'cuisine': 'steak_house', 'opening_hours': 'Mo-Su 17:00-23:00'}),
    ('Café des Lanternes', 265, 820, {'amenity': 'restaurant', 'cuisine': 'french', 'opening_hours': 'Tu-Su 08:00-22:00'}),
    ('Green Ledger Salads', 5, 280, {'amenity': 'fast_food', 'cuisine': 'salad', 'opening_hours': 'Mo-Fr 10:30-20:00'}),
    ('Quiet Leaf', 70, 1050, {'amenity': 'restaurant', 'diet:vegan': 'only', 'opening_hours': 'Mo-Su 11:00-21:00'}),
    ('Sixpence Diner', 155, 560, {'amenity': 'restaurant', 'cuisine': 'diner', 'opening_hours': '24/7'}),
    ('Owlgate Deli & Bagels', 290, 200, {'shop': 'deli', 'opening_hours': 'Mo-Fr 06:30-16:00; Sa-Su 07:00-15:00'}),
    ('Owlgate Morning Loaf', 35, 480, {'shop': 'bakery', 'opening_hours': 'Mo-Su 07:00-18:00'}),
    ('Velvet Spoon Desserts', 230, 700, {'amenity': 'cafe', 'cuisine': 'dessert', 'opening_hours': 'Mo-Su 12:00-23:00'}),
    ('Snowcap Gelato', 85, 330, {'amenity': 'ice_cream', 'opening_hours': 'Mo-Su 12:00-22:00'}),
    ('Market Hall Eats', 175, 1700, {'amenity': 'food_court', 'opening_hours': 'Mo-Sa 10:00-21:00; Su 10:00-18:00'}),
    ('Number Seven Kitchen', 320, 610, {'amenity': 'restaurant', 'opening_hours': 'Mo-Su 11:00-22:00'}),
    # drinks
    ('Pearl Cloud Boba', 50, 260, {'amenity': 'cafe', 'cuisine': 'bubble_tea', 'opening_hours': 'Mo-Su 11:00-22:00', 'name:zh': '珍珠云'}),
    ('Owlgate Pressed Juice', 130, 640, {'amenity': 'cafe', 'cuisine': 'juice', 'opening_hours': 'Mo-Fr 07:00-17:00; Sa 08:00-15:00'}),
    ('Still Water Tea House', 350, 900, {'amenity': 'cafe', 'cuisine': 'tea', 'opening_hours': 'We-Mo 10:00-19:00'}),
    ('North Light Coffee', 20, 120, {'amenity': 'cafe', 'cuisine': 'coffee_shop', 'opening_hours': 'Mo-Fr 07:00-17:00; Sa-Su 08:00-16:00', 'website': 'https://example.invalid/northlight'}),
    ('Blue Hour Café', 190, 1400, {'amenity': 'cafe', 'opening_hours': 'Mo-Su 08:00-20:00'}),
    ('Lantern Izakaya', 240, 1000, {'amenity': 'restaurant', 'cuisine': 'japanese;izakaya', 'opening_hours': 'Mo-Su 17:00-01:00'}),
    ('The Glass Owl', 100, 520, {'amenity': 'bar', 'drink:cocktail': 'served', 'opening_hours': 'Tu-Su 17:00-02:00'}),
    ('Cellar Door Wine Bar', 270, 760, {'amenity': 'bar', 'drink:wine': 'served', 'opening_hours': 'Mo-Sa 16:00-24:00'}),
    ('Copper Tap Room', 145, 880, {'amenity': 'bar', 'opening_hours': 'Mo-Su 15:00-01:00'}),
    ('The Crooked Anchor', 310, 1250, {'amenity': 'pub', 'opening_hours': 'Mo-Su 12:00-02:00'}),
    ('Room Eleven', 80, 1800, {'amenity': 'bar', 'opening_hours': 'We-Sa 20:00-03:00'}),
    # go
    ('Linden Square Park', 0, 300, {'leisure': 'park', 'opening_hours': '06:00-22:00'}, True),
    ('Copperleaf Garden', 115, 1500, {'leisure': 'garden', 'garden:type': 'botanical', 'opening_hours': 'Mo-Su 09:00-18:00'}, True),
    ('Pier 41 Walk', 20, 2400, {'man_made': 'pier'}, True),
    ('Telegraph Lookout', 345, 2100, {'tourism': 'viewpoint'}),
    ('Harbour Ferry Landing', 45, 2700, {'amenity': 'ferry_terminal', 'opening_hours': 'Mo-Su 06:00-22:00'}),
    ('Museum of Small Things', 205, 1150, {'tourism': 'museum', 'opening_hours': 'Tu-Su 10:00-17:00', 'wikidata': 'Q999999900', 'website': 'https://example.invalid/small-things', 'name:zh': '小物博物馆'}, True),
    ('Whitewall Gallery', 135, 420, {'tourism': 'gallery', 'opening_hours': 'We-Sa 11:00-18:00'}),
    ('Tidepool Aquarium', 25, 2900, {'tourism': 'aquarium', 'opening_hours': 'Mo-Su 10:00-17:00'}, True),
    ('Moonlight Cinema', 90, 600, {'amenity': 'cinema', 'opening_hours': 'Mo-Su 11:00-24:00'}),
    ('Grand Curtain Theatre', 255, 1250, {'amenity': 'theatre', 'opening_hours': 'Tu-Su 18:00-23:00'}, True),
    ('The Velvet Amp', 170, 1350, {'amenity': 'music_venue', 'opening_hours': 'Th-Sa 19:00-02:00'}),
    ('Club Halcyon', 215, 1600, {'amenity': 'nightclub', 'opening_hours': 'Fr-Sa 22:00-04:00'}),
    ('Echo Box Karaoke', 65, 980, {'amenity': 'karaoke_box', 'opening_hours': 'Mo-Su 16:00-03:00'}),
    ('Strike Lanes', 285, 2200, {'leisure': 'bowling_alley', 'opening_hours': 'Mo-Su 12:00-24:00'}, True),
    ('Pixel Palace', 105, 750, {'leisure': 'amusement_arcade', 'opening_hours': 'Mo-Su 11:00-23:00'}),
    ('Locked Lantern Escape', 325, 1350, {'leisure': 'escape_game', 'opening_hours': 'Mo-Su 12:00-22:00'}),
    ('Boulder Loft', 160, 2000, {'leisure': 'sports_centre', 'sport': 'climbing', 'opening_hours': 'Mo-Fr 06:00-23:00; Sa-Su 08:00-21:00'}, True),
    ('Iron Hour Lanternmere Gym', 260, 330, {'leisure': 'fitness_centre', 'opening_hours': '24/7'}),
    ('Still Point Yoga', 40, 700, {'leisure': 'fitness_centre', 'sport': 'yoga', 'opening_hours': 'Mo-Fr 07:00-21:00; Sa-Su 08:00-14:00'}),
    ('Blue Lane Pool', 125, 1700, {'leisure': 'sports_centre', 'sport': 'swimming', 'opening_hours': 'Mo-Fr 06:00-21:00; Sa-Su 08:00-18:00'}, True),
    ('Penthouse Pool', 10, 200, {'leisure': 'swimming_pool', 'access': 'private'}),
    ('Cedar Steam Spa', 300, 1500, {'leisure': 'sauna', 'opening_hours': 'Mo-Su 10:00-22:00'}),
    ('Lanternmere Massage', 195, 450, {'shop': 'massage', 'opening_hours': 'Mo-Su 10:00-22:00'}),
    ('Gilded Tips Nails', 55, 380, {'shop': 'beauty', 'beauty': 'nails', 'opening_hours': 'Mo-Sa 09:30-19:30; Su 10:00-18:00'}),
    ('Silk & Shears', 235, 540, {'shop': 'hairdresser', 'opening_hours': 'Tu-Sa 10:00-19:00'}),
    ('Dog-Eared Books', 345, 400, {'shop': 'books', 'opening_hours': 'Mo-Su 10:00-21:00'}),
    ('Lanternmere Library', 180, 900, {'amenity': 'library', 'opening_hours': 'Mo-Th 10:00-20:00; Fr-Sa 10:00-18:00; Su 12:00-17:00'}, True),
    ('Saturday Stalls', 150, 1900, {'amenity': 'marketplace', 'opening_hours': 'Sa 08:00-14:00'}),
    ('Arcade Galleria', 85, 1250, {'shop': 'mall', 'opening_hours': 'Mo-Sa 10:00-21:00; Su 11:00-19:00'}, True),
    ('Second Life Threads', 15, 1150, {'shop': 'second_hand', 'opening_hours': 'Mo-Su 11:00-19:00'}),
    ('Petal & Stem', 275, 260, {'shop': 'florist', 'opening_hours': 'Mo-Sa 09:00-19:00'}),
    ('St. Lantern Church', 205, 700, {'amenity': 'place_of_worship', 'religion': 'christian'}, True),
    # things the reader must drop or set aside
    (None, 60, 200, {'amenity': 'restaurant', 'cuisine': 'pizza'}),                              # no name
    ('Lanternmere Mart', 120, 150, {'shop': 'convenience', 'opening_hours': '24/7'}),                  # not a kind
    ('Lantern Ramen', 32, 225, {'amenity': 'restaurant', 'cuisine': 'ramen', 'opening_hours': 'Mo-Su 11:30-15:00,17:00-23:00'}, True),  # the same place mapped twice
    ('Shut Door Bistro', 0, 640, {'amenity': 'restaurant', 'cuisine': 'french', 'opening_hours': 'closed'}),  # closed for good
    ('Far Horizon Tavern', 90, 12500, {'amenity': 'pub', 'opening_hours': 'Mo-Su 12:00-24:00', 'wikidata': 'Q999999909'}),  # outside every radius
    # the 3 to 10 km ring: only notable places worth a trip come back from it (wikidata or wikipedia); ids and links are made up too
    ('Northpoint Park', 340, 3600, {'leisure': 'park', 'wikidata': 'Q999999903', 'opening_hours': '06:00-23:00'}, True),
    ('Hall of Clocks Museum', 300, 4500, {'tourism': 'museum', 'opening_hours': 'Tu-Su 10:00-18:00', 'wikidata': 'Q999999901', 'website': 'https://example.invalid/clocks', 'name:zh': '钟表馆'}, True),
    ('The Gilded Cellar', 60, 4800, {'amenity': 'bar', 'drink:wine': 'served', 'wikidata': 'Q999999905', 'opening_hours': 'Mo-Sa 17:00-01:00', 'phone': '+1 555 0100'}),
    ('Saltmarsh Oyster House', 350, 6200, {'amenity': 'restaurant', 'cuisine': 'seafood', 'opening_hours': 'Mo-Su 11:30-22:00', 'wikidata': 'Q999999902', 'website': 'https://example.invalid/saltmarsh', 'phone': '+1 555 0101'}),
    ('Old Mint Theatre', 210, 7800, {'amenity': 'theatre', 'opening_hours': 'Tu-Su 18:00-23:30', 'wikipedia': 'en:Made-up Old Mint Theatre'}, True),
    ('Lantern Hill Lookout', 100, 9200, {'tourism': 'viewpoint', 'wikidata': 'Q999999904'}),
    ('Copper Kettle Noodle Hall', 160, 5600, {'amenity': 'restaurant', 'cuisine': 'noodle', 'opening_hours': 'Mo-Su 11:00-23:00', 'wikidata': 'Q999999906', 'website': 'https://example.invalid/kettle'}),
]

SUBURB = [
    ('Quillmoor Common', 200, 150, {'leisure': 'park'}, True),
    ('Quillmoor Library', 30, 400, {'amenity': 'library', 'opening_hours': 'Mo-Th 09:00-20:00; Fr-Sa 09:00-17:00; Su off'}, True),
    ('Quillmoor Meeting House', 300, 250, {'amenity': 'place_of_worship', 'religion': 'christian'}, True),
    ('Tin Kettle Diner', 120, 700, {'amenity': 'restaurant', 'cuisine': 'diner', 'opening_hours': 'Mo-Su 06:00-15:00'}),
    ('Owl Crust Pizza', 95, 650, {'amenity': 'restaurant', 'cuisine': 'pizza', 'opening_hours': 'Mo-Su 11:00-22:00'}),
    ('Plum Moth Kitchen', 100, 680, {'amenity': 'restaurant', 'cuisine': 'chinese', 'opening_hours': 'Tu-Su 11:00-21:30'}),
    ('Wren & Kettle Café', 80, 600, {'amenity': 'cafe', 'opening_hours': 'Mo-Fr 06:30-16:00; Sa-Su 07:30-15:00'}),
    ('Hearth Bakery', 85, 620, {'shop': 'bakery', 'opening_hours': 'Tu-Su 07:00-14:00'}),
    ('Quill Scoops', 90, 640, {'amenity': 'ice_cream', 'opening_hours': 'Apr-Oct Mo-Su 12:00-21:00'}),
    ('Lexi Fitness', 160, 1300, {'leisure': 'fitness_centre', 'opening_hours': 'Mo-Fr 05:00-22:00; Sa-Su 07:00-19:00'}),
    ('Sunrise Yoga Studio', 70, 900, {'leisure': 'fitness_centre', 'sport': 'yoga', 'opening_hours': 'Mo-Sa 07:00-20:00'}),
    ('Quill Nail Bar', 110, 720, {'shop': 'beauty', 'beauty': 'nails', 'opening_hours': 'Mo-Sa 09:00-19:00'}),
    ('Brass Comb Barber', 105, 700, {'shop': 'hairdresser', 'opening_hours': 'Tu-Sa 08:00-17:00'}),
    ('The Quillmoor Tavern', 125, 760, {'amenity': 'pub', 'opening_hours': 'Mo-Su 11:30-01:00'}),
    ('Moth Lamp Bar', 130, 780, {'amenity': 'bar', 'opening_hours': 'We-Sa 17:00-24:00'}),
    ('Bloom & Branch', 115, 740, {'shop': 'florist', 'opening_hours': 'Mo-Sa 09:00-17:00'}),
    ('Quillmoor Paperbark Books', 88, 630, {'shop': 'books', 'opening_hours': 'Mo-Sa 10:00-18:00; Su 12:00-17:00'}),
    ('Mill Pond Walk', 250, 1400, {'leisure': 'park', 'opening_hours': 'sunrise-sunset'}, True),
    ('Old Orchard Garden', 340, 2300, {'leisure': 'garden', 'opening_hours': 'May-Oct Mo-Su 09:00-17:00'}, True),
    ('Kingfisher Thai', 140, 820, {'amenity': 'restaurant', 'cuisine': 'thai', 'opening_hours': 'Mo-Sa 11:30-21:00'}),
    ('Bagel Barn', 92, 660, {'amenity': 'cafe', 'cuisine': 'bagel', 'opening_hours': 'Mo-Su 06:00-14:00'}),
    ('St. Quillmoor Parish', 20, 1900, {'amenity': 'place_of_worship', 'religion': 'christian'}, True),
    ('Pine Bowl Lanes', 180, 2600, {'leisure': 'bowling_alley', 'opening_hours': 'Mo-Su 12:00-23:00'}, True),
    ('Quillmoor Fuel', 270, 500, {'amenity': 'fuel', 'opening_hours': '24/7'}),
    ('Quillmoor School', 10, 800, {'amenity': 'school'}),
    (None, 150, 300, {'leisure': 'park'}),
]

RURAL = [
    ('Sevenstar Chapel', 90, 180, {'amenity': 'place_of_worship', 'religion': 'christian'}, True),
    ('Rattle Mesa Diner', 0, 2600, {'amenity': 'restaurant', 'cuisine': 'diner;american', 'opening_hours': 'Mo-Sa 07:00-14:00'}),
    ('Last Light Saloon', 180, 2900, {'amenity': 'bar', 'opening_hours': 'Th-Sa 17:00-24:00'}),
    ('Big Sky Lookout', 45, 5200, {'tourism': 'viewpoint'}),
    ('Rattle Mesa Feed', 270, 700, {'shop': 'agrarian'}),
]


def build(key, rows):
    lat0, lon0, label = CENTRES[key]
    els = []
    for i, r in enumerate(rows):
        name, b, m, tags = r[0], r[1], r[2], dict(r[3]); way = len(r) > 4 and r[4]
        if name: tags['name'] = name
        tags['note'] = 'made up'
        la, lo = at(lat0, lon0, b, m); oid = 9000000000 + {'city': 0, 'suburb': 100000, 'rural': 200000}[key] + i
        els.append({'type': 'way', 'id': oid, 'center': {'lat': la, 'lon': lo}, 'tags': tags} if way else {'type': 'node', 'id': oid, 'lat': la, 'lon': lo, 'tags': tags})
    return {'version': 0.6, 'generator': 'made up by lab8/nearby/make_fixtures.py: NOT an Overpass answer, NOT real places', 'note': NOTE,
            'centre': {'lat': lat0, 'lon': lon0, 'what': label}, 'osm3s': {'timestamp_osm_base': '2026-12-21T00:00:00Z', 'copyright': 'made up, not OpenStreetMap data'}, 'elements': els}


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for key, rows in (('city', CITY), ('suburb', SUBURB), ('rural', RURAL)):
        p = OUT / ('nearby-made-up-%s.json' % key)
        p.write_text(json.dumps(build(key, rows), ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
        print(p.relative_to(ROOT), len(rows))


if __name__ == '__main__':
    main()
