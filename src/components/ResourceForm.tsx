import type { FormEvent } from 'react';
import { AlertCircle, X } from 'lucide-react';
import {
  RESOURCE_CATEGORIES,
  type FormDraft,
  type ResourceCategory,
} from '../types/vault';
import type { ValidationField } from '../validation/itemValidator';

interface ResourceFormProps {
  draft: FormDraft;
  errors: Partial<Record<ValidationField, string>>;
  onUpdateDraft: (patch: Partial<FormDraft>) => void;
  onSubmit: () => boolean;
  onClose: () => void;
  onDiscard: () => void;
}

export function ResourceForm({
  draft,
  errors,
  onUpdateDraft,
  onSubmit,
  onClose,
  onDiscard,
}: ResourceFormProps) {
  if (!draft.isOpen) {
    return null;
  }

  const isEditing = Boolean(draft.editingId);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };

  return (
    <section
      aria-label={isEditing ? 'Edit resource' : 'Add new resource'}
      className="mb-6 rounded-lg border border-slate-200 bg-white p-6"
    >
      <div className="mb-5 flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            {isEditing ? 'Edit Resource Entry' : 'Add Resource Entry'}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Inputs are validated and sanitized before saving. Unfinished drafts
            remain scoped to this browser tab.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close resource form"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label
              htmlFor="resource-title"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Title
            </label>
            <input
              id="resource-title"
              name="title"
              type="text"
              value={draft.title}
              onChange={(e) => onUpdateDraft({ title: e.target.value })}
              placeholder="e.g. Web Storage API Specification"
              aria-invalid={Boolean(errors.title)}
              aria-describedby={errors.title ? 'resource-title-error' : undefined}
              className={`w-full rounded-md border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 ${
                errors.title ? 'border-red-500' : 'border-slate-300'
              }`}
            />
            {errors.title && (
              <p
                id="resource-title-error"
                role="alert"
                className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{errors.title}</span>
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="resource-url"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              URL
            </label>
            <input
              id="resource-url"
              name="url"
              type="url"
              value={draft.url}
              onChange={(e) => onUpdateDraft({ url: e.target.value })}
              placeholder="https://developer.mozilla.org/..."
              aria-invalid={Boolean(errors.url)}
              aria-describedby={errors.url ? 'resource-url-error' : undefined}
              className={`w-full rounded-md border bg-white px-3 py-2 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 ${
                errors.url ? 'border-red-500' : 'border-slate-300'
              }`}
            />
            {errors.url && (
              <p
                id="resource-url-error"
                role="alert"
                className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{errors.url}</span>
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label
              htmlFor="resource-category"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Category
            </label>
            <select
              id="resource-category"
              name="category"
              value={draft.category}
              onChange={(e) =>
                onUpdateDraft({ category: e.target.value as ResourceCategory })
              }
              aria-invalid={Boolean(errors.category)}
              aria-describedby={
                errors.category ? 'resource-category-error' : undefined
              }
              className={`w-full rounded-md border bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 ${
                errors.category ? 'border-red-500' : 'border-slate-300'
              }`}
            >
              {RESOURCE_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
            {errors.category && (
              <p
                id="resource-category-error"
                role="alert"
                className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{errors.category}</span>
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="resource-tags"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Tags <span className="font-normal text-slate-500">(comma-separated, max 5)</span>
            </label>
            <input
              id="resource-tags"
              name="tagsInput"
              type="text"
              value={draft.tagsInput}
              onChange={(e) => onUpdateDraft({ tagsInput: e.target.value })}
              placeholder="storage, standards, testing"
              aria-invalid={Boolean(errors.tagsInput)}
              aria-describedby={errors.tagsInput ? 'resource-tags-error' : undefined}
              className={`w-full rounded-md border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 ${
                errors.tagsInput ? 'border-red-500' : 'border-slate-300'
              }`}
            />
            {errors.tagsInput && (
              <p
                id="resource-tags-error"
                role="alert"
                className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{errors.tagsInput}</span>
              </p>
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="resource-notes"
            className="mb-1.5 block text-sm font-medium text-slate-800"
          >
            Notes <span className="font-normal text-slate-500">(optional)</span>
          </label>
          <textarea
            id="resource-notes"
            name="notes"
            rows={3}
            value={draft.notes}
            onChange={(e) => onUpdateDraft({ notes: e.target.value })}
            placeholder="Summarize key findings, caveats, or implementation details..."
            aria-invalid={Boolean(errors.notes)}
            aria-describedby={errors.notes ? 'resource-notes-error' : undefined}
            className={`w-full rounded-md border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 ${
              errors.notes ? 'border-red-500' : 'border-slate-300'
            }`}
          />
          {errors.notes && (
            <p
              id="resource-notes-error"
              role="alert"
              className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{errors.notes}</span>
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={onDiscard}
            className="whitespace-nowrap shrink-0 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            Discard Draft
          </button>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="whitespace-nowrap shrink-0 rounded-md px-4 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="whitespace-nowrap shrink-0 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              {isEditing ? 'Update Resource' : 'Save Resource'}
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
