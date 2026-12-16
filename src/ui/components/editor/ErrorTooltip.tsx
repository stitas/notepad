import type { ErrorHover } from './useErrorHover';

// The message and suggestion of the error under the mouse.
export default function ErrorTooltip({ hover }: { hover: ErrorHover }) {
  return (
    <div
      role="tooltip"
      style={{ left: hover.left, top: hover.top }}
      className="pointer-events-none absolute z-10 rounded border border-error bg-base-100 px-2 py-1 text-sm whitespace-nowrap shadow"
    >
      <div>{hover.error.message}</div>
      {hover.error.suggestion && (
        <div className="opacity-70">{hover.error.suggestion}</div>
      )}
    </div>
  );
}
