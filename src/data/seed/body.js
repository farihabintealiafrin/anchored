// Body, Home & Money templates. Everything is editable; prices are rough estimates to change.

const ex = (seedKey, name, focus, cue) => ({ seedKey, name, focus, cue, kneeFriendly: true });

export const EXERCISES = [
  ex('hipThrust', 'Hip thrusts', 'Glutes', 'Chin tucked, ribs down. Squeeze at the top for a breath.'),
  ex('rdl', 'Romanian deadlifts (RDLs)', 'Hamstrings & glutes', 'Soft knees, hips back, bar close to the legs.'),
  ex('cableKickback', 'Cable kickbacks', 'Glutes', 'Small lean forward, kick back from the hip, not the lower back.'),
  ex('seatedAbduction', 'Seated abduction', 'Outer glutes', 'Sit tall, push out slowly, control the way back.'),
  ex('gluteBridge', 'Glute bridges', 'Glutes', 'Feet flat, press through the heels, no arching.'),
  ex('deadBug', 'Dead bugs', 'Core', 'Lower back gently pressed down. Move slowly, breathe out.'),
  ex('pallof', 'Pallof press', 'Core (anti-rotation)', 'Stand side-on to the cable. Press out, resist the twist.'),
  ex('latPulldown', 'Lat pulldowns', 'Back', 'Pull elbows down to the ribs, chest proud.'),
  ex('seatedRow', 'Seated rows', 'Back', 'Shoulders down and back, squeeze between the shoulder blades.'),
  ex('stepUp', 'Step-ups (low box)', 'Glutes & legs', 'Low box only. Whole foot on the box, knee over the toes, no pain.'),
  ex('wallSit', 'Wall sits', 'Legs', 'Only as deep as feels kind to the knees. Stop at any pain.'),
].map((e, i) => ({ ...e, order: i }));

const set = (seedKey, sets = 3, reps = '10–12') => ({ exerciseSeed: seedKey, sets, reps });

export const WORKOUT_TEMPLATES = [
  {
    seedKey: 'nonFastingA', name: 'Non-fasting gym · Glutes & hamstrings', mode: 'nonFastingGym', order: 0,
    items: [set('hipThrust', 4, '8–10'), set('rdl'), set('cableKickback'), set('seatedAbduction'), set('deadBug', 3, '8 each side')],
  },
  {
    seedKey: 'nonFastingB', name: 'Non-fasting gym · Back, core & legs', mode: 'nonFastingGym', order: 1,
    items: [set('latPulldown'), set('seatedRow'), set('stepUp', 3, '8 each leg'), set('pallof', 3, '10 each side'), set('wallSit', 3, '30 s')],
  },
  {
    seedKey: 'fastingEvening', name: 'Fasting + evening gym · Gentle full body', mode: 'fastingEveningGym', order: 2,
    items: [set('gluteBridge', 3, '12'), set('seatedAbduction', 2, '12'), set('latPulldown', 2, '10'), set('pallof', 2, '10 each side'), set('deadBug', 2, '8 each side')],
  },
];

// The Period / low-energy floor: 10 minutes, counts as done.
export const FLOOR_ROUTINE = [
  { name: 'Slow breathing, lying down', minutes: 1 },
  { name: 'Cat–cow', minutes: 1 },
  { name: "Child's pose", minutes: 1 },
  { name: 'Figure-four hip stretch, each side', minutes: 2 },
  { name: 'Hip flexor stretch, kneeling on a cushion, each side', minutes: 2 },
  { name: 'Supine twist, each side', minutes: 1 },
  { name: 'Gentle glute bridges', minutes: 1 },
  { name: 'Legs up the wall', minutes: 1 },
];

export const GROCERY_CATEGORIES = ['Produce', 'Protein', 'Pantry & Grains', 'Dairy & Alternatives', 'Spices', 'Other'];

const ing = (name, qty, unit, category, cost) => ({ name, qty, unit, category, cost });

// Recipe categories for the library filter. "Mains" covers lunch and dinner.
export const RECIPE_CATEGORIES = ['Breakfast', 'Mains', 'Soups & dals', 'Salads & bowls', 'Snacks', 'Sweet treats', 'Drinks'];
// Gentle labels for what a recipe is good for. General food ideas, never medical advice.
export const RECIPE_TAGS = ['High-protein', 'High-fibre', 'Skin-friendly', 'Omega-3', 'Dairy-free', 'Quick', 'Batch-friendly'];

// Recipes: protein per serving and costs are rough estimates. Edit them to your own kitchen.
// `instructions` holds one step per line. Seeds add these to recipes she already has, only if empty.
export const RECIPES = [
  {
    seedKey: 'chickpeaOatBars', name: 'Chickpea-oat bars', category: 'Snacks', servings: 6, protein: 9, lowGI: true, prep: 'Soak and boil chickpeas', tags: ['High-fibre', 'Batch-friendly', 'Dairy-free'],
    ingredients: [ing('Chickpeas (dry)', 200, 'g', 'Pantry & Grains', 60), ing('Rolled oats', 150, 'g', 'Pantry & Grains', 90), ing('Eggs', 2, 'pcs', 'Protein', 30), ing('Dates', 60, 'g', 'Produce', 60), ing('Cinnamon', 1, 'tsp', 'Spices', 5)],
    instructions: 'Soak the chickpeas overnight, then boil until very soft (or use 400 g cooked).\nHeat the oven to 180 °C and line a small tray.\nBlend the chickpeas, pitted dates, eggs and cinnamon until smooth.\nStir in the oats and press the mix into the tray, about 2 cm thick.\nBake 25–30 minutes until firm and golden at the edges.\nCool fully, cut into 6 bars and keep in the fridge for up to 4 days.',
  },
  {
    seedKey: 'quinoaCrepes', name: 'Quinoa crepes', category: 'Breakfast', servings: 2, protein: 12, lowGI: true, prep: 'Soak quinoa overnight', tags: ['High-protein', 'Dairy-free'],
    ingredients: [ing('Quinoa', 100, 'g', 'Pantry & Grains', 120), ing('Eggs', 2, 'pcs', 'Protein', 30), ing('Onion', 1, 'pcs', 'Produce', 10), ing('Green chilli', 2, 'pcs', 'Produce', 3)],
    instructions: 'Rinse and soak the quinoa overnight, then drain.\nBlend with the eggs and about 120 ml water into a pourable batter. Add salt.\nStir in finely chopped onion and green chilli.\nHeat a non-stick pan with a few drops of oil and pour in a thin ladleful.\nCook 2 minutes, flip, and cook 1 more minute.\nServe with cucumber or a little chutney.',
  },
  {
    seedKey: 'lentilWraps', name: 'Red lentil wraps', category: 'Mains', servings: 2, protein: 14, lowGI: true, prep: 'Soak red lentils for 2 hours', tags: ['High-fibre'],
    ingredients: [ing('Red lentils (masoor)', 120, 'g', 'Pantry & Grains', 25), ing('Cucumber', 1, 'pcs', 'Produce', 20), ing('Tomato', 2, 'pcs', 'Produce', 20), ing('Yogurt (plain)', 100, 'g', 'Dairy & Alternatives', 30), ing('Cumin', 1, 'tsp', 'Spices', 3)],
    instructions: 'Soak the lentils for 2 hours, drain, and blend with 150 ml water, cumin and salt.\nCook thin wraps in a lightly oiled non-stick pan, about 2 minutes a side.\nDice the cucumber and tomato; season with salt, pepper and lemon.\nSpread a spoon of yogurt on each wrap, add the salad and roll up.\nFor dairy-free, swap the yogurt for mashed chickpeas with lemon.',
  },
  {
    seedKey: 'eggBhurji', name: 'Egg bhurji', category: 'Breakfast', servings: 1, protein: 19, lowGI: true, prep: '', tags: ['High-protein', 'Quick', 'Dairy-free'],
    ingredients: [ing('Eggs', 3, 'pcs', 'Protein', 45), ing('Onion', 1, 'pcs', 'Produce', 10), ing('Tomato', 1, 'pcs', 'Produce', 10), ing('Turmeric', 0.5, 'tsp', 'Spices', 2)],
    instructions: 'Warm 1 tsp oil and soften the chopped onion for 3 minutes.\nAdd the tomato, turmeric and a pinch of salt; cook until soft.\nPour in the beaten eggs and stir gently on low heat until just set.\nFinish with coriander. Lovely with a small brown roti or sautéed greens.',
  },
  {
    seedKey: 'chickenVeg', name: 'Grilled chicken + vegetables', category: 'Mains', servings: 2, protein: 32, lowGI: true, prep: 'Marinate the chicken', tags: ['High-protein', 'Dairy-free'],
    ingredients: [ing('Chicken breast', 300, 'g', 'Protein', 150), ing('Mixed vegetables', 300, 'g', 'Produce', 60), ing('Lemon', 1, 'pcs', 'Produce', 10), ing('Black pepper', 1, 'tsp', 'Spices', 3), ing('Olive oil', 1, 'tbsp', 'Pantry & Grains', 15)],
    instructions: 'Marinate the chicken with lemon juice, pepper, salt and half the oil (30 minutes or overnight).\nCut the vegetables into even pieces and toss with the rest of the oil.\nGrill or pan-sear the chicken 5–6 minutes a side until cooked through.\nRoast or stir-fry the vegetables until tender with a little bite.\nRest the chicken 5 minutes, slice, and serve together.',
  },
  {
    seedKey: 'fishCurry', name: 'Fish curry (light oil)', category: 'Mains', servings: 3, protein: 24, lowGI: true, prep: 'Clean and marinate the fish', tags: ['High-protein', 'Dairy-free'],
    ingredients: [ing('Rui fish', 500, 'g', 'Protein', 200), ing('Onion', 2, 'pcs', 'Produce', 20), ing('Tomato', 2, 'pcs', 'Produce', 20), ing('Turmeric', 1, 'tsp', 'Spices', 3), ing('Mustard oil', 1, 'tbsp', 'Pantry & Grains', 10)],
    instructions: 'Rub the fish with turmeric and salt and leave 15 minutes.\nSear the pieces lightly in half the oil, 2 minutes a side, then set aside.\nIn the same pan, soften the onion, then add tomato and a little chilli and cook down.\nAdd about 250 ml water, bring to a simmer and slide the fish back in.\nCover and cook 8–10 minutes. Finish with green chilli and coriander.',
  },
  {
    seedKey: 'dalBrownRice', name: 'Dal + brown rice', category: 'Soups & dals', servings: 3, protein: 13, lowGI: true, prep: 'Cook a pot of dal', tags: ['High-fibre', 'Batch-friendly', 'Dairy-free'],
    ingredients: [ing('Red lentils (masoor)', 150, 'g', 'Pantry & Grains', 30), ing('Brown rice', 250, 'g', 'Pantry & Grains', 50), ing('Onion', 1, 'pcs', 'Produce', 10), ing('Turmeric', 1, 'tsp', 'Spices', 3), ing('Cumin', 1, 'tsp', 'Spices', 3)],
    instructions: 'Rinse the brown rice and cook with 2.5 times the water for about 35 minutes.\nRinse the lentils and simmer with 600 ml water, turmeric and salt for 20 minutes.\nIn a small pan, warm 1 tsp oil, add cumin and sliced onion until golden.\nPour this tarka over the dal and stir.\nServe a cup of rice with a generous bowl of dal and some greens.',
  },
  {
    seedKey: 'yogurtBowl', name: 'Greek-style yogurt bowl', category: 'Breakfast', servings: 1, protein: 15, lowGI: true, prep: 'Strain yogurt overnight', tags: ['High-protein', 'Quick'],
    ingredients: [ing('Yogurt (plain)', 250, 'g', 'Dairy & Alternatives', 70), ing('Banana', 1, 'pcs', 'Produce', 10), ing('Chia seeds', 1, 'tbsp', 'Pantry & Grains', 15), ing('Peanuts', 20, 'g', 'Pantry & Grains', 8)],
    instructions: 'Strain the yogurt in a cloth over a bowl in the fridge overnight.\nSpoon it into a bowl and top with sliced banana.\nSprinkle the chia seeds and roughly chopped peanuts.\nAdd cinnamon if you like. Skip the sugar; the banana is sweet enough.',
  },
  // Added later: PCOS-friendly, steady-energy and skin-friendly ideas (low-GI, fibre, protein, zinc, omega-3).
  {
    seedKey: 'moongChilla', name: 'Moong dal chilla', category: 'Breakfast', servings: 2, protein: 14, lowGI: true, prep: 'Soak moong dal overnight', tags: ['High-protein', 'High-fibre', 'Dairy-free'],
    ingredients: [ing('Moong dal (yellow)', 120, 'g', 'Pantry & Grains', 30), ing('Ginger', 1, 'tsp', 'Produce', 3), ing('Green chilli', 1, 'pcs', 'Produce', 2), ing('Spinach (palong)', 60, 'g', 'Produce', 10), ing('Cumin', 0.5, 'tsp', 'Spices', 2)],
    instructions: 'Soak the moong dal overnight (or at least 3 hours) and drain.\nBlend with ginger, green chilli, cumin, salt and a little water into a thick batter.\nStir in finely chopped spinach.\nSpread a ladleful thinly on a hot, lightly oiled pan.\nCook 2–3 minutes until the edges lift, flip and cook 1 more minute.\nServe with mint chutney or a boiled egg on the side.',
  },
  {
    seedKey: 'eggMuffins', name: 'Spinach & mushroom egg muffins', category: 'Breakfast', servings: 3, protein: 13, lowGI: true, prep: 'Bake a tray of egg muffins', tags: ['High-protein', 'Batch-friendly', 'Dairy-free'],
    ingredients: [ing('Eggs', 6, 'pcs', 'Protein', 90), ing('Spinach (palong)', 100, 'g', 'Produce', 15), ing('Mushrooms', 100, 'g', 'Produce', 60), ing('Onion', 1, 'pcs', 'Produce', 10), ing('Black pepper', 0.5, 'tsp', 'Spices', 2)],
    instructions: 'Heat the oven to 180 °C and oil a 6-hole muffin tin (or use paper cases).\nSauté the onion, mushrooms and spinach for 4 minutes and let them cool a little.\nBeat the eggs with salt and pepper, then stir in the vegetables.\nPour into the tin and bake 18–20 minutes until set.\nKeep in the fridge up to 4 days; warm for 30 seconds before eating.',
  },
  {
    seedKey: 'overnightOats', name: 'Cinnamon overnight oats with chia', category: 'Breakfast', servings: 1, protein: 12, lowGI: true, prep: 'Soak tomorrow\'s oats', tags: ['High-fibre', 'Quick'],
    ingredients: [ing('Rolled oats', 50, 'g', 'Pantry & Grains', 30), ing('Chia seeds', 1, 'tbsp', 'Pantry & Grains', 15), ing('Milk or soy milk', 200, 'ml', 'Dairy & Alternatives', 25), ing('Peanut butter', 1, 'tbsp', 'Pantry & Grains', 20), ing('Apple or guava', 1, 'pcs', 'Produce', 30), ing('Cinnamon', 0.5, 'tsp', 'Spices', 2)],
    instructions: 'In a jar, stir together the oats, chia seeds, cinnamon and milk.\nCover and leave in the fridge overnight.\nIn the morning, stir again and add a splash of milk if it is too thick.\nTop with chopped apple or guava and the peanut butter.\nSoy milk keeps it dairy-free.',
  },
  {
    seedKey: 'shorsheFish', name: 'Mustard steamed fish (shorshe, light oil)', category: 'Mains', servings: 3, protein: 22, lowGI: true, prep: 'Grind the mustard paste', tags: ['High-protein', 'Omega-3', 'Skin-friendly', 'Dairy-free'],
    ingredients: [ing('Oily fish (ilish, pabda or sardine)', 400, 'g', 'Protein', 320), ing('Mustard seeds', 2, 'tbsp', 'Spices', 10), ing('Green chilli', 3, 'pcs', 'Produce', 4), ing('Turmeric', 0.5, 'tsp', 'Spices', 2), ing('Mustard oil', 2, 'tsp', 'Pantry & Grains', 8)],
    instructions: 'Soak the mustard seeds 15 minutes, then grind with a green chilli, salt and a little water to a paste.\nRub the fish with turmeric and salt.\nIn a steel tiffin box or bowl, coat the fish in the paste, add slit chillies and drizzle the oil.\nCover tightly and steam over simmering water for 15–18 minutes.\nServe with brown rice and a green vegetable.',
  },
  {
    seedKey: 'soyaCurry', name: 'Soya chunk & pea curry', category: 'Mains', servings: 3, protein: 20, lowGI: true, prep: 'Soak soya chunks', tags: ['High-protein', 'High-fibre', 'Dairy-free', 'Batch-friendly'],
    ingredients: [ing('Soya chunks', 100, 'g', 'Protein', 40), ing('Green peas', 150, 'g', 'Produce', 40), ing('Onion', 2, 'pcs', 'Produce', 20), ing('Tomato', 2, 'pcs', 'Produce', 20), ing('Ginger-garlic paste', 1, 'tbsp', 'Spices', 10), ing('Garam masala', 0.5, 'tsp', 'Spices', 3)],
    instructions: 'Soak the soya chunks in hot salted water for 10 minutes, then squeeze them dry.\nSoften the onion in 2 tsp oil, add ginger-garlic paste and cook 1 minute.\nAdd tomato, turmeric, chilli and salt; cook until it turns jammy.\nAdd the soya chunks, peas and 250 ml water; simmer 12 minutes.\nFinish with garam masala and coriander.',
  },
  {
    seedKey: 'chanaMasala', name: 'Light chana masala', category: 'Mains', servings: 3, protein: 12, lowGI: true, prep: 'Soak and boil chickpeas', tags: ['High-fibre', 'Dairy-free', 'Batch-friendly'],
    ingredients: [ing('Chickpeas (dry)', 200, 'g', 'Pantry & Grains', 60), ing('Onion', 2, 'pcs', 'Produce', 20), ing('Tomato', 3, 'pcs', 'Produce', 30), ing('Ginger-garlic paste', 1, 'tbsp', 'Spices', 10), ing('Cumin', 1, 'tsp', 'Spices', 3)],
    instructions: 'Soak the chickpeas overnight and boil until soft (or use 450 g cooked).\nToast the cumin in 2 tsp oil, add onion and cook until golden.\nAdd ginger-garlic paste, then tomato, turmeric, chilli and salt; cook down.\nAdd the chickpeas and 200 ml of their cooking water; simmer 15 minutes, mashing a few.\nFinish with lemon and coriander. Good with brown rice or a salad.',
  },
  {
    seedKey: 'veggieKhichuri', name: 'Brown rice & lentil vegetable khichuri', category: 'Mains', servings: 4, protein: 13, lowGI: true, prep: 'Chop khichuri vegetables', tags: ['High-fibre', 'Batch-friendly', 'Dairy-free'],
    ingredients: [ing('Brown rice', 150, 'g', 'Pantry & Grains', 30), ing('Moong dal (yellow)', 150, 'g', 'Pantry & Grains', 35), ing('Mixed vegetables', 300, 'g', 'Produce', 60), ing('Ginger', 1, 'tsp', 'Produce', 3), ing('Turmeric', 1, 'tsp', 'Spices', 3), ing('Bay leaf', 2, 'pcs', 'Spices', 2)],
    instructions: 'Rinse the rice and dal and soak them together for 30 minutes.\nWarm 2 tsp oil with bay leaves, cumin and ginger.\nAdd the vegetables (pumpkin, beans, carrot, cauliflower) and stir 3 minutes.\nAdd the rice, dal, turmeric, salt and 1.2 litres of water.\nSimmer, covered, for 35–40 minutes, stirring now and then, until soft and porridge-like.\nServe with a boiled egg for extra protein.',
  },
  {
    seedKey: 'cauliflowerRiceStirFry', name: 'Cauliflower rice & egg stir-fry', category: 'Mains', servings: 2, protein: 16, lowGI: true, prep: 'Grate a cauliflower', tags: ['High-protein', 'Quick', 'Dairy-free'],
    ingredients: [ing('Cauliflower', 1, 'pcs', 'Produce', 50), ing('Eggs', 3, 'pcs', 'Protein', 45), ing('Carrot', 1, 'pcs', 'Produce', 10), ing('Spring onion', 3, 'pcs', 'Produce', 10), ing('Soy sauce', 1, 'tbsp', 'Pantry & Grains', 8)],
    instructions: 'Grate the cauliflower or pulse it in a blender until rice-sized.\nScramble the eggs in a little oil, then set aside.\nStir-fry the grated carrot and the white part of the spring onion for 2 minutes.\nAdd the cauliflower and cook 4–5 minutes on high heat.\nStir in the eggs, soy sauce and the green spring onion. Season and serve.',
  },
  {
    seedKey: 'chickenGingerSoup', name: 'Chicken, ginger & vegetable soup', category: 'Soups & dals', servings: 3, protein: 22, lowGI: true, prep: 'Make a pot of soup', tags: ['High-protein', 'Dairy-free', 'Batch-friendly'],
    ingredients: [ing('Chicken (bone-in)', 400, 'g', 'Protein', 150), ing('Ginger', 1, 'tbsp', 'Produce', 5), ing('Garlic', 4, 'cloves', 'Produce', 5), ing('Carrot', 2, 'pcs', 'Produce', 20), ing('Papaya (green) or bottle gourd', 200, 'g', 'Produce', 20), ing('Black pepper', 1, 'tsp', 'Spices', 3)],
    instructions: 'Put the chicken in a pot with 1.5 litres of water, sliced ginger, garlic and salt.\nBring to a boil, skim, then simmer gently for 25 minutes.\nAdd the carrot and gourd and simmer 10 more minutes.\nLift out the chicken, shred the meat and return it to the pot.\nSeason with black pepper and lemon. Keeps 3 days in the fridge.',
  },
  {
    seedKey: 'palongDal', name: 'Masoor dal with spinach', category: 'Soups & dals', servings: 3, protein: 12, lowGI: true, prep: '', tags: ['High-fibre', 'Dairy-free', 'Quick'],
    ingredients: [ing('Red lentils (masoor)', 150, 'g', 'Pantry & Grains', 30), ing('Spinach (palong)', 200, 'g', 'Produce', 25), ing('Garlic', 3, 'cloves', 'Produce', 4), ing('Tomato', 1, 'pcs', 'Produce', 10), ing('Turmeric', 1, 'tsp', 'Spices', 3)],
    instructions: 'Rinse the lentils and simmer with 700 ml water, turmeric and salt for 15 minutes.\nAdd the chopped tomato and spinach and cook 5 more minutes.\nIn a small pan, fry sliced garlic in 1 tsp oil until golden.\nPour over the dal, stir and serve with brown rice or on its own as soup.',
  },
  {
    seedKey: 'chickpeaSalad', name: 'Chickpea, cucumber & herb salad', category: 'Salads & bowls', servings: 2, protein: 11, lowGI: true, prep: 'Boil chickpeas', tags: ['High-fibre', 'Dairy-free', 'Quick'],
    ingredients: [ing('Chickpeas (dry)', 120, 'g', 'Pantry & Grains', 36), ing('Cucumber', 1, 'pcs', 'Produce', 20), ing('Tomato', 2, 'pcs', 'Produce', 20), ing('Onion', 1, 'pcs', 'Produce', 10), ing('Lemon', 1, 'pcs', 'Produce', 10), ing('Pumpkin seeds', 1, 'tbsp', 'Pantry & Grains', 20)],
    instructions: 'Use boiled chickpeas (about 300 g cooked), cooled.\nDice the cucumber, tomato and onion small.\nToss everything with lemon juice, salt, pepper, chaat masala and coriander or mint.\nTop with pumpkin seeds for crunch (and zinc).\nKeeps well in a box for lunch the next day.',
  },
  {
    seedKey: 'sproutedMoong', name: 'Sprouted moong chaat', category: 'Salads & bowls', servings: 2, protein: 9, lowGI: true, prep: 'Sprout moong beans (2 days ahead)', tags: ['High-fibre', 'Dairy-free', 'Skin-friendly'],
    ingredients: [ing('Whole moong (green)', 100, 'g', 'Pantry & Grains', 25), ing('Onion', 1, 'pcs', 'Produce', 10), ing('Tomato', 1, 'pcs', 'Produce', 10), ing('Lemon', 1, 'pcs', 'Produce', 10), ing('Chaat masala', 0.5, 'tsp', 'Spices', 3)],
    instructions: 'Soak the moong overnight, drain, and keep covered with a damp cloth for 1–2 days until they sprout.\nSteam the sprouts for 3–4 minutes so they are tender but crunchy.\nMix with chopped onion, tomato, green chilli and coriander.\nSeason with lemon, salt and chaat masala and eat fresh.',
  },
  {
    seedKey: 'chickenTikkaBowl', name: 'Chicken tikka salad bowl', category: 'Salads & bowls', servings: 2, protein: 30, lowGI: true, prep: 'Marinate tikka chicken', tags: ['High-protein'],
    ingredients: [ing('Chicken breast', 300, 'g', 'Protein', 150), ing('Yogurt (plain)', 80, 'g', 'Dairy & Alternatives', 25), ing('Tikka spice mix', 1, 'tbsp', 'Spices', 10), ing('Lettuce or cabbage', 200, 'g', 'Produce', 30), ing('Cucumber', 1, 'pcs', 'Produce', 20), ing('Lemon', 1, 'pcs', 'Produce', 10)],
    instructions: 'Marinate the chicken pieces in yogurt, tikka spices, lemon and salt (1 hour or overnight).\nCook on a hot pan or under a grill for 10–12 minutes, turning, until charred and cooked through.\nShred the lettuce or cabbage and slice the cucumber.\nPile the chicken over the salad and finish with lemon and mint.\nDairy-free: marinate in lemon, garlic and spices only.',
  },
  {
    seedKey: 'chanaSeedMix', name: 'Roasted chana & pumpkin seed mix', category: 'Snacks', servings: 6, protein: 8, lowGI: true, prep: 'Pack snack boxes', tags: ['High-protein', 'Skin-friendly', 'Dairy-free', 'Batch-friendly'],
    ingredients: [ing('Roasted chana', 150, 'g', 'Pantry & Grains', 40), ing('Pumpkin seeds', 50, 'g', 'Pantry & Grains', 80), ing('Peanuts', 50, 'g', 'Pantry & Grains', 20), ing('Chaat masala', 1, 'tsp', 'Spices', 3)],
    instructions: 'Dry-roast the pumpkin seeds and peanuts in a pan for 3–4 minutes until fragrant.\nMix with the roasted chana and chaat masala.\nCool and divide into 6 small boxes or bags, about a handful each.\nKeeps for 2 weeks in an airtight jar.',
  },
  {
    seedKey: 'applePB', name: 'Apple slices with peanut butter & cinnamon', category: 'Snacks', servings: 1, protein: 5, lowGI: true, prep: '', tags: ['Quick', 'Dairy-free'],
    ingredients: [ing('Apple', 1, 'pcs', 'Produce', 40), ing('Peanut butter', 1, 'tbsp', 'Pantry & Grains', 20), ing('Cinnamon', 0.25, 'tsp', 'Spices', 1)],
    instructions: 'Slice the apple into thin wedges.\nSpread or dip with peanut butter.\nDust with cinnamon. A small, steady afternoon snack.',
  },
  {
    seedKey: 'chiaPudding', name: 'Coconut chia pudding with mango', category: 'Sweet treats', servings: 2, protein: 5, lowGI: true, prep: 'Set chia pudding', tags: ['High-fibre', 'Dairy-free'],
    ingredients: [ing('Chia seeds', 4, 'tbsp', 'Pantry & Grains', 60), ing('Coconut milk (light)', 250, 'ml', 'Dairy & Alternatives', 60), ing('Mango', 0.5, 'pcs', 'Produce', 30), ing('Cinnamon', 0.25, 'tsp', 'Spices', 1)],
    instructions: 'Stir the chia seeds into the coconut milk with cinnamon and a pinch of salt.\nWait 5 minutes, stir again so it doesn\'t clump, then chill for at least 3 hours.\nSpoon into two glasses and top with diced mango.\nSmall portions of fruit keep it gentle on blood sugar.',
  },
  {
    seedKey: 'stuffedDates', name: 'Almond-stuffed dates with dark chocolate', category: 'Sweet treats', servings: 4, protein: 3, lowGI: false, prep: '', tags: ['Dairy-free', 'Quick'],
    ingredients: [ing('Dates', 8, 'pcs', 'Produce', 60), ing('Almonds', 8, 'pcs', 'Pantry & Grains', 30), ing('Dark chocolate (70%+)', 30, 'g', 'Pantry & Grains', 80)],
    instructions: 'Slit each date and remove the stone.\nPress an almond inside each one.\nMelt the chocolate gently and drizzle over, then chill 10 minutes.\nTwo dates is a sweet, satisfying treat after a meal.',
  },
  {
    seedKey: 'spearmintTea', name: 'Spearmint & ginger tea', category: 'Drinks', servings: 2, protein: 0, lowGI: true, prep: '', tags: ['Quick', 'Dairy-free'],
    ingredients: [ing('Spearmint leaves (or tea bags)', 2, 'tbsp', 'Produce', 20), ing('Ginger', 1, 'tsp', 'Produce', 3), ing('Lemon', 0.5, 'pcs', 'Produce', 5)],
    instructions: 'Bring 500 ml water to a boil with thin slices of ginger.\nTurn off the heat, add the spearmint and cover for 5–7 minutes.\nStrain, add a squeeze of lemon, and sip warm or chilled.\nA gentle swap for a sweet milk tea.',
  },
  {
    seedKey: 'cucumberMintDrink', name: 'Cinnamon cucumber mint drink', category: 'Drinks', servings: 1, protein: 1, lowGI: true, prep: '', tags: ['Quick', 'Dairy-free'],
    ingredients: [ing('Cucumber', 0.5, 'pcs', 'Produce', 10), ing('Mint leaves', 10, 'pcs', 'Produce', 5), ing('Lemon', 0.5, 'pcs', 'Produce', 5), ing('Cinnamon', 0.25, 'tsp', 'Spices', 1)],
    instructions: 'Blend the cucumber, mint, lemon juice and cinnamon with 250 ml cold water.\nAdd a pinch of salt and black salt if you like.\nStrain or drink as it is, over ice.',
  },
].map((r, i) => ({ ...r, order: i }));

/** Prep-day sections and a few staples to add with one tap. */
export const PREP_SECTIONS = [
  { key: 'soak', label: 'Soak & sprout', staples: ['Soak chickpeas overnight', 'Soak moong dal', 'Start sprouting moong'] },
  { key: 'batch', label: 'Batch cook', staples: ['Cook a pot of brown rice', 'Cook a pot of dal', 'Boil a dozen eggs', 'Bake egg muffins'] },
  { key: 'chop', label: 'Wash & chop', staples: ['Wash and dry salad greens', 'Chop onions for the week', 'Cut vegetables for stir-fries', 'Grate cauliflower'] },
  { key: 'marinate', label: 'Marinate & sauces', staples: ['Marinate chicken', 'Make green chutney', 'Make ginger-garlic paste'] },
  { key: 'pack', label: 'Portion & pack', staples: ['Pack snack boxes (chana, seeds, nuts)', 'Portion lunches into boxes', 'Fill a jug of spearmint tea'] },
  { key: 'freezer', label: 'Freezer & pantry check', staples: ['Freeze extra soup or curry', 'Check spices and oil', 'Note anything running low'] },
];

/** How long cooked food keeps, for the prep-day card. General guidance; trust your nose too. */
export const KEEPS_FOR = [
  ['Cooked rice', '1–2 days in the fridge, cooled quickly'],
  ['Dal, soups and curries', '3–4 days in the fridge, 2–3 months frozen'],
  ['Boiled eggs (in the shell)', 'Up to 7 days in the fridge'],
  ['Cooked chicken or fish', '3 days in the fridge'],
  ['Cut vegetables', '3–4 days in a box with a dry paper towel'],
  ['Chia pudding, overnight oats', '3 days in the fridge'],
];

export const BUDGET_CATEGORIES = [
  { seedKey: 'groceries', name: 'Groceries', icon: 'ShoppingBasket' },
  { seedKey: 'gym', name: 'Gym & Health', icon: 'Dumbbell' },
  { seedKey: 'transport', name: 'Transport', icon: 'Bus' },
  { seedKey: 'books', name: 'Books & Subscriptions', icon: 'BookOpen', hint: 'e.g. Claude Pro' },
  { seedKey: 'courses', name: 'Courses & Exams', icon: 'GraduationCap' },
  { seedKey: 'giving', name: 'Giving / Sadaqah', icon: 'HandHeart', giving: true },
  { seedKey: 'family', name: 'Family', icon: 'Heart' },
  { seedKey: 'fun', name: 'Fun', icon: 'Sparkles' },
  { seedKey: 'savings', name: 'Savings', icon: 'PiggyBank', savings: true },
].map((c, i) => ({ ...c, order: i }));

export const SWAP_IDEAS = ['Milk tea → spearmint tea', 'Milk tea → lal cha', 'White rice → brown rice', 'Biscuits → roasted chana', 'Fried snack → fruit + nuts'];
export const SKIN_TRIGGERS = ['Short sleep', 'Sugar', 'Dairy', 'Stress', 'New product'];
export const SYMPTOMS = ['Cravings', 'Bloating', 'Cramps', 'Headache', 'Tender', 'Low mood'];
