/** Curated avatars shared by account persistence and Web presentation. */
export const AVATARS = [
  {
    "id": "app-icon",
    "name": "App icon (default)",
    "chapter": "Default"
  },
  {
    "id": "51-outside",
    "name": "Pasture Trail",
    "chapter": "5-1"
  },
  {
    "id": "51-entrance",
    "name": "Cave Entrance",
    "chapter": "5-1"
  },
  {
    "id": "51-depths",
    "name": "Glowworm Depths",
    "chapter": "5-1"
  },
  {
    "id": "51-river",
    "name": "Underground River",
    "chapter": "5-1"
  },
  {
    "id": "52-foothills",
    "name": "Rainy Foothills",
    "chapter": "5-2"
  },
  {
    "id": "52-snowline",
    "name": "First Snow",
    "chapter": "5-2"
  },
  {
    "id": "52-camp",
    "name": "Mountain Shelter",
    "chapter": "5-2"
  },
  {
    "id": "52-upper",
    "name": "Upper Blizzard",
    "chapter": "5-2"
  },
  {
    "id": "52-cliff",
    "name": "Cliff Traverse",
    "chapter": "5-2"
  },
  {
    "id": "52-summit",
    "name": "Summit Dawn",
    "chapter": "5-2"
  },
  {
    "id": "53-forest",
    "name": "Waipoua Forest",
    "chapter": "5-3"
  },
  {
    "id": "53-dunes",
    "name": "Te Paki Dunes",
    "chapter": "5-3"
  },
  {
    "id": "53-beach",
    "name": "Abel Tasman Coast",
    "chapter": "5-3"
  },
  {
    "id": "53-geothermal",
    "name": "Rotorua Steam",
    "chapter": "5-3"
  },
  {
    "id": "53-napier",
    "name": "Napier at Dusk",
    "chapter": "5-3"
  },
  {
    "id": "53-queenstown",
    "name": "Queenstown Lakeside",
    "chapter": "5-3"
  },
  {
    "id": "53-milford",
    "name": "Milford Sound",
    "chapter": "5-3"
  },
  {
    "id": "53-tekapo",
    "name": "Tekapo Stars",
    "chapter": "5-3"
  },
  {
    "id": "53-street",
    "name": "Auckland Fireworks",
    "chapter": "5-3"
  },
  {
    "id": "53-tower",
    "name": "Sky Tower Lookout",
    "chapter": "5-3"
  },
  {
    "id": "53-orchard",
    "name": "Orchard Arrival",
    "chapter": "5-3"
  },
  {
    "id": "54-village",
    "name": "Watermill Orchard",
    "chapter": "5-4"
  },
  {
    "id": "54-threshold-before",
    "name": "Before the Gift",
    "chapter": "5-4"
  },
  {
    "id": "54-threshold-cloak",
    "name": "The Sage Cloak",
    "chapter": "5-4"
  },
  {
    "id": "54-ash",
    "name": "The Ash Road",
    "chapter": "5-4"
  },
  {
    "id": "54-causeway",
    "name": "Broken Causeway",
    "chapter": "5-4"
  },
  {
    "id": "54-companions",
    "name": "A Passage for Friends",
    "chapter": "5-4"
  },
  {
    "id": "54-return",
    "name": "Obsidian Return",
    "chapter": "5-4"
  },
  {
    "id": "54-feast",
    "name": "Lantern Feast",
    "chapter": "5-4"
  },
  {
    "id": "54-brush",
    "name": "The Artist's Gift",
    "chapter": "5-4"
  },
  {
    "id": "54-home",
    "name": "The Final Door",
    "chapter": "5-4"
  }
] as const;
export type AvatarId = typeof AVATARS[number]['id'];
export const DEFAULT_AVATAR_ID: AvatarId = 'app-icon';
export function isAvatarId(value: unknown): value is AvatarId {
  return typeof value === 'string' && AVATARS.some(avatar => avatar.id === value);
}
export function avatarPath(value: unknown): string {
  return `/avatars/v1/${isAvatarId(value) ? value : DEFAULT_AVATAR_ID}.webp`;
}
/** Legacy, missing or external images never become arbitrary browser URLs. */
export function avatarIdFromImage(image: unknown): AvatarId {
  return AVATARS.find(avatar => avatarPath(avatar.id) === image)?.id ?? DEFAULT_AVATAR_ID;
}
