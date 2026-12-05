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

// Recipes: protein per serving and costs are rough estimates. Edit them to your own kitchen.
export const RECIPES = [
  {
    seedKey: 'chickpeaOatBars', name: 'Chickpea-oat bars', servings: 6, protein: 9, lowGI: true, prep: 'Soak and boil chickpeas',
    ingredients: [ing('Chickpeas (dry)', 200, 'g', 'Pantry & Grains', 60), ing('Rolled oats', 150, 'g', 'Pantry & Grains', 90), ing('Eggs', 2, 'pcs', 'Protein', 30), ing('Dates', 60, 'g', 'Produce', 60), ing('Cinnamon', 1, 'tsp', 'Spices', 5)],
  },
  {
    seedKey: 'quinoaCrepes', name: 'Quinoa crepes', servings: 2, protein: 12, lowGI: true, prep: 'Soak quinoa overnight',
    ingredients: [ing('Quinoa', 100, 'g', 'Pantry & Grains', 120), ing('Eggs', 2, 'pcs', 'Protein', 30), ing('Onion', 1, 'pcs', 'Produce', 10), ing('Green chilli', 2, 'pcs', 'Produce', 3)],
  },
  {
    seedKey: 'lentilWraps', name: 'Red lentil wraps', servings: 2, protein: 14, lowGI: true, prep: 'Soak red lentils for 2 hours',
    ingredients: [ing('Red lentils (masoor)', 120, 'g', 'Pantry & Grains', 25), ing('Cucumber', 1, 'pcs', 'Produce', 20), ing('Tomato', 2, 'pcs', 'Produce', 20), ing('Yogurt (plain)', 100, 'g', 'Dairy & Alternatives', 30), ing('Cumin', 1, 'tsp', 'Spices', 3)],
  },
  {
    seedKey: 'eggBhurji', name: 'Egg bhurji', servings: 1, protein: 19, lowGI: true, prep: '',
    ingredients: [ing('Eggs', 3, 'pcs', 'Protein', 45), ing('Onion', 1, 'pcs', 'Produce', 10), ing('Tomato', 1, 'pcs', 'Produce', 10), ing('Turmeric', 0.5, 'tsp', 'Spices', 2)],
  },
  {
    seedKey: 'chickenVeg', name: 'Grilled chicken + vegetables', servings: 2, protein: 32, lowGI: true, prep: 'Marinate the chicken',
    ingredients: [ing('Chicken breast', 300, 'g', 'Protein', 150), ing('Mixed vegetables', 300, 'g', 'Produce', 60), ing('Lemon', 1, 'pcs', 'Produce', 10), ing('Black pepper', 1, 'tsp', 'Spices', 3), ing('Olive oil', 1, 'tbsp', 'Pantry & Grains', 15)],
  },
  {
    seedKey: 'fishCurry', name: 'Fish curry (light oil)', servings: 3, protein: 24, lowGI: true, prep: 'Clean and marinate the fish',
    ingredients: [ing('Rui fish', 500, 'g', 'Protein', 200), ing('Onion', 2, 'pcs', 'Produce', 20), ing('Tomato', 2, 'pcs', 'Produce', 20), ing('Turmeric', 1, 'tsp', 'Spices', 3), ing('Mustard oil', 1, 'tbsp', 'Pantry & Grains', 10)],
  },
  {
    seedKey: 'dalBrownRice', name: 'Dal + brown rice', servings: 3, protein: 13, lowGI: true, prep: 'Cook a pot of dal',
    ingredients: [ing('Red lentils (masoor)', 150, 'g', 'Pantry & Grains', 30), ing('Brown rice', 250, 'g', 'Pantry & Grains', 50), ing('Onion', 1, 'pcs', 'Produce', 10), ing('Turmeric', 1, 'tsp', 'Spices', 3), ing('Cumin', 1, 'tsp', 'Spices', 3)],
  },
  {
    seedKey: 'yogurtBowl', name: 'Greek-style yogurt bowl', servings: 1, protein: 15, lowGI: true, prep: 'Strain yogurt overnight',
    ingredients: [ing('Yogurt (plain)', 250, 'g', 'Dairy & Alternatives', 70), ing('Banana', 1, 'pcs', 'Produce', 10), ing('Chia seeds', 1, 'tbsp', 'Pantry & Grains', 15), ing('Peanuts', 20, 'g', 'Pantry & Grains', 8)],
  },
].map((r, i) => ({ ...r, order: i }));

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
