"use client";

import dynamic from "next/dynamic";

// CKEditor reads `window` when it loads, so it is never rendered on the server.
const CKEditorField = dynamic(() => import("./CKEditorField"), {
  ssr: false,
  loading: () => (
    <div className="flex h-48 items-center justify-center rounded-md border border-secondary-200 text-sm text-secondary-400">
      Loading editor…
    </div>
  ),
});

export default function RichTextEditor({
  value,
  onChange,
  placeholder,
  minHeight,
}: {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: string;
}) {
  return (
    <CKEditorField
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      minHeight={minHeight}
    />
  );
}
