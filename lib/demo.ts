export const rupiah = (n: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n);
export const designs = [
  {
    id: "gift",
    name: "A little gift for you",
    word: "GIFT",
    type: "Puzzle Keycap",
    code: "DEMO-GIFT",
    price: 48000,
    status: "Siap dipesan",
    variant: "lavender",
  },
  {
    id: "love",
    name: "One little love",
    word: "♥",
    type: "Fidget Clicker",
    code: "DEMO-LOVE",
    price: 35000,
    status: "Draft",
    variant: "peach single",
  },
  {
    id: "hi",
    name: "Say hi, in color",
    word: "HI",
    type: "Puzzle Keycap",
    code: "DEMO-HI",
    price: 24000,
    status: "Siap dipesan",
    variant: "mint",
  },
];
