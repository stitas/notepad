export type DiagnosticError = {
    line: number;
    startCol: number;
    endCol: number;
    message: string;
    suggestion: string;
    severity: 'error' | 'warning';
    errorType: 'syntax' | 'punctuation';
  };