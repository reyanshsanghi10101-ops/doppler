export const CAFE = {
  name: 'Doppler Coffee',
  address: 'G-21, Kamla Marg, C-Scheme, Jaipur 302001',
  hours: 'Open every day, 9 am to 10 pm',
  instagram: 'https://www.instagram.com/dopplercoffee',
  handle: '@dopplercoffee',
  maps: 'https://maps.app.goo.gl/2m7fUC7VQyR8QLBC8',
  tagline: 'coffee, conversations & slow life',
  cost: '₹800 for two',
  cuisines: 'Continental, fusion and desserts',
  seating: 'Indoor and courtyard seating',
}

export type MenuKey = 'brekkie' | 'snacks' | 'bowls' | 'breads' | 'pizzette' | 'me' | 'we' | 'soft' | 'tubbies' | 'counter' | 'bar' | 'addons'
export type Diet = 'veg' | 'vegan' | 'egg' | 'nv' | 'gf' | 'df' | 'eggless' | 'jain' | 'nuts' | 'seeds'
export type MenuItem = { name: string; note: string; price?: number | string; tag?: string; diet?: Diet[] }

export const MENU: { key: MenuKey; label: string; part: string; blurb: string; items: MenuItem[] }[] = [
  {
    key: 'brekkie', label: 'All Day Brekkie', part: 'Drip tray · warming up',
    blurb: 'Because your morning doesn’t always begin in the morning.',
    items: [
      { name: 'The Pink City Turkish Eggs', price: 550, diet: ['egg'], tag: 'Signature', note: 'Two poached eggs over beetroot-tinted hung yoghurt labneh, chilli oil, EVOO and sourdough toast. Bright, savoury, slow morning food done right. Prefer it less gooey? Swap to fried.' },
      { name: 'Amsterdam Brekkie Board', price: 850, diet: ['egg'], tag: 'Big one', note: 'Ok, deep breath. Grilled halloumi, avocado, potato rösti, butter-tossed mushrooms, Mathania chilli marmalade, chilli butter, sourdough, fresh fruit and a three-egg rolled French omelette. Takes you to dinner. Unless you’re a beast.' },
      { name: 'Eggs Your Way', price: '290–350', diet: ['egg'], note: 'Three local farm eggs with sourdough: scrambled, fried or poached ₹290 · French omelette ₹310 · cheese omelette ₹350 · desi masala omelette ₹310. Extra slice because life’s been rough? We got you. Unlike your ex.' },
      { name: 'Classic Shirred Eggs', price: 550, diet: ['egg'], note: 'French-style baked eggs, roasted peppers and onions in a creamy garlic cheese sauce, Goan chop masala, crunchy potato salli, toasted sourdough. Grandma-style comfort, straight out of the oven.' },
      { name: 'Avo Toast with Benefits', price: 610, diet: ['veg', 'nuts'], note: 'Sourdough, avocado, house nutty pesto, feta, balsamic, cherry tomatoes and a sauerkraut salad. Started as avocado toast. Then things escalated beautifully.' },
      { name: 'Burrata Shakshuka', price: 690, diet: ['veg'], note: 'San Marzano tomato and pepper stew, balsamic glaze, arugula, sourdough, topped with a creamy, oozy burrata instead of eggs.' },
      { name: 'Chia Pudding & Fresh Fruit Bowl', price: 560, diet: ['vegan', 'gf', 'nuts', 'seeds'], note: 'Chia, maple, house granola, coconut milk and cashew cream. A crunch-meets-creamy situation.' },
      { name: 'Berry Smoothie Bowl', price: 720, diet: ['vegan', 'nuts', 'df', 'seeds'], note: 'Mixed berry, banana, oats, soy milk, chia, house granola, agave. Served frozen & spoon-thick.' },
      { name: 'Green Smoothie Bowl', price: 610, diet: ['vegan', 'nuts', 'df'], note: 'Baby spinach, avocado, banana, mango, coconut milk, pineapple, tender coconut water, granola. A tropical summer escape.' },
      { name: 'Ragi Pancakes', price: 580, diet: ['veg', 'jain', 'nuts'], note: 'Ragi and wheat pancakes, cashew cream, tropical fruit, house granola, agave. Stacked AF. Like your day.' },
      { name: 'Fruity French Toast', price: 450, diet: ['egg', 'nuts'], note: 'Brioche, custard cream, berry coulis, fresh fruit, mint and maple. Probably sweeter than most people you know.' },
    ],
  },
  {
    key: 'snacks', label: 'Courtyard Snacks', part: 'Steam wand · hot',
    blurb: 'Don’t be afraid to get messy. Some things are meant to be felt, not fixed.',
    items: [
      { name: 'Podi-Podi Fries', price: 380, diet: ['veg'], tag: 'Must order', note: 'Hyderabad-inspired fries with a spicy, tangy rub you won’t stop picking at.' },
      { name: 'Truffle & Parmesan Fries', price: 480, diet: ['veg'], note: 'Golden fries tossed with parmesan and truffle. Dangerously easy to finish on your own.' },
      { name: 'Salted Fries', price: 310, diet: ['vegan', 'df'], note: 'The OG: golden, crispy, salty, done exactly the way they should be.' },
      { name: 'Manila Cigar Rolls', price: 510, diet: ['vegan', 'nuts'], note: 'Crisp rolls of firm tofu, veg and peanuts with lettuce, sour carrots and nam jim. Street-food energy, no unnecessary cheese.' },
      { name: 'Hot Chicken Strips', price: 560, diet: ['nv'], note: 'Crisp panko chicken with Naga miso sauce. Crunchy, spicy, perfect.' },
    ],
  },
  {
    key: 'bowls', label: 'Bowls', part: 'Cup rail · above',
    blurb: 'Warm, green or loaded. Need more rice? We understand.',
    items: [
      { name: 'Thai Curry & Rice Bowl', price: 680, diet: ['vegan', 'gf', 'df'], note: 'Chef’s green Thai curry with broccoli, baby corn, carrot, mushroom, cherry tomato and bok choy, with jasmine rice. Extra rice ₹80.' },
      { name: 'Rachel Green’s Salad', price: '380 / 420', diet: ['nuts'], note: 'Quinoa, chickpeas, cucumber, red onion, feta, parsley, lemon-mint dressing, pistachio, oranges. With paneer or chicken.' },
      { name: 'Burrito Bowl', price: '780 / 820', note: 'Guacamole, refried beans, coriander rice, jalapeño nachos, buttered corn, sour cream, cheddar, pico de gallo, house hot sauce. Chipotle cottage cheese or chipotle grilled chicken.' },
      { name: 'Grilled Chicken & Rocket Salad', price: 490, diet: ['nv', 'seeds'], note: 'Low-cal, protein-forward: grilled chicken, rocket, feta, cherry tomato, cucumber, pumpkin and sunflower seeds, olives, mustard dressing.' },
    ],
  },
  {
    key: 'breads', label: 'Between Breads', part: 'Portafilter · locked in',
    blurb: 'Big, messy, very difficult to eat gracefully.',
    items: [
      { name: 'The Doppler Melt', price: '470 / 510', tag: 'Signature', note: 'Dijon, cheddar, mozzarella and onion jam pressed into grilled focaccia, with fries. Chipotle paneer (mint ranch) or chicken (diablo mayo).' },
      { name: 'The Big Bean Burger', price: 580, diet: ['veg'], note: 'Beetroot, eggplant, tofu, quinoa and kidney bean patty, avocado crudo, diablo mayo, sour cream, cheese, house hot sauce, fries. Surprisingly serious for a veg burger.' },
      { name: 'Nashville Chicken Burger', price: 530, diet: ['nv'], note: 'Crispy chicken thigh in Nashville chilli oil, mint ranch, hot sauce, dill pickles, brioche, fries. Messy, spicy, deeply satisfying.' },
      { name: 'Cheese Toasties', price: '310–380', diet: ['veg'], note: 'Open-faced, gratinated sourdough: classic ₹310 · garlic butter ₹330 · spicy ₹350 · kimchi ₹380. Add two fried eggs ₹120 or bacon ₹180.' },
    ],
  },
  {
    key: 'pizzette', label: 'Pizzette', part: 'Group head · 8 inches',
    blurb: 'Eight-inchers on 48-hour fermented 00 flour. Basically, a couple of pizzas made a baby. Was it planned? We’ll never know.',
    items: [
      { name: 'OG Margherita Pizzette', price: 480, diet: ['veg'], note: 'Confit tomato sauce, buffalo mozzarella, fresh basil.' },
      { name: 'Loaded Vegetarian Pizzette', price: 690, diet: ['veg'], note: 'Artichoke, corn, olives, peppers, jalapeño, broccoli, cherry tomato, basil.' },
      { name: 'Cajun Cottage Cheese Pizzette', price: 450, diet: ['veg'], note: 'Cajun paneer, onion, mozzarella, jalapeño, oregano.' },
      { name: 'Peri Peri Chicken Pizzette', price: 550, diet: ['nv'], note: 'Peri peri chicken, onion, mozzarella, jalapeño, oregano.' },
      { name: 'Pepperoni Pizzette', price: 480, diet: ['nv'], note: 'Sizzling pork pepperoni, mozzarella, confit tomato.' },
      { name: 'Pizzette add-ons', price: '40–220', note: 'Jalapeño ₹40 · mozzarella ₹80 · paneer ₹70 · burrata ₹220 · Mathania chilli marmalade ₹80 · roast chicken ₹150 · bacon ₹180.' },
    ],
  },
  {
    key: 'me', label: 'Me Plates', part: 'Pressure gauge · solo',
    blurb: 'For your stomach, and your stomach alone. Someone guilt-tripping you into sharing? There’s a We Plate section.',
    items: [
      { name: 'Doppler Chicken Schnitzel', price: 580, diet: ['nv'], tag: 'Signature', note: 'Crispy breaded chicken, warm harissa cream, butter-tossed veg and skin-on fries. Serious nap potential afterwards.' },
      { name: '“Almost Spaghetti” in Tomato Caponata', price: 580, diet: ['veg'], note: 'Linguine, cherry tomato, peppers, capers, Kalamata, parmesan, basil. Add veggies ₹100 or parmesan ₹80.' },
      { name: 'Greek Gyros Plate', price: '570 / 610', note: 'Warm pita, Arabic pickles, garlic toum, tzatziki, jalapeño hummus, fries. Falafel or chicken. You will lick your fingers.' },
      { name: 'Open Face Potato “Roasti”', price: '450 / 490', diet: ['gf'], note: 'Crisp rösti layered with kimchi, melted cheddar, sour cream, arugula, parmesan. Cajun paneer or Cajun chicken.' },
      { name: 'Creamy Pesto Linguine', price: 660, diet: ['veg', 'nuts'], note: 'Basil pesto cream, charred bocconcini, Kalamata, parmesan, garlic bread. Add roast chicken ₹150 or bacon ₹180.' },
    ],
  },
  {
    key: 'we', label: 'We Plates', part: 'Cup warmer · to share',
    blurb: 'They’ll say no. Then they’ll take a bite. Then another. Then half your meal. Just get a We Plate already.',
    items: [
      { name: 'Crispy Parmigiana Eggplant', price: 750, diet: ['veg'], tag: 'Chef’s star', note: 'Cheese-filled eggplant fritters on red wine tomato sauce, rucola, truffle cheese, reduced balsamic, parmesan.' },
      { name: 'Burnt Ends Lasagna Roulade', price: '550 / 590', note: 'Rolled lasagna with tomato, béchamel and mozzarella, baked bubbling, with garlic bread, arugula, ricotta and balsamic. Veg or chicken.' },
      { name: 'Mezze Board', price: '550 / 590', note: 'Jalapeño hummus, garlic labneh, baba ganoush, toum, pickles, arugula, lavash and pita, with a sumac orange that owns the place. Falafel or grilled chicken.' },
      { name: 'Adana Mutton Tortilla Skewer', price: 890, diet: ['nv'], note: 'Layered tortilla and adana mutton keema, grilled crisp, chilli oil, tzatziki.' },
      { name: 'Lamb Pappardelle', price: 690, diet: ['nv'], note: 'House-made wide pasta with pulled lamb in tomato, parmesan and basil.' },
      { name: 'Fish n Chips with Tartare', price: 680, diet: ['nv', 'egg'], note: 'Beer-battered fish, greens, mushy peas, fries.' },
    ],
  },
  {
    key: 'soft', label: 'Soft Serve', part: 'Cup warmer · chilled',
    blurb: 'Swirls, but make them weird (in a good way).',
    items: [
      { name: 'Dolce Caprese aka Dua Lipa', price: 340, diet: ['veg', 'jain', 'gf', 'eggless'], tag: 'Weirdly excellent', note: 'Vanilla soft serve with EVOO, fresh basil and dry tomato sea salt. Clap the basil, tear it over, drizzle, sprinkle, trust the process.' },
      { name: '“Matchaffogato”', price: 240, diet: ['veg', 'eggless', 'jain', 'gf'], tag: 'Fan fave', note: 'Vanilla soft serve drowned in hot matcha. Warm and cold, bitter and sweet.' },
      { name: 'Cookie Crumble Soft Serve', price: 240, diet: ['veg', 'jain', 'eggless'], note: 'Chunks of the heavenly “Leviosa” chocolate chip cookie. Melty, chocolatey chaos.' },
      { name: 'Seasonal Fruit Trifle with Granola', price: 280, diet: ['veg', 'jain', 'nuts', 'eggless'], note: 'Vanilla swirl, seasonal fruit, caramel and our house granola (which we’re mildly obsessed with).' },
      { name: 'Chocolate Swirl', price: 270, diet: ['veg', 'jain', 'gf', 'eggless'], note: 'Rich, creamy, pure old-school joy.' },
      { name: 'Classic Vanilla Swirl', price: 185, diet: ['veg', 'jain', 'gf', 'eggless'], note: 'Silky smooth and nostalgic.' },
    ],
  },
  {
    key: 'tubbies', label: 'Tubbies', part: 'Side panel · Tiny Dessert Co',
    blurb: 'Tiny Dessert Co’s iconic tubs of soft cake, silky frosting and buttery crumble. Exclusively at Doppler in India. ₹399 each.',
    items: [
      { name: 'Dark Chocolate Sea Salt', price: 399, diet: ['veg', 'eggless', 'nuts'], note: 'Moist dark chocolate cake, silky frosting, cocoa nib and sea-salt crumble. Deep, rich, dangerously moreish.' },
      { name: 'French Vanilla & Lemon Curd', price: 399, diet: ['egg'], note: 'Vanilla sponge, French vanilla cream, bright lemon curd, buttery crumble. Endlessly scoopable.' },
      { name: 'Old School Pineapple', price: 399, diet: ['egg'], note: 'That childhood bakery pineapple pastry feeling. Gone too fast.' },
      { name: 'Fresh Mango & Vanilla', price: 399, diet: ['egg'], tag: 'Seasonal', note: 'Cloud-soft vanilla cake, fresh ripe mango, silky cream, buttery crumble.' },
      { name: 'Dark Chocolate & Seasonal Tropical Fruit', price: 399, diet: ['veg', 'eggless', 'nuts'], tag: 'Seasonal', note: 'Bold, messy and wildly addictive.' },
    ],
  },
  {
    key: 'counter', label: 'On the Counter', part: 'Pressure gauge · 9 bar',
    blurb: 'Grab-and-go bakes that disappear by evening.',
    items: [
      { name: 'Doppler Brookie', price: 120, diet: ['eggless'], tag: 'Signature', note: 'A warm, gooey collision of fudgy brownie and buttery chocolate-chip cookie. Very hard to stop at one.' },
      { name: 'Pain au Chocolat', price: 290, diet: ['egg'], note: 'Flaky, buttery, dark chocolate inside.' },
      { name: 'Croissant', price: 250, diet: ['egg'], note: 'Golden layers, made for dunking.' },
      { name: 'Madeleines (2 pcs)', price: 160, diet: ['egg'], note: 'Shell-shaped sponge with orange zest. Excellent with coffee.' },
      { name: 'Peach & Apple Swirl Cake Slice', price: 190, diet: ['egg', 'gf'], note: 'Gluten-free, moist, swirled with vanilla cream cheese.' },
    ],
  },
  {
    key: 'bar', label: 'Coffee & Lab', part: 'Group head · extraction',
    blurb: 'Espresso, slow bar, craft bar and the matcha lab. Drinks list coming soon; these are the ones people talk about.',
    items: [
      { name: 'The OG Doppler', note: 'The house coffee regulars ask for by name.', tag: 'Signature' },
      { name: 'Matcha Latte', note: 'Whisked to order. The drink reviewers can’t stop talking about.', tag: 'Most talked about' },
      { name: 'Tiramisu Latte', note: 'Espresso, mascarpone cream, cocoa. Dessert you can sip.' },
      { name: 'Spirulina Cloud', note: 'Blue-green, frothy, very photogenic.' },
      { name: 'Iced Mocha', note: 'Dark chocolate, double shot, a lot of ice.' },
      { name: 'Slow Bar Pour-over', note: 'Ask what beans are on the slow bar today.' },
    ],
  },
  {
    key: 'addons', label: 'Add Ons', part: 'Knobs & dials',
    blurb: 'Add literally anything you want except charisma. You’ve got enough of that already, you charming human, you.',
    items: [
      { name: 'Fresh & green', price: '40–280', note: 'Fresh fruits ₹120 · jalapeño ₹40 · creamy spinach ₹130 · sliced avocado ₹280 · sautéed mushrooms ₹65 · seasonal veg ₹100 · house pickles ₹50 · sauerkraut ₹80' },
      { name: 'Dairy & protein', price: '50–360', note: 'Butter ₹50 · burrata ₹220 · firm tofu ₹80 · paneer ₹70 · grilled halloumi ₹360 · shaved parmesan ₹80 · hard-boiled egg ₹60 · fried egg ₹70' },
      { name: 'Meat', price: '100–180', diet: ['nv'], note: 'Bacon (2 strips) ₹180 · pork pepperoni ₹120 · chicken sausage ₹100 · grilled chicken ₹150' },
      { name: 'On the side', price: '25–80', note: 'Chilli jam ₹25 · maple syrup ₹40 · hash brown ₹80 · toasted sourdough slice ₹60' },
    ],
  },
]

export const DIET_LABEL: Record<Diet, string> = { veg: 'Veg', vegan: 'Vegan', egg: 'Egg', nv: 'Non-veg', gf: 'GF', df: 'Dairy-free', eggless: 'Eggless', jain: 'Jain', nuts: 'Nuts', seeds: 'Seeds' }

/* ---------------- shop ---------------- */
export type Collection = 'coffee' | 'merch' | 'bakery'
export const COLLECTIONS: { key: Collection; label: string; blurb: string }[] = [
  { key: 'coffee', label: 'Coffee', blurb: 'The beans behind the bar, plus cold brew and drip bags for when you can’t make it in.' },
  { key: 'merch', label: 'Merch', blurb: 'Things to carry the café home in: cups, a tumbler, a tote, a tee and stickers.' },
  { key: 'bakery', label: 'Bakery & pantry', blurb: 'Brookies, granola and matcha for the kitchen at home.' },
]
export type Option = { name: string; values: string[]; prices?: Record<string, number> }
export type Product = {
  id: string; name: string; collection: Collection; notes: string; details: string[]
  price: number; options: Option[]; color: string; accent: string; label: string
}
/** Prices and products are placeholders until Doppler confirms the launch catalogue. */
export const PRODUCTS: Product[] = [
  {
    id: 'house', name: 'House espresso beans', collection: 'coffee', price: 650, color: '#2a211c', accent: '#e7dccb', label: 'Espresso',
    notes: 'The blend in every flat white at the bar.', details: ['Medium roast, chocolate and caramel', 'Roasted to order, shipped within 3 days', 'Ground for your brewer if you like'],
    options: [{ name: 'Size', values: ['250 g', '1 kg'], prices: { '250 g': 650, '1 kg': 2200 } }, { name: 'Grind', values: ['Whole bean', 'Espresso grind', 'Filter grind'] }],
  },
  {
    id: 'origin', name: 'Single-origin of the month', collection: 'coffee', price: 750, color: '#56633f', accent: '#efe6d6', label: 'Single origin',
    notes: 'A different farm every month, roasted light for the slow bar.', details: ['Light roast for pour-over and AeroPress', 'The farm and tasting notes come on the card inside', 'Small batch, gone when it’s gone'],
    options: [{ name: 'Grind', values: ['Whole bean', 'Filter grind', 'AeroPress grind'] }],
  },
  {
    id: 'coldbrew', name: 'Cold brew bottle', collection: 'coffee', price: 350, color: '#2a1308', accent: '#e6dccb', label: 'Cold brew',
    notes: 'Steeped for 18 hours. Pour it over ice and add milk if you like.', details: ['500 ml glass bottle', 'Keep it cold, best within 7 days', 'Jaipur delivery only'],
    options: [{ name: 'Pack', values: ['1 bottle', '3 bottles'], prices: { '1 bottle': 350, '3 bottles': 990 } }],
  },
  {
    id: 'drip', name: 'Drip bags', collection: 'coffee', price: 550, color: '#c4432a', accent: '#f4ebdc', label: 'Drip bags',
    notes: 'The house espresso, pre-ground in a paper filter you hang on a cup.', details: ['10 single-cup bags', 'Hot water, a cup, four minutes', 'Good for travel and the office'],
    options: [{ name: 'Box', values: ['10 bags'] }],
  },
  {
    id: 'cup', name: 'Doppler cup', collection: 'merch', price: 1150, color: '#f2eadd', accent: '#2a211c', label: 'Cup',
    notes: 'Hand-glazed stoneware, 200 ml.', details: ['Each one glazed by hand, so no two match', 'Dishwasher safe', 'The cup from the counter'],
    options: [{ name: 'Glaze', values: ['Natural', 'Charcoal'] }],
  },
  {
    id: 'tee', name: 'Doppler tee', collection: 'merch', price: 1200, color: '#56633f', accent: '#f2eadd', label: 'Tee',
    notes: 'Heavy cotton, the one the team wears.', details: ['240 gsm cotton', 'Relaxed fit', 'Printed in Jaipur'],
    options: [{ name: 'Size', values: ['S', 'M', 'L', 'XL'] }],
  },
  {
    id: 'tumbler', name: 'Doppler tumbler', collection: 'merch', price: 1450, color: '#e9e1d3', accent: '#2a211c', label: 'Tumbler',
    notes: 'A double-walled cup for the walk to work. Bring it in for your coffee.', details: ['350 ml, keeps it hot for hours', 'Fits under the group head at the bar', 'Leak-resistant sip lid'],
    options: [{ name: 'Colour', values: ['Natural', 'Charcoal'] }],
  },
  {
    id: 'tote', name: 'Canvas tote', collection: 'merch', price: 650, color: '#e8dfcd', accent: '#2a211c', label: 'Tote',
    notes: 'Heavy cotton canvas with the tree-ring mark, screen printed.', details: ['Fits a laptop and a bag of beans', 'Long handles for the shoulder', 'Printed in Jaipur'],
    options: [{ name: 'Size', values: ['One size'] }],
  },
  {
    id: 'stickers', name: 'Sticker pack', collection: 'merch', price: 150, color: '#c4432a', accent: '#f4ebdc', label: 'Stickers',
    notes: 'Five stickers for a laptop, a bottle or the back of a phone.', details: ['Matte vinyl, waterproof', 'Two round marks and three lines from the café', 'About 7 cm each'],
    options: [{ name: 'Pack', values: ['Pack of 5'] }],
  },
  {
    id: 'brookie', name: 'Brookie box', collection: 'bakery', price: 480, color: '#5a3824', accent: '#f2eadd', label: 'Brookies',
    notes: 'Warm, gooey, eggless. Jaipur delivery only.', details: ['Baked the morning it ships', 'Eggless', 'Best within 3 days'],
    options: [{ name: 'Box', values: ['Box of 4', 'Box of 8'], prices: { 'Box of 4': 480, 'Box of 8': 900 } }],
  },
  {
    id: 'granola', name: 'House granola', collection: 'bakery', price: 450, color: '#c9a77c', accent: '#2a211c', label: 'Granola',
    notes: 'The one from the chia bowl.', details: ['Oats, nuts, seeds and maple', 'Contains nuts', '300 g jar'],
    options: [{ name: 'Size', values: ['300 g'] }],
  },
  {
    id: 'matcha', name: 'Matcha tin', collection: 'bakery', price: 950, color: '#7d9a5a', accent: '#2a211c', label: 'Matcha',
    notes: 'The matcha the lab uses for the matcha latte and matchaffogato.', details: ['30 g tin', 'Ceremonial grade', 'Whisk with water at 80°C'],
    options: [{ name: 'Size', values: ['30 g'] }],
  },
]
export const variantKey = (p: Product, pick: Record<string, string>) => p.options.map((o) => pick[o.name] ?? o.values[0]).join(' · ')
export const variantPrice = (p: Product, variant: string) => {
  for (const o of p.options) if (o.prices) for (const v of variant.split(' · ')) if (o.prices[v] !== undefined) return o.prices[v]
  return p.price
}
export const FREE_SHIP = 1500
export const shippingFor = (subtotal: number, pin: string) => (subtotal >= FREE_SHIP ? 0 : pin.startsWith('302') ? 80 : 150)
export const COUPONS: { code: string; label: string; pct?: number; off?: number; min?: number }[] = [
  { code: 'SLOWLIFE10', label: '10% off your order', pct: 10 },
  { code: 'FIRSTBREW', label: '₹100 off orders over ₹800', off: 100, min: 800 },
]

/* ---------------- reservations ---------------- */
export type Space = {
  id: string; name: string; img: string; alt: string; blurb: string; mode: 'covers' | 'exclusive'
  capacity: number; minGuests: number; duration: number; leadHours: number; slots: string[]; days?: number[]; conditions: string[]
}
/** Sample rules. Doppler sets the real ones at kickoff. */
export const SPACES: Space[] = [
  {
    id: 'courtyard', name: 'Courtyard table', img: 'window-nook.jpg', alt: 'A window seat looking onto the courtyard plants', mode: 'covers',
    blurb: 'A table under the neem trees or by the windows. Walk-ins are still welcome; booking just holds one for you.',
    capacity: 24, minGuests: 1, duration: 90, leadHours: 1, slots: ['09:00', '11:00', '13:00', '15:00', '17:00', '19:00', '21:00'],
    conditions: ['We hold the table for 15 minutes', 'Up to 8 guests online; call for bigger groups'],
  },
  {
    id: 'screening', name: 'Screening room', img: 'screening.jpg', alt: 'The screening room', mode: 'exclusive',
    blurb: 'The room with the big screen and couches. Birthdays, watch parties, a quiet team offsite.',
    capacity: 12, minGuests: 4, duration: 180, leadHours: 24, slots: ['12:00', '16:00', '19:30'],
    conditions: ['Book at least a day ahead', 'Food and drinks ordered from the menu', 'Bring your own film on a laptop or USB'],
  },
  {
    id: 'lab', name: 'Coffee lab bench', img: 'coffee-lab.jpg', alt: 'Notes, a chalkboard menu and a staff t-shirt from a coffee lab night', mode: 'exclusive',
    blurb: 'A seat at the lab with a barista: a tasting flight and a chat about beans and brewing.',
    capacity: 6, minGuests: 1, duration: 60, leadHours: 24, slots: ['11:00', '15:00', '17:00'],
    conditions: ['Book at least a day ahead', 'A tasting flight per guest, paid at the café'],
  },
  {
    id: 'chefs-table', name: 'Chef’s Table', img: 'chef-pass.jpg', alt: 'The chef plating at the kitchen pass', mode: 'exclusive',
    blurb: 'A family-style dinner at the pass, cooked and served by the kitchen team. Fridays and Saturdays.',
    capacity: 10, minGuests: 4, duration: 150, leadHours: 48, slots: ['20:00'], days: [5, 6],
    conditions: ['Book at least two days ahead', 'Set menu; tell us about allergies when booking'],
  },
]
export const BOOK_DAYS_AHEAD = 30

/* ---------------- drops ---------------- */
export type Drop = { name: string; kind: string; when: string; img?: string; product?: string; space?: string; text: string }
export const DROPS: Drop[] = [
  { name: 'Doppler Coffee lab · beta night', kind: 'Experience', when: 'Most Thursdays', img: 'coffee-lab.jpg', space: 'lab', text: 'New drinks get tested on regulars before they reach the menu. Taste them first and tell the team what you think.' },
  { name: 'Chef’s Table', kind: 'Experience', when: 'Fridays and Saturdays', img: 'chef-pass.jpg', space: 'chefs-table', text: 'A family-style meal at the pass, for the people behind every plate and the community behind every meal.' },
  { name: 'Winter blend', kind: 'Limited coffee', when: 'Coming this season', img: 'espresso-sign.jpg', text: 'A seasonal espresso for the cold months. Small batch, gone when it’s gone.' },
  { name: 'Doppler tee', kind: 'Merch', when: 'Out now', product: 'tee', text: 'The heavy cotton tee the team wears behind the bar.' },
  { name: 'Tiny Dessert Co Tubbies', kind: 'Collaboration', when: 'Out now', img: 'pancakes.jpg', text: 'Tubs of soft cake, frosting and crumble from Tiny Dessert Co, exclusively at Doppler in India.' },
]

/* ---------------- careers ---------------- */
export const JOBS = [
  { id: 'barista', title: 'Barista', type: 'Full time', text: 'Pull shots on the La Marzocco, run the slow bar on busy weekends and help test drinks in the coffee lab.', want: ['A year behind a specialty bar, or a lot of curiosity', 'Comfort talking to guests about what’s in the cup', 'Weekend availability'] },
  { id: 'line-cook', title: 'Line cook', type: 'Full time', text: 'Cook the all-day menu, from Turkish eggs at 9 am to pizzette at 10 pm, and help on Chef’s Table nights.', want: ['Two years on a busy line', 'Clean, calm and organised', 'Interest in continental and fusion food'] },
  { id: 'floor-host', title: 'Floor host', type: 'Full or part time', text: 'Welcome guests, look after bookings and the courtyard, and keep the room running.', want: ['Warm with people', 'Good English and Hindi', 'Comfortable with a booking screen'] },
]

/* ---------------- contact ---------------- */
export const ROUTES = [
  { id: 'general', label: 'General enquiry', owner: 'Front of house' },
  { id: 'events', label: 'Events & spaces', owner: 'Events team' },
  { id: 'partnerships', label: 'Partnerships & collabs', owner: 'Partnerships' },
  { id: 'careers', label: 'Careers', owner: 'Hiring' },
] as const

export const FAQ: [string, string][] = [
  ['What are Doppler Coffee’s opening hours?', 'We’re open every day from 9 am to 10 pm, and the kitchen serves the full menu all day.'],
  ['Where is Doppler Coffee in Jaipur?', 'At G-21, Kamla Marg in C-Scheme, off Ashok Marg and a short walk from Bhagwandas Road and St. Xavier’s School.'],
  ['Do I need a reservation?', 'No. Walk-ins are welcome. Book if you want a courtyard table held, or for the screening room, the coffee lab or Chef’s Table.'],
  ['Is there vegan, gluten-free or Jain food?', 'Yes. The menu marks vegan, gluten-free, eggless and Jain dishes. Tell us about allergies when you order.'],
  ['How much does a meal cost?', 'Around ₹800 for two.'],
  ['Do you deliver coffee beans outside Jaipur?', 'Beans, cups and tees ship across India. Brookies are Jaipur only because they’re baked the morning they go out.'],
  ['Can I host an event at Doppler?', 'Yes. The screening room and the courtyard work for birthdays, launches and workshops. Use the Events & spaces form and the events team will reply.'],
]
