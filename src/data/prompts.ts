/**
 * Curated daily prompts. Each one is meant to be answerable in a few lines on
 * a tired evening, but open enough to fill a page on a good one.
 */

export type ThemeId =
  | 'today'
  | 'senses'
  | 'gratitude'
  | 'people'
  | 'self'
  | 'memory'
  | 'places'
  | 'ahead'
  | 'playful';

export const Themes: { id: ThemeId; name: string; description: string }[] = [
  { id: 'today', name: 'The day itself', description: 'Capture what happened today' },
  { id: 'senses', name: 'Small details', description: 'Sights, sounds, tastes — the texture of now' },
  { id: 'gratitude', name: 'Gratitude', description: 'Noticing what was good' },
  { id: 'people', name: 'People', description: 'The ones around you' },
  { id: 'self', name: 'Inner weather', description: 'Feelings, patterns, honesty' },
  { id: 'memory', name: 'Memories', description: 'Looking back' },
  { id: 'places', name: 'Places & travel', description: 'Where you are and where you’ve been' },
  { id: 'ahead', name: 'Looking ahead', description: 'Hopes, plans, intentions' },
  { id: 'playful', name: 'Playful', description: 'Odd questions for a lighter day' },
];

export type Prompt = { id: string; theme: ThemeId; text: string };

const raw: Record<ThemeId, string[]> = {
  today: [
    'What happened today that you want to remember in ten years?',
    'Describe today in three words, then explain each one.',
    'What was the best ten minutes of your day?',
    'What took more energy than you expected today?',
    'What surprised you today?',
    'What did you spend most of your attention on today? Was it worth it?',
    'Write about one conversation from today.',
    'What did you eat today, and who were you with?',
    'If today had a title, what would it be?',
    'What’s one thing you did today that past-you would be proud of?',
    'What almost went wrong today — or did?',
    'What did you learn today, however small?',
    'Walk through your day hour by hour. What stands out?',
    'What did you put off today? Why?',
    'Where was your mind when your body was busy today?',
    'What made you laugh today?',
    'What’s one thing you’d do differently if you could replay today?',
    'What was the weather like — outside and inside you?',
    'Describe the moment today when you felt most like yourself.',
    'What’s still on your mind as the day ends?',
    'What did today ask of you?',
    'What was ordinary about today that you’d actually miss?',
    'Who or what interrupted your day, and how did you respond?',
    'What did you make, fix, or finish today?',
    'What’s the last thing you want to think about before sleeping tonight?',
  ],
  senses: [
    'Describe the room you’re sitting in as if to someone who will never see it.',
    'What’s a sound you heard today that you usually tune out?',
    'What did the light look like at the best moment of the day?',
    'Describe something you tasted today in as much detail as you can.',
    'What are you wearing right now, and why did you choose it?',
    'What can you smell right now?',
    'Look out the nearest window. Write what you see for five minutes.',
    'Describe your hands right now — what have they done today?',
    'What’s a texture you touched today?',
    'Write about a song that was in your head today.',
    'Describe the walk or commute you took most recently, street by street.',
    'What color dominated your day?',
    'Pick an object near you. Where did it come from? What’s its story?',
    'What does your body feel like right now, from head to feet?',
    'Describe the sky the last time you looked up.',
    'What did today sound like at its quietest moment?',
    'Describe a stranger you noticed today.',
    'What’s on your bedside table, and what does it say about this season of your life?',
    'Write about the temperature — of the air, your coffee, your mood.',
    'What small detail of your home would you want to remember if you moved?',
  ],
  gratitude: [
    'Name three small things that went right today.',
    'Who made your day a little easier, maybe without knowing it?',
    'What’s something you own that you’re quietly grateful for?',
    'What’s a skill you have that you take for granted?',
    'Which part of your daily routine do you actually enjoy?',
    'What’s something your body did for you today?',
    'Write a short thank-you note to someone you’ll never send it to.',
    'What’s a problem you no longer have?',
    'What’s something beautiful you saw this week?',
    'What’s a comfort you returned to today?',
    'Which meal this week are you most thankful for?',
    'What’s something about where you live that you love?',
    'Who taught you something that you used today?',
    'What’s easier now than it was a year ago?',
    'What’s a tiny luxury you allowed yourself recently?',
    'What made you feel safe today?',
    'Which friendship are you most grateful for right now, and why?',
    'What’s something you’re looking forward to that already makes you happy?',
    'What did someone say to you recently that stuck with you, in a good way?',
    'What’s an ordinary thing that would feel like a miracle to someone else?',
  ],
  people: [
    'Who did you think about today, and why?',
    'Describe someone you love doing something completely ordinary.',
    'Who do you miss right now?',
    'What’s something you wish you’d said to someone today?',
    'Who made you laugh most recently?',
    'Write about someone you met only once but still remember.',
    'What’s a habit of a friend that you secretly love?',
    'Who would you call if you had great news right now?',
    'What did a stranger do today that you noticed?',
    'Who has changed your mind about something?',
    'Write about a family meal you remember clearly.',
    'Who are you becoming more like, and do you mind?',
    'What’s a relationship that needs a little more of your attention?',
    'Describe the last really good conversation you had.',
    'Who do you feel most at ease around? What is it about them?',
    'What would you want someone to remember about you from this week?',
    'Who would you like to know better?',
    'What did you learn about someone today?',
    'Write about a person who believed in you early on.',
    'What’s something kind you saw someone do recently?',
  ],
  self: [
    'How are you, really? Answer honestly — no one else will read this.',
    'What’s weighing on you right now? Write it down so you can set it aside.',
    'What emotion visited you most today?',
    'What are you avoiding thinking about?',
    'What do you need more of this week? Less of?',
    'When did you feel calm today?',
    'What’s a belief you hold that you’ve started to question?',
    'What are you proud of that nobody else knows about?',
    'What drained you today, and what refilled you?',
    'What’s a worry you had a month ago that turned out fine?',
    'Write a letter to yourself from one year ago.',
    'What does “enough” look like for you right now?',
    'What would you tell a friend who was feeling the way you feel today?',
    'What’s something you keep meaning to forgive yourself for?',
    'When do you feel most like yourself?',
    'What’s a pattern you noticed in yourself this week?',
    'What are you curious about lately?',
    'What’s one boundary you held, or wish you had held, today?',
    'What’s taking up too much room in your head?',
    'What part of you would you like to give more space to?',
    'What are you pretending not to know?',
    'What does your ideal ordinary Tuesday look like?',
    'What would make tomorrow 1% better?',
    'What did you need to hear today?',
    'Write about something you changed your mind about.',
  ],
  memory: [
    'What’s your earliest memory of feeling truly free?',
    'Describe a kitchen from your childhood.',
    'Write about a trip that changed you, even a little.',
    'What did you care about most at 15?',
    'What’s a smell that takes you straight back somewhere?',
    'Describe a perfect summer day from your past.',
    'What’s a song that belongs to a specific year of your life?',
    'Write about a time you were brave.',
    'What’s a lesson that took you way too long to learn?',
    'Describe a place you used to go all the time but haven’t in years.',
    'What did a typical weekend look like five years ago?',
    'Write about a time a stranger was kind to you.',
    'What’s a moment you wish you’d photographed?',
    'Describe a teacher you remember — for good or bad reasons.',
    'What’s something you used to be afraid of?',
    'Write about the last time you felt completely lost — literally or not.',
    'What’s a tradition you miss?',
    'Describe an old friend as they were when you knew them best.',
    'What was the best gift you ever received?',
    'What’s a small decision that ended up changing a lot?',
  ],
  places: [
    'Where are you right now? Describe it so you’d recognize it years from now.',
    'What’s the most beautiful place you’ve ever been?',
    'Describe a place you’ve only seen once but think about often.',
    'Where do you feel most at home — and is it your home?',
    'If you could wake up anywhere tomorrow, where would it be?',
    'What did you notice today that a tourist would find interesting about where you live?',
    'Write about a meal you had while traveling.',
    'What’s a place that feels different every season?',
    'Describe a café, bar, or corner you’d recommend to a friend.',
    'What’s the strangest place you’ve ever slept?',
    'Write about a journey — the getting there, not the arriving.',
    'What’s a city you’d like to live in for a year?',
    'Describe a view you’ve stopped noticing.',
    'Where did you get lost and end up glad you did?',
    'What’s a place that holds a memory you don’t want to lose?',
    'What would a perfect day in your town look like?',
    'Describe the street you live on right now.',
    'Where were you a year ago today, as best as you can remember?',
    'If you were traveling today, what would you write home about?',
    'What’s one thing you’d show someone visiting you for the first time?',
  ],
  ahead: [
    'What are you looking forward to this week?',
    'What’s one thing you want to make sure you do this month?',
    'What would you try if you knew you couldn’t fail?',
    'Where do you hope to be one year from today?',
    'What’s a small habit you’d like to start?',
    'What do you want more of in your life next year?',
    'What’s a trip you want to take, and what’s stopping you?',
    'What does a good life look like to you right now?',
    'What do you want to learn next?',
    'What do you want tomorrow to feel like?',
    'Write a note to yourself to open in six months.',
    'What’s a question you hope to have answered by the end of the year?',
    'What would you do with a completely free day next week?',
    'What do you want to be remembered for?',
    'What’s one thing you could let go of to make room for something new?',
    'What’s a goal you’ve quietly given up on? Do you want it back?',
    'Who do you want to spend more time with this year?',
    'What would future-you thank you for starting now?',
    'What’s the next small step on something you care about?',
    'What are you saving “for someday”? Could someday be sooner?',
  ],
  playful: [
    'If today were a movie, what genre would it be?',
    'What would your 8-year-old self think of your life now?',
    'Invent a holiday. What do people do to celebrate it?',
    'If you had to eat one meal every day for a month, what would it be?',
    'Describe your day as a weather forecast.',
    'What’s a tiny, low-stakes opinion you hold very strongly?',
    'If you could master any skill overnight, what would it be?',
    'What would you put in a time capsule from this week?',
    'Write the headline a newspaper would run about your day.',
    'What fictional place would you most like to visit?',
    'If your mood today were an animal, what would it be?',
    'What’s the best thing you’ve bought for under $10?',
    'Describe your perfect sandwich.',
    'What would your theme song be this week?',
    'If you could have dinner with any three people, living or not, who?',
    'What’s something you’re weirdly good at?',
    'Write a six-word story about today.',
    'What would you name your boat?',
    'If you opened a tiny shop, what would it sell?',
    'What’s a rule you’d make if you ran the world for one day?',
  ],
};

export const Prompts: Prompt[] = (Object.keys(raw) as ThemeId[]).flatMap((theme) =>
  raw[theme].map((text, i) => ({ id: `${theme}-${i}`, theme, text })),
);

export function findPrompt(id: string | null | undefined): Prompt | undefined {
  return id ? Prompts.find((p) => p.id === id) : undefined;
}

/** Small, stable string hash (FNV-1a). */
function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * The prompt for a given day. It's deterministic, so the prompt shown in the
 * reminder notification matches what you see when you open the app.
 * The theme rotates daily; the prompt within the theme is picked by hash.
 * `shuffle` lets you ask for a different one.
 */
export function promptForDate(dateKey: string, enabledThemes: ThemeId[], shuffle = 0): Prompt {
  const themes = enabledThemes.length ? enabledThemes : Themes.map((t) => t.id);
  const pool = Prompts.filter((p) => themes.includes(p.theme));
  const h = hash(`${dateKey}#${shuffle}`);
  return pool[h % pool.length];
}
