import type { TokenType } from './TokenType';

export type Token = {
  line: number;
  startCol: number;
  endCol: number;
  tokenType: TokenType;
  colorCode: string;
};
