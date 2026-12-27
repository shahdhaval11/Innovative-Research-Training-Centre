"use client";

import { CKEditor } from "@ckeditor/ckeditor5-react";
import {
  Autoformat,
  BlockQuote,
  Bold,
  ClassicEditor,
  Essentials,
  Heading,
  Indent,
  Italic,
  Link,
  List,
  Paragraph,
  Underline,
  type EditorConfig,
} from "ckeditor5";
import "ckeditor5/ckeditor5.css";

// "GPL" runs CKEditor under its open-source licence. Set NEXT_PUBLIC_CKEDITOR_LICENSE_KEY
// to a key from ckeditor.com to use it under a commercial licence instead.
const LICENSE_KEY = process.env.NEXT_PUBLIC_CKEDITOR_LICENSE_KEY || "GPL";

const CONFIG: EditorConfig = {
  licenseKey: LICENSE_KEY,
  plugins: [
    Essentials,
    Paragraph,
    Heading,
    Bold,
    Italic,
    Underline,
    Link,
    List,
    Indent,
    BlockQuote,
    Autoformat,
  ],
  toolbar: [
    "undo",
    "redo",
    "|",
    "heading",
    "|",
    "bold",
    "italic",
    "underline",
    "link",
    "|",
    "bulletedList",
    "numberedList",
    "outdent",
    "indent",
    "|",
    "blockQuote",
  ],
  heading: {
    options: [
      { model: "paragraph", title: "Paragraph", class: "ck-heading_paragraph" },
      { model: "heading2", view: "h2", title: "Heading", class: "ck-heading_heading2" },
      { model: "heading3", view: "h3", title: "Subheading", class: "ck-heading_heading3" },
    ],
  },
  link: { defaultProtocol: "https://", addTargetToExternalLinks: true },
};

// Loaded only in the browser, through RichTextEditor.
export default function CKEditorField({
  value,
  onChange,
  placeholder,
  minHeight = "12rem",
}: {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: string;
}) {
  return (
    <div
      style={{ "--rte-min-height": minHeight } as React.CSSProperties}
      // Tailwind's reset removes list bullets and heading sizes, so put them back for the editing area.
      className="min-w-0 text-sm text-secondary-800 [&_.ck-content]:leading-relaxed [&_.ck-content_blockquote]:border-l-4 [&_.ck-content_blockquote]:border-secondary-200 [&_.ck-content_blockquote]:pl-3 [&_.ck-content_blockquote]:italic [&_.ck-content_h2]:my-2 [&_.ck-content_h2]:text-base [&_.ck-content_h2]:font-bold [&_.ck-content_h3]:my-2 [&_.ck-content_h3]:font-bold [&_.ck-content_li]:my-0.5 [&_.ck-content_a]:text-primary-700 [&_.ck-content_a]:underline [&_.ck-content_ol]:list-decimal [&_.ck-content_ol]:pl-5 [&_.ck-content_p]:my-1.5 [&_.ck-content_ul]:list-disc [&_.ck-content_ul]:pl-5 [&_.ck-editor__editable]:min-h-(--rte-min-height)"
    >
      <CKEditor
        editor={ClassicEditor}
        config={{ ...CONFIG, placeholder }}
        data={value}
        onChange={(_event, editor) => onChange(editor.getData())}
      />
    </div>
  );
}
