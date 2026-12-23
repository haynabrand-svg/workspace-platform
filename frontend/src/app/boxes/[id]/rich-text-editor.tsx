"use client";

import { useEffect, useRef } from "react";

type RichTextEditorProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
};

const allowedTags = new Set(["P", "BR", "STRONG", "B", "EM", "I", "U", "S", "DEL", "H1", "H2", "H3", "UL", "OL", "LI", "BLOCKQUOTE", "A", "HR"]);

function cleanEditorHtml(input: string) {
  const parsed = new DOMParser().parseFromString(input, "text/html");
  const walk = (node: ParentNode) => {
    Array.from(node.childNodes).forEach((child) => {
      if (child instanceof HTMLElement) {
        if (!allowedTags.has(child.tagName)) {
          child.replaceWith(...Array.from(child.childNodes));
          return;
        }
        const rawHref = child.tagName === "A" ? (child as HTMLAnchorElement).getAttribute("href") : null;
        Array.from(child.attributes).forEach((attribute) => child.removeAttribute(attribute.name));
        if (child.tagName === "A") {
          if (rawHref && /^https?:\/\//i.test(rawHref)) child.setAttribute("href", rawHref);
          child.setAttribute("target", "_blank");
          child.setAttribute("rel", "noopener noreferrer");
        }
        walk(child);
      } else if (child.nodeType === Node.COMMENT_NODE) {
        child.remove();
      }
    });
  };
  walk(parsed.body);
  return parsed.body.innerHTML;
}

export default function RichTextEditor({ value, onChange, placeholder = "Start writing..." }: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const initialValueRef = useRef(value);

  useEffect(() => {
    if (editorRef.current) editorRef.current.innerHTML = cleanEditorHtml(initialValueRef.current);
  }, []);

  function runCommand(command: string, argument?: string) {
    editorRef.current?.focus();
    document.execCommand(command, false, argument);
    if (editorRef.current) onChange(editorRef.current.innerHTML);
  }

  function insertLink() {
    const url = window.prompt("Enter a link (https://...)");
    if (!url) return;
    if (!/^https?:\/\//i.test(url)) {
      window.alert("Please enter a link beginning with https:// or http://");
      return;
    }
    runCommand("createLink", url);
  }

  return (
    <div className="rich-editor">
      <div className="rich-editor-toolbar" role="toolbar" aria-label="Text formatting">
        <button type="button" aria-label="Bold" title="Bold (Ctrl+B)" onMouseDown={(event) => event.preventDefault()} onClick={() => runCommand("bold")}><strong>B</strong></button>
        <button type="button" aria-label="Italic" title="Italic (Ctrl+I)" onMouseDown={(event) => event.preventDefault()} onClick={() => runCommand("italic")}><em>I</em></button>
        <button type="button" aria-label="Underline" title="Underline (Ctrl+U)" onMouseDown={(event) => event.preventDefault()} onClick={() => runCommand("underline")}><u>U</u></button>
        <button type="button" aria-label="Strikethrough" title="Strikethrough" onMouseDown={(event) => event.preventDefault()} onClick={() => runCommand("strikeThrough")}><s>S</s></button>
        <span className="rich-editor-separator" />
        <button type="button" title="Heading 1" onMouseDown={(event) => event.preventDefault()} onClick={() => runCommand("formatBlock", "H1")}>H1</button>
        <button type="button" title="Heading 2" onMouseDown={(event) => event.preventDefault()} onClick={() => runCommand("formatBlock", "H2")}>H2</button>
        <button type="button" title="Paragraph" onMouseDown={(event) => event.preventDefault()} onClick={() => runCommand("formatBlock", "P")}>¶</button>
        <span className="rich-editor-separator" />
        <button type="button" title="Bulleted list" onMouseDown={(event) => event.preventDefault()} onClick={() => runCommand("insertUnorderedList")}>• List</button>
        <button type="button" title="Numbered list" onMouseDown={(event) => event.preventDefault()} onClick={() => runCommand("insertOrderedList")}>1. List</button>
        <button type="button" title="Quote" onMouseDown={(event) => event.preventDefault()} onClick={() => runCommand("formatBlock", "BLOCKQUOTE")}>❝</button>
        <button type="button" title="Add link" onMouseDown={(event) => event.preventDefault()} onClick={insertLink}>↗</button>
        <span className="rich-editor-separator" />
        <button type="button" title="Undo" onMouseDown={(event) => event.preventDefault()} onClick={() => runCommand("undo")}>↶</button>
        <button type="button" title="Redo" onMouseDown={(event) => event.preventDefault()} onClick={() => runCommand("redo")}>↷</button>
      </div>
      <div
        ref={editorRef}
        className="rich-editor-surface"
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-label="Note content"
        aria-multiline="true"
        data-placeholder={placeholder}
        onInput={(event) => onChange(cleanEditorHtml(event.currentTarget.innerHTML))}
      />
      <div className="rich-editor-footer"><span>Rich text</span><span>Formatting shortcuts supported</span></div>
    </div>
  );
}
