"use client";

import { ImagePlus, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

type Preview = { id: string; file: File; url: string };

export function AccountPropertyPhotoPicker({
  disabled,
  maxFiles = 12,
  formId,
  labels,
}: {
  disabled?: boolean;
  maxFiles?: number;
  /** Associate file input with a form outside this component (keeps previews on validation errors). */
  formId?: string;
  labels: {
    choose: string;
    addMore: string;
    hint: string;
    selected: string;
  };
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [previews, setPreviews] = useState<Preview[]>([]);
  const previewsRef = useRef<Preview[]>([]);

  useEffect(() => {
    previewsRef.current = previews;
  }, [previews]);

  useEffect(() => {
    return () => {
      for (const p of previewsRef.current) URL.revokeObjectURL(p.url);
    };
  }, []);

  function syncInputFiles(next: Preview[]) {
    const input = inputRef.current;
    if (!input) return;
    const dt = new DataTransfer();
    for (const p of next) dt.items.add(p.file);
    input.files = dt.files;
  }

  function addFiles(fileList: FileList | null) {
    if (!fileList?.length || disabled) return;
    const images = Array.from(fileList).filter((f) => f.type.startsWith("image/") && f.size > 0);
    if (images.length === 0) return;

    setPreviews((prev) => {
      const room = maxFiles - prev.length;
      const slice = images.slice(0, Math.max(0, room));
      const next = [
        ...prev,
        ...slice.map((file) => ({
          id: `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2)}`,
          file,
          url: URL.createObjectURL(file),
        })),
      ];
      syncInputFiles(next);
      return next;
    });
  }

  function remove(id: string) {
    setPreviews((prev) => {
      const removed = prev.find((p) => p.id === id);
      if (removed) URL.revokeObjectURL(removed.url);
      const next = prev.filter((p) => p.id !== id);
      syncInputFiles(next);
      return next;
    });
  }

  return (
    <div className="space-y-3">
      <input
        ref={inputRef}
        type="file"
        name="photos"
        form={formId}
        accept="image/*"
        multiple
        className="sr-only"
        disabled={disabled}
        onChange={(e) => {
          addFiles(e.target.files);
          e.target.value = "";
        }}
      />

      <button
        type="button"
        disabled={disabled || previews.length >= maxFiles}
        onClick={() => inputRef.current?.click()}
        className={cn(
          "account-photo-dropzone w-full text-left",
          (disabled || previews.length >= maxFiles) && "opacity-60",
        )}
      >
        <span className="account-photo-dropzone__icon" aria-hidden>
          <ImagePlus className="size-6" />
        </span>
        <span className="account-photo-dropzone__copy">
          <span className="account-photo-dropzone__title">
            {previews.length > 0 ? labels.addMore : labels.choose}
          </span>
          <span className="account-photo-dropzone__hint">
            {labels.hint.replace("{max}", String(maxFiles))}
            {previews.length > 0
              ? ` · ${labels.selected.replace("{count}", String(previews.length))}`
              : ""}
          </span>
        </span>
      </button>

      {previews.length > 0 ? (
        <ul className="account-photo-grid" aria-label={`${previews.length} photos selected`}>
          {previews.map((p, index) => (
            <li key={p.id} className="account-photo-grid__item">
              {/* eslint-disable-next-line @next/next/no-img-element -- blob preview */}
              <img src={p.url} alt="" className="account-photo-grid__img" />
              <span className="account-photo-grid__badge">{index + 1}</span>
              <button
                type="button"
                className="account-photo-grid__remove"
                aria-label={`Remove photo ${index + 1}`}
                onClick={() => remove(p.id)}
              >
                <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
