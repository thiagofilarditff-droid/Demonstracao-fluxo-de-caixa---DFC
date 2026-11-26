export class DfcError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DfcError';
  }
}

export type Pair = { cur: number; prev: number };

export type Meta = {
  title: string;
  subtitle: string;
  orgSuperior: string;
  year: number;
  month: number;
  periodRaw: string;
  issued: string;
};

export type RawRow = { label: string; level: number; cur: number; prev: number };
export type Parsed = { meta: Meta; rows: RawRow[] };
