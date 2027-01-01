/** Words for the card studio. The card is about the reader, so it carries no figures. */

/** `storm` is the strength that suits the word, from 0 to 4. Only Surprise me uses it. */
export const WORDS = [
  { word: "Steady", storm: 0 },
  { word: "Lucky", storm: 1 },
  { word: "New", storm: 2 },
  { word: "Loud", storm: 3 },
  { word: "Heavy", storm: 3 },
  { word: "Chaotic", storm: 4 },
];

/** Each one also finishes the sentence "My 2026 was a", for a card without a word. */
export const STORMS = ["Calm breeze", "Fresh wind", "Big gust", "Wild storm", "Full tornado"];

/** Where the site lives. It is printed on every card, so it has to work before a card is shared. */
export const SITE = "2026-in-data.vercel.app";

export const NAME_MAX = 24;
export const WORD_MAX = 14;

export const CARD = {
  title: "Make your 2026 card",
  surprise: "Surprise me",
  word: "Your word",
  wordHint: "Type it or pick one",
  ownWord: "Your 2026 in one word",
  empty: "Type a word",
  storm: "Your storm",
  calm: "Calm",
  wild: "Wild",
  color: "Color",
  colors: { pale: "Pale", pink: "Pink", dark: "Dark" },
  shape: "Shape",
  shapes: { post: "Post", story: "Story" },
  ratios: { post: "4:5", story: "9:16" },
  name: "Your name",
  ownName: "Type your name",
  optional: "Optional",
  private: "Stays in your browser. Nothing is uploaded.",
  save: "Save image",
  share: "Share",
  /** Short, on the button that did it. */
  done: { saved: "Saved", shared: "Shared", copied: "Copied", link: "Link copied", kept: "Saved", failed: "Try again" },
  /** The whole story, under the buttons and read out loud. */
  told: {
    saved: "Saved. Look in your downloads.",
    shared: "Shared.",
    copied: "Image copied. Paste it anywhere.",
    link: "This browser cannot copy images, so the link is copied.",
    kept: "This browser cannot share, so the image is saved.",
    failed: "That did not work. Please try again.",
  },
  script: "The card studio needs JavaScript.",
  /** On the card itself. */
  inOneWord: "My 2026 in one word",
  wasA: "My 2026 was a",
  /** Sent along with a shared card, after the line above, with the address behind it. */
  yours: "Make yours:",
};
