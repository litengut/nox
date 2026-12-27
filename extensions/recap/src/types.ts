export type RecapRequest = {
  /** The days the note already has a section for. */
  days: string[];
  /** Items the user ticked off themselves. */
  finished: string[];
  /** When the note was last written, and last written with every machine read. ISO. */
  updatedAt?: string;
  completeAt?: string;
  /** Rewrite the whole week, even without new chats. */
  force: boolean;
};

export type Recap = {
  /** When the chats were read, ISO. */
  at: string;
  /** The local calendar day of `at`. */
  today: string;
  /** The "Working on" and "Planned" sections. */
  now: string;
  /** What was done, per local calendar day (`YYYY-MM-DD`). */
  days: { date: string; markdown: string }[];
  /** The "Updated …" line. */
  footer: string;
  /** Configured machines that could not be read this time. */
  missing: string[];
};

export type RecapApi = {
  /** Null when there is nothing new. */
  run: (request: RecapRequest) => Promise<Recap | null>;
};
