import { useMemo } from 'react';

type LineNumberGutterProps = {
  lineCount: number;
};

export default function LineNumberGutter({ lineCount }: LineNumberGutterProps) {
  const lineNumbers = useMemo(
    () => Array.from({ length: lineCount }, (_, i) => i + 1),
    [lineCount],
  );

  return (
    <div className="sticky left-0 z-10 mr-0.5 shrink-0 border-r border-base-300 bg-base-100 select-none">
      <ol className="m-0 px-2 font-inherit-mono text-right">
        {lineNumbers.map((num) => (
          <li key={num}>{num}</li>
        ))}
      </ol>
    </div>
  );
}
