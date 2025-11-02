export interface Product {
  id: string;
  title: string;
  price: number;
  description: string;
  date_created: string;
}

export const products: Product[] = [
  {
    id: "g1",
    title: "Cyber Knights: Neon Rebellion",
    description:
      "Step into the neon-soaked streets of a sprawling cyberpunk city. Build your crew, hack megacorporate systems, and ignite a rebellion against the powers that control humanity.",
    price: 59.99,
    date_created: "2023-05-14",
  },
  {
    id: "g2",
    title: "Chrono Rift",
    description:
      "A mind-bending puzzle platformer where every level challenges you to manipulate past and future timelines. Solve paradoxes, outsmart enemies, and master the flow of time itself.",
    price: 29.99,
    date_created: "2022-11-03",
  },
  {
    id: "g3",
    title: "Dragonforge Online",
    description:
      "An epic MMORPG where ancient dragons roam vast kingdoms. Craft weapons, forge alliances, and embark on legendary quests that will decide the fate of the realm.",
    price: 49.99,
    date_created: "2024-01-21",
  },
  {
    id: "g4",
    title: "Pixel Raiders",
    description:
      "Retro-style roguelike adventure with procedurally generated temples full of traps, monsters, and treasures. Every run is different, and every mistake could be your last.",
    price: 14.99,
    date_created: "2023-07-09",
  },
  {
    id: "g5",
    title: "Zero Horizon",
    description:
      "Crash-landed on a hostile alien world, you must scavenge, build, and fight to survive. Explore a seamless open world filled with strange wildlife, hidden ruins, and cosmic mysteries.",
    price: 39.99,
    date_created: "2024-06-02",
  },
  {
    id: "g6",
    title: "Mechstorm 2049",
    description:
      "Pilot customizable war machines in massive urban battlefields. Team up in tactical squads or go solo as you unleash devastating firepower in the fight for a crumbling future.",
    price: 44.99,
    date_created: "2022-09-17",
  },
  {
    id: "g7",
    title: "Haunted Echoes",
    description:
      "Immerse yourself in a chilling first-person horror experience. Sound is your only guide as you wander through shifting hallways and uncover the secrets of a haunted mansion.",
    price: 24.99,
    date_created: "2023-12-28",
  },
  {
    id: "g8",
    title: "Skybound Saga",
    description:
      "Take to the skies in this grand fantasy RPG. Explore floating islands, battle sky pirates, and command airships in a world where the horizon is endless.",
    price: 54.99,
    date_created: "2024-03-05",
  },
  {
    id: "g9",
    title: "NeuroGrid",
    description:
      "Fast-paced arena shooter inside a digital battlefield. Customize your avatar, upgrade your neural implants, and climb the leaderboards in this competitive cyber-sport.",
    price: 19.99,
    date_created: "2023-02-11",
  },
  {
    id: "g10",
    title: "Wasteland Nomads",
    description:
      "A post-apocalyptic strategy survival game. Build your base, lead a caravan of survivors, and navigate the harsh deserts where every decision shapes your tribe’s destiny.",
    price: 34.99,
    date_created: "2024-08-26",
  },
];

export const stock = [
  { id: products[0].id, count: 25 },
  { id: products[1].id, count: 3 },
  { id: products[2].id, count: 16 },
  { id: products[3].id, count: 89 },
  { id: products[4].id, count: 57 },
  { id: products[5].id, count: 32 },
  { id: products[6].id, count: 78 },
  { id: products[7].id, count: 21 },
  { id: products[8].id, count: 45 },
  { id: products[9].id, count: 12 },
]