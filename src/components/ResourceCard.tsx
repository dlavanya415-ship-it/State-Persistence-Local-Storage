import { Bookmark, ExternalLink, Pencil, Trash2 } from 'lucide-react';
import type { ResourceItem } from '../types/vault';

interface ResourceCardProps {
  item: ResourceItem;
  onToggleBookmark: (id: string) => void;
  onEdit: (item: ResourceItem) => void;
  onDelete: (id: string) => void;
}

function formatHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

function formatDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return 'Saved';
  }
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function ResourceCard({
  item,
  onToggleBookmark,
  onEdit,
  onDelete,
}: ResourceCardProps) {
  const hostname = formatHostname(item.url);
  const formattedDate = formatDate(item.createdAt);

  return (
    <article
      data-testid={`resource-item-${item.id}`}
      className="rounded-lg border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
            <span className="font-medium text-slate-700">{item.category}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{hostname}</span>
            <span aria-hidden="true">·</span>
            <time dateTime={item.createdAt} className="tabular-nums">
              {formattedDate}
            </time>
            {item.tags.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate">{item.tags.join(', ')}</span>
              </>
            )}
          </div>

          <h3 className="mt-1.5 text-base font-semibold leading-snug text-slate-900">
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <span>{item.title}</span>
              <ExternalLink
                className="h-3.5 w-3.5 shrink-0 text-slate-400"
                aria-hidden="true"
              />
            </a>
          </h3>

          {item.notes && (
            <p className="mt-2 max-w-[70ch] text-sm leading-relaxed text-slate-600">
              {item.notes}
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleBookmark(item.id)}
            aria-pressed={item.bookmarked}
            aria-label={
              item.bookmarked
                ? `Remove bookmark for ${item.title}`
                : `Bookmark ${item.title}`
            }
            className={`inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
              item.bookmarked
                ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Bookmark
              className={`h-3.5 w-3.5 ${item.bookmarked ? 'fill-amber-600 text-amber-600' : 'text-slate-500'}`}
              aria-hidden="true"
            />
            <span>{item.bookmarked ? 'Bookmarked' : 'Bookmark'}</span>
          </button>

          <button
            type="button"
            onClick={() => onEdit(item)}
            aria-label={`Edit ${item.title}`}
            className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <Pencil className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            <span>Edit</span>
          </button>

          <button
            type="button"
            onClick={() => onDelete(item.id)}
            aria-label={`Delete ${item.title}`}
            className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Delete</span>
          </button>
        </div>
      </div>
    </article>
  );
}
