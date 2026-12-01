import React, {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { ChevronUp, Play, Volume1, Volume2, VolumeX } from "lucide-react";
import VolumeSlider from "./VolumeSlider.jsx";
import {
  chapterAt,
  chapterMarks,
  clockTime,
  endsAt,
  timeCounter,
} from "../../core/player-time.mjs";
import { language } from "../../core/i18n.mjs";

/*
 * The player's bottom bar pieces (issue #140), shared by the HUD and the
 * theater so both behave the same: the time counter, the volume control
 * whose slider stays folded until wanted, the chapter ticks on the
 * timeline, the time and chapter under the pointer, the chapter list
 * (issue #163, which replaced the strip under the timeline) and the "ends
 * at" clock. Numbers and the timeline stay left-to-right in Arabic too.
 */

const COUNTER_KEY = "riwaq.timeCounter";
const savedMode = () => {
  try {
    return localStorage.getItem(COUNTER_KEY) === "remaining"
      ? "remaining"
      : "elapsed";
  } catch {
    return "elapsed";
  }
};

/** "elapsed / total"; a click (or Enter) shows "-remaining / total". */
export function TimeCounter({ player, className = "" }) {
  const [mode, setMode] = useState(savedMode);
  const live = !!player.live || !(player.duration > 0);
  const toggle = () => {
    const next = mode === "remaining" ? "elapsed" : "remaining";
    setMode(next);
    try {
      localStorage.setItem(COUNTER_KEY, next);
    } catch {}
  };
  const text = timeCounter(player, mode);
  if (live)
    return (
      <span className={`time-counter ${className}`} dir="ltr">
        {text}
      </span>
    );
  return (
    <button
      type="button"
      className={`time-counter ${className}`}
      dir="ltr"
      title={mode === "remaining" ? "اعرض الوقت المنقضي" : "اعرض الوقت المتبقي"}
      aria-label={
        mode === "remaining"
          ? `الوقت المتبقي ${text}، اضغط لعرض الوقت المنقضي`
          : `الوقت المنقضي ${text}، اضغط لعرض الوقت المتبقي`
      }
      onClick={toggle}
    >
      {text}
    </button>
  );
}

/**
 * The volume button and its slider. The slider is folded until the pointer
 * rests on the control or the keyboard focuses it (CSS), a touch on the
 * button opens it (a second touch mutes), and it stays open while it is
 * being dragged even when the pointer wanders off. A key or the wheel never
 * unfolds it (issue #147): those show VolumeOsd in the middle instead.
 */
export function VolumeControl({
  volume = 0,
  max = 150,
  muted = false,
  onMute,
  onChange,
  showValue = true,
}) {
  const [touchOpen, setTouchOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const pointer = useRef("mouse");
  const box = useRef(null);
  useEffect(() => {
    if (!dragging) return;
    const end = () => setDragging(false);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    return () => {
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
    };
  }, [dragging]);
  // A touch elsewhere folds a slider a touch opened.
  useEffect(() => {
    if (!touchOpen) return;
    const away = (e) => {
      if (!box.current?.contains(e.target)) setTouchOpen(false);
    };
    window.addEventListener("pointerdown", away, true);
    return () => window.removeEventListener("pointerdown", away, true);
  }, [touchOpen]);
  const silent = muted || !volume;
  return (
    <div
      ref={box}
      className={`volume-group ${touchOpen || dragging ? "open" : ""}`}
      onPointerDownCapture={(e) => {
        pointer.current = e.pointerType || "mouse";
        if (e.target.closest?.(".volume-control")) setDragging(true);
      }}
    >
      <button
        type="button"
        className="volume-button"
        title={silent ? "إلغاء كتم الصوت (M)" : "كتم الصوت (M)"}
        aria-label={silent ? "إلغاء كتم الصوت" : "كتم الصوت"}
        aria-pressed={!!muted}
        onClick={() => {
          if (pointer.current === "touch" && !touchOpen)
            return setTouchOpen(true);
          onMute?.();
        }}
      >
        {silent ? <VolumeX size={19} /> : <Volume2 size={19} />}
      </button>
      <span className="volume-fold">
        <VolumeSlider
          volume={volume}
          max={max}
          muted={muted}
          onChange={onChange}
        />
        {showValue && (
          <small className="volume-value" dir="ltr">
            {Math.round(volume || 0)}%
          </small>
        )}
      </span>
    </div>
  );
}

/** Chapters for this player state; memoized on what they depend on. */
export function useChapters(player) {
  return useMemo(
    () =>
      chapterMarks(player.chapters, player.duration, { live: !!player.live }),
    [player.chapters, player.duration, player.live],
  );
}

/** Thin dividers on the timeline where chapters begin. */
export function ChapterTicks({ marks, duration, className = "chapter-tick" }) {
  if (!marks.length || !(duration > 0)) return null;
  return marks
    .filter((m) => m.start > 0)
    .map((m) => (
      <i
        key={m.index}
        className={className}
        aria-hidden="true"
        style={{ left: `${(m.start / duration) * 100}%` }}
      />
    ));
}

/** A chapter's name, or its number when the file gave it none. */
export function chapterName(mark) {
  if (!mark) return "";
  return mark.title || `الفصل ${mark.index + 1}`;
}

/**
 * The time under the pointer on the timeline and, to its right, the name
 * of the chapter at that time (issue #163). Shown under the seek preview,
 * or on its own when there is no preview. Long names are cut with an
 * ellipsis; the full name is in the tooltip.
 */
export function SeekLabel({ time, marks = [], className = "", style }) {
  const chapter = marks.length ? chapterAt(marks, time) : null;
  const name = chapterName(chapter);
  return (
    <b
      className={`seek-label ${chapter ? "has-chapter" : ""} ${className}`}
      dir="ltr"
      style={style}
    >
      <span className="seek-label-time">{clockTime(time)}</span>
      {chapter && (
        <span className="seek-label-chapter" dir="auto" title={name}>
          {name}
        </span>
      )}
    </b>
  );
}

/**
 * The playing chapter beside the counter (issue #163): a button that opens
 * the list of chapters, each with its start time and name, the playing one
 * marked. A pick seeks to its start. Arrows, Home, End and the page keys
 * move in the list, Enter or Space picks, Escape closes; a press elsewhere
 * or the window losing focus closes it too. The list scrolls to the
 * playing chapter when it opens. `open` is the caller's, so the controls
 * stay awake while it is open; a new file closes it.
 */
export function ChapterMenu({
  marks,
  position,
  videoId,
  open,
  onOpenChange,
  onSeek,
  onDismiss,
}) {
  const root = useRef(null);
  const trigger = useRef(null);
  const set = useRef(onOpenChange);
  set.current = onOpenChange;
  const has = marks.length > 0;
  const current = chapterAt(marks, position);
  const close = (refocus) => {
    set.current?.(false);
    if (refocus) trigger.current?.focus({ preventScroll: true });
  };
  // A new file, or chapters gone, close a list that belonged to the old one.
  useEffect(() => {
    set.current?.(false);
  }, [videoId]);
  useEffect(() => {
    if (open && !has) set.current?.(false);
  }, [open, has]);
  useEffect(() => {
    if (!open) return;
    const items = () => [
      ...(root.current?.querySelectorAll('[role="menuitemradio"]') || []),
    ];
    const outside = (e) => {
      if (root.current?.contains(e.target)) return;
      onDismiss?.();
      close(false);
    };
    const key = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        close(true);
        return;
      }
      if (!root.current?.contains(e.target)) return;
      const moves = [
        "ArrowDown",
        "ArrowUp",
        "Home",
        "End",
        "PageDown",
        "PageUp",
      ];
      if (!moves.includes(e.key)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      const list = items();
      if (!list.length) return;
      const at = list.indexOf(document.activeElement);
      const page = 5;
      const next =
        e.key === "Home"
          ? 0
          : e.key === "End"
            ? list.length - 1
            : e.key === "PageDown"
              ? Math.min(list.length - 1, Math.max(0, at) + page)
              : e.key === "PageUp"
                ? Math.max(0, at - page)
                : (at + (e.key === "ArrowDown" ? 1 : -1) + list.length) %
                  list.length;
      list[next]?.focus({ preventScroll: true });
      list[next]?.scrollIntoView?.({ block: "nearest" });
    };
    const blur = () => close(false);
    // Open on the playing chapter: in view, and focused for the keyboard.
    const frame = requestAnimationFrame(() => {
      const box = root.current?.querySelector(".chapter-menu-list");
      const item =
        root.current?.querySelector('[aria-checked="true"]') || items()[0];
      if (box && item)
        box.scrollTop = Math.max(
          0,
          item.offsetTop - box.clientHeight / 2 + item.offsetHeight / 2,
        );
      item?.focus({ preventScroll: true });
    });
    document.addEventListener("pointerdown", outside, true);
    window.addEventListener("keydown", key, true);
    window.addEventListener("blur", blur);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("pointerdown", outside, true);
      window.removeEventListener("keydown", key, true);
      window.removeEventListener("blur", blur);
    };
  }, [open]);
  // The list opens at the button's start; in a narrow window it moves back
  // inside it (8 px from each side), whatever the reading direction.
  const [shift, setShift] = useState(0);
  useLayoutEffect(() => {
    if (!open) return setShift(0);
    const box = root.current?.querySelector(".chapter-menu");
    if (!box) return;
    const rect = box.getBoundingClientRect();
    const left = rect.left - shift;
    const right = rect.right - shift;
    const room = document.documentElement.clientWidth || window.innerWidth;
    const next = left < 8 ? 8 - left : right > room - 8 ? room - 8 - right : 0;
    if (Math.abs(next - shift) > 0.5) setShift(next);
  }, [open, marks.length]);
  if (!has) return null;
  const name = current ? chapterName(current) : "الفصول";
  const keep = (e) => e.stopPropagation();
  return (
    <div
      ref={root}
      className={`chapter-control ${open ? "open" : ""}`}
      onPointerUp={keep}
      onClick={keep}
      onDoubleClick={keep}
      onWheel={keep}
    >
      <button
        ref={trigger}
        type="button"
        className="chapter-now"
        aria-haspopup="menu"
        aria-expanded={open}
        title="الفصول"
        aria-label={
          current
            ? `الفصل الحالي: ${name}. اعرض قائمة الفصول`
            : "اعرض قائمة الفصول"
        }
        onClick={() => set.current?.(!open)}
      >
        <span className="chapter-now-name" dir="auto">
          {name}
        </span>
        <ChevronUp size={14} aria-hidden="true" />
      </button>
      {open && (
        <div
          className="chapter-menu"
          role="menu"
          aria-label="الفصول"
          style={shift ? { translate: `${Math.round(shift)}px 0` } : undefined}
        >
          <p className="chapter-menu-heading" aria-hidden="true">
            الفصول <small dir="ltr">{marks.length}</small>
          </p>
          <div className="chapter-menu-list">
            {marks.map((m) => {
              const playing = current?.index === m.index;
              const label = chapterName(m);
              return (
                <button
                  key={m.index}
                  type="button"
                  role="menuitemradio"
                  aria-checked={playing}
                  className={playing ? "is-current" : ""}
                  title={label}
                  onClick={(e) => {
                    onSeek?.(m.start);
                    // A keyboard pick gives the focus back to the button; a
                    // pointer's never does, so Space pauses afterwards
                    // (docs/PLAYER-INPUT-2026-10-15.md).
                    close(e.detail === 0);
                  }}
                >
                  <span className="chapter-menu-time" dir="ltr">
                    {clockTime(m.start)}
                  </span>
                  <span className="chapter-menu-name" dir="auto">
                    {label}
                  </span>
                  {playing && (
                    <span className="chapter-menu-now">
                      <Play size={10} fill="currentColor" aria-hidden="true" />
                      الآن
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * "Ends 10:42 PM" (ص/م in Arabic); "tomorrow" when past midnight. Its own
 * class (issue #144): the title page's `.ends-at` paragraph carries a top
 * margin, which pushed this label below the icons beside it. `dir="auto"`
 * keeps "4:06 م" reading right to left and "4:06 AM" left to right.
 */
export function EndsAt({ player, className = "" }) {
  const [now, setNow] = useState(() => Date.now());
  // The clock moves while paused too: it is the end if playback resumed.
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);
  const end = endsAt(player, { now, locale: language() });
  if (!end) return null;
  return (
    <small className={`player-ends ${className}`} dir="auto">
      {end.days > 0 ? `ينتهي ${end.time} · غدًا` : `ينتهي ${end.time}`}
    </small>
  );
}

/**
 * The level a key or the wheel just set (issue #147): a small round badge
 * in the middle of the picture with the percentage alone, never the
 * controls, the bar or the slider. Muted shows the crossed speaker.
 */
/**
 * When the round level shows (issue #147, PR #155 review): for a volume or
 * mute change that did not come from the bar's own slider or button (a
 * key, the wheel, MPV's own window); the bar's are left alone, the viewer
 * is looking at it. The bar's changes are told apart by the values it
 * sent, not by a pause after it, so a key pressed right after dragging the
 * slider still shows; a key or the wheel marks itself (`external`) and
 * always shows. The first report of a viewing is its starting level.
 */
export function useVolumeOsd(player) {
  const [stamp, setStamp] = useState(0);
  const last = useRef(null);
  const sent = useRef([]);
  const external = useRef(0);
  useEffect(() => {
    const now = {
      video: player.videoId || "",
      volume: Math.round(player.volume ?? -1),
      muted: !!player.muted,
    };
    const was = last.current;
    last.current = now;
    if (!was || was.video !== now.video || now.volume < 0) return;
    if (was.volume === now.volume && was.muted === now.muted) return;
    const at = Date.now();
    sent.current = sent.current.filter((s) => at - s.at < 1500);
    const fromBar =
      at - external.current >= 1500 &&
      sent.current.some((s) => s.key === `${now.volume}|${now.muted}`);
    if (!fromBar) setStamp(at);
  }, [player.volume, player.muted, player.videoId]);
  useEffect(() => {
    if (!stamp) return;
    const timer = setTimeout(() => setStamp(0), 1100);
    return () => clearTimeout(timer);
  }, [stamp]);
  return {
    stamp,
    /** The bar set this level (or mute state) itself. */
    bar(volume, muted) {
      external.current = 0;
      sent.current = [
        ...sent.current.slice(-19),
        { key: `${Math.round(volume)}|${!!muted}`, at: Date.now() },
      ];
    },
    /** A key or the wheel is about to change it. */
    external() {
      external.current = Date.now();
    },
  };
}

export function VolumeOsd({
  volume = 0,
  muted = false,
  stamp = 0,
  inline = false,
}) {
  const level = Math.max(0, Math.round(Number(volume) || 0));
  const silent = muted || !level;
  const Icon = silent ? VolumeX : level < 50 ? Volume1 : Volume2;
  return (
    <div
      className={`volume-osd ${silent ? "muted" : ""} ${inline ? "inline" : ""}`}
      key={stamp}
      dir="ltr"
      role="status"
      aria-live="polite"
      aria-label={muted ? "الصوت مكتوم" : `مستوى الصوت ${level}%`}
    >
      <Icon size={16} aria-hidden="true" />
      <b>{muted ? "—" : `${level}%`}</b>
    </div>
  );
}
