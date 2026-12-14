import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { TRACKS, type TrackRecord } from "../data/tracks";
import "../styles/workbench.css";

interface EvidenceMeasurement {
  path: string;
  label: string;
  sha256: string;
}

interface EvidenceImplementation {
  revision: string;
  path: string;
  lines?: string;
  sha256: string;
}

interface StudyEvidence {
  study: string;
  measurements: EvidenceMeasurement[];
  implementation: EvidenceImplementation[];
  fields?: string;
  preparation_ratio?: number;
  median_launch_seconds?: [number, number];
}

interface EvidenceIndex {
  title: string;
  date: string;
  studies: Record<string, StudyEvidence>;
}

type LaneFilter = "all" | "ft" | "opt";
type HardwareFilter = "all" | "gpu" | "cpu";
type PartnerFilter = "all" | "white-circle" | "openrouter";
type TabMode = "recipes" | "compare";

const fineTuningTracks = TRACKS.filter((track) => track.lane === "ft");
const optimizationTracks = TRACKS.filter((track) => track.lane === "opt");

function normalizeReceiptHref(rawPath: string): string {
  const clean = rawPath.replace(/^\.\.\/hf_space_bounded_reft_writeup\//, "bounded-reft/");
  return clean.startsWith("/") ? clean : `/${clean}`;
}

function parseWorkbenchHash(): { open: boolean; tab: TabMode; trackId: string } {
  const hash = window.location.hash || "";
  if (hash === "#workbench" || hash === "#workbench=") {
    return { open: true, tab: "recipes", trackId: TRACKS[0].id };
  }
  if (hash === "#workbench=compare") {
    return { open: true, tab: "compare", trackId: TRACKS[0].id };
  }
  if (hash.startsWith("#workbench=")) {
    const id = decodeURIComponent(hash.slice("#workbench=".length));
    const found = TRACKS.find((t) => t.id === id);
    return { open: true, tab: "recipes", trackId: found ? found.id : TRACKS[0].id };
  }
  return { open: false, tab: "recipes", trackId: TRACKS[0].id };
}

function copyText(text: string): Promise<boolean> {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(text).then(() => true).catch(() => false);
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return Promise.resolve(ok);
  } catch {
    return Promise.resolve(false);
  }
}

export function HaloWorkbench() {
  const initial = useMemo(() => parseWorkbenchHash(), []);
  const [open, setOpen] = useState<boolean>(initial.open);
  const [tab, setTab] = useState<TabMode>(initial.tab);
  const [selectedId, setSelectedId] = useState<string>(initial.trackId);
  const [query, setQuery] = useState<string>("");
  const [lane, setLane] = useState<LaneFilter>("all");
  const [hardware, setHardware] = useState<HardwareFilter>("all");
  const [partner, setPartner] = useState<PartnerFilter>("all");
  const [evidence, setEvidence] = useState<EvidenceIndex | null>(null);
  const [evidenceError, setEvidenceError] = useState<boolean>(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const launcherRef = useRef<HTMLButtonElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);
  // What to give back on close: the page hash (e.g. #writeups), scroll position and the element that opened us.
  // `captured` stays false for a dialog opened by a deep link on page load: then there is no position to go back to.
  const returnRef = useRef<{ hash: string; scrollY: number; focus: HTMLElement | null; captured: boolean }>({
    hash: "",
    scrollY: 0,
    focus: null,
    captured: false,
  });
  const openRef = useRef<boolean>(initial.open);
  openRef.current = open;
  const [launcherSlot] = useState<HTMLElement | null>(() => document.getElementById("hwb-launcher-slot"));

  const rememberReturn = useCallback((hashBefore: string) => {
    const active = document.activeElement;
    returnRef.current = {
      hash: hashBefore.startsWith("#workbench") ? "" : hashBefore,
      scrollY: window.scrollY,
      focus: active instanceof HTMLElement && active !== document.body ? active : null,
      captured: true,
    };
  }, []);

  // Give focus back to whatever opened the dialog (or the launcher), without scrolling.
  const restoreFocus = useCallback(() => {
    const back = returnRef.current;
    const target = back.focus && back.focus.isConnected ? back.focus : launcherRef.current;
    target?.focus({ preventScroll: true });
  }, []);

  const syncHash = useCallback((nextOpen: boolean, nextTab: TabMode, nextId: string) => {
    const desired = !nextOpen
      ? returnRef.current.hash
      : nextTab === "compare"
        ? "#workbench=compare"
        : `#workbench=${encodeURIComponent(nextId)}`;
    if (window.location.hash !== desired) {
      const base = window.location.pathname + window.location.search;
      window.history.replaceState(null, "", desired ? `${base}${desired}` : base);
    }
  }, []);

  const openModal = useCallback(
    (nextTab: TabMode = tab, nextId: string = selectedId) => {
      if (!openRef.current) rememberReturn(window.location.hash);
      setTab(nextTab);
      setSelectedId(nextId);
      setOpen(true);
      syncHash(true, nextTab, nextId);
    },
    [rememberReturn, selectedId, syncHash, tab],
  );

  const closeModal = useCallback(() => {
    setOpen(false);
    syncHash(false, tab, selectedId);
    const back = returnRef.current;
    window.requestAnimationFrame(() => {
      restoreFocus();
      if (back.captured && Math.abs(window.scrollY - back.scrollY) > 1) window.scrollTo(0, back.scrollY);
      returnRef.current = { hash: "", scrollY: 0, focus: null, captured: false };
    });
  }, [restoreFocus, selectedId, syncHash, tab]);

  // Listen to Cmd+K / Ctrl+K and Escape
  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === "k") {
        ev.preventDefault();
        if (open) closeModal();
        else openModal();
      } else if (ev.key === "Escape" && open) {
        ev.preventDefault();
        closeModal();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [closeModal, open, openModal]);

  // Sync on hashchange (back/forward navigation)
  useEffect(() => {
    const onHash = (ev: HashChangeEvent) => {
      const parsed = parseWorkbenchHash();
      if (parsed.open && !openRef.current) rememberReturn(new URL(ev.oldURL).hash);
      // Closed by navigation (e.g. Back): keep the destination hash and scroll, only give focus back.
      if (!parsed.open && openRef.current) {
        window.requestAnimationFrame(() => {
          restoreFocus();
          returnRef.current = { hash: "", scrollY: 0, focus: null, captured: false };
        });
      }
      setOpen(parsed.open);
      if (parsed.open) {
        // A link to one track wins over the current filters, so it is not swapped for the first match.
        if (window.location.hash.startsWith("#workbench=") && parsed.tab === "recipes") {
          setQuery("");
          setLane("all");
          setHardware("all");
          setPartner("all");
        }
        setTab(parsed.tab);
        setSelectedId(parsed.trackId);
      }
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [rememberReturn, restoreFocus]);

  // Load live /techreport/evidence.json once opened
  useEffect(() => {
    if (!open || evidence || evidenceError) return;
    let cancelled = false;
    fetch("/techreport/evidence.json")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<EvidenceIndex>;
      })
      .then((data) => {
        if (!cancelled) setEvidence(data);
      })
      .catch(() => {
        if (!cancelled) setEvidenceError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [evidence, evidenceError, open]);

  // Focus the search input once, when the dialog opens (not on every item change)
  useEffect(() => {
    if (!open) return;
    window.requestAnimationFrame(() => searchRef.current?.focus({ preventScroll: true }));
  }, [open]);

  // Keep the active item visible in the list
  useEffect(() => {
    if (open && tab === "recipes") {
      window.requestAnimationFrame(() => {
        const active = document.querySelector<HTMLElement>('.hwb-item[aria-current="true"]');
        active?.scrollIntoView({ block: "nearest" });
      });
    }
  }, [open, selectedId, tab]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TRACKS.filter((t) => {
      if (lane !== "all" && t.lane !== lane) return false;
      if (hardware === "gpu" && t.hardware === "16 CPUs") return false;
      if (hardware === "cpu" && t.hardware !== "16 CPUs") return false;
      if (partner !== "all" && !t.partnerTracks.includes(partner)) return false;
      if (!q) return true;
      const hay = `${t.id} ${t.shortTitle} ${t.model} ${t.branch ?? ""} ${t.summary} ${t.partnerTracks.join(" ")}`.toLowerCase();
      return hay.includes(q);
    });
  }, [hardware, lane, partner, query]);

  const selected: TrackRecord = useMemo(() => {
    const direct = filtered.find((t) => t.id === selectedId);
    if (direct) return direct;
    const any = TRACKS.find((t) => t.id === selectedId);
    return filtered[0] ?? any ?? TRACKS[0];
  }, [filtered, selectedId]);

  const selectedEvidence: StudyEvidence | undefined = evidence?.studies[selected.id];

  // When the filter hides the chosen track, the first match is shown: keep the selection and URL on that one.
  useEffect(() => {
    if (!open || tab !== "recipes" || filtered.length === 0 || selected.id === selectedId) return;
    setSelectedId(selected.id);
    syncHash(true, "recipes", selected.id);
  }, [filtered.length, open, selected.id, selectedId, syncHash, tab]);

  const resetFilters = () => {
    setQuery("");
    setLane("all");
    setHardware("all");
    setPartner("all");
  };

  const handleCopy = (key: string, text: string) => {
    copyText(text).then((ok) => {
      if (!ok) return;
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((cur) => (cur === key ? null : cur));
      }, 1600);
    });
  };

  const selectTrack = (id: string, switchToRecipes = false) => {
    setSelectedId(id);
    const nextTab = switchToRecipes ? "recipes" : tab;
    if (switchToRecipes) setTab("recipes");
    syncHash(true, nextTab, id);
  };

  const maxCpuRatio = useMemo(() => {
    if (!evidence) return 47.2;
    const ratios = TRACKS.filter((t) => t.hardware === "16 CPUs")
      .map((t) => evidence.studies[t.id]?.preparation_ratio ?? 0);
    return Math.max(47.2, ...ratios);
  }, [evidence]);

  const launcher = (
    <button
        ref={launcherRef}
        type="button"
        className="hwb-launcher"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="halo-workbench-dialog"
        onClick={() => openModal()}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="2" y="2" width="8.5" height="8.5" rx="2.1" fill="#2b57ce" />
          <rect x="13.5" y="2" width="8.5" height="8.5" rx="2.1" fill="#f09236" />
          <rect x="2" y="13.5" width="8.5" height="8.5" rx="2.1" fill="#edbc39" />
          <rect x="13.5" y="13.5" width="8.5" height="8.5" rx="2.1" fill="#228773" />
        </svg>
        <span className="hwb-launcher-full">Halo Workbench · {TRACKS.length} recipes</span>
        <span className="hwb-launcher-short">Workbench</span>
        <span className="hwb-launcher-badge" aria-hidden="true">⌘K</span>
      </button>
  );

  return (
    <>
      {launcherSlot ? createPortal(launcher, launcherSlot) : launcher}

      {open && (
        <div
          className="hwb-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <section
            id="halo-workbench-dialog"
            className="hwb-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Halo Workbench — recipes, commands, and receipts"
          >
            <header className="hwb-head">
              <div className="hwb-brand">
                <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                  <rect x="2" y="2" width="8.5" height="8.5" rx="2.1" fill="#2b57ce" />
                  <rect x="13.5" y="2" width="8.5" height="8.5" rx="2.1" fill="#f09236" />
                  <rect x="2" y="13.5" width="8.5" height="8.5" rx="2.1" fill="#edbc39" />
                  <rect x="13.5" y="13.5" width="8.5" height="8.5" rx="2.1" fill="#228773" />
                </svg>
                <div>
                  <h2 className="hwb-brand-title">Halo Workbench</h2>
                  <p className="hwb-brand-sub">Filter all {TRACKS.length} entries, copy reproduce commands, and open raw receipts</p>
                </div>
              </div>

              <div className="hwb-head-actions">
                <div className="hwb-tabs" role="tablist" aria-label="Workbench views">
                  <button
                    type="button"
                    role="tab"
                    className="hwb-tab"
                    aria-selected={tab === "recipes"}
                    onClick={() => {
                      setTab("recipes");
                      syncHash(true, "recipes", selected.id);
                    }}
                  >
                    Recipes &amp; receipts
                  </button>
                  <button
                    type="button"
                    role="tab"
                    className="hwb-tab"
                    aria-selected={tab === "compare"}
                    onClick={() => {
                      setTab("compare");
                      syncHash(true, "compare", selected.id);
                    }}
                  >
                    Compare all {TRACKS.length}
                  </button>
                </div>

                <button type="button" className="hwb-close" onClick={closeModal} aria-label="Close Halo Workbench">
                  Close
                </button>
              </div>
            </header>

            {tab === "recipes" ? (
              <div className="hwb-body">
                <aside className="hwb-sidebar" aria-label="Filter tracks">
                  <div className="hwb-controls">
                    <input
                      ref={searchRef}
                      type="search"
                      className="hwb-search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Filter by model, SQL, LoRA, CPU, partner…"
                      aria-label="Filter Halo entries"
                    />
                    <div className="hwb-chips" role="group" aria-label="Track filters">
                      <button
                        type="button"
                        className="hwb-chip"
                        aria-pressed={lane === "all" && hardware === "all" && partner === "all" && query === ""}
                        onClick={resetFilters}
                      >
                        All ({TRACKS.length})
                      </button>
                      <button
                        type="button"
                        className="hwb-chip"
                        aria-pressed={lane === "ft"}
                        onClick={() => setLane(lane === "ft" ? "all" : "ft")}
                      >
                        Fine-tuning ({fineTuningTracks.length})
                      </button>
                      <button
                        type="button"
                        className="hwb-chip"
                        aria-pressed={lane === "opt"}
                        onClick={() => setLane(lane === "opt" ? "all" : "opt")}
                      >
                        Optimization ({optimizationTracks.length})
                      </button>
                      <button
                        type="button"
                        className="hwb-chip"
                        aria-pressed={hardware === "gpu"}
                        onClick={() => setHardware(hardware === "gpu" ? "all" : "gpu")}
                      >
                        1× GPU
                      </button>
                      <button
                        type="button"
                        className="hwb-chip"
                        aria-pressed={hardware === "cpu"}
                        onClick={() => setHardware(hardware === "cpu" ? "all" : "cpu")}
                      >
                        16 CPUs
                      </button>
                      <button
                        type="button"
                        className="hwb-chip"
                        aria-pressed={partner === "white-circle"}
                        onClick={() => setPartner(partner === "white-circle" ? "all" : "white-circle")}
                      >
                        White Circle
                      </button>
                      <button
                        type="button"
                        className="hwb-chip"
                        aria-pressed={partner === "openrouter"}
                        onClick={() => setPartner(partner === "openrouter" ? "all" : "openrouter")}
                      >
                        OpenRouter
                      </button>
                    </div>
                  </div>

                  <select
                    className="hwb-select"
                    aria-label="Choose a Halo track"
                    value={filtered.length ? selected.id : ""}
                    disabled={filtered.length === 0}
                    onChange={(e) => selectTrack(e.target.value)}
                  >
                    {filtered.length === 0 ? (
                      <option value="">No matching tracks</option>
                    ) : (
                      filtered.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.id} · {item.shortTitle}
                        </option>
                      ))
                    )}
                  </select>

                  <div className="hwb-list" role="listbox" aria-label="Matching Halo tracks">
                    {filtered.length === 0 ? (
                      <p className="hwb-meta-line" style={{ padding: "12px" }}>
                        No tracks match that filter.
                      </p>
                    ) : (
                      filtered.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          className="hwb-item"
                          aria-current={item.id === selected.id ? "true" : undefined}
                          onClick={() => selectTrack(item.id)}
                        >
                          <div className="hwb-item-top">
                            <span className="hwb-item-id">{item.id}</span>
                            <span className="hwb-item-hw">{item.hardware}</span>
                          </div>
                          <span className="hwb-item-title">{item.shortTitle}</span>
                          <span className="hwb-item-metric">{item.headline}</span>
                        </button>
                      ))
                    )}
                  </div>
                </aside>

                {filtered.length === 0 ? (
                <div className="hwb-detail" aria-live="polite">
                  <div className="hwb-card hwb-empty">
                    <p className="hwb-headline">No tracks match these filters.</p>
                    <p className="hwb-meta-line">Clear the search and chips to see all {TRACKS.length} entries.</p>
                    <button type="button" className="hwb-btn-primary" onClick={resetFilters}>
                      Reset filters
                    </button>
                  </div>
                </div>
                ) : (
                <div className="hwb-detail" aria-live="polite">
                  <div className="hwb-detail-head">
                    <div className="hwb-tags">
                      <span className="hwb-tag">{selected.id}</span>
                      <span className="hwb-tag">{selected.hardware}</span>
                      <span className="hwb-tag">
                        {selected.id === "ft-meta" ? "Training" : "Cold run"}{" "}
                        {selected.minutes === null ? "not measured" : `~${selected.minutes} min`}
                      </span>
                      {selected.partnerTracks.map((pt) => (
                        <span key={pt} className="hwb-tag hwb-tag-partner">
                          Partner: {pt}
                        </span>
                      ))}
                    </div>
                    <h3 className="hwb-detail-title">{selected.shortTitle}</h3>
                    <p className="hwb-model">
                      Model: {selected.model}{selected.branch && <> · Branch: {selected.branch}</>}
                    </p>
                    <div className="hwb-actions">
                      <a className="hwb-btn-primary" href={`/${selected.studyHref}`}>
                        Open study page →
                      </a>
                      <a className="hwb-btn-secondary" href={`/${selected.reportHref}`}>
                        Technical report
                      </a>
                      <button
                        type="button"
                        className="hwb-btn-secondary"
                        onClick={() =>
                          handleCopy(
                            `link-${selected.id}`,
                            `${window.location.origin}${window.location.pathname}#workbench=${encodeURIComponent(selected.id)}`,
                          )
                        }
                      >
                        {copiedKey === `link-${selected.id}` ? "Link copied" : "Copy share link"}
                      </button>
                    </div>
                  </div>

                  <div className="hwb-card">
                    <p className="hwb-card-kicker">Verified headline &amp; scope</p>
                    <p className="hwb-headline">{selected.headline}</p>
                    <p className="hwb-caveat">{selected.caveat}</p>
                    <p className="hwb-meta-line">
                      Manifest metric: {selected.baseline} → {selected.value} {selected.unit} ({selected.metric})
                    </p>
                  </div>

                  <div className="hwb-card">
                    <div className="hwb-cmd-head">
                      <p className="hwb-card-kicker">Reproduce command (run.command)</p>
                      <button
                        type="button"
                        className="hwb-btn-secondary"
                        onClick={() => handleCopy(`run-${selected.id}`, selected.runCommand)}
                      >
                        {copiedKey === `run-${selected.id}` ? "Copied" : "Copy command"}
                      </button>
                    </div>
                    <pre className="hwb-code"><code>{selected.runCommand}</code></pre>
                    {selected.evalCommand && (
                      <>
                        <div className="hwb-cmd-head" style={{ marginTop: "6px" }}>
                          <p className="hwb-card-kicker">Evaluation command (finetune.eval_command)</p>
                          <button
                            type="button"
                            className="hwb-btn-secondary"
                            onClick={() => handleCopy(`eval-${selected.id}`, selected.evalCommand)}
                          >
                            {copiedKey === `eval-${selected.id}` ? "Copied" : "Copy eval"}
                          </button>
                        </div>
                        <pre className="hwb-code"><code>{selected.evalCommand}</code></pre>
                      </>
                    )}
                  </div>

                  <div className="hwb-card">
                    <p className="hwb-card-kicker">Raw measurement receipts &amp; code provenance</p>
                    {selectedEvidence ? (
                      <>
                        {selectedEvidence.fields && (
                          <p className="hwb-meta-line">How to verify: {selectedEvidence.fields}</p>
                        )}
                        <div className="hwb-receipts">
                          {selectedEvidence.measurements.map((m) => (
                            <div key={m.path} className="hwb-receipt-row">
                              <a
                                className="hwb-receipt-link"
                                href={normalizeReceiptHref(m.path)}
                                target="_blank"
                                rel="noreferrer"
                              >
                                {m.label} · {m.path.replace(/^\.\.\/hf_space_bounded_reft_writeup\//, "bounded-reft/")}
                              </a>
                              <span className="hwb-sha">sha256 {m.sha256.slice(0, 10)}</span>
                            </div>
                          ))}
                        </div>
                        {selectedEvidence.implementation.length > 0 && (
                          <div className="hwb-receipts" style={{ marginTop: "6px" }}>
                            {selectedEvidence.implementation.map((imp) => (
                              <div key={`${imp.revision}-${imp.path}`} className="hwb-receipt-row">
                                <span>
                                  <strong>{imp.path}</strong>
                                  {imp.lines ? ` (lines ${imp.lines})` : ""}
                                </span>
                                <span className="hwb-sha">rev {imp.revision.slice(0, 8)}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </>
                    ) : evidenceError ? (
                      <p className="hwb-meta-line">
                        Open the <a className="hwb-receipt-link" href="/techreport/evidence.json">evidence index JSON</a> directly to inspect receipts.
                      </p>
                    ) : (
                      <p className="hwb-meta-line">Loading verified receipts from /techreport/evidence.json…</p>
                    )}
                  </div>
                </div>
                )}
              </div>
            ) : (
              <div className="hwb-compare">
                <div>
                  <p className="hwb-card-kicker" style={{ marginBottom: "10px" }}>
                    Fine-tuning · {fineTuningTracks.length} adapters
                  </p>
                  <div className="hwb-compare-grid">
                    {fineTuningTracks.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        className="hwb-compare-card"
                        onClick={() => selectTrack(t.id, true)}
                      >
                        <div className="hwb-item-top">
                          <span className="hwb-item-id">{t.id}</span>
                          <span className="hwb-item-hw">
                            {t.minutes === null ? "not measured" : `~${t.minutes} min`}
                          </span>
                        </div>
                        <span className="hwb-item-title">{t.shortTitle}</span>
                        <strong style={{ fontSize: "14px", color: "#132642" }}>{t.headline}</strong>
                        <span className="hwb-item-metric">{t.caveat}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="hwb-card-kicker" style={{ marginBottom: "10px" }}>
                    Optimization — 1 GPU LoRA + 6 native 16-CPU tokenizers (click any card to verify)
                  </p>
                  <div className="hwb-compare-grid">
                    {optimizationTracks.map((t) => {
                      const ratio = evidence?.studies[t.id]?.preparation_ratio;
                      const launch = evidence?.studies[t.id]?.median_launch_seconds;
                      const pct =
                        t.id === "opt-meta"
                          ? 100
                          : ratio
                            ? Math.min(100, Math.round((ratio / maxCpuRatio) * 100))
                            : 75;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          className="hwb-compare-card"
                          onClick={() => selectTrack(t.id, true)}
                        >
                          <div className="hwb-item-top">
                            <span className="hwb-item-id">{t.id}</span>
                            <span className="hwb-item-hw">{t.hardware}</span>
                          </div>
                          <span className="hwb-item-title">{t.shortTitle}</span>
                          <strong style={{ fontSize: "14px", color: "#132642" }}>{t.headline}</strong>
                          {ratio && launch ? (
                            <span className="hwb-item-metric">
                              {ratio.toFixed(2)}× prep rate · {launch[0].toFixed(2)}s → {launch[1].toFixed(2)}s launch-to-exit
                            </span>
                          ) : (
                            <span className="hwb-item-metric">{t.caveat}</span>
                          )}
                          <div className="hwb-bar-track" aria-hidden="true">
                            <div className="hwb-bar-fill" style={{ width: `${pct}%` }} />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}

export default HaloWorkbench;
