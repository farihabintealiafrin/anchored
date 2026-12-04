// Calm Sanctuary quotes (templates; she can edit, add and delete her own).
// Most are original lines written for Anchored. Qur'an meanings carry "verify before relying on this".
// The bumblebee is always first.
export const VERIFY_NOTE = 'Verify before relying on this.';

const q = (seedKey, topic, text, author = '', verify = false) => ({ seedKey, topic, text, author, verify });

export const CALM_QUOTES = [
  q('bumblebee', 'courage', 'According to all aerodynamic laws, the bumblebee cannot fly because its body weight is not in the right proportion to its wingspan — yet it ignores these laws and flies anyway.', 'Popular saying'),
  // Patience
  q('p1', 'patience', 'Slow is not the same as stuck. Roots grow in the dark before anything shows.'),
  q('p2', 'patience', 'You are allowed to be a work in progress and a masterpiece at the same time.'),
  q('p3', 'patience', 'The seed does not argue with the season. It waits, and it trusts.'),
  q('p4', 'patience', 'Some days the bravest thing is simply to keep going, quietly.'),
  q('p5', 'patience', 'Indeed, Allah is with the patient.', "Qur'an 2:153 (meaning)", true),
  q('p6', 'patience', 'A river cuts through rock not by force, but by staying.'),
  q('p7', 'patience', 'Give the good things time. They are often on their way.'),
  // Courage
  q('c1', 'courage', 'Fear is loud before you begin. It gets quieter with every step.'),
  q('c2', 'courage', 'Courage is not the absence of shaking hands. It is sending the email anyway.'),
  q('c3', 'courage', 'Being rejected means you were brave enough to ask.'),
  q('c4', 'courage', 'The 70% version that exists beats the perfect one that never leaves your head.'),
  q('c5', 'courage', 'You have survived every hard day so far. That is not nothing.'),
  q('c6', 'courage', 'Try it as an experiment, not a verdict on who you are.'),
  q('c7', 'courage', 'Allah does not burden a soul beyond what it can bear.', "Qur'an 2:286 (meaning)", true),
  // Starting small
  q('s1', 'starting small', 'Open the course. Just open it. That counts as starting.'),
  q('s2', 'starting small', 'Two minutes is enough to keep a promise to yourself.'),
  q('s3', 'starting small', 'Small things, done often, become who you are.'),
  q('s4', 'starting small', 'One page. One ayah. One glass of water. Begin there.'),
  q('s5', 'starting small', 'You do not need the whole staircase. You only need the next step.'),
  q('s6', 'starting small', 'The most loved deeds are the consistent ones, even if small.', 'Hadith, Bukhari & Muslim (meaning)', true),
  q('s7', 'starting small', 'Done gently is still done.'),
  // Rest
  q('r1', 'rest', 'Rest is part of the rhythm, not a break from it.'),
  q('r2', 'rest', 'You can put it down for tonight. It will still be there, and so will you.'),
  q('r3', 'rest', 'A tired heart deserves softness, not a lecture.'),
  q('r4', 'rest', 'Even the earth has night. Even the sea has low tide.'),
  q('r5', 'rest', 'Unclench your jaw. Drop your shoulders. Breathe out slowly.'),
  q('r6', 'rest', 'You did enough today. Rest is ibadah too.'),
  q('r7', 'rest', 'Sleep is how tomorrow’s you says thank you.'),
  // Tawakkul
  q('t1', 'tawakkul', 'Tie your camel, then let your heart rest with Allah.', 'Hadith, Tirmidhi (meaning)', true),
  q('t2', 'tawakkul', 'What is written for you will find you, even between two mountains.'),
  q('t3', 'tawakkul', 'Do your part, then open your hands.'),
  q('t4', 'tawakkul', 'And whoever relies upon Allah, then He is sufficient for him.', "Qur'an 65:3 (meaning)", true),
  q('t5', 'tawakkul', 'You were never meant to carry the outcome. Only the effort.'),
  q('t6', 'tawakkul', 'The plan you could not see is still a plan.'),
  q('t7', 'tawakkul', 'Allah knows, and you do not know.', "Qur'an 2:216 (meaning)", true),
  // Hope
  q('h1', 'hope', 'For indeed, with hardship comes ease.', "Qur'an 94:5 (meaning)", true),
  q('h2', 'hope', 'Morning always comes, even after the longest night.'),
  q('h3', 'hope', 'Welcome back. Day 1 again is still a day.'),
  q('h4', 'hope', 'The light gets in exactly where you thought you were broken.'),
  q('h5', 'hope', 'Do not lose hope in the mercy of Allah.', "Qur'an 39:53 (meaning)", true),
  q('h6', 'hope', 'Your story is not finished. This is a middle chapter.'),
  q('h7', 'hope', 'Somewhere ahead, a future you is grateful you kept going.'),
];
