// How Far Will It Sink? — item data + sinking physics.
//
// Every object is dropped over the Mariana Trench and gets 30 minutes. In real life anything
// denser than seawater ends up on the seabed eventually, so the time limit is what makes
// "how far" a real question. Floaters are compared by how deep they dip (their draft).
//
// For each object we use its real mass and real size:
//   1. Displaced volume V: from its material density if we know it (solid things, flooded
//      things like cups and cars), otherwise from its outer size (sealed/hollow things like balls).
//   2. Density ρ = m / V. Below seawater (1025 kg/m³) it floats; draft = (ρ/ρw) · height.
//   3. Otherwise it falls at terminal velocity, where weight − buoyancy = drag:
//        v = √( 2·m·g·(1 − ρw/ρ) / (ρw · Cd · A) )
//      A = the area it presents while falling, from its real dimensions and how that shape
//      falls (plates flat-side down, rods sideways, lumps tumbling = average projected area).
//   4. Depth = v × 30 min, stopping at the trench floor.
// Checked against known cases in check.js (e.g. a 1 cm steel ball ≈ 1.4 m/s, the Titanic's
// bow hit the seabed at roughly 10–15 m/s).

const RHO_W = 1025, G = 9.81, MAXD = 10935, SINK_TIME = 1800; // seawater kg/m³, Challenger Deep m, 30 min
const tumble = (L, W, H) => (L * W + W * H + L * H) / 2;       // mean projected area of a tumbling box
const SHAPES = {   // fill = displaced volume ÷ bounding box (for sealed items) · cd = drag coefficient
  ball:  { fill: .524, cd: .47,  area: (L, W) => Math.PI / 4 * L * W },
  blob:  { fill: .524, cd: .8,   area: (L, W, H) => Math.PI / 4 * (L * W + W * H + L * H) / 3 },
  box:   { fill: 1,    cd: 1.05, area: tumble },
  cyl:   { fill: .785, cd: .9,   area: (L, W) => L * W },               // falls sideways
  long:  { fill: .5,   cd: 1,    area: (L, W) => L * W },               // rods & tools fall sideways
  flat:  { fill: .8,   cd: 1.17, area: (L, W) => L * W },               // plates fall flat-side down
  frame: { fill: .1,   cd: 1.2,  area: (L, W, H) => .25 * tumble(L, W, H) }, // open frames ~25% solid
  shell: { fill: .3,   cd: 1.05, area: tumble },                        // flooded hollow bodies
  open:  { fill: .3,   cd: 1.2,  area: tumble },                        // cups & bowls fill with water
  sheet: { fill: .5,   cd: 1.2,  area: (L, W) => .3 * L * W },          // soaked cloth crumples up
};

function physics(b) {
  const [L, W, H] = b.dims, S = SHAPES[b.shape];
  const V = b.rho ? b.m / (b.rho * 1000) : L * W * H * S.fill;
  const rho = b.m / V;
  if (rho < RHO_W) return { floats: true, v: 0, rho, depth: Math.max(.005, rho / RHO_W * H) };
  const v = Math.sqrt(2 * b.m * G * (1 - RHO_W / rho) / (RHO_W * S.cd * S.area(L, W, H)));
  return { floats: false, v, rho, depth: Math.min(MAXD, v * SINK_TIME) };
}

// [name, emoji, mass kg, [length, width, height] cm, density kg/L (0 = sealed: use outer size), shape, tint?, note?]
const ITEMS_RAW = [
  // ---- fruit & veg
  ['Apple', '🍎', .2, [8, 8, 8], .8, 'ball'], ['Banana', '🍌', .12, [20, 4, 4], .95, 'long'], ['Watermelon', '🍉', 5, [30, 22, 22], .96, 'blob'],
  ['Pineapple', '🍍', 1.5, [25, 13, 13], .95, 'blob'], ['Orange', '🍊', .2, [8, 8, 8], .87, 'ball', 0, 'Peel it and it sinks — the peel is full of air.'],
  ['Lemon', '🍋', .1, [7, 6, 6], .94, 'blob'], ['Coconut', '🥥', 1.4, [15, 13, 13], .9, 'blob'], ['Strawberry', '🍓', .02, [4, 3, 3], .92, 'blob'],
  ['Tomato', '🍅', .12, [7, 7, 6], .97, 'ball'], ['Cucumber', '🥒', .3, [20, 5, 5], .96, 'cyl'], ['Eggplant', '🍆', .4, [22, 9, 9], .6, 'blob'],
  ['Bell Pepper', '🫑', .17, [9, 8, 8], .5, 'blob'], ['Broccoli', '🥦', .3, [15, 12, 12], .9, 'blob'], ['Mushroom', '🍄', .05, [6, 6, 5], .6, 'blob'],
  ['Pumpkin', '🎃', 5, [28, 28, 22], .75, 'blob'], ['Chili Pepper', '🌶️', .02, [10, 2, 2], .7, 'long'], ['Onion', '🧅', .15, [8, 8, 7], .95, 'ball'],
  ['Peanut', '🥜', .002, [3, 1.3, 1.3], .5, 'blob'], ['Bunch of Grapes', '🍇', .3, [18, 10, 8], 1.08, 'blob'], ['Potato', '🥔', .2, [10, 7, 5], 1.08, 'blob'],
  ['Sweet Potato', '🍠', .3, [18, 6, 6], 1.08, 'cyl'], ['Chestnut', '🌰', .01, [3, 3, 2], 1.1, 'blob'], ['Kidney Bean', '🫘', .0006, [1.5, .8, .6], 1.25, 'blob'],
  // ---- food
  ['Egg', '🥚', .06, [5.7, 4.4, 4.4], 1.08, 'blob', 0, 'Fresh eggs sink; old eggs float because air builds up inside.'],
  ['Steak', '🥩', .3, [20, 12, 2.5], 1.06, 'flat'], ['Chicken Drumstick', '🍗', .15, [14, 5, 5], 1.07, 'blob'],
  ['Sushi', '🍣', .04, [5, 2.5, 2.5], 1.12, 'box'], ['Chocolate Bar', '🍫', .1, [15, 7, 1], 1.3, 'flat'], ['Hard Candy', '🍬', .006, [2, 2, 1], 1.5, 'blob'],
  ['Lollipop', '🍭', .03, [12, 4, 1], 1.45, 'flat'], ['Jar of Honey', '🍯', .54, [9, 8, 8], 0, 'cyl'], ['Can of Soup', '🥫', .5, [11, 7.5, 7.5], 0, 'cyl'],
  ['Stick of Butter', '🧈', .25, [12, 6, 3.5], .91, 'box'], ['Ice Cube', '🧊', .024, [3, 3, 3], .917, 'box'], ['Bread Loaf', '🍞', .5, [25, 12, 10], .25, 'box'],
  ['Bagel', '🥯', .1, [10, 10, 3], .4, 'flat'], ['Croissant', '🥐', .06, [14, 7, 5], .25, 'blob'], ['Baguette', '🥖', .25, [60, 6, 6], .25, 'cyl'],
  ['Pretzel', '🥨', .1, [14, 12, 3], .5, 'flat'], ['Donut', '🍩', .07, [9, 9, 3], .45, 'flat'], ['Stack of Pancakes', '🥞', .3, [14, 14, 6], .6, 'box'],
  ['Waffle', '🧇', .08, [12, 12, 2], .4, 'flat'], ['Cupcake', '🧁', .08, [7, 7, 7], .6, 'blob'], ['Ice Cream Cone', '🍦', .15, [18, 7, 7], .6, 'long'],
  ['Bag of Popcorn', '🍿', .1, [20, 15, 8], .1, 'box'], ['Fortune Cookie', '🥠', .008, [6, 4, 3], .4, 'blob'], ['Rice Cracker', '🍘', .01, [7, 7, 1], .5, 'flat'],
  ['Birthday Cake', '🎂', 1.5, [22, 22, 10], .65, 'box'], ['Bento Box', '🍱', .5, [20, 12, 6], 0, 'box'],
  // ---- kitchen (open containers fill with water, so they sink like their material)
  ['Coffee Mug', '☕', .35, [12, 8, 10], 2.4, 'open'], ['Teacup', '🍵', .2, [10, 10, 7], 2.4, 'open'], ['Teapot', '🫖', 1, [22, 15, 15], 2.4, 'open'],
  ['Wine Glass', '🍷', .15, [20, 8, 8], 2.5, 'open'], ['Beer Mug', '🍺', .6, [16, 12, 9], 2.5, 'open'], ['Cocktail Glass', '🍸', .15, [17, 11, 11], 2.5, 'open'],
  ['Whiskey Tumbler', '🥃', .35, [9, 8, 8], 2.5, 'open'], ['Drinking Glass', '🥛', .25, [14, 7, 7], 2.5, 'open'], ['Plastic Soda Cup', '🥤', .03, [17, 9, 9], .9, 'open'],
  ['Full Champagne Bottle', '🍾', 1.6, [30, 9, 9], 1.39, 'cyl'], ['Message in a Bottle', '🍾', .5, [30, 8, 8], 0, 'cyl'], ['Empty Sealed Jar', '🫙', .35, [12, 9, 9], 0, 'cyl'],
  ['Baby Bottle of Milk', '🍼', .3, [18, 6, 6], .95, 'cyl'], ['Salt Shaker', '🧂', .15, [9, 4, 4], 1.8, 'cyl'], ['Chopsticks', '🥢', .008, [24, 1.4, .7], .7, 'long'],
  ['Steel Spoon', '🥄', .04, [17, 4, 1], 7.9, 'flat'], ['Wooden Spoon', '🥄', .05, [30, 6, 1.5], .7, 'flat', '#a8743f'], ['Fork & Knife', '🍴', .1, [21, 3, 1], 7.9, 'long'],
  ['Kitchen Knife', '🔪', .2, [33, 5, 2], 5.5, 'flat'], ['Cast-Iron Pan', '🍳', 2.5, [38, 26, 5], 7.2, 'flat'], ['Cereal Bowl', '🥣', .4, [16, 16, 7], 2.4, 'open'],
  ['Dinner Plate', '🍽️', .5, [27, 27, 2], 2.4, 'flat'],
  // ---- sports
  ['Basketball', '🏀', .62, [24, 24, 24], 0, 'ball'], ['Soccer Ball', '⚽', .43, [22, 22, 22], 0, 'ball'], ['Baseball', '⚾', .145, [7.4, 7.4, 7.4], 0, 'ball'],
  ['Softball', '🥎', .19, [9.7, 9.7, 9.7], 0, 'ball'], ['Tennis Ball', '🎾', .058, [6.7, 6.7, 6.7], 0, 'ball'], ['Volleyball', '🏐', .27, [21, 21, 21], 0, 'ball'],
  ['American Football', '🏈', .41, [28, 17, 17], 0, 'blob'], ['Rugby Ball', '🏉', .44, [30, 19, 19], 0, 'blob'], ['Ping-Pong Ball', '🏓', .0027, [4, 4, 4], 0, 'ball'],
  ['16 lb Bowling Ball', '🎳', 7.26, [21.8, 21.8, 21.8], 0, 'ball', 0, 'Bowling balls under 12 lb float — they are bigger than the water they weigh.'],
  ['Pool 8-Ball', '🎱', .17, [5.7, 5.7, 5.7], 0, 'ball'], ['Shuttlecock', '🏸', .005, [8, 6.5, 6.5], .3, 'blob'], ['Cricket Bat', '🏏', 1.2, [85, 11, 6], .45, 'long'],
  ['Hockey Puck', '🏒', .17, [7.6, 7.6, 2.5], 0, 'flat'], ['Boxing Glove', '🥊', .4, [30, 15, 12], .5, 'blob'], ['Skateboard', '🛹', 3, [80, 20, 10], .8, 'flat'],
  ['Olympic Gold Medal', '🥇', .53, [8.5, 8.5, .85], 10.3, 'flat'], ['Trophy Cup', '🏆', 3, [40, 25, 20], 8.5, 'open'], ['Curling Stone', '🥌', 19.96, [29, 29, 11.4], 0, 'flat'],
  ['Frisbee', '🥏', .175, [27, 27, 3], .95, 'flat'], ['Kite', '🪁', .3, [90, 60, 2], .4, 'sheet'], ['Plastic Sled', '🛷', 4, [120, 50, 15], .9, 'flat'],
  ['Fishing Rod', '🎣', .5, [200, 3, 3], 1.6, 'long'], ['Diving Mask', '🤿', .4, [18, 12, 10], 1.6, 'open'], ['Swim Goggles', '🥽', .05, [17, 5, 3], 1.15, 'frame'],
  ['Martial Arts Uniform', '🥋', 1, [80, 60, 5], 1.5, 'sheet'], ['Dartboard', '🎯', 4, [45, 45, 4], .6, 'flat'], ['Boomerang', '🪃', .3, [40, 30, 1], .7, 'flat'],
  // ---- toys & games
  ['Teddy Bear', '🧸', .5, [35, 25, 20], .2, 'blob'], ['Rubber Duck', '🦆', .05, [10, 9, 8], 0, 'blob'], ['Balloon', '🎈', .005, [28, 28, 28], 0, 'ball'],
  ['Gift Box', '🎁', 2, [30, 25, 15], 0, 'box'], ['Dice', '🎲', .005, [1.6, 1.6, 1.6], 0, 'box'], ['Puzzle Piece', '🧩', .0008, [2.5, 2.5, .2], .7, 'flat'],
  ['Mahjong Tile', '🀄', .015, [3, 2.2, 1.6], 0, 'box'], ['Nesting Dolls', '🪆', .2, [15, 8, 8], 0, 'blob'], ['Piñata', '🪅', 1, [60, 40, 40], 0, 'blob'],
  ['Disco Ball', '🪩', 2, [30, 30, 30], 0, 'ball'], ['Unicorn Plushie', '🦄', .5, [35, 25, 15], .2, 'blob'], ['Magic Wand', '🪄', .03, [35, 1.5, 1.5], .7, 'long'],
  ['Crystal Ball', '🔮', 2, [11.5, 11.5, 11.5], 0, 'ball'], ['Water Pistol', '🔫', .2, [25, 15, 5], 0, 'box'], ['Party Popper', '🎉', .02, [12, 3, 3], .4, 'cyl'],
  ['Firecracker', '🧨', .03, [15, 2, 2], .6, 'cyl'], ['Glass Marble', '🔵', .005, [1.6, 1.6, 1.6], 0, 'ball'],
  ['Steel Ball Bearing', '⚪', .0005, [.5, .5, .5], 0, 'ball', '#9aa3ad'], ['Cannonball', '⚫', 5.4, [11, 11, 11], 0, 'ball'],
  // ---- music
  ['Electric Guitar', '🎸', 3.6, [100, 33, 5], .65, 'flat'], ['Violin', '🎻', .45, [60, 21, 11], .4, 'flat'], ['Trumpet', '🎺', 1.1, [48, 13, 10], 8.5, 'frame'],
  ['Saxophone', '🎷', 2.5, [65, 20, 15], 8.5, 'frame'], ['Drum', '🥁', 4, [36, 36, 30], 0, 'cyl'], ['Banjo', '🪕', 2.5, [95, 33, 8], .5, 'flat'],
  ['Accordion', '🪗', 8, [45, 40, 20], 0, 'box'], ['Maracas', '🪇', .2, [25, 8, 8], .3, 'long'], ['Wooden Flute', '🪈', .2, [40, 2.5, 2.5], .7, 'cyl'],
  ['Bronze Bell', '🔔', 2, [15, 15, 15], 8.6, 'open'], ['Electronic Keyboard', '🎹', 10, [100, 30, 10], 0, 'box'],
  // ---- tech & science
  ['Smartphone', '📱', .17, [14.7, 7.2, .8], 2.1, 'flat'], ['Laptop', '💻', 1.6, [31, 22, 1.6], 1.5, 'flat'], ['CD', '💿', .016, [12, 12, .12], 1.2, 'flat'],
  ['AA Battery', '🔋', .023, [5, 1.4, 1.4], 0, 'cyl'], ['Light Bulb', '💡', .03, [11, 6, 6], 0, 'blob'], ['Flashlight', '🔦', .3, [20, 4, 4], 0, 'cyl'],
  ['Wristwatch', '⌚', .15, [20, 4.5, 1.3], 5, 'flat'], ['Microscope', '🔬', 4, [35, 20, 15], 3.5, 'box'], ['Horseshoe Magnet', '🧲', .3, [10, 8, 1.5], 7.5, 'flat'],
  ['Satellite Dish', '📡', 15, [100, 100, 40], 2.7, 'open'], ['Glass Thermometer', '🌡️', .05, [30, 2, 1], 2.5, 'long'], ['Stethoscope', '🩺', .2, [70, 15, 3], 2, 'frame'],
  ['Test Tube', '🧪', .02, [15, 1.6, 1.6], 2.2, 'long'], ['Glass Flask', '⚗️', .3, [25, 12, 12], 2.3, 'open'], ['Petri Dish', '🧫', .015, [9, 9, 1.5], 1.05, 'flat'],
  ['Magnifying Glass', '🔍', .15, [25, 10, 2], 2, 'flat'], ['Abacus', '🧮', .5, [30, 20, 3], .7, 'flat'], ['Hourglass', '⏳', .6, [20, 10, 10], 0, 'cyl'],
  ['Candle', '🕯️', .2, [20, 5, 5], .9, 'cyl'], ['Clay Oil Lamp', '🪔', .2, [10, 7, 4], 1.9, 'open'], ['Paper Lantern', '🏮', .2, [40, 30, 30], 0, 'blob'],
  ['Tooth', '🦷', .002, [2, 1, .8], 2.2, 'blob'], ['Bone', '🦴', .3, [40, 5, 5], 1.8, 'long'],
  // ---- tools & hardware
  ['Hammer', '🔨', .6, [33, 13, 3], 1.9, 'long'], ['Wrench', '🔧', .3, [25, 6, 1], 7.85, 'flat'], ['Screwdriver', '🪛', .15, [25, 3, 3], 2.5, 'long'],
  ['Hand Saw', '🪚', .8, [60, 15, 1], 4, 'flat'], ['Axe', '🪓', 1.7, [70, 18, 4], 1.7, 'long'], ['Pickaxe', '⛏️', 2.5, [90, 50, 4], 2.4, 'long'],
  ['Nut & Bolt', '🔩', .05, [6, 2, 2], 7.85, 'cyl'], ['Steel Gear', '⚙️', 1, [15, 15, 2], 7.85, 'flat'], ['C-Clamp', '🗜️', 1, [20, 12, 3], 7.2, 'flat'],
  ['Steel Chain', '⛓️', 5, [200, 4, 2], 7.85, 'long'], ['Hook', '🪝', .1, [10, 5, 1], 7.85, 'flat'], ['Aluminum Ladder', '🪜', 7, [200, 45, 8], 2.7, 'frame'],
  ['Toolbox', '🧰', 8, [50, 22, 22], 3.5, 'shell'], ['Balance Scale', '⚖️', 1, [30, 25, 10], 8.5, 'frame'], ['Scissors', '✂️', .1, [20, 8, 1], 4, 'flat'],
  ['Paperclip', '📎', .001, [3.3, .8, .1], 7.85, 'flat'], ['Safety Pin', '🧷', .0005, [3, .6, .1], 7.85, 'flat'], ['House Key', '🔑', .01, [6, 2.3, .2], 8.5, 'flat'],
  ['Old Iron Key', '🗝️', .05, [10, 3, .6], 7.85, 'flat'], ['Padlock', '🔒', .25, [7, 5, 2.5], 7.5, 'box'], ['Pencil', '✏️', .006, [19, .7, .7], .7, 'cyl'],
  ['Wooden Ruler', '📏', .02, [30, 3, .3], .7, 'flat'], ['Plastic Set Square', '📐', .02, [20, 15, .3], 1.19, 'flat'], ['Paintbrush', '🖌️', .03, [25, 3, 1], .7, 'long'],
  ['Broom', '🧹', .6, [140, 25, 5], .6, 'long'], ['Shopping Cart', '🛒', 20, [100, 95, 55], 7.85, 'frame'], ['Brick', '🧱', 2.5, [22, 10, 6.5], 0, 'box'],
  ['Ship Anchor', '⚓', 500, [150, 40, 30], 7.85, 'long'], ['Trident', '🔱', 3, [180, 30, 3], 7.85, 'long'], ['Steel Dagger', '🗡️', .5, [35, 5, 2], 6, 'flat'],
  ['Steel Shield', '🛡️', 5, [60, 60, 4], 7.85, 'flat'], ['Bow & Arrow', '🏹', 1, [150, 20, 3], .7, 'long'], ['Steel Army Helmet', '🪖', 1.4, [28, 24, 17], 7.85, 'open'],
  ['Plastic Hard Hat', '⛑️', .4, [30, 25, 16], .95, 'open'],
  // ---- treasure & accessories
  ['Royal Crown', '👑', 2.2, [30, 25, 25], 15, 'frame'], ['Diamond Ring', '💍', .005, [2.2, 2.2, .6], 15.5, 'frame'], ['Cut Diamond', '💎', .002, [1.1, 1.1, .7], 3.51, 'blob'],
  ['Gold Coin', '🪙', .031, [3.3, 3.3, .28], 19.3, 'flat'], ['Silver Coin', '🪙', .031, [4, 4, .3], 10.5, 'flat', '#d9dee5'], ['Copper Penny', '🪙', .0025, [1.9, 1.9, .15], 7.1, 'flat', '#c8693a'],
  ['Gold Bar', '🧈', 12.4, [25, 7, 4.5], 19.3, 'box', '#ffc531'], ['Bag of Coins', '💰', 3, [25, 18, 10], 5, 'blob'], ['Dollar Bill', '💵', .001, [15.6, 6.6, .01], 1.4, 'sheet'],
  ['Credit Card', '💳', .005, [8.6, 5.4, .08], 1.4, 'flat'], ['Glasses', '👓', .03, [14, 14, 4], 1.25, 'frame'], ['Sunglasses', '🕶️', .03, [14, 14, 5], 1.2, 'frame'],
  ['Prayer Beads', '📿', .03, [30, 15, 1], .7, 'frame'],
  // ---- clothes (soaked fabric: fibre density, laid out size)
  ['T-Shirt', '👕', .2, [70, 50, 1], 1.5, 'sheet'], ['Jeans', '👖', .6, [100, 40, 2], 1.5, 'sheet'], ['Socks', '🧦', .05, [40, 10, 1], 1.4, 'sheet'],
  ['Wool Scarf', '🧣', .15, [150, 25, 1], 1.3, 'sheet'], ['Gloves', '🧤', .1, [25, 12, 2], 1.3, 'sheet'], ['Dress', '👗', .3, [100, 50, 1], 1.38, 'sheet'],
  ['Bikini', '👙', .1, [30, 20, 1], 1.14, 'sheet'], ['Shirt & Tie', '👔', .25, [75, 55, 1], 1.5, 'sheet'], ['Lab Coat', '🥼', .6, [100, 60, 1], 1.5, 'sheet'],
  ['Silk Kimono', '👘', .8, [150, 120, 1], 1.33, 'sheet'], ['Sari', '🥻', .6, [550, 110, .1], 1.38, 'sheet'], ['Wool Coat', '🧥', 1.5, [110, 60, 3], 1.3, 'sheet'],
  ['Shorts', '🩳', .2, [50, 40, 1], 1.5, 'sheet'], ['Swimsuit', '🩱', .1, [60, 30, 1], 1.14, 'sheet'], ['Pirate Flag', '🏴‍☠️', .3, [150, 90, .1], 1.4, 'sheet'],
  ['Satin Ribbon', '🎀', .01, [100, 2.5, .05], 1.38, 'sheet'], ['Sneaker', '👟', .4, [28, 11, 10], .5, 'box'], ['Top Hat', '🎩', .2, [30, 25, 18], .4, 'cyl'],
  ['Baseball Cap', '🧢', .1, [27, 20, 12], .3, 'open'], ['Graduation Cap', '🎓', .3, [25, 25, 10], .4, 'flat'], ['Backpack', '🎒', 1, [45, 30, 15], 0, 'box'],
  ['Briefcase', '💼', 2, [45, 33, 10], 0, 'box'], ['Suitcase', '🧳', 4, [70, 45, 28], 0, 'box'],
  // ---- home
  ['Bar of Soap', '🧼', .12, [9, 6, 2.5], 1.07, 'box'], ['Sponge', '🧽', .01, [11, 7, 4], .1, 'box'], ['Toilet Paper', '🧻', .1, [11, 11, 10], 0, 'cyl'],
  ['Lotion Bottle', '🧴', .3, [18, 6, 4], .95, 'box'], ['Plastic Bucket', '🪣', 1, [30, 30, 30], .95, 'open'], ['Wicker Basket', '🧺', .5, [35, 25, 20], .5, 'open'],
  ['Toothbrush', '🪥', .02, [19, 1.5, 1.5], .95, 'long'], ['Straight Razor', '🪒', .05, [15, 2.5, 1], 3, 'flat'], ['Mirror', '🪞', 3, [60, 40, .5], 2.5, 'flat'],
  ['Spool of Thread', '🧵', .03, [6, 4, 4], 1.2, 'cyl'], ['Ball of Yarn', '🧶', .1, [10, 10, 10], .4, 'ball'], ['Wooden Chair', '🪑', 5, [90, 45, 45], .6, 'frame'],
  ['Bed', '🛏️', 40, [200, 140, 50], .3, 'box'], ['Couch', '🛋️', 50, [200, 90, 85], .35, 'box'], ['Wooden Door', '🚪', 25, [200, 80, 4], .65, 'flat'],
  ['Toilet', '🚽', 40, [75, 70, 40], 2.4, 'open'], ['Cast-Iron Bathtub', '🛁', 120, [170, 75, 50], 7.2, 'open'], ['Wooden Coffin', '⚰️', 40, [200, 60, 50], 0, 'box'],
  ['Funeral Urn', '⚱️', 2, [25, 15, 15], 2.4, 'open'], ['Granite Headstone', '🪦', 100, [70, 60, 10], 2.7, 'flat'], ['Moai Statue', '🗿', 12500, [400, 150, 120], 1.8, 'long'],
  ['Potted Plant', '🪴', 3, [30, 25, 25], 1.6, 'cyl'], ['Clay Amphora', '🏺', 4, [60, 30, 30], 1.9, 'open'], ['Cardboard Box', '📦', 1, [40, 30, 30], 0, 'box'],
  ['Barrel of Oil', '🛢️', 195, [88, 58, 58], 0, 'cyl', 0, 'Oil is lighter than water, so a full barrel floats.'],
  ['Lifebuoy', '🛟', 2, [75, 75, 12], .15, 'flat'], ['Wooden Sign', '🪧', 1, [40, 30, 2], .6, 'flat'],
  ['Stop Sign', '🛑', 2.6, [76, 76, .2], 2.7, 'flat', 0, 'A thin aluminium plate: heavy for its size, but it falls flat and drifts down slowly.'],
  ['Mouse Trap', '🪤', .03, [10, 5, 1], .6, 'flat'],
  // ---- nature
  ['Pebble', '🪨', .05, [4.5, 3.5, 2], 2.65, 'blob'], ['Rock', '🪨', 2, [15, 12, 8], 2.7, 'blob'], ['Boulder', '🪨', 500, [80, 70, 60], 2.7, 'blob'],
  ['Log', '🪵', 20, [100, 22, 22], .6, 'cyl'], ['Feather', '🪶', .0005, [25, 4, .5], .1, 'sheet'], ['Leaf', '🍃', .001, [10, 5, .03], .7, 'sheet'],
  ['Maple Leaf', '🍁', .002, [12, 12, .03], .7, 'sheet'], ['Pine Tree', '🌲', 500, [1000, 300, 300], .6, 'long'], ['Christmas Tree', '🎄', 30, [200, 100, 100], .6, 'blob'],
  ['Cactus', '🌵', 10, [120, 30, 30], .9, 'cyl'], ['Sunflower', '🌻', .1, [150, 20, 2], .5, 'long'], ['Rose', '🌹', .03, [50, 6, 6], .6, 'long'],
  ['Tulip', '🌷', .03, [40, 5, 5], .6, 'long'], ['Lotus Flower', '🪷', .1, [20, 20, 10], .4, 'flat'], ['Bouquet', '💐', .5, [45, 25, 25], .5, 'blob'],
  ['Bamboo', '🎍', 2, [300, 8, 8], .4, 'cyl'], ['Seashell', '🐚', .1, [12, 9, 5], 2.7, 'open'], ['Dead Coral', '🪸', 1, [30, 20, 15], 1.8, 'frame'],
  ['Snowman', '⛄', 30, [150, 60, 60], .5, 'blob'], ["Bird's Nest", '🪹', .1, [20, 20, 10], .3, 'open'],
  // ---- vehicles (sunken vehicles flood, so they fall as big hollow shells)
  ['Bicycle', '🚲', 12, [170, 100, 60], 1.8, 'frame'], ['Kick Scooter', '🛴', 5, [100, 80, 40], 2.5, 'frame'], ['Motor Scooter', '🛵', 110, [180, 115, 70], 3, 'shell'],
  ['Motorcycle', '🏍️', 200, [210, 110, 80], 2.5, 'frame'], ['Car', '🚗', 1400, [450, 180, 145], 2.5, 'shell'], ['Taxi', '🚕', 1500, [460, 180, 150], 2.5, 'shell'],
  ['Police Car', '🚓', 1700, [490, 190, 150], 2.5, 'shell'], ['Pickup Truck', '🛻', 2200, [530, 200, 185], 2.5, 'shell'], ['Ambulance', '🚑', 3000, [600, 250, 220], 2.5, 'shell'],
  ['Minibus', '🚐', 2500, [500, 200, 190], 2.5, 'shell'], ['Bus', '🚌', 12000, [1200, 300, 255], 3, 'shell'], ['Auto Rickshaw', '🛺', 400, [260, 170, 140], 2.5, 'shell'],
  ['Car Tire', '🛞', 9, [65, 65, 20], 1.15, 'flat'], ['Airliner', '✈️', 40000, [3800, 3500, 1200], .4, 'long'], ['Small Plane', '🛩️', 1000, [1100, 800, 250], .4, 'flat'],
  ['Speedboat', '🚤', 1500, [600, 240, 120], .3, 'box'], ['Motor Yacht', '🛥️', 8000, [1200, 400, 300], .3, 'box'], ['Ferry', '⛴️', 2e6, [10000, 2000, 1500], .3, 'box'],
  ['Sailboat', '⛵', 2000, [1000, 800, 250], .3, 'box'], ['Canoe', '🛶', 30, [500, 90, 40], .3, 'long'], ['Cruise Ship', '🚢', 1e8, [30000, 4000, 3000], .3, 'box'],
  // ---- animals (whole body incl. air in lungs; most land animals float and swim)
  ['Dog', '🐕', 25, [90, 60, 30], .97, 'blob'], ['Cat', '🐈', 4.5, [45, 25, 15], .97, 'blob'], ['Cow', '🐄', 700, [240, 140, 80], .97, 'box'],
  ['Horse', '🐎', 500, [240, 160, 60], .97, 'box'], ['Elephant', '🐘', 5000, [600, 300, 250], .97, 'box', 0, 'Elephants are strong swimmers — air in their huge lungs keeps them up.'],
  ['Pig', '🐖', 100, [140, 70, 40], .95, 'box'], ['Sheep', '🐑', 70, [120, 80, 50], .8, 'blob'], ['Chicken', '🐔', 2.5, [40, 40, 20], .6, 'blob'],
  ['Swan', '🦢', 10, [130, 40, 40], .6, 'blob'], ['Flamingo', '🦩', 3, [120, 30, 30], .7, 'long'], ['Polar Bear', '🐻‍❄️', 450, [240, 130, 90], .93, 'blob'],
  ['Penguin', '🐧', 5, [60, 25, 25], .9, 'blob'], ['Seal', '🦭', 100, [170, 50, 50], .97, 'cyl'], ['Beaver', '🦫', 20, [100, 30, 30], .95, 'blob'],
  ['Otter', '🦦', 10, [100, 25, 25], .9, 'cyl'], ['Sloth', '🦥', 5, [60, 30, 30], .9, 'blob'], ['Kangaroo', '🦘', 60, [150, 100, 50], .97, 'blob'],
  ['Giraffe', '🦒', 1200, [500, 200, 150], .95, 'box'], ['Camel', '🐫', 500, [300, 200, 80], .95, 'box'], ['Zebra', '🦓', 350, [250, 140, 60], .97, 'box'],
  ['Monkey', '🐒', 8, [50, 25, 25], .97, 'blob'], ['Koala', '🐨', 10, [70, 35, 35], .95, 'blob'], ['Panda', '🐼', 100, [150, 80, 70], .95, 'blob'],
  ['Rabbit', '🐇', 2, [40, 25, 20], .95, 'blob'], ['Mouse', '🐁', .02, [8, 3, 3], .97, 'blob'], ['Hamster', '🐹', .1, [12, 6, 6], .97, 'blob'],
  ['Frog', '🐸', .05, [10, 5, 4], .98, 'blob'], ['Snake', '🐍', 2, [180, 5, 5], .98, 'cyl'], ['Butterfly', '🦋', .0005, [8, 5, .5], .3, 'sheet'],
  ['Honeybee', '🐝', .0001, [1.5, .6, .6], .9, 'blob'], ['Ladybug', '🐞', .00002, [.7, .5, .4], .9, 'blob'], ['Spider', '🕷️', .001, [3, 3, 1], .9, 'blob'],
  ['Ant', '🐜', .000003, [.5, .1, .1], .9, 'blob'], ['Lion', '🦁', 190, [250, 110, 60], .97, 'box'], ['Tiger', '🐅', 220, [280, 100, 60], .97, 'box'],
  ['Leopard', '🐆', 60, [200, 70, 40], .97, 'box'], ['Wolf', '🐺', 40, [150, 80, 35], .97, 'box'], ['Fox', '🦊', 6, [90, 40, 20], .97, 'blob'],
  ['Deer', '🦌', 100, [180, 100, 50], .97, 'box'], ['Raccoon', '🦝', 8, [70, 30, 25], .95, 'blob'], ['Hedgehog', '🦔', .8, [20, 12, 12], .9, 'blob'],
  ['Skunk', '🦨', 3, [60, 25, 20], .95, 'blob'], ['Llama', '🦙', 150, [200, 170, 60], .9, 'box'], ['Goat', '🐐', 60, [130, 80, 40], .97, 'box'],
  ['Bison', '🦬', 900, [300, 180, 110], .97, 'box', 0, 'Bison swim across rivers like the Yellowstone — air in their lungs keeps them just afloat.'], ['Woolly Mammoth', '🦣', 6000, [550, 330, 250], .95, 'box'],
  ['T. rex', '🦖', 8000, [1200, 400, 250], .85, 'long', 0, 'Air sacs in its body made it lighter than water (Henderson 2003).'],
  ['Brachiosaurus', '🦕', 40000, [2200, 1200, 300], .8, 'long', 0, 'Sauropods were full of air sacs — studies find they floated (Henderson 2004).'],
  ['Dodo', '🦤', 12, [70, 60, 40], .8, 'blob'], ['Peacock', '🦚', 5, [200, 60, 40], .6, 'long'], ['Parrot', '🦜', 1, [40, 15, 15], .6, 'blob'],
  ['Owl', '🦉', 1.5, [50, 25, 25], .5, 'blob'], ['Eagle', '🦅', 5, [90, 40, 40], .6, 'blob'], ['Bat', '🦇', .03, [12, 6, 3], .7, 'flat'],
  ['Turkey', '🦃', 9, [100, 60, 40], .7, 'blob'], ['Lizard', '🦎', .1, [25, 4, 3], .97, 'cyl'], ['Cockroach', '🪳', .001, [3, 1.5, .5], .9, 'flat'],
  // animals that really do sink
  ['Hippo', '🦛', 1500, [400, 150, 150], 1.08, 'box', 0, "Hippos can't swim — they're denser than water and walk along river bottoms."],
  ['Great White Shark', '🦈', 1000, [500, 150, 120], 1.04, 'cyl', 0, 'Sharks have no swim bladder; stop swimming and they slowly sink.'],
  ['Octopus', '🐙', 3, [60, 40, 20], 1.04, 'blob'], ['Crab', '🦀', .5, [18, 12, 6], 1.2, 'flat'], ['Lobster', '🦞', .7, [40, 12, 10], 1.15, 'cyl'],
  ['Shrimp', '🦐', .01, [7, 1.5, 1.5], 1.07, 'cyl'], ['Oyster', '🦪', .1, [9, 7, 3], 1.8, 'flat'], ['Snail', '🐌', .01, [3, 2.5, 2], 1.3, 'blob'],
  ['Earthworm', '🪱', .003, [15, .5, .5], 1.05, 'cyl'],
  // ---- more sea life & animals
  ['Blue Whale', '🐋', 150000, [2500, 500, 400], .99, 'cyl', 0, 'The largest animal ever. Living whales float with air in their lungs; dead ones eventually sink.'],
  ['Sperm Whale', '🐳', 41000, [1600, 350, 350], .99, 'cyl', 0, 'Oil in its huge head helps it control its buoyancy on deep dives.'],
  ['Bottlenose Dolphin', '🐬', 150, [250, 50, 50], .99, 'cyl'], ['Orca', '🐬', 5000, [700, 200, 180], .99, 'cyl', '#2b2b2b'],
  ['Walrus', '🦭', 1200, [300, 150, 100], .97, 'cyl', '#8a6a52'],
  ['Sea Turtle', '🐢', 150, [150, 100, 50], 1.03, 'flat', 0, 'Sea turtles hover by adjusting the air in their lungs; with it let out they slowly sink.'],
  ['Crocodile', '🐊', 400, [450, 80, 50], .99, 'cyl', 0, 'Crocodiles float with full lungs and sink on purpose by breathing out.'],
  ['Mackerel', '🐟', .5, [35, 7, 6], 1.07, 'cyl', 0, 'Mackerel have no swim bladder — they must keep swimming or they sink.'],
  ['Pufferfish', '🐡', .5, [20, 15, 15], 1.04, 'blob'], ['Squid', '🦑', 1, [50, 15, 15], 1.04, 'cyl'],
  ['Jellyfish', '🪼', .5, [30, 30, 20], 1.02, 'blob', 0, 'About 95% water — almost exactly as dense as seawater.'],
  ['Gorilla', '🦍', 160, [170, 90, 70], .99, 'long', 0, 'About as dense as water like us — but gorillas never learn to swim.'],
  ['Orangutan', '🦧', 80, [140, 80, 60], .99, 'blob'], ['Rhinoceros', '🦏', 2300, [380, 170, 100], .99, 'box', 0, 'Rhinos can swim across rivers.'],
  ['Brown Bear', '🐻', 300, [250, 120, 100], .95, 'box'],
  ['Moose', '🫎', 500, [300, 200, 90], .97, 'box', 0, 'Moose are excellent swimmers — their hollow hair adds buoyancy.'],
  ['Donkey', '🫏', 250, [200, 140, 50], .97, 'box'], ['Water Buffalo', '🐃', 800, [300, 170, 100], .98, 'box'], ['Ox', '🐂', 900, [300, 170, 100], .97, 'box'],
  ['Ram', '🐏', 100, [140, 90, 60], .85, 'blob'], ['Wild Boar', '🐗', 100, [150, 90, 50], .96, 'box'], ['Dromedary Camel', '🐪', 500, [300, 200, 80], .95, 'box'],
  ['Poodle', '🐩', 20, [70, 60, 30], .97, 'blob'], ['Black Cat', '🐈‍⬛', 4, [45, 25, 15], .97, 'blob'], ['Rooster', '🐓', 3, [50, 40, 20], .6, 'blob'],
  ['Goose', '🪿', 4, [80, 40, 30], .6, 'blob'], ['Dove', '🕊️', .3, [30, 15, 15], .6, 'blob'], ['Chick', '🐤', .05, [8, 6, 6], .7, 'blob'],
  ['Badger', '🦡', 10, [75, 30, 25], .96, 'blob'], ['Rat', '🐀', .3, [25, 8, 8], .97, 'blob'], ['Chipmunk', '🐿️', .1, [15, 6, 6], .95, 'blob'],
  ['Beetle', '🪲', .005, [4, 2, 1.5], .9, 'blob'], ['Cricket', '🦗', .001, [3, 1, 1], .9, 'blob'], ['Mosquito', '🦟', .000002, [.5, .3, .2], .9, 'blob'],
  ['Housefly', '🪰', .00002, [.8, .5, .4], .9, 'blob'],
  // ---- people
  ['Person (full breath)', '🧍', 70, [175, 45, 25], .985, 'long', 0, 'With full lungs most people float; breathe out and many slowly sink.'],
  ['Person (breathed out)', '🧍', 70, [175, 45, 25], 1.03, 'long', '#b0c4de'],
  ['Astronaut in Spacesuit', '🧑‍🚀', 200, [190, 80, 60], .8, 'long', 0, 'The air-filled suit floats — NASA adds weights to train astronauts underwater.'],
  ['Sumo Wrestler', '🤼', 180, [185, 80, 50], .95, 'long', 0, 'Lots of body fat, so a sumo wrestler floats easily.'],
  // ---- landmarks & giants
  ['Eiffel Tower', '🗼', 7.3e6, [33000, 12500, 12500], 7.8, 'frame', 0, '7,300 tonnes of wrought-iron lattice.'],
  ['Statue of Liberty', '🗽', 204000, [4600, 1500, 1500], 6, 'shell', 0, 'Copper skin over an iron frame — hollow, so it floods and sinks.'],
  ['London Eye', '🎡', 2.1e6, [13500, 13500, 1000], 7.8, 'frame'], ['Wooden House', '🏠', 50000, [1200, 1000, 800], .4, 'box', 0, 'Wooden houses float off their foundations in floods.'],
  ['Stone Fountain', '⛲', 2000, [300, 300, 100], 2.4, 'open'], ['Stonehenge Stone', '🪨', 25000, [700, 210, 110], 2.6, 'long', '#9a9a9a'],
  ['Iceberg', '🧊', 1e9, [15000, 10000, 8000], .917, 'box', 0, 'Only about a tenth of an iceberg shows above the water.'],
  ['Oak Tree', '🌳', 2000, [1500, 800, 800], .75, 'long'], ['Palm Tree', '🌴', 500, [1500, 60, 60], .6, 'cyl'],
  // ---- vehicles & machines
  ['Falcon 9 Rocket Stage', '🚀', 25600, [4120, 370, 370], 2.7, 'shell'], ['Hubble Space Telescope', '🛰️', 11110, [1330, 420, 420], 2.7, 'shell'],
  ['Steam Locomotive', '🚂', 100000, [2000, 450, 300], 5, 'shell'], ['Bullet Train Car', '🚄', 45000, [2500, 370, 340], 3, 'shell'],
  ['Tram', '🚊', 30000, [2700, 350, 250], 3, 'shell'], ['Fire Engine', '🚒', 18000, [1000, 330, 250], 3, 'shell'],
  ['Delivery Truck', '🚚', 7500, [700, 300, 250], 2.5, 'shell'], ['Semi Truck', '🚛', 15000, [1600, 400, 255], 3, 'shell'],
  ['Formula 1 Car', '🏎️', 798, [560, 200, 95], 2, 'shell'], ['Helicopter', '🚁', 3000, [1600, 400, 300], 2.5, 'shell'],
  ['Cable Car Cabin', '🚠', 3000, [400, 250, 250], 2.7, 'shell'], ['Traffic Light', '🚦', 40, [120, 40, 30], 2.7, 'shell'],
  ['Steel Mailbox', '📫', 20, [120, 50, 40], 7.8, 'shell'], ['Filing Cabinet', '🗄️', 30, [130, 60, 45], 7.8, 'shell'],
  ['Slot Machine', '🎰', 100, [180, 60, 50], 3, 'shell'], ['Wheelchair', '🦽', 15, [100, 90, 65], 2.7, 'frame'],
  ['Airplane Seat', '💺', 10, [100, 50, 50], .5, 'box', 0, 'Plane seat cushions are designed to work as flotation devices.'],
  ['Parachute', '🪂', 10, [700, 500, 1], 1.14, 'sheet'],
  // ---- home, office & gadgets
  ['Umbrella (closed)', '☂️', .4, [90, 8, 8], 2, 'long'], ['Flip-Flop', '🩴', .1, [25, 10, 2], .3, 'flat'], ['Handbag', '👜', .8, [30, 25, 12], 0, 'box'],
  ['Safety Vest', '🦺', .3, [60, 50, 1], 1.38, 'sheet'], ['Sealed Envelope', '✉️', .02, [22, 11, .5], 0, 'flat'],
  ['Newspaper', '🗞️', .2, [58, 38, 1], 1.4, 'sheet', 0, 'Paper floats at first, then sinks once it soaks through.'],
  ['Desktop Computer', '🖥️', 8, [48, 45, 20], 2.5, 'shell'], ['Printer', '🖨️', 6, [45, 35, 20], 1.4, 'shell'],
  ['Computer Keyboard', '⌨️', .9, [45, 15, 3], 1.3, 'flat'], ['Computer Mouse', '🖱️', .1, [12, 6, 4], 0, 'box'],
  ['Camera', '📷', .7, [13, 10, 8], 1.2, 'box'], ['Video Camera', '📹', 1, [20, 10, 10], 1.1, 'box'], ['Film Projector', '📽️', 8, [40, 30, 30], 2, 'shell'],
  ['Film Clapperboard', '🎬', .5, [30, 27, 2], .7, 'flat'], ['Floppy Disk', '💾', .02, [9, 9, .3], 1.4, 'flat'], ['Radio', '📻', 2, [30, 15, 10], 0, 'box'],
  ['Telephone', '☎️', 1.5, [22, 20, 12], 0, 'box'], ['Alarm Clock', '⏰', .4, [15, 12, 6], 0, 'box'], ['Stopwatch', '⏱️', .1, [6, 6, 2], 0, 'flat'],
  ['Mantel Clock', '🕰️', 3, [35, 25, 15], .8, 'box'], ['Electric Plug', '🔌', .1, [10, 5, 3], 1.5, 'box'], ['Glass Window', '🪟', 15, [120, 90, 5], 2, 'flat'],
  ['Toilet Plunger', '🪠', .5, [60, 15, 15], .8, 'long'], ['Shower Head', '🚿', .5, [15, 8, 8], 4, 'blob'], ['Brass Compass', '🧭', .1, [6, 6, 2], 0, 'flat'],
  ['Telescope', '🔭', 3, [100, 15, 15], 0, 'cyl'], ['Pill', '💊', .0005, [2, .8, .8], 1.3, 'cyl'], ['Syringe', '💉', .01, [12, 1.5, 1.5], .9, 'cyl'],
  ['Fountain Pen', '🖋️', .03, [14, 1.3, 1.3], 0, 'cyl'], ['Ballpoint Pen', '🖊️', .01, [14, 1, 1], 0, 'cyl'], ['Pushpin', '📌', .001, [2, 1, 1], 2, 'blob'],
  ['Paint Palette', '🎨', .1, [30, 22, .5], .7, 'flat'], ['Nazar Amulet', '🧿', .02, [4, 4, .5], 2.5, 'flat'], ['Crossed Swords', '⚔️', 3, [100, 20, 4], 7.8, 'flat'],
  ['Round Bomb', '💣', 5, [15, 15, 15], 0, 'ball'], ['Concrete Block', '🧱', 15, [39, 19, 19], 2.3, 'open', '#a8a8a0'],
  ['Manhole Cover', '⚫', 50, [60, 60, 3], 7.2, 'flat', '#5a5f66'], ['Empty Open Bottle', '🍾', .4, [30, 8, 8], 2.5, 'open'],
  ['Can of Cola', '🥫', .383, [12.2, 6.6, 6.6], 1.02, 'cyl', '#e53935', 'In fresh water regular cola sinks and diet floats — salty seawater floats both.'],
  ['Can of Diet Cola', '🥫', .37, [12.2, 6.6, 6.6], .99, 'cyl', '#c3cad3'], ['Full Water Bottle', '🧴', .52, [21, 6.5, 6.5], .98, 'cyl', '#9ad0ff'],
  // ---- sports & games
  ['Golf Ball', '⚪', .046, [4.27, 4.27, 4.27], 0, 'ball', '#ffffff', 'Golf balls sink — which is why golf-course ponds are full of them.'],
  ['Bronze Medal', '🥉', .4, [8.5, 8.5, .7], 8.8, 'flat'], ['Silver Medal', '🥈', .5, [8.5, 8.5, .85], 10.4, 'flat'], ['Skis', '🎿', 3.5, [180, 10, 3], .9, 'flat'],
  ['Soccer Goal', '🥅', 40, [300, 200, 100], 2.7, 'frame'], ['Racing Flag', '🏁', .2, [100, 70, .1], 1.38, 'sheet'], ['Bowling Pin', '🎳', 1.5, [38, 12, 12], .9, 'cyl'],
  ['Yo-yo', '🪀', .06, [6, 6, 4], 0, 'blob'], ['Weighted Chess Pawn', '♟️', .03, [5, 3, 3], 1.3, 'blob'], ['Playing Card', '🃏', .002, [9, 6, .03], 1.2, 'flat'],
  ['Carp Streamer', '🎏', .1, [100, 30, 1], 1.14, 'sheet'],
  // ---- more food
  ['Carrot', '🥕', .07, [18, 3, 3], 1.04, 'cyl'], ['Lettuce', '🥬', .5, [25, 20, 20], .5, 'blob'], ['Flatbread', '🫓', .1, [25, 25, .5], .5, 'flat'],
  ['Cheese Wedge', '🧀', .5, [12, 10, 6], 1.08, 'box'], ['Meat on the Bone', '🍖', .5, [20, 8, 8], 1.1, 'blob'], ['Hamburger', '🍔', .25, [10, 10, 7], .6, 'blob'],
  ['French Fries', '🍟', .1, [12, 10, 6], .5, 'box'], ['Pizza Slice', '🍕', .15, [20, 12, 2], .85, 'flat'], ['Hot Dog', '🌭', .1, [18, 6, 5], .6, 'cyl'],
  ['Sandwich', '🥪', .2, [12, 12, 5], .5, 'box'], ['Taco', '🌮', .15, [15, 8, 6], .7, 'blob'], ['Green Salad', '🥗', .3, [18, 18, 8], .6, 'blob'],
  ['Rice Ball', '🍙', .1, [8, 7, 4], 1.12, 'blob'], ['Fried Shrimp', '🍤', .03, [10, 3, 2], .9, 'cyl'], ['Fish Cake', '🍥', .05, [5, 5, 2], 1.05, 'flat'],
  ['Mooncake', '🥮', .15, [8, 8, 4], 1.3, 'flat'], ['Dango', '🍡', .06, [12, 3, 3], 1.1, 'long'],
  ['Raw Dumpling', '🥟', .03, [6, 4, 3], 1.05, 'blob', 0, 'Raw dumplings sink; cooked ones puff up and float.'],
  ['Takeout Box', '🥡', .3, [12, 10, 10], .3, 'box'], ['Shaved Ice', '🍧', .2, [10, 10, 10], .9, 'blob'], ['Ice Cream Sundae', '🍨', .3, [12, 12, 10], .6, 'blob'],
  ['Shortcake', '🍰', .1, [8, 6, 6], .6, 'box'], ['Custard Flan', '🍮', .1, [7, 7, 4], 1.1, 'cyl'], ['Mate Gourd', '🧉', .15, [12, 8, 8], .4, 'blob'],
  // ---- more nature
  ['Four-Leaf Clover', '🍀', .0002, [3, 3, .05], .7, 'sheet'],
  ['Kelp', '🌿', 2, [300, 20, 2], .9, 'sheet', 0, 'Kelp has gas-filled bladders that float it up toward the light.'],
  // ---- more pop culture (canon sizes and weights)
  ['Wolverine', '🦸', 136, [160, 50, 30], 2.1, 'long', '#f2c12e', 'Canon: 136 kg thanks to his adamantium skeleton — he sinks like a stone.'],
  ['Spider-Man', '🕷️', 76, [178, 45, 25], .985, 'long', '#d84343', 'Canon: 1.78 m, 76 kg — an ordinary human body, so he floats.'],
  ['Batman (in armour)', '🦇', 125, [188, 55, 30], 1.15, 'long', '#2b2b2b'],
  ['Darth Vader', '🦹', 136, [202, 60, 35], 1.26, 'long', '#2b2b2b', 'Canon: 2.02 m, 136 kg — mostly armour and machinery.'],
  ['C-3PO', '🤖', 75, [167, 45, 30], 0, 'long', '#e8b84a', 'Canon: 1.67 m, 75 kg — a hollow metal body, so he floats.'],
  ['BB-8', '⚪', 18, [67, 67, 67], 0, 'ball', '#ff8a3d'],
  ['Doraemon', '🐱', 129.3, [129.3, 60, 60], .63, 'blob', '#3d9be9', 'Canon: 129.3 cm tall and 129.3 kg.'],
  ['Scooby-Doo', '🐕', 70, [150, 90, 50], .97, 'blob', '#a87b4a'], ['Snoopy', '🐶', 10, [60, 40, 25], .97, 'blob', '#ffffff'],
  ['Winnie the Pooh', '🧸', .5, [35, 25, 20], .2, 'blob', '#ffc531'],
  ['DeLorean (Back to the Future)', '🚗', 1233, [420, 186, 114], 3, 'shell', '#c0c6cc'], ['Herbie (VW Beetle)', '🚗', 800, [400, 155, 150], 2.5, 'shell', '#ffffff'],
  ['The Holy Grail', '🏆', .3, [12, 9, 9], .7, 'open', '#a8743f', 'Indiana Jones chose the plain wooden cup — and wood floats.'],
  ['Hogwarts Express Engine', '🚂', 124000, [2100, 400, 280], 5, 'shell', '#c0392b'],
  ['Minecraft Gold Block', '🟨', 19300, [100, 100, 100], 0, 'box', '#ffc531'], ['Minecraft Iron Block', '⬜', 7870, [100, 100, 100], 0, 'box', '#d0d4d8'],
  ['Minecraft Obsidian', '⬛', 2600, [100, 100, 100], 0, 'box', '#2a1b3d'], ['Minecraft Oak Planks', '🟫', 600, [100, 100, 100], 0, 'box', '#b08850'],
  ['Minecraft Ice Block', '🧊', 917, [100, 100, 100], 0, 'box'],
  ["Rubik's Cube", '🟧', .1, [5.7, 5.7, 5.7], 0, 'box'], ['LEGO Brick', '🧱', .0023, [3.2, 1.6, 1], 1.05, 'open', '#d84343'],
  ['Original Game Boy', '🎮', .22, [14.8, 9, 3.2], 0, 'box', '#c8c8c0'], ['Nintendo Switch', '🎮', .398, [23.9, 10.2, 1.4], 1.17, 'flat', '#e53935'],
  // ---- movies, comics & games (canon sizes and weights)
  ['Mjölnir', '🔨', 19.2, [40, 20, 12], 6, 'box', '#c3cad3'], ["Captain America's Shield", '🛡️', 5.4, [76, 76, 3], 3, 'flat', '#d84343'],
  ['The One Ring', '💍', .008, [2.2, 2.2, .3], 19.3, 'frame', '#ffc531'], ['Excalibur', '🗡️', 1.5, [100, 5, 1], 7.8, 'flat'],
  ['Heart of Te Fiti', '🟢', .1, [5, 4, 2], 2.95, 'flat'], ['Groot', '🌳', 200, [230, 60, 40], .6, 'long'],
  ['The Hulk', '🦸', 472, [244, 100, 60], 1.7, 'long', '#4caf50'], ['Santa Claus', '🎅', 130, [175, 60, 45], .97, 'long'],
  ['Godzilla', '🦖', 99634000, [11980, 4000, 3000], 1.47, 'long', '#4f7a4f', 'Toho: 119.8 m, 99,634 tonnes.'],
  ['King Kong', '🦍', 158000, [3160, 1500, 1000], .145, 'blob', 0, 'Kong: Skull Island — 31.6 m but only 158 tonnes, so he floats.'],
  ['Jaws', '🦈', 3000, [760, 180, 150], 1.04, 'cyl', '#7d8fa0'], ['R2-D2', '🤖', 32, [96, 60, 60], 0, 'cyl', '#5b8def'],
  ['The Titanic', '🚢', 52310000, [26900, 5300, 2800], 3, 'shell', '#3a3f4b', 'Its bow hit the seabed at roughly 10–15 m/s.'],
  ['Minecraft Dirt Block', '🟫', 1500, [100, 100, 100], 0, 'box'], ['Minecraft Diamond Block', '🟦', 3510, [100, 100, 100], 0, 'box', '#7ff0ff'],
  ['Minecraft TNT Block', '🟥', 1650, [100, 100, 100], 0, 'box'], ['Patrick Star', '⭐', .3, [20, 20, 4], 1.07, 'flat', '#ff9ecb'],
  ['SpongeBob', '🧽', .2, [10, 8, 3], 1.1, 'box', '#ffe14d', 'A soaked sea sponge — and he is 10 cm tall in the show.'],
  ['Lightsaber (switched off)', '🔦', 1, [28, 4, 4], 0, 'cyl', '#b0b8c4'],
  ['Optimus Prime', '🤖', 4300, [850, 300, 150], .54, 'long', '#d84343', 'Movie canon: 8.5 m, 4.3 tonnes — too light for his size to sink.'],
  ['Iron Man (suited up)', '🦾', 179, [185, 60, 35], 1.7, 'long', '#c0392b'],
  ['Sonic the Hedgehog', '🦔', 35, [100, 50, 40], 1.17, 'blob', '#3d6fd9', "Canon: 1 m, 35 kg — which is why Sonic can't swim."],
  ['Thanos', '🦸', 447, [201, 80, 45], 2.6, 'long', '#8e6bbf'], ['The Thing', '🪨', 227, [183, 70, 40], 2.5, 'long', '#e07a3d'],
  ['Baymax', '🤖', 34, [188, 100, 60], 0, 'blob', '#f4f6f8', 'An inflatable robot: 34 kg filled with air.'],
  ['Hello Kitty', '🐱', .6, [35, 25, 15], 0, 'blob', '#ffffff', 'Officially five apples tall and three apples heavy.'],
];

const ITEMS = ITEMS_RAW.map(([name, e, m, dims, rho, shape, c, note]) =>
  ({ name, e, m, dims: dims.map(x => x / 100).sort((a, b) => b - a), rho, shape, c: c || null, note: note || null }));
const makeVariant = b => ({ name: b.name, base: b, ...physics(b) });

if (typeof module !== 'undefined') module.exports = { ITEMS, SHAPES, MAXD, SINK_TIME, RHO_W, physics, makeVariant };
