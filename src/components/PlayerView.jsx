import React, { useEffect, useRef, useState } from "react";
import {
  Play,
  Pause,
  Maximize,
  Minimize2,
  X,
  RotateCcw,
  RotateCw,
  Subtitles,
  AudioLines,
  ListVideo,
  Server,
  SkipForward,
  SkipBack,
  Camera,
  Repeat,
  Moon,
  Activity,
  Radio,
} from "lucide-react";
import { IconButton } from "./UI.jsx";
import PlayerDock from "./PlayerDock.jsx";
import PlaybackChoices from "./PlaybackChoices.jsx";
import {
  ChapterMenu,
  ChapterTicks,
  EndsAt,
  SeekLabel,
  TimeCounter,
  VolumeControl,
  VolumeOsd,
  useChapters,
  useVolumeOsd,
} from "./PlayerBar.jsx";
import PlayerMenu from "./PlayerMenu.jsx";
import { call } from "../lib/api.js";
import { seekAmount, hudKey } from "../../core/hotkeys.mjs";
import { useSpaceHold } from "../lib/use-space-hold.js";
import { surfaceReporter } from "../../core/surface.mjs";
import { startLine } from "../../core/torrent-engine.mjs";

export default function PlayerView({
  player,
  state,
  act,
  hidden,
  onAdvance,
  update,
  dockRequest,
  menuRequest,
  onEpisode,
}) {
  const surface = useRef(),
    [dock, setDock] = useState(null),
    [quick, setQuick] = useState(null),
    // The chapter list beside the counter (issue #163); the native picture
    // steps aside while it is open, as it does for the other menus.
    [chapterMenu, setChapterMenu] = useState(false),
    // The time and chapter under the pointer on the timeline ({x, w, t}).
    [seekHover, setSeekHover] = useState(null),
    // The right-click menu ({x, y}); the native picture steps aside while
    // it is open, as it does for any HTML dialog.
    [menu, setMenu] = useState(null),
    [still, setStill] = useState(false),
    stillTimer = useRef();
  const osd = useVolumeOsd(player);
  const mini = player.pip,
    // Full screen gives the whole window to the picture; MPV's own controller
    // draws over it, because HTML cannot paint above the native surface.
    immersive = !!player.fullscreen && !mini,
    // The HUD window draws the controls over the picture; the theater then
    // only gives the whole window to the video.
    hudMode = !!player.overlay && !mini,
    command = (action, value) => act("playerCommand", { action, value });
  const series = player.mediaType === "series";
  const chapters = useChapters(player);
  const space = useSpaceHold({
    player,
    settings: state.settings,
    hotkeys: state.hotkeys,
    command,
    tap: () => command("pause"),
    enabled: !hidden,
  });
  const sleepLeft = player.sleepAt
    ? Math.max(0, Math.round((player.sleepAt - Date.now()) / 60000))
    : 0;
  useEffect(() => {
    const reporter = surfaceReporter(() => {
      const r = surface.current?.getBoundingClientRect();
      if (r)
        call("videoBounds", {
          x: r.x,
          y: r.y,
          width: r.width,
          height: r.height,
          viewportWidth: window.innerWidth,
          visible: !hidden && !menu && !quick && !chapterMenu,
        }).catch(() => {});
    });
    const observer = new ResizeObserver(reporter.schedule);
    if (surface.current) observer.observe(surface.current);
    window.addEventListener("resize", reporter.schedule);
    reporter.schedule();
    return () => {
      observer.disconnect();
      reporter.cancel();
      window.removeEventListener("resize", reporter.schedule);
      call("videoBounds", { visible: false }).catch(() => {});
    };
  }, [mini, hidden, immersive, hudMode, !!dock, !!menu, !!quick, chapterMenu]);
  useEffect(() => {
    const onKey = (e) => {
      if (hidden) return;
      const binding = hudKey(e, state.hotkeys);
      if (space.down(e, binding)) return;
      if (!binding) return;
      const action = state.hotkeys.findLast(
        (key) => key.binding === binding,
      )?.id;
      // Rebinding play/pause still works; auto-repeat never toggles it repeatedly.
      if (action === "playPause" && !e.repeat) {
        e.preventDefault();
        command("pause");
      }
      if (action === "fullscreen" && !e.repeat) command("fullscreen");
      if (action === "panel" && !mini && !e.repeat) {
        if (hudMode) call("hudPanel").catch(() => {});
        else setDock((open) => (open ? null : "subs"));
      }
      if (binding === "ESC" && player.fullscreen) {
        e.preventDefault();
        command("exitFullscreen");
      }
      // The same steps as MPV's own keys (core/hotkeys.mjs seekAmount).
      if (
        ["seekForward", "seekBack", "seekForwardLong", "seekBackLong"].includes(
          action,
        )
      ) {
        e.preventDefault();
        command(
          "seekBy",
          seekAmount(
            action
              .replace("seek", "")
              .replace(/^./, (letter) => letter.toLowerCase()),
            state.settings,
          ),
        );
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    player.position,
    player.fullscreen,
    player.overlay,
    hidden,
    state.settings.seekStep,
    state.settings.seekLongStep,
    state.hotkeys,
  ]);
  // A right click or C inside MPV asks for the panel; the mini player has none.
  useEffect(() => {
    if (dockRequest && !mini) setDock((open) => (open ? null : "subs"));
  }, [dockRequest]);
  // MPV's own right click when the HUD is not over the picture.
  useEffect(() => {
    if (menuRequest && !mini && !hidden)
      setMenu({
        x: window.innerWidth / 2 - 110,
        y: window.innerHeight / 2 - 130,
      });
  }, [menuRequest]);
  useEffect(() => {
    if (mini) setDock(null);
  }, [mini]);
  useEffect(() => {
    setMenu(null);
    setQuick(null);
  }, [player.videoId, mini, hidden]);
  return (
    <section
      onContextMenu={(e) => {
        e.preventDefault();
        if (window.riwaq?.platform === "web") setDock("subs");
        else if (!mini) setMenu({ x: e.clientX, y: e.clientY });
      }}
      onMouseMove={() => {
        // Without the HUD, the page still hides the pointer when the picture
        // is the thing under it and the pointer has been still.
        setStill(false);
        clearTimeout(stillTimer.current);
        stillTimer.current = setTimeout(() => setStill(true), 2500);
      }}
      className={`theater ${still && !mini ? "pointer-still" : ""} ${mini ? "mini-theater" : ""} ${immersive || hudMode ? "immersive" : ""} ${dock && !hudMode ? "docked" : ""}`}
      aria-label="المشغل المدمج"
    >
      <header className="theater-header">
        <div>
          <span className="eyebrow">RIWAQ CINEMA</span>
          <h2 dir="auto">{player.name}</h2>
        </div>
        <div className="button-row">
          <IconButton
            title={mini ? "تكبير المشغل" : "تصغير ومتابعة التصفح"}
            onClick={() => command("pip")}
          >
            <Minimize2 size={19} />
          </IconButton>
          <IconButton title="إيقاف المشاهدة" onClick={() => act("stop")}>
            <X size={20} />
          </IconButton>
        </div>
      </header>
      <div className="video-surface" ref={surface}>
        {player.loading && (
          <span className="video-loading">
            جاري تجهيز المشاهدة…
            {player.torrent && <small>{startLine(player.torrent)}</small>}
          </span>
        )}
        {player.error && <p>{player.error}</p>}
        {player.skip && !player.skip.hidden && !hidden && (
          <button
            className="skip-segment"
            onClick={() => command("skipSegment")}
          >
            <SkipForward size={16} /> {player.skip.label}
            <small>{player.skip.remaining} ث</small>
          </button>
        )}
        {player.stats && !hidden && (
          <dl className="player-stats" dir="ltr">
            <div>
              <dt>Resolution</dt>
              <dd>
                {player.width || "?"}×{player.height || "?"}
                {player.fps ? ` @ ${Number(player.fps).toFixed(2)}` : ""}
              </dd>
            </div>
            <div>
              <dt>Decoder</dt>
              <dd>{player.decoder || "sw"}</dd>
            </div>
            <div>
              <dt>Bitrate</dt>
              <dd>
                {player.videoBitrate
                  ? `${Math.round(player.videoBitrate / 1000)} kbps`
                  : "—"}
              </dd>
            </div>
            <div>
              <dt>Buffer</dt>
              <dd>
                {player.bufferedUntil
                  ? `${Math.max(0, Math.round(player.bufferedUntil - (player.position || 0)))}s`
                  : "—"}
                {player.buffering ? ` (${player.buffering}%)` : ""}
              </dd>
            </div>
            <div>
              <dt>Picture</dt>
              <dd>{player.shader || "none"}</dd>
            </div>
          </dl>
        )}
      </div>
      {dock && !hudMode && (
        <PlayerDock
          player={player}
          state={state}
          act={act}
          update={update}
          tab={dock}
          setTab={setDock}
          onEpisode={onEpisode}
          onClose={() => setDock(null)}
        />
      )}
      <div className="theater-controls">
        <div className="seek-line" dir="ltr">
          {player.live && (
            <span className="theater-live">
              <Radio size={14} /> مباشر
            </span>
          )}
          <span
            className="seek-track"
            onPointerMove={(e) => {
              if (player.live || !(player.duration > 0)) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const x = Math.max(
                0,
                Math.min(rect.width, e.clientX - rect.left),
              );
              setSeekHover({
                x,
                w: rect.width,
                t: (x / (rect.width || 1)) * player.duration,
              });
            }}
            onPointerLeave={() => setSeekHover(null)}
          >
            <input
              type="range"
              aria-label="موضع التشغيل"
              min="0"
              max={player.duration || 1}
              step="1"
              disabled={!!player.live}
              value={Math.min(player.position || 0, player.duration || 1)}
              onChange={(e) => command("seek", Number(e.target.value))}
            />
            <ChapterTicks marks={chapters} duration={player.duration} />
            {player.duration > 0 &&
              (player.segments || []).map((segment, index) => (
                <i
                  key={index}
                  className={`seek-marker ${segment.kind}`}
                  style={{
                    insetInlineStart: `${(segment.start / player.duration) * 100}%`,
                    width: `${((segment.end - segment.start) / player.duration) * 100}%`,
                  }}
                />
              ))}
            {seekHover && !mini && (
              <SeekLabel
                time={seekHover.t}
                marks={chapters}
                className="theater-seek-label"
                style={{
                  left: Math.max(
                    90,
                    Math.min((seekHover.w || 0) - 90, seekHover.x),
                  ),
                }}
              />
            )}
            {player.abLoop && player.duration > 0 && (
              <i
                className="seek-loop"
                style={{
                  insetInlineStart: `${(player.abLoop.a / player.duration) * 100}%`,
                  width: `${(((player.abLoop.b ?? player.position) - player.abLoop.a) / player.duration) * 100}%`,
                }}
              />
            )}
          </span>
        </div>
        <div className="theater-actions">
          <div className="button-row">
            <IconButton
              title="إيقاف مؤقت أو تشغيل"
              onClick={() => command("pause")}
            >
              {player.pause ? (
                <Play fill="currentColor" />
              ) : (
                <Pause fill="currentColor" />
              )}
            </IconButton>
            {!mini && series && (
              <IconButton
                title="الحلقة السابقة"
                onClick={() => onAdvance?.(-1)}
              >
                <SkipBack size={19} />
              </IconButton>
            )}
            {!mini && (
              <>
                <IconButton
                  title="رجوع"
                  onClick={() =>
                    command(
                      "seek",
                      (player.position || 0) - state.settings.seekStep,
                    )
                  }
                >
                  <RotateCcw size={20} />
                </IconButton>
                <IconButton
                  title="تقديم"
                  onClick={() =>
                    command(
                      "seek",
                      (player.position || 0) + state.settings.seekStep,
                    )
                  }
                >
                  <RotateCw size={20} />
                </IconButton>
              </>
            )}
            {!mini && series && (
              <IconButton title="الحلقة التالية" onClick={() => onAdvance?.(1)}>
                <SkipForward size={19} />
              </IconButton>
            )}
            {!mini && (
              <VolumeControl
                volume={player.volume || 0}
                max={player.volumeMax || 150}
                muted={!!player.muted}
                onMute={() => {
                  osd.bar(player.volume || 0, !player.muted);
                  command("mute");
                }}
                onChange={(value) => {
                  osd.bar(value, !!player.muted);
                  command("volume", value);
                }}
              />
            )}
            {/* The theater's round level (issue #147): beside the controls,
                since HTML cannot paint over Windows' native picture here. */}
            {!mini && osd.stamp > 0 && (
              <VolumeOsd
                volume={player.volume}
                muted={!!player.muted}
                stamp={osd.stamp}
                inline
              />
            )}
            <TimeCounter player={player} />
            {!mini && (
              <ChapterMenu
                marks={chapters}
                position={player.position}
                videoId={player.videoId}
                open={chapterMenu}
                onOpenChange={setChapterMenu}
                onSeek={(at) => command("seek", at)}
              />
            )}
          </div>
          <div className="button-row">
            {!mini && <EndsAt player={player} />}
            {!mini && (
              <>
                <IconButton
                  title={
                    player.abLoop
                      ? player.abLoop.b === null
                        ? "حدّد نهاية التكرار"
                        : "إلغاء التكرار"
                      : "تكرار مقطع A/B"
                  }
                  className={player.abLoop ? "icon-button on" : "icon-button"}
                  onClick={() => command("abLoop", player.position)}
                >
                  <Repeat size={19} />
                </IconButton>
                <IconButton
                  title={
                    sleepLeft ? `إيقاف بعد ${sleepLeft} دقيقة` : "مؤقّت النوم"
                  }
                  className={sleepLeft ? "icon-button on" : "icon-button"}
                  onClick={() => command("sleep", sleepLeft ? 0 : 30)}
                >
                  <Moon size={19} />
                </IconButton>
                <IconButton
                  title="التقاط صورة"
                  onClick={async () => {
                    await command("screenshot");
                    await act("openScreenshots");
                  }}
                >
                  <Camera size={19} />
                </IconButton>
                <IconButton
                  title="إحصائيات التشغيل"
                  className={player.stats ? "icon-button on" : "icon-button"}
                  onClick={() => command("stats")}
                >
                  <Activity size={19} />
                </IconButton>
              </>
            )}
            <IconButton
              title="الترجمة (C)"
              className={dock ? "icon-button on" : "icon-button"}
              onClick={() => setDock(dock === "subs" ? null : "subs")}
            >
              <Subtitles size={20} />
            </IconButton>
            <IconButton
              title="المسار الصوتي"
              onClick={() => setDock(dock === "audio" ? null : "audio")}
            >
              <AudioLines size={20} />
            </IconButton>
            {player.mediaType === "series" && (
              <IconButton
                title="الحلقات"
                onClick={() => setDock(dock === "episodes" ? null : "episodes")}
              >
                <ListVideo size={20} />
              </IconButton>
            )}
            {!["local", "live"].includes(player.mediaType) && (
              <IconButton
                title="المصادر"
                onClick={() => setDock(dock === "sources" ? null : "sources")}
              >
                <Server size={20} />
              </IconButton>
            )}
            <PlaybackChoices
              player={player}
              act={act}
              open={quick}
              setOpen={setQuick}
            />
            <IconButton
              title={player.fullscreen ? "الخروج من ملء الشاشة" : "ملء الشاشة"}
              onClick={() => command("fullscreen")}
            >
              <Maximize size={20} />
            </IconButton>
          </div>
        </div>
      </div>
      {menu && (
        <PlayerMenu
          at={menu}
          onClose={() => setMenu(null)}
          onPause={() => command("pause")}
          onPanel={() =>
            hudMode
              ? call("hudPanel").catch(() => {})
              : setDock((open) => open || "subs")
          }
          onStop={() => act("stop")}
          request={act}
        />
      )}
    </section>
  );
}
