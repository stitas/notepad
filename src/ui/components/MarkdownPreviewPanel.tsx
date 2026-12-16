import { useMemo, type MouseEvent } from 'react';
import { X } from 'lucide-react';
import { MarkdownParser } from '../../shared/services/MarkdownParser';
import { useThrottledValue } from '../hooks/useThrottledValue';
import { sanitizeHtml } from '../markdown/sanitizeHtml';

// Leaves time to render within the 300 ms limit for live updates.
const REFRESH_DELAY_MS = 150;

const markdownParser = new MarkdownParser();

type MarkdownPreviewPanelProps = {
  fileName: string;
  text: string;
  onSelect: () => void;
  onClose: () => void;
};

// Only web links may be followed; the main process opens them in the browser.
// Others, such as an empty link, could reload the app and lose unsaved text.
function blockInternalLinks(event: MouseEvent<HTMLElement>) {
  const link = (event.target as Element).closest('a');
  if (!link) return;

  const isWebLink = link.protocol === 'http:' || link.protocol === 'https:';
  if (!isWebLink || link.origin === window.location.origin) {
    event.preventDefault();
  }
}

/** Read-only view of rendered Markdown that follows `text` as it changes. */
export default function MarkdownPreviewPanel({
  fileName,
  text,
  onSelect,
  onClose,
}: MarkdownPreviewPanelProps) {
  const throttledText = useThrottledValue(text, REFRESH_DELAY_MS);
  const html = useMemo(
    () => sanitizeHtml(markdownParser.toHtml(throttledText)),
    [throttledText],
  );

  return (
    <section
      aria-label={`Preview of ${fileName}`}
      className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
      onFocusCapture={onSelect}
      onPointerDown={onSelect}
    >
      <div className="flex shrink-0 items-center gap-2 bg-base-200 px-2 py-1">
        <span className="min-w-0 flex-1 truncate text-sm">
          Preview: {fileName}
        </span>
        <button
          className="btn btn-ghost btn-xs btn-square hover:text-error"
          title="Close preview"
          aria-label="Close preview"
          onClick={onClose}
        >
          <X size={16} />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-auto border-t-2 border-base-300 p-4">
        <article
          className="prose max-w-none wrap-anywhere"
          onClick={blockInternalLinks}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </div>
    </section>
  );
}
