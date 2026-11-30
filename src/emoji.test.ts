import { describe, it, expect } from "vitest";
import { emojiFor } from "./emoji";

const check = (cases: Array<[string, string]>) => {
  for (const [title, emoji] of cases) expect([title, emojiFor(title)]).toEqual([title, emoji]);
};

describe("emoji for a task title", () => {
  it("knows German chores, also inside compound words", () => {
    check([
      ["Müll rausbringen", "🗑️"],
      ["Gelber Sack", "🗑️"],
      ["Wäsche aufhängen", "🧺"],
      ["Geschirr spülen", "🍽️"],
      ["Treppe saugen", "🧹"],
      ["Fenster putzen", "🧹"],
      ["Einkaufen", "🛒"],
      ["Gassi gehen", "🐕"],
      ["Katzenklo sauber machen", "🐈"],
      ["Blumen gießen", "🪴"],
      ["Hausaufgaben", "📚"],
      ["Klavier üben", "📚"],
      ["Kinderzimmer aufräumen", "🧸"],
      ["Duschen", "🛁"],
      ["Dusche putzen", "🧹"], // cleaning comes first
      ["Abendessen kochen", "🍳"],
      ["Tisch decken", "🍴"],
      ["Bett machen", "🛏️"],
      ["Auto tanken", "🚗"],
    ]);
  });

  it("knows English chores", () => {
    check([
      ["Take out the bins", "🗑️"],
      ["Put the bin out", "🗑️"],
      ["Empty the dustbin", "🗑️"],
      ["Take out the trash", "🗑️"],
      ["Recycling", "🗑️"],
      ["Do the washing", "🧺"],
      ["Ironing", "🧺"],
      ["Empty the dishwasher", "🍽️"],
      ["Do the washing-up", "🍽️"],
      ["Vacuum the stairs", "🧹"],
      ["Hoover the living room", "🧹"],
      ["Mop the kitchen floor", "🧹"],
      ["Sweep the porch", "🧹"],
      ["Dust the shelves", "🧹"],
      ["Buy groceries", "🛒"],
      ["Walk the dog", "🐕"],
      ["Feed the cats", "🐈"],
      ["Mow the lawn", "🪴"],
      ["Weed the garden", "🪴"],
      ["Practise piano", "📚"],
      ["Study for the test", "📚"],
      ["Read for 20 minutes", "📚"],
      ["Tidy your room", "🧸"],
      ["Clean the toilet", "🧹"], // cleaning comes first
      ["Shower", "🛁"],
      ["Bathroom", "🛁"],
      ["Make breakfast", "🍳"],
      ["Bake a cake", "🍳"],
      ["Clear the table", "🍴"],
      ["Change the bedsheets", "🛏️"],
      ["Wash the car", "🚗"],
    ]);
  });

  it("does not see a chore in a word that only contains one", () => {
    check([
      ["Book vacation", "📝"], // cat
      ["Birthday card for Ben", "📝"], // car
      ["Buy vegetables", "📝"], // table
      ["Charge the tablet", "📝"], // table
      ["Mushroom risotto", "📝"], // room
      ["Fix the cabinet door", "📝"], // bin
      ["Buy bread", "📝"], // read
      ["Visit the bakery", "📝"], // bake
      ["Hot dogs for the party", "🐕"], // a whole word stays a word
    ]);
  });

  it("falls back to a note", () => {
    expect(emojiFor("Steuererklärung")).toBe("📝");
    expect(emojiFor("")).toBe("📝");
  });
});
