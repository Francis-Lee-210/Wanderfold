export type JsonPrimitive = boolean | number | string | null;

export type JsonValue =
  | JsonPrimitive
  | readonly JsonValue[]
  | { readonly [key: string]: JsonValue };

export * from './canonical-json.js';
export * from './level-v1.js';
export * from './catalogue.js';
export * from './level-v2.js';
export * from './playtest.js';
export * from './publication.js';
export * from './community.js';
export * from './public-play.js';

export * from './themes.js';
export * from './alpine-background.js';
export * from './runtime-support.js';
export * from './password-policy.js';
export * from './avatars.js';
