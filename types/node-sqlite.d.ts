// The app supports Node 22.13+, while its installed Node types target Node 20.
declare module "node:sqlite" {
  type Value = string | number | null;
  type Row = Record<string, Value>;
  export class DatabaseSync {
    constructor(path: string);
    exec(sql: string): void;
    prepare(sql: string): {
      get(...params: Value[]): Row | undefined;
      all(...params: Value[]): Row[];
      run(...params: Value[]): unknown;
    };
  }
}
