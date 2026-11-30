/**
 * The emoji on a task tile, picked from words in its title – German and
 * English. German words are often compounds ("Restmüll", "Kinderzimmer"), so
 * they match anywhere in a word. English words match as whole words where a
 * part could hide in another word: "cat" not in "vacation", "car" not in
 * "card", "room" not in "bathroom", "table" not in "vegetables". The first
 * rule that matches wins.
 */
export const EMOJI_RULES: Array<[RegExp, string]> = [
  [
    /müll|abfall|tonne|papier|restmüll|gelber sack|\bbins?\b|dustbin|trash|garbage|rubbish|recycling/i,
    "🗑️",
  ],
  [/wäsche|waschen|laundry|ironing|\bwashing\b(?![\s-]*up)/i, "🧺"],
  [/spül|geschirr|abwasch|\bdish(es|washer)?\b|washing[\s-]*up/i, "🍽️"],
  [/staub|wisch|putz|clean|saug|fegen|kehren|vacuum|hoover|sweep|\bmop|\bdust|scrub/i, "🧹"],
  [/einkauf|shopping|bring|supermarkt|lebensmittel|grocer|supermarket/i, "🛒"],
  [/hund|gassi|\bdogs?\b|puppy/i, "🐕"],
  [/katze|\bcats?\b|kitten/i, "🐈"],
  [/gieß|blumen|pflanze|garten|rasen|plant|water|garden|lawn|\bmow|flower|\bweed/i, "🪴"],
  [/hausaufgabe|homework|lernen|üben|\bstudy|\blearn|practi[cs]e|\bread(ing)?\b/i, "📚"],
  [/zimmer|aufräum|tidy|\broom\b/i, "🧸"],
  [/bad|dusche|wc|toilette|bathroom|toilet|shower|\bbath\b/i, "🛁"],
  [/koch|cook|essen|dinner|abendessen|lunch|breakfast|\bmeal|\bbak(e|ing)\b/i, "🍳"],
  [/tisch|decken|\btables?\b/i, "🍴"],
  [/bett|\bbed(s|room|sheets?|ding)?\b/i, "🛏️"],
  [/auto|\bcars?\b|tanken/i, "🚗"],
];

/** The emoji for a task title; 📝 when no rule knows it. */
export function emojiFor(summary: string): string {
  for (const [re, emoji] of EMOJI_RULES) if (re.test(summary)) return emoji;
  return "📝";
}
