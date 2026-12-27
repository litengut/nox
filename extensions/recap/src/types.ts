export type RecapRequest = {
  /** Days the note already has in final form, so they aren't written again. */
  finalDays: string[];
  /** When the note was last written; without new chats since, nothing happens. */
  since?: string;
};

export type Recap = {
  /** When the chats were read, ISO. */
  at: string;
  /** The "Working on" and "Planned" sections. */
  now: string;
  /** What was done, per local calendar day (`YYYY-MM-DD`). */
  days: { date: string; markdown: string }[];
  /** The "Updated …" line. */
  footer: string;
};

export type RecapApi = {
  /** Null when there is nothing new. */
  run: (request: RecapRequest) => Promise<Recap | null>;
};
