# EduChunks Rich Text Sync

React + Tailwind implementation of the EduChunks iframe rich text synchronization assignment.

## Overview

The app renders a host page with two isolated iframes. Each iframe contains the same rich text editor. The iframes do not communicate with each other directly; every update is sent to the host page with `window.postMessage`, and the host relays the message to the other iframe.

## Features

- Two iframe-based editors with `contenteditable` surfaces.
- Bold, italic, and strikethrough formatting sync.
- Bidirectional updates from Frame A to Frame B and Frame B to Frame A.
- Host page acts as the message broker.
- `postMessage` origin validation.
- No infinite sync loop when a frame receives remote HTML.
- Toolbar active state for current cursor formatting.
- Visual sync indicators on the host and inside each frame.
- Live action log of postMessage events on the host page.
- Text input sync, not only toolbar formatting.
- Cursor position preservation after remote updates.
- Undo and redo synchronization with toolbar buttons and keyboard shortcuts.

## Tech Stack

- React
- Vite
- Tailwind CSS

No backend is required.

## Message Flow

```text
Frame A -> postMessage -> Host -> postMessage -> Frame B
Frame B -> postMessage -> Host -> postMessage -> Frame A
```

Example message payload:

```js
{
  channel: "EDUCHUNKS_RICH_TEXT_SYNC",
  type: "FORMAT_SYNC",
  action: "bold",
  html: "<p>The <strong>quick</strong> brown fox...</p>"
}
```

## Getting Started

Install dependencies:

```bash
npm install
```

Run the development server:

```bash
npm run dev
```

Open the local URL printed by Vite, usually:

```text
http://127.0.0.1:5173
```

Build for production:

```bash
npm run build
```

Preview the production build:

```bash
npm run preview
```

## Project Structure

```text
src/main.jsx      Host app, iframe editor app, postMessage broker logic
src/styles.css    Tailwind import and small global editor styles
index.html        Vite entry HTML
vite.config.js    Vite React + Tailwind configuration
```

## Notes

The app uses `document.execCommand` for the assignment formatting commands because it maps cleanly to `contenteditable` selections and keeps the implementation focused on iframe messaging behavior.
