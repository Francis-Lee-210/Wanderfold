/** Server-owned text accepted with a content report; never a later edit. */
export type ReportedContent =
  | { readonly schemaVersion: 1; readonly type: 'post'; readonly revision: number; readonly title: string; readonly body: string }
  | { readonly schemaVersion: 1; readonly type: 'comment'; readonly revision: number; readonly body: string }
  | { readonly schemaVersion: 1; readonly type: 'review'; readonly revision: number; readonly rating: number; readonly body: string };
