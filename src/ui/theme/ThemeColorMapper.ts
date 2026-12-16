import type { Theme, TokenColors } from '../../shared/models/Settings';
import { TOKEN_TYPES, type TokenType } from '../../shared/models/TokenType';

const TOKEN_COLORS: Record<Theme, Record<TokenType, string>> = {
  light: {
    key: '#1E40AF',
    boolean: '#7E22CE',
    null: '#7E22CE',
    punctuation: '#475569',
    string: '#166534',
    number: '#9A3412',
    keyword: '#7E22CE',
    comment: '#475569',
    function: '#854D0E',
    dataType: '#115E59',
    fieldName: '#1E40AF',
    heading: '#1E40AF',
    emphasis: '#86198F',
    link: '#0369A1',
    code: '#9A3412',
    listMarker: '#7E22CE',
    quote: '#475569',
  },
  dark: {
    key: '#93C5FD',
    boolean: '#D8B4FE',
    null: '#D8B4FE',
    punctuation: '#CBD5E1',
    string: '#86EFAC',
    number: '#FDBA74',
    keyword: '#D8B4FE',
    comment: '#94A3B8',
    function: '#FDE68A',
    dataType: '#5EEAD4',
    fieldName: '#93C5FD',
    heading: '#93C5FD',
    emphasis: '#F0ABFC',
    link: '#7DD3FC',
    code: '#FDBA74',
    listMarker: '#D8B4FE',
    quote: '#94A3B8',
  },
};

export class ThemeColorMapper {
  constructor(
    private readonly theme: Theme = 'dark',
    private readonly customColors: TokenColors = {},
  ) {}

  applyTo(root: HTMLElement): void {
    root.dataset.theme = this.theme;

    for (const tokenType of TOKEN_TYPES) {
      root.style.setProperty(`--token-${tokenType}`, this.colorFor(tokenType));
    }
  }

  private colorFor(tokenType: TokenType): string {
    return this.customColors[tokenType] ?? TOKEN_COLORS[this.theme][tokenType];
  }
}
