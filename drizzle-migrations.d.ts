declare module '*.sql' {
  const content: string;
  export default content;
}

declare module '../../drizzle/meta/_journal.json' {
  const journal: {
    version: string;
    dialect: string;
    entries: Array<{
      idx: number;
      version: string;
      when: number;
      tag: string;
      breakpoints: boolean;
    }>;
  };
  export default journal;
}
