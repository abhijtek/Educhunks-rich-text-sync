# Submission Checklist

Use this checklist while reviewing the EduChunks assignment implementation.

## Core Requirements

- [x] Host page renders two iframes.
- [x] Each iframe renders a `contenteditable` rich text editor.
- [x] Each iframe has Bold, Italic, and Strikethrough controls.
- [x] Formatting actions post a typed message to the host.
- [x] Host identifies the source frame and relays to the other frame.
- [x] Receiving frame applies the incoming HTML.
- [x] Sync works in both directions.
- [x] Remote updates do not rebroadcast, preventing infinite loops.

## Nice-to-Have Requirements

- [x] `postMessage` origin is validated.
- [x] Toolbar button state reflects the cursor selection.
- [x] Sync indicator flashes when updates are received.

## Bonus Requirements

- [x] Text typed in one frame syncs to the other frame.
- [x] Cursor position is preserved when remote HTML is applied.
- [x] Undo and redo sync across both frames.
- [x] Host page displays a live action log of message events.

## Manual Test Steps

1. Run `npm install`.
2. Run `npm run dev`.
3. Open the Vite local URL.
4. Select text in Frame A and apply bold, italic, or strikethrough.
5. Confirm Frame B updates and the host action log records the event.
6. Repeat the same formatting test from Frame B to Frame A.
7. Type text in either frame and confirm the other frame updates.
8. Use `Ctrl+Z` or the Undo button and confirm both frames change.
9. Use `Ctrl+Y`, `Ctrl+Shift+Z`, or the Redo button and confirm both frames change.
10. Confirm remote sync flashes the visual indicators without creating repeated log loops.
