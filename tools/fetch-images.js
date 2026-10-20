// Builds images.js: a freely-licensed Wikipedia/Wikimedia photo (with author + licence for the
// credits screen) for every non-Pokémon item, and the National Pokédex number for every Pokémon.
// Run: node tools/fetch-images.js     (needs internet; takes ~1 min)
// Only images Wikipedia marks as free (pilicense=free) are used — non-free character art is skipped,
// and those items keep their emoji.
const fs = require('fs'), path = require('path');
const { ITEMS } = require('../items.js');
const UA = { 'User-Agent': 'sink-game/1.0 (https://github.com/Akashi7766/sink-game)' };
const api = async (host, params) => {
  const u = `https://${host}/w/api.php?` + new URLSearchParams({ format: 'json', formatversion: 2, ...params });
  for (let i = 0; i < 4; i++) { try { const r = await fetch(u, { headers: UA }); if (r.ok) return r.json(); } catch {} await new Promise(r => setTimeout(r, 1000)); }
  throw new Error('failed ' + u);
};
// Item name → Wikipedia article. null = no photo (keeps emoji). Anything not listed is looked up as-is.
const TITLE = {
  'Orange': 'Orange (fruit)', 'Bunch of Grapes': 'Grape', 'Kidney Bean': 'Kidney bean', 'Sweet Potato': 'Sweet potato', 'Bell Pepper': 'Bell pepper',
  'Chili Pepper': 'Chili pepper', 'Egg': 'Egg as food', 'Chicken Drumstick': 'Fried chicken', 'Chocolate Bar': 'Chocolate bar', 'Hard Candy': 'Hard candy',
  'Jar of Honey': 'Honey', 'Can of Soup': 'Canned soup', 'Stick of Butter': 'Butter', 'Ice Cube': 'Ice cube', 'Bread Loaf': 'Bread', 'Donut': 'Doughnut',
  'Stack of Pancakes': 'Pancake', 'Ice Cream Cone': 'Ice cream cone', 'Bag of Popcorn': 'Popcorn', 'Fortune Cookie': 'Fortune cookie', 'Rice Cracker': 'Senbei',
  'Birthday Cake': 'Birthday cake', 'Bento Box': 'Bento', 'Coffee Mug': 'Mug', 'Wine Glass': 'Wine glass', 'Beer Mug': 'Beer stein', 'Cocktail Glass': 'Cocktail glass',
  'Whiskey Tumbler': 'Old fashioned glass', 'Drinking Glass': 'Highball glass', 'Plastic Soda Cup': 'Disposable cup', 'Full Champagne Bottle': 'Champagne',
  'Message in a Bottle': 'Message in a bottle', 'Empty Sealed Jar': 'Mason jar', 'Baby Bottle of Milk': 'Baby bottle', 'Salt Shaker': 'Salt and pepper shakers',
  'Steel Spoon': 'Spoon', 'Wooden Spoon': 'Wooden spoon', 'Fork & Knife': 'Cutlery', 'Kitchen Knife': 'Kitchen knife', 'Cast-Iron Pan': 'Cast-iron cookware',
  'Cereal Bowl': 'Bowl', 'Dinner Plate': 'Plate (dishware)', 'Basketball': 'Basketball (ball)', 'Soccer Ball': 'Ball (association football)', 'Baseball': 'Baseball (ball)',
  'Tennis Ball': 'Tennis ball', 'Volleyball': 'Volleyball (ball)', 'American Football': 'Football (ball)', 'Rugby Ball': 'Rugby ball', 'Ping-Pong Ball': 'Table tennis',
  '16 lb Bowling Ball': 'Bowling ball', 'Pool 8-Ball': 'Billiard ball', 'Cricket Bat': 'Cricket bat', 'Hockey Puck': 'Hockey puck', 'Boxing Glove': 'Boxing glove',
  'Olympic Gold Medal': 'Olympic medal', 'Trophy Cup': 'Trophy', 'Curling Stone': 'Curling', 'Plastic Sled': 'Sled', 'Fishing Rod': 'Fishing rod', 'Diving Mask': 'Diving mask',
  'Swim Goggles': 'Goggles', 'Martial Arts Uniform': 'Keikogi', 'Dartboard': 'Darts', 'Teddy Bear': 'Teddy bear', 'Rubber Duck': 'Rubber duck', 'Gift Box': 'Gift wrapping',
  'Puzzle Piece': 'Jigsaw puzzle', 'Mahjong Tile': 'Mahjong tiles', 'Nesting Dolls': 'Matryoshka doll', 'Disco Ball': 'Disco ball', 'Unicorn Plushie': 'Stuffed toy',
  'Magic Wand': 'Wand', 'Crystal Ball': 'Crystal ball', 'Water Pistol': 'Water gun', 'Party Popper': 'Party popper', 'Glass Marble': 'Marble (toy)',
  'Steel Ball Bearing': 'Ball bearing', 'Cannonball': 'Round shot', 'Electric Guitar': 'Electric guitar', 'Drum': 'Snare drum', 'Wooden Flute': 'Flute', 'Bronze Bell': 'Bell',
  'Electronic Keyboard': 'Electronic keyboard', 'CD': 'Compact disc', 'AA Battery': 'AA battery', 'Light Bulb': 'Incandescent light bulb', 'Wristwatch': 'Watch',
  'Horseshoe Magnet': 'Horseshoe magnet', 'Satellite Dish': 'Satellite dish', 'Glass Thermometer': 'Mercury-in-glass thermometer', 'Test Tube': 'Test tube',
  'Glass Flask': 'Erlenmeyer flask', 'Petri Dish': 'Petri dish', 'Magnifying Glass': 'Magnifying glass', 'Clay Oil Lamp': 'Diya (lamp)', 'Paper Lantern': 'Paper lantern',
  'Hand Saw': 'Hand saw', 'Nut & Bolt': 'Nut (hardware)', 'Steel Gear': 'Gear', 'C-Clamp': 'C-clamp', 'Steel Chain': 'Chain', 'Hook': 'Hook (hand tool)',
  'Aluminum Ladder': 'Ladder', 'Balance Scale': 'Weighing scale', 'Paperclip': 'Paper clip', 'Safety Pin': 'Safety pin', 'House Key': 'Key (lock)', 'Old Iron Key': 'Skeleton key',
  'Wooden Ruler': 'Ruler', 'Plastic Set Square': 'Set square', 'Shopping Cart': 'Shopping cart', 'Ship Anchor': 'Anchor', 'Steel Dagger': 'Dagger', 'Steel Shield': 'Shield',
  'Bow & Arrow': 'Bow and arrow', 'Steel Army Helmet': 'Combat helmet', 'Plastic Hard Hat': 'Hard hat', 'Royal Crown': 'Crown (headgear)', 'Diamond Ring': 'Engagement ring',
  'Cut Diamond': 'Diamond cut', 'Gold Coin': 'Gold coin', 'Silver Coin': 'Silver coin', 'Copper Penny': 'Penny (United States coin)', 'Gold Bar': 'Gold bar',
  'Bag of Coins': 'Money bag', 'Dollar Bill': 'United States one-dollar bill', 'T-Shirt': 'T-shirt', 'Socks': 'Sock', 'Wool Scarf': 'Scarf', 'Gloves': 'Glove',
  'Shirt & Tie': 'Necktie', 'Lab Coat': 'White coat', 'Silk Kimono': 'Kimono', 'Wool Coat': 'Overcoat', 'Pirate Flag': 'Jolly Roger', 'Satin Ribbon': 'Ribbon',
  'Sneaker': 'Sneakers', 'Top Hat': 'Top hat', 'Baseball Cap': 'Baseball cap', 'Graduation Cap': 'Square academic cap', 'Bar of Soap': 'Soap', 'Sponge': 'Sponge (tool)',
  'Toilet Paper': 'Toilet paper', 'Lotion Bottle': 'Lotion', 'Plastic Bucket': 'Bucket', 'Wicker Basket': 'Wicker', 'Straight Razor': 'Straight razor',
  'Spool of Thread': 'Bobbin', 'Ball of Yarn': 'Yarn', 'Wooden Chair': 'Chair', 'Wooden Door': 'Door', 'Cast-Iron Bathtub': 'Bathtub', 'Wooden Coffin': 'Coffin',
  'Funeral Urn': 'Urn', 'Granite Headstone': 'Headstone', 'Moai Statue': 'Moai', 'Potted Plant': 'Houseplant', 'Clay Amphora': 'Amphora', 'Cardboard Box': 'Cardboard box',
  'Barrel of Oil': 'Drum (container)', 'Wooden Sign': 'Signage', 'Stop Sign': 'Stop sign', 'Mouse Trap': 'Mousetrap', 'Rock': 'Rock (geology)', 'Log': 'Trunk (botany)',
  'Maple Leaf': 'Maple leaf', 'Pine Tree': 'Pine', 'Christmas Tree': 'Christmas tree', 'Sunflower': 'Common sunflower', 'Lotus Flower': 'Nelumbo nucifera',
  'Dead Coral': 'Coral', "Bird's Nest": 'Bird nest', 'Kick Scooter': 'Kick scooter', 'Motor Scooter': 'Scooter (motorcycle)', 'Police Car': 'Police car',
  'Pickup Truck': 'Pickup truck', 'Auto Rickshaw': 'Auto rickshaw', 'Car Tire': 'Tire', 'Small Plane': 'Light aircraft', 'Speedboat': 'Motorboat', 'Motor Yacht': 'Motor yacht',
  'Cruise Ship': 'Cruise ship', 'Cow': 'Cattle', 'Polar Bear': 'Polar bear', 'Seal': 'Pinniped', 'Panda': 'Giant panda', 'Mouse': 'House mouse', 'Honeybee': 'Western honey bee',
  'Ladybug': 'Coccinellidae', 'Fox': 'Red fox', 'Bison': 'American bison', 'Woolly Mammoth': 'Woolly mammoth', 'T. rex': 'Tyrannosaurus', 'Peacock': 'Peafowl',
  'Eagle': 'Bald eagle', 'Turkey': 'Wild turkey', 'Hippo': 'Hippopotamus', 'Great White Shark': 'Great white shark', 'Blue Whale': 'Blue whale', 'Sperm Whale': 'Sperm whale',
  'Bottlenose Dolphin': 'Common bottlenose dolphin', 'Sea Turtle': 'Sea turtle', 'Mackerel': 'Atlantic mackerel', 'Pufferfish': 'Tetraodontidae', 'Brown Bear': 'Brown bear',
  'Water Buffalo': 'Water buffalo', 'Ram': 'Bighorn sheep', 'Wild Boar': 'Wild boar', 'Dromedary Camel': 'Dromedary', 'Black Cat': 'Black cat', 'Dove': 'Rock dove',
  'Chick': 'Chicken', 'Rooster': 'Rooster', 'Rat': 'Brown rat', 'Cricket': 'Cricket (insect)', 'Person (full breath)': null, 'Person (breathed out)': null,
  'Astronaut in Spacesuit': 'Space suit', 'Sumo Wrestler': 'Sumo', 'Wooden House': 'Log cabin', 'Stone Fountain': 'Fountain', 'Stonehenge Stone': 'Stonehenge',
  'Oak Tree': 'Oak', 'Palm Tree': 'Arecaceae', 'Falcon 9 Rocket Stage': 'Falcon 9', 'Steam Locomotive': 'Steam locomotive', 'Bullet Train Car': 'Shinkansen',
  'Fire Engine': 'Fire engine', 'Delivery Truck': 'Box truck', 'Semi Truck': 'Semi-trailer truck', 'Formula 1 Car': 'Formula One car', 'Cable Car Cabin': 'Aerial tramway',
  'Traffic Light': 'Traffic light', 'Steel Mailbox': 'Letter box', 'Filing Cabinet': 'Filing cabinet', 'Slot Machine': 'Slot machine', 'Airplane Seat': 'Airline seat',
  'Umbrella (closed)': 'Umbrella', 'Flip-Flop': 'Flip-flops', 'Safety Vest': 'High-visibility clothing', 'Sealed Envelope': 'Envelope', 'Desktop Computer': 'Desktop computer',
  'Printer': 'Printer (computing)', 'Computer Keyboard': 'Computer keyboard', 'Computer Mouse': 'Computer mouse', 'Video Camera': 'Video camera', 'Film Projector': 'Movie projector',
  'Film Clapperboard': 'Clapperboard', 'Floppy Disk': 'Floppy disk', 'Radio': 'Radio receiver', 'Telephone': 'Rotary dial', 'Alarm Clock': 'Alarm clock', 'Mantel Clock': 'Mantel clock',
  'Electric Plug': 'AC power plugs and sockets', 'Glass Window': 'Window', 'Toilet Plunger': 'Plunger', 'Shower Head': 'Shower', 'Brass Compass': 'Compass',
  'Pill': 'Tablet (pharmacy)', 'Fountain Pen': 'Fountain pen', 'Ballpoint Pen': 'Ballpoint pen', 'Pushpin': 'Drawing pin', 'Paint Palette': 'Palette (painting)',
  'Nazar Amulet': 'Nazar (amulet)', 'Crossed Swords': 'Sword', 'Round Bomb': 'Bomb', 'Concrete Block': 'Concrete masonry unit', 'Manhole Cover': 'Manhole cover',
  'Empty Open Bottle': 'Glass bottle', 'Can of Cola': 'Drink can', 'Can of Diet Cola': 'Drink can', 'Full Water Bottle': 'Bottled water', 'Golf Ball': 'Golf ball',
  'Bronze Medal': 'Bronze medal', 'Silver Medal': 'Silver medal', 'Skis': 'Ski', 'Soccer Goal': 'Goal (sports)', 'Racing Flag': 'Racing flags', 'Bowling Pin': 'Bowling pin',
  'Weighted Chess Pawn': 'Pawn (chess)', 'Playing Card': 'Playing card', 'Carp Streamer': 'Koinobori', 'Cheese Wedge': 'Swiss cheese', 'Meat on the Bone': 'Meat on the bone',
  'Pizza Slice': 'Pizza', 'Hot Dog': 'Hot dog', 'French Fries': 'French fries', 'Green Salad': 'Salad', 'Rice Ball': 'Onigiri', 'Fried Shrimp': 'Ebi furai',
  'Fish Cake': 'Narutomaki', 'Raw Dumpling': 'Jiaozi', 'Takeout Box': 'Oyster pail', 'Shaved Ice': 'Shaved ice', 'Ice Cream Sundae': 'Sundae', 'Custard Flan': 'Crème caramel',
  'Mate Gourd': 'Mate (drink)', 'Four-Leaf Clover': 'Four-leaf clover',
  // pop culture: only a free image if Wikipedia has one (cosplay, toys, real props); otherwise emoji
  'Wolverine': 'Wolverine (character)', 'Batman (in armour)': 'Batman', 'Doraemon': 'Doraemon (character)', 'Scooby-Doo': 'Scooby-Doo (character)',
  'Winnie the Pooh': 'Winnie-the-Pooh', 'DeLorean (Back to the Future)': 'DeLorean time machine', 'Herbie (VW Beetle)': 'Herbie', 'The Holy Grail': 'Holy Grail',
  'Hogwarts Express Engine': 'GWR 4900 Class 5972 Olton Hall', 'LEGO Brick': 'Lego', 'Original Game Boy': 'Game Boy', "Captain America's Shield": "Captain America's shield",
  'The One Ring': 'One Ring', 'Heart of Te Fiti': null, 'The Hulk': 'Hulk', 'Jaws': null, 'The Titanic': 'Titanic', 'SpongeBob': 'SpongeBob SquarePants (character)',
  'Lightsaber (switched off)': 'Lightsaber', 'Iron Man (suited up)': 'Iron Man', 'Sonic the Hedgehog': 'Sonic the Hedgehog (character)', 'The Thing': 'Thing (comics)',
  'Minecraft Gold Block': null, 'Minecraft Iron Block': null, 'Minecraft Obsidian': null, 'Minecraft Oak Planks': null, 'Minecraft Ice Block': null,
  // fixed after reviewing the auto-matches
  "Can of Soup": 'Steel and tin cans', "Stick of Butter": null, "Softball": null, "Ping-Pong Ball": null, "Skateboard": null, "Curling Stone": null, "Plastic Sled": null, "Swim Goggles": null, "Water Pistol": null, "CD": null, "Hammer": 'Claw hammer', "Steel Shield": null, "Bag of Coins": null, "Bikini": null, "Plastic Bucket": null, "Wooden Sign": null, "Pebble": null, "Rock": null, "Motorcycle": null, "Falcon 9 Rocket Stage": null, "Bullet Train Car": 'N700 series Shinkansen', "Steel Mailbox": null, "Wheelchair": null, "Computer Keyboard": null, "Glass Window": null, "Soccer Goal": null, "Fried Shrimp": null, "LEGO Brick": null, "Nintendo Switch": null,
  'Minecraft Dirt Block': null, 'Minecraft Diamond Block': null, 'Minecraft TNT Block': null, 'Godzilla': null, 'King Kong': null,
};
// strip HTML, and any email addresses photographers put in their credit line
const strip = h => (h || '').replace(/<[^>]*>/g, '').replace(/\S+(@| \[at\] )\S+/g, '').replace(/\s+/g, ' ').trim();

(async () => {
  const items = ITEMS.filter(b => !b.poke), want = new Map();
  for (const b of items) { const t = b.name in TITLE ? TITLE[b.name] : b.name; if (t) want.set(b.name, t); }
  // 1) article → free page image (follow redirects; skip disambiguation pages)
  const pageImg = {};
  const titles = [...new Set(want.values())];
  for (let i = 0; i < titles.length; i += 50) {
    const r = await api('en.wikipedia.org', { action: 'query', redirects: 1, prop: 'pageimages|pageprops', piprop: 'name', pilicense: 'free', ppprop: 'disambiguation', titles: titles.slice(i, i + 50).join('|') });
    const alias = {};
    for (const x of [...(r.query.normalized || []), ...(r.query.redirects || [])]) alias[x.to] = [...(alias[x.from] || [x.from]), x.from];
    for (const p of r.query.pages) {
      if (!p.pageimage || p.pageprops?.disambiguation !== undefined) continue;
      const names = new Set([p.title, ...(alias[p.title] || [])]);
      for (const [from, to] of Object.entries(alias)) if (to.includes(p.title)) names.add(from);
      for (const n of names) pageImg[n] = p.pageimage;
      // walk redirect/normalize chains back to what we asked for
      for (const x of [...(r.query.redirects || [])].reverse()) if (names.has(x.to)) { names.add(x.from); pageImg[x.from] = p.pageimage; }
      for (const x of (r.query.normalized || [])) if (names.has(x.to)) pageImg[x.from] = p.pageimage;
    }
  }
  // 2) file → thumbnail URL + author + licence
  const files = [...new Set(Object.values(pageImg))], info = {};
  for (let i = 0; i < files.length; i += 50) {
    const r = await api('en.wikipedia.org', { action: 'query', prop: 'imageinfo', iiprop: 'url|extmetadata', iiurlwidth: 256, iiextmetadatafilter: 'Artist|LicenseShortName|LicenseUrl', titles: files.slice(i, i + 50).map(f => 'File:' + f).join('|') });
    const norm = Object.fromEntries((r.query.normalized || []).map(x => [x.to, x.from]));
    for (const p of r.query.pages) {
      const ii = p.imageinfo?.[0]; if (!ii?.thumburl || !/commons.wikimedia.org/.test(ii.descriptionurl) || /.(ogv|webm|gif)$/i.test(p.title)) continue;
      const m = ii.extmetadata || {}, key = (norm[p.title] || p.title).replace(/^File:/, '');
      info[key] = { u: ii.thumburl, a: strip(m.Artist?.value).slice(0, 80) || 'Unknown', l: strip(m.LicenseShortName?.value) || 'Free licence', p: ii.descriptionurl };
    }
  }
  const IMAGES = {}, missing = [];
  for (const b of items) { const f = pageImg[want.get(b.name)]; if (f && info[f]) IMAGES[b.name] = info[f]; else missing.push(b.name); }
  // 3) Pokémon → National Pokédex number (artwork is hotlinked from PokéAPI's sprite repo at runtime)
  const g = await (await fetch('https://beta.pokeapi.co/graphql/v1beta', { method: 'POST', headers: { 'Content-Type': 'application/json', ...UA },
    body: JSON.stringify({ query: '{ s: pokemon_v2_pokemonspecies(where:{id:{_lte:1025}}) { id n: pokemon_v2_pokemonspeciesnames(where:{language_id:{_eq:9}}){ name } } }' }) })).json();
  const POKE_ID = {};
  for (const s of g.data.s) if (s.n[0]) POKE_ID[s.n[0].name] = s.id;
  const pokeMissing = ITEMS.filter(b => b.poke && !POKE_ID[b.name]).map(b => b.name);
  fs.writeFileSync(path.join(__dirname, '..', 'images.js'),
    '// Generated by tools/fetch-images.js — freely-licensed Wikimedia images (u=thumbnail, a=author, l=licence, p=file page)\n' +
    '// and National Pokédex numbers. Do not edit by hand; re-run the tool instead.\n' +
    `const IMAGES = ${JSON.stringify(IMAGES)};\nconst POKE_ID = ${JSON.stringify(POKE_ID)};\n` +
    "if (typeof module !== 'undefined') module.exports = { IMAGES, POKE_ID };\n");
  console.log(`photos: ${Object.keys(IMAGES).length}/${items.length}  ·  pokédex ids: ${ITEMS.filter(b => b.poke).length - pokeMissing.length}/${ITEMS.filter(b => b.poke).length}`);
  console.log('no free photo (keep emoji):', missing.join(', '));
  if (pokeMissing.length) console.log('pokémon without id:', pokeMissing.join(', '));
})();
