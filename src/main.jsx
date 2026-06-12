import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

const INITIAL_HTML =
  "<p>The <strong>quick</strong> brown fox jumps over the lazy dog.</p><p>Select text in either frame, then apply formatting. Typed text, undo, and redo stay synchronized too.</p>";

const CHANNEL = "EDUCHUNKS_RICH_TEXT_SYNC";
const FRAME_IDS = ["A", "B"];

function nowStamp() {
  return new Intl.DateTimeFormat("en", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date());
}

function uid() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function postToFrame(frame, payload) {
  frame?.contentWindow?.postMessage(payload, window.location.origin);
}

function HostApp() {
  const frames = useRef({});
  const [latestHtml, setLatestHtml] = useState(INITIAL_HTML);
  const [logs, setLogs] = useState([]);
  const [lastSync, setLastSync] = useState(null);
  const frameSrc = useMemo(() => {
    const url = new URL(window.location.href);
    url.searchParams.set("frame", "__FRAME__");
    return url.toString();
  }, []);

  const addLog = useCallback((entry) => {
    setLogs((items) => [{ id: uid(), at: nowStamp(), ...entry }, ...items].slice(0, 80));
  }, []);

  useEffect(() => {
    function onMessage(event) {
      if (event.origin !== window.location.origin) {
        addLog({
          direction: "blocked",
          frame: "?",
          type: "ORIGIN_BLOCKED",
          action: event.origin,
        });
        return;
      }

      const data = event.data;
      if (!data || data.channel !== CHANNEL) return;

      const sourceId = FRAME_IDS.find((id) => frames.current[id]?.contentWindow === event.source);

      if (data.type === "FRAME_READY" && sourceId) {
        postToFrame(frames.current[sourceId], {
          channel: CHANNEL,
          type: "INIT_STATE",
          html: latestHtml,
          from: "host",
        });
        addLog({ direction: "host -> frame", frame: sourceId, type: "INIT_STATE", action: "hydrate" });
        return;
      }

      if (!sourceId) return;

      const targetId = sourceId === "A" ? "B" : "A";
      const relayTypes = new Set(["FORMAT_SYNC", "TEXT_SYNC", "UNDO_REDO"]);

      if (!relayTypes.has(data.type)) return;

      setLatestHtml(data.html);
      setLastSync({ from: sourceId, to: targetId, type: data.type, action: data.action, id: uid() });
      addLog({
        direction: "frame -> host",
        frame: sourceId,
        type: data.type,
        action: data.action,
        size: data.html?.length ?? 0,
      });

      postToFrame(frames.current[targetId], {
        ...data,
        relayedBy: "host",
        from: sourceId,
        to: targetId,
        relayedAt: Date.now(),
      });

      addLog({
        direction: "host -> frame",
        frame: targetId,
        type: data.type,
        action: data.action,
        size: data.html?.length ?? 0,
      });
    }

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [addLog, latestHtml]);

  return (
    <main className="min-h-screen bg-[#f7f7f2]">
      <section className="border-b border-[#d8d8ce] bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#6d7680]">EduChunks assessment</p>
            <h1 className="mt-1 text-2xl font-semibold text-[#17212b] sm:text-3xl">Bidirectional Rich Text Sync</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-sm text-[#3f4b57]">
            <StatusPill mark="PM" label="postMessage broker" />
            <StatusPill mark="OK" label="origin checked" />
            <StatusPill mark="SYNC" label={lastSync ? `${lastSync.from} to ${lastSync.to}: ${lastSync.action}` : "waiting"} pulse={Boolean(lastSync)} />
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-4 px-5 py-5 xl:grid-cols-[1fr_360px]">
        <div className="grid gap-4 lg:grid-cols-2">
          {FRAME_IDS.map((id) => (
            <FramePanel
              key={id}
              id={id}
              src={frameSrc.replace("__FRAME__", id)}
              iframeRef={(node) => {
                if (node) frames.current[id] = node;
              }}
              active={lastSync?.to === id}
            />
          ))}
        </div>
        <ActionLog logs={logs} />
      </section>
    </main>
  );
}

function StatusPill({ mark, label, pulse }) {
  return (
    <span className="inline-flex h-9 items-center gap-2 rounded-full border border-[#d7ded9] bg-[#fbfcf9] px-3 font-medium">
      <span className={`text-[10px] font-bold ${pulse ? "text-[#0f9f6e]" : "text-[#60707e]"}`}>{mark}</span>
      {label}
    </span>
  );
}

function FramePanel({ id, src, iframeRef, active }) {
  return (
    <article className={`overflow-hidden rounded-lg border bg-white shadow-sm transition ${active ? "border-[#10a37f] ring-4 ring-[#10a37f]/15" : "border-[#d8d8ce]"}`}>
      <header className="flex h-12 items-center justify-between border-b border-[#e1e1d8] px-4">
        <div className="flex items-center gap-2 font-semibold text-[#17212b]">
          <span className="text-xs font-bold text-[#60707e]">DOC</span>
          Frame {id}
        </div>
        <span className={`h-2.5 w-2.5 rounded-full ${active ? "animate-ping bg-[#10a37f]" : "bg-[#b8c0b7]"}`} />
      </header>
      <iframe
        ref={iframeRef}
        title={`Editor frame ${id}`}
        src={src}
        className="h-[520px] w-full bg-white"
        sandbox="allow-scripts allow-same-origin"
      />
    </article>
  );
}

function ActionLog({ logs }) {
  return (
    <aside className="rounded-lg border border-[#d8d8ce] bg-white shadow-sm">
      <header className="flex h-12 items-center gap-2 border-b border-[#e1e1d8] px-4 font-semibold text-[#17212b]">
        <span className="text-xs font-bold text-[#60707e]">LOG</span>
        Action Log
      </header>
      <div className="max-h-[520px] overflow-auto">
        {logs.length === 0 ? (
          <div className="flex h-40 flex-col items-center justify-center gap-2 text-sm text-[#75808a]">
            <span className="text-xs font-bold">IDLE</span>
            No postMessage events yet
          </div>
        ) : (
          <ol className="divide-y divide-[#ededE6]">
            {logs.map((log) => (
              <li key={log.id} className="px-4 py-3 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-semibold text-[#17212b]">{log.type}</span>
                  <span className="text-xs text-[#75808a]">{log.at}</span>
                </div>
                <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#53606b]">
                  <span>{log.direction}</span>
                  <span>Frame {log.frame}</span>
                  <span>{log.action}</span>
                  {typeof log.size === "number" && <span>{log.size} chars</span>}
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </aside>
  );
}

function EditorFrameApp({ frameId }) {
  const editorRef = useRef(null);
  const applyingRemote = useRef(false);
  const historyRef = useRef([INITIAL_HTML]);
  const historyIndexRef = useRef(0);
  const [active, setActive] = useState({ bold: false, italic: false, strikeThrough: false });
  const [syncFlash, setSyncFlash] = useState(false);
  const [status, setStatus] = useState("Ready");

  const send = useCallback((payload) => {
    window.parent.postMessage(
      {
        channel: CHANNEL,
        frameId,
        ...payload,
      },
      window.location.origin,
    );
  }, [frameId]);

  const updateToolbar = useCallback(() => {
    setActive({
      bold: document.queryCommandState("bold"),
      italic: document.queryCommandState("italic"),
      strikeThrough: document.queryCommandState("strikeThrough"),
    });
  }, []);

  const pushHistory = useCallback((html) => {
    const history = historyRef.current.slice(0, historyIndexRef.current + 1);
    if (history[history.length - 1] === html) return;
    history.push(html);
    historyRef.current = history.slice(-60);
    historyIndexRef.current = historyRef.current.length - 1;
  }, []);

  const captureSelectionOffset = useCallback(() => {
    const root = editorRef.current;
    const selection = window.getSelection();
    if (!root || !selection?.rangeCount || !root.contains(selection.anchorNode)) return null;

    const range = selection.getRangeAt(0);
    const before = range.cloneRange();
    before.selectNodeContents(root);
    before.setEnd(range.startContainer, range.startOffset);

    return {
      start: before.toString().length,
      end: before.toString().length + range.toString().length,
    };
  }, []);

  const restoreSelectionOffset = useCallback((saved) => {
    const root = editorRef.current;
    if (!root || !saved) return;

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    let current = 0;
    let startSet = false;
    let node;

    while ((node = walker.nextNode())) {
      const next = current + node.textContent.length;
      if (!startSet && saved.start <= next) {
        range.setStart(node, Math.max(0, saved.start - current));
        startSet = true;
      }
      if (startSet && saved.end <= next) {
        range.setEnd(node, Math.max(0, saved.end - current));
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        updateToolbar();
        return;
      }
      current = next;
    }

    range.selectNodeContents(root);
    range.collapse(false);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    updateToolbar();
  }, [updateToolbar]);

  const applyHtml = useCallback((html, remote = false) => {
    if (!editorRef.current) return;
    const saved = captureSelectionOffset();
    applyingRemote.current = remote;
    editorRef.current.innerHTML = html;
    pushHistory(html);
    requestAnimationFrame(() => {
      restoreSelectionOffset(saved);
      applyingRemote.current = false;
      if (remote) {
        setSyncFlash(true);
        setStatus("Synced");
        window.setTimeout(() => setSyncFlash(false), 450);
      }
    });
  }, [captureSelectionOffset, pushHistory, restoreSelectionOffset]);

  const broadcastCurrentHtml = useCallback((type, action) => {
    if (!editorRef.current || applyingRemote.current) return;
    const html = editorRef.current.innerHTML;
    pushHistory(html);
    send({ type, action, html });
    setStatus(`Sent ${action}`);
  }, [pushHistory, send]);

  const runFormat = useCallback((command) => {
    editorRef.current?.focus();
    document.execCommand(command, false, null);
    updateToolbar();
    broadcastCurrentHtml("FORMAT_SYNC", command);
  }, [broadcastCurrentHtml, updateToolbar]);

  const stepHistory = useCallback((direction) => {
    const nextIndex = historyIndexRef.current + direction;
    if (nextIndex < 0 || nextIndex >= historyRef.current.length) return;
    historyIndexRef.current = nextIndex;
    const html = historyRef.current[nextIndex];
    if (editorRef.current) editorRef.current.innerHTML = html;
    updateToolbar();
    send({ type: "UNDO_REDO", action: direction < 0 ? "undo" : "redo", html });
    setStatus(direction < 0 ? "Undo synced" : "Redo synced");
  }, [send, updateToolbar]);

  useEffect(() => {
    function onMessage(event) {
      if (event.origin !== window.location.origin) return;
      const data = event.data;
      if (!data || data.channel !== CHANNEL) return;

      if (data.type === "INIT_STATE") {
        applyHtml(data.html, true);
        return;
      }

      if (data.to !== frameId) return;
      if (["FORMAT_SYNC", "TEXT_SYNC", "UNDO_REDO"].includes(data.type)) {
        applyHtml(data.html, true);
      }
    }

    window.addEventListener("message", onMessage);
    send({ type: "FRAME_READY", action: "ready", html: INITIAL_HTML });
    return () => window.removeEventListener("message", onMessage);
  }, [applyHtml, frameId, send]);

  useEffect(() => {
    if (editorRef.current) editorRef.current.innerHTML = INITIAL_HTML;
  }, []);

  return (
    <main className="min-h-screen bg-white p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#77818b]">Iframe {frameId}</div>
          <div className="text-lg font-semibold text-[#17212b]">Rich Text Editor</div>
        </div>
        <div className="flex items-center gap-2 text-xs font-medium text-[#53606b]">
          <span className={`h-2.5 w-2.5 rounded-full ${syncFlash ? "animate-ping bg-[#10a37f]" : "bg-[#b8c0b7]"}`} />
          {status}
        </div>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-[#d8d8ce] bg-[#fbfcf9] p-2">
        <ToolButton label="Bold" active={active.bold} onClick={() => runFormat("bold")} mark="B" />
        <ToolButton label="Italic" active={active.italic} onClick={() => runFormat("italic")} mark="I" italic />
        <ToolButton label="Strikethrough" active={active.strikeThrough} onClick={() => runFormat("strikeThrough")} mark="S" strike />
        <span className="mx-1 h-7 w-px bg-[#d8d8ce]" />
        <ToolButton label="Undo" onClick={() => stepHistory(-1)} mark="Undo" wide />
        <ToolButton label="Redo" onClick={() => stepHistory(1)} mark="Redo" wide />
        <ToolButton label="Reset selection state" onClick={updateToolbar} mark="State" wide />
      </div>

      <div
        ref={editorRef}
        className="editor-surface min-h-[330px] rounded-lg border border-[#cfd7d2] bg-white px-4 py-3 text-base leading-7 text-[#1f2933] shadow-inner focus:border-[#10a37f] focus:ring-4 focus:ring-[#10a37f]/15"
        contentEditable
        suppressContentEditableWarning
        spellCheck
        onInput={() => {
          updateToolbar();
          broadcastCurrentHtml("TEXT_SYNC", "input");
        }}
        onKeyDown={(event) => {
          const key = event.key.toLowerCase();
          if ((event.ctrlKey || event.metaKey) && key === "z" && !event.shiftKey) {
            event.preventDefault();
            stepHistory(-1);
          }
          if ((event.ctrlKey || event.metaKey) && (key === "y" || (key === "z" && event.shiftKey))) {
            event.preventDefault();
            stepHistory(1);
          }
        }}
        onKeyUp={updateToolbar}
        onMouseUp={updateToolbar}
      />

      <div className="mt-3 flex items-center gap-2 text-xs text-[#6b7680]">
        <span className="font-bold">Sync</span>
        Local edits publish to host; remote updates are applied silently to avoid loops.
      </div>
    </main>
  );
}

function ToolButton({ label, active = false, onClick, mark, italic, strike, wide }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={`grid h-9 place-items-center rounded-md border text-sm font-semibold transition ${wide ? "min-w-14 px-3" : "w-9"} ${
        active
          ? "border-[#0f9f6e] bg-[#dff7ee] text-[#0b7251]"
          : "border-[#d8d8ce] bg-white text-[#3f4b57] hover:border-[#9ba99f] hover:bg-[#f1f4ef]"
      }`}
    >
      <span className={`${italic ? "italic" : ""} ${strike ? "line-through" : ""}`}>{mark}</span>
    </button>
  );
}

const params = new URLSearchParams(window.location.search);
const frameId = params.get("frame");
createRoot(document.getElementById("root")).render(
  <React.StrictMode>{FRAME_IDS.includes(frameId) ? <EditorFrameApp frameId={frameId} /> : <HostApp />}</React.StrictMode>,
);
