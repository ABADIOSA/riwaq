import UpdatesCard from "./UpdatesCard.jsx";
import OwnerTools from "./OwnerTools.jsx";
import AccountPage from "./settings/AccountPage.jsx";
import { LanguageCard } from "./settings/LanguageCard.jsx";
import { DownloadsPage, PrivacyPage } from "./settings/SystemPages.jsx";
import DiagnosticsCard from "./DiagnosticsCard.jsx";
import AppearanceStudio from "./AppearanceStudio.jsx";
import {
  AmbiencePage,
  LogoPage,
  ScreensaverCard,
  ThemesLibrary,
  WindowPage,
} from "./settings/LookPages.jsx";
import { useWindowState } from "./WindowChrome.jsx";
import { PrayerPage } from "./Prayer.jsx";
import {
  HomeServersPage,
  P2PPage,
  ServerPage,
  ServicesPage,
} from "./settings/ServicePages.jsx";
import {
  AiPage,
  AwardsPage,
  DetailsPage,
  LibraryPage,
  PlayerLayoutPage,
} from "./settings/MorePages.jsx";
import {
  BadgeRulesPage,
  BadgesPage,
  FiltersPage,
  PickerPage,
  SortingPage,
} from "./settings/SourcePages.jsx";
import {
  AudioPage,
  OnScreenPage,
  SkipPage,
  SpeedCard,
  VideoPage,
} from "./settings/PlayerPages.jsx";
import React, { useState, useEffect, useRef } from "react";
import {
  Palette,
  Gauge,
  Volume2,
  FastForward,
  MonitorCog,
  Database,
  Link2,
  MonitorPlay,
  Subtitles,
  Languages,
  SlidersHorizontal,
  Search,
  Check,
  ArrowUpRight,
  ShieldCheck,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Download,
  Filter,
  Bell,
  Keyboard,
  Sparkles,
  Archive,
  Upload,
  LockKeyhole,
  LayoutDashboard,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  ChevronLeft,
  Library,
  Home as HomeIcon,
  LayoutGrid,
  SwatchBook,
  Brush,
  Shapes,
  Type as TypeIcon,
  PanelsTopLeft,
  Sun,
  AppWindow,
  Cpu,
  ArrowDownUp,
  MousePointerClick,
  BadgeCheck,
  ListChecks,
  Tv,
  Server,
  ServerCog,
  Share2,
  FileText,
  BookMarked,
  Gamepad2,
  Trophy,
  MoonStar,
  UserRound,
  Crown,
  HardDrive,
  Users,
} from "lucide-react";
import { call, isWeb } from "../lib/api.js";
import { typeName } from "../lib/helpers.js";
import {
  arabicCount,
  CATALOGS,
  matchesWords,
  SERIES,
} from "../../core/arabic.mjs";
import {
  SMART_GROUPS,
  groupOf as catalogGroup,
  groupsBesideFeed,
  homeLayout,
} from "../../core/smart-groups.mjs";
import { feedChoices } from "../../core/feed.mjs";
import {
  HOME_SECTIONS,
  arrangeRows,
  moveCatalog,
  visibleHomeSections,
} from "../../core/home.mjs";
import { loc } from "../lib/format.js";
import { takeSettingsPage } from "../lib/language.js";
import { translate } from "../../core/i18n.mjs";
import SEARCH_EN from "../../core/i18n/en/settings-search.mjs";

/**
 * The home page editor: which sections show and in what order, and every
 * addon catalog row, which can be moved or hidden. Rows are named by opaque
 * plan keys, never by addon URLs.
 */
function HomeEditor({ state, update, notice }) {
  const s = state.settings;
  const [plan, setPlan] = useState(null);
  useEffect(() => {
    call("catalogPlan", {})
      .then(setPlan)
      .catch(() => setPlan([]));
  }, [state.addons.map((a) => `${a.key}:${a.enabled}`).join("|")]);
  const visible = visibleHomeSections(s.homeSections, s.homeSeen);
  // Showcase visibility has its own switch, independent of section order.
  const offered = (id) => id !== "hero";
  const shown = visible.filter(offered);
  const sections = [
    ...shown,
    ...HOME_SECTIONS.map(([id]) => id).filter(
      (id) => offered(id) && !visible.includes(id),
    ),
  ];
  const label = Object.fromEntries(HOME_SECTIONS);
  // Saving records every section that exists now, so a section added in a
  // later version still appears until the viewer hides it.
  const saveSections = (next) =>
    update("settings", {
      homeSections: next,
      homeSeen: HOME_SECTIONS.map(([id]) => id),
    });
  // Moves past sections that are not offered here, so a hidden hero never
  // makes a press look like nothing happened.
  const moveSection = (id, direction) => {
    const list = [...visible];
    const i = list.indexOf(id);
    const step = direction === "up" ? -1 : 1;
    let j = i + step;
    while (j >= 0 && j < list.length && !offered(list[j])) j += step;
    if (i < 0 || j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    saveSections(list);
  };
  const hidden = new Set(s.homeHidden || []);
  const ordered = plan ? arrangeRows(plan, { order: s.homeOrder || [] }) : [];
  const grouping = s.homeGrouping || "auto";
  const layout = homeLayout(grouping, state.collections);
  const tmdbOn = (state.providers || []).some(
    (p) => p.id === "tmdb" && p.configured && p.enabled,
  );
  const smartOff = new Set(s.smartHidden || []);
  const feedOff = new Set(s.feedHidden || []);
  const perGroup = {};
  for (const row of plan || []) {
    const id = catalogGroup(row);
    perGroup[id] = (perGroup[id] || 0) + 1;
  }
  const shownGroups = SMART_GROUPS.filter(
    ([id]) =>
      perGroup[id] &&
      (layout !== "riwaq" || groupsBesideFeed(tmdbOn).includes(id)),
  );
  const toggle = (key, set, id) =>
    update("settings", {
      [key]: set.has(id) ? [...set].filter((x) => x !== id) : [...set, id],
    });
  return (
    <>
      <section className="settings-card">
        <h2>ترتيب الرئيسية</h2>
        <p>
          الرئيسية تعرض الأعمال بتصنيف رِواق نفسه، رائج وفي السينما والأعلى
          تقييماً وعربي وتركي وكوري وأنمي وأنواع الأفلام، لا صفاً لكل إضافة.
          إضافاتك هي اللي تجيب المصادر، وكتالوجاتها تنضم لأقسام «اكتشف».
        </p>
        <div className="choice-row" role="radiogroup">
          {[
            ["auto", "تصنيف رِواق حتى أسوي مجموعاتي"],
            ["riwaq", "تصنيف رِواق دائماً"],
            ["groups", "كتالوجات إضافاتي في أقسام"],
            ["rows", "كل كتالوج في صف"],
          ].map(([id, label]) => (
            <button
              key={id}
              role="radio"
              aria-checked={grouping === id}
              className={grouping === id ? "selected" : ""}
              onClick={() => update("settings", { homeGrouping: id })}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="subtle">
          {layout === "riwaq"
            ? tmdbOn
              ? "الرئيسية الآن بتصنيف رِواق من TMDB بلغتك ومنطقتك."
              : "الرئيسية الآن بتصنيف رِواق من Cinemeta. أضف مفتاح TMDB في «مصادر البيانات» لتظهر صفوف العربي والتركي والكوري والأنمي وفي السينما."
            : layout === "groups"
              ? "الرئيسية الآن تجمع كتالوجات إضافاتك في أقسام."
              : grouping === "auto"
                ? "عندك مجموعات خاصة، فالرئيسية تعرض كل كتالوج في صف مع مجموعاتك المثبّتة."
                : "الرئيسية الآن تعرض كل كتالوج في صف."}
        </p>
        {layout === "riwaq" && (
          <>
            <h3 className="settings-subhead">صفوف رِواق</h3>
            <ol className="home-editor">
              {feedChoices(tmdbOn).map(({ id, name }) => {
                const off = feedOff.has(id);
                return (
                  <li key={id} className={off ? "off" : ""}>
                    <span>
                      <b>{name}</b>
                    </span>
                    <div className="button-row">
                      <button
                        title={off ? "إظهار" : "إخفاء"}
                        className={off ? "" : "on"}
                        onClick={() => toggle("feedHidden", feedOff, id)}
                      >
                        {off ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ol>
          </>
        )}
        {layout !== "rows" && shownGroups.length > 0 && (
          <>
            <h3 className="settings-subhead">
              {layout === "riwaq"
                ? "أقسام من إضافاتك تحت صفوف رِواق"
                : "أقسام إضافاتك"}
            </h3>
            <ol className="home-editor">
              {shownGroups.map(([id, name]) => {
                const off = smartOff.has(id);
                return (
                  <li key={id} className={off ? "off" : ""}>
                    <span>
                      <b>{name}</b>
                      <small>{arabicCount(perGroup[id], CATALOGS)}</small>
                    </span>
                    <div className="button-row">
                      <button
                        title={off ? "إظهار" : "إخفاء"}
                        className={off ? "" : "on"}
                        onClick={() => toggle("smartHidden", smartOff, id)}
                      >
                        {off ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ol>
          </>
        )}
      </section>
      <section className="settings-card">
        <h2>أقسام الرئيسية</h2>
        <p>رتّب الأقسام كما تحب، وأخفِ ما لا تحتاجه.</p>
        <ol className="home-editor">
          {sections.map((id) => {
            const on = visible.includes(id);
            const index = shown.indexOf(id);
            return (
              <li key={id} className={on ? "" : "off"}>
                <span>{label[id]}</span>
                <div className="button-row">
                  <button
                    title="أعلى"
                    disabled={!on || index === 0}
                    onClick={() => moveSection(id, "up")}
                  >
                    <ArrowUp size={15} />
                  </button>
                  <button
                    title="أسفل"
                    disabled={!on || index === shown.length - 1}
                    onClick={() => moveSection(id, "down")}
                  >
                    <ArrowDown size={15} />
                  </button>
                  <button
                    title={on ? "إخفاء" : "إظهار"}
                    className={on ? "on" : ""}
                    onClick={() =>
                      saveSections(
                        on ? visible.filter((x) => x !== id) : [...visible, id],
                      )
                    }
                  >
                    {on ? <Eye size={15} /> : <EyeOff size={15} />}
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
      </section>
      <section className="settings-card">
        <h2>صفوف الكتالوجات</h2>
        <p>
          ترتيب صفوف إضافاتك في الرئيسية. الكتالوج الجديد يظهر في الآخر حتى
          ترتّبه.
        </p>
        {plan === null ? (
          <p className="subtle">نجهز كتالوجاتك…</p>
        ) : !plan.length ? (
          <p className="subtle">
            لا توجد كتالوجات بعد. أضف إضافة تقدم كتالوجاً.
          </p>
        ) : (
          <ol className="home-editor">
            {ordered.map((row, i) => {
              const off = hidden.has(row.key);
              return (
                <li key={row.key} className={off ? "off" : ""}>
                  <span dir="auto">
                    <b>{row.name}</b>
                    <small>
                      {row.provider} · {typeName(row.type)}
                    </small>
                  </span>
                  <div className="button-row">
                    <button
                      title="أعلى"
                      disabled={i === 0}
                      onClick={() =>
                        update("settings", {
                          homeOrder: moveCatalog(
                            plan,
                            s.homeOrder || [],
                            row.key,
                            "up",
                          ),
                        })
                      }
                    >
                      <ArrowUp size={15} />
                    </button>
                    <button
                      title="أسفل"
                      disabled={i === ordered.length - 1}
                      onClick={() =>
                        update("settings", {
                          homeOrder: moveCatalog(
                            plan,
                            s.homeOrder || [],
                            row.key,
                            "down",
                          ),
                        })
                      }
                    >
                      <ArrowDown size={15} />
                    </button>
                    <button
                      title={off ? "إظهار" : "إخفاء"}
                      className={off ? "" : "on"}
                      onClick={() =>
                        update("settings", {
                          homeHidden: off
                            ? [...hidden].filter((k) => k !== row.key)
                            : [...hidden, row.key],
                        })
                      }
                    >
                      {off ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
        <button
          className="secondary small"
          onClick={async () =>
            (await update("settings", {
              homeOrder: [],
              homeHidden: [],
              homeSections: HOME_SECTIONS.map(([id]) => id),
              homeSeen: HOME_SECTIONS.map(([id]) => id),
            })) && notice("عادت الرئيسية لترتيبها الأصلي")
          }
        >
          الترتيب الأصلي
        </button>
      </section>
    </>
  );
}

const NAMED_KEYS = {
  " ": "SPACE",
  Escape: "ESC",
  Enter: "ENTER",
  Tab: "TAB",
  Backspace: "BS",
  Delete: "DEL",
  Insert: "INS",
  Home: "HOME",
  End: "END",
  PageUp: "PGUP",
  PageDown: "PGDWN",
  ArrowUp: "UP",
  ArrowDown: "DOWN",
  ArrowLeft: "LEFT",
  ArrowRight: "RIGHT",
};
/** Turns a browser key event into the binding syntax MPV's input.conf uses. */
function mpvKey(event) {
  if (["Control", "Alt", "Shift", "Meta"].includes(event.key)) return "";
  const named =
    NAMED_KEYS[event.key] || (/^F\d{1,2}$/.test(event.key) ? event.key : "");
  const parts = [];
  if (event.ctrlKey) parts.push("Ctrl");
  if (event.altKey) parts.push("Alt");
  // A shifted printable key already reports its shifted character, so adding
  // the modifier would give MPV a binding it can never match.
  if (event.shiftKey && named) parts.push("Shift");
  const key = named || event.key;
  if (!named && key.length !== 1) return "";
  return [...parts, key].join("+");
}

/**
 * Settings are six rooms (issue #127), each opening to its pages; there is
 * no separate basic/advanced mode. Each page is [id, title, search
 * keywords, icon]. A page lives in exactly one room, and every setting on
 * a page is one the app reads (tests/settings-wiring.test.mjs).
 */
const ALL_GROUPS = [
  {
    id: "look",
    title: "المظهر والواجهة",
    Icon: Palette,
    pages: [
      // The interface language sits with how Riwaq looks (issue #82: it was
      // under watching, beside subtitles, and hard to find).
      [
        "language",
        "لغة الواجهة",
        "عربي لغة الواجهة English إنجليزي إنجليزية language",
        Languages,
      ],
      [
        "theme",
        "السمة",
        "ثيم ألوان تدرج ثيمات جاهزة فاتح داكن أبيض ليلي نهاري النظام",
        SwatchBook,
      ],
      ["themes", "سماتك", "سمات محفوظة رمز مشاركة تصميم", Brush],
      ["type", "الخطوط", "خط الخطوط", TypeIcon],
      [
        "interface",
        "الواجهة",
        "حجم الواجهة زوايا كثافة تخطيط قائمة حركة شاشة التوقف هوية عجلة التنقل زجاج شفافية",
        PanelsTopLeft,
      ],
      [
        "home",
        "الرئيسية والعرض الرئيسي",
        "ترتيب الرئيسية صفوف كتالوجات إخفاء أقسام مجموعات مثبتة العرض الرئيسي جلسة اليوم بوصلة ذوقك اكتشف",
        HomeIcon,
      ],
      [
        "cards",
        "بطاقات الملصقات",
        "بطاقة ملصق حجم انحناء تقييمات عنوان",
        LayoutGrid,
      ],
      [
        "details",
        "صفحات التفاصيل",
        "خلفية حرق أسماء الحلقات جوائز تفاصيل",
        FileText,
      ],
      ["awards", "أيقونات الجوائز", "جوائز أوسكار كأس غولدن غلوب إيمي", Trophy],
      [
        "ambience",
        "الأجواء (Ambience)",
        "خلفية صورة تعتيم توهج أجواء ثيم العمل ألوان العمل أغنية العمل موسيقى صوت",
        Sun,
      ],
      ["logo", "الشعار والأيقونة", "شعار أيقونة شريط المهام لون هوية", Shapes],
      [
        "window",
        "النافذة",
        "شريط العنوان أزرار النافذة تمويه سحب النافذة",
        AppWindow,
      ],
    ],
  },
  {
    id: "watching",
    title: "المشغل والتشغيل",
    Icon: MonitorPlay,
    pages: [
      [
        "playback",
        "المشغل",
        "الجودة متابعة إيقاف معاينة تسريع تقديم خطوة تذكر مسلسل",
        MonitorPlay,
      ],
      [
        "video",
        "جودة الفيديو",
        "جودة الصورة HDR OLED LCD تسريع العتاد العارض gpu-next ألوان 8 بت خطوط RTX NVIDIA تكبير شيدر شيدرات GLSL Anime4K FSRCNNX مرشح تحويل",
        Gauge,
      ],
      [
        "audio",
        "الصوت",
        "صوت تطبيع ستيريو محيطي باس ليلي حوار تعزيز 200% جهاز الإخراج سماعات",
        Volume2,
      ],
      [
        "subtitles",
        "الترجمة والصوت",
        "ترجمة لغة الترجمة لغة الصوت حجم توقيت مسارات صوت",
        Subtitles,
      ],
      [
        "onscreen",
        "عناصر التحكم على الشاشة",
        "جودة البث شارة مؤقت النوم ملء الشاشة نافذة مستوى الصوت إيقاف مؤقت",
        MonitorCog,
      ],
      [
        "playerLayout",
        "تخطيط المشغل",
        "أزرار المشغل شريط التحكم بسيط سينمائي",
        Gamepad2,
      ],
      [
        "skipping",
        "المقدمات والتخطي",
        "تخطي المقدمة الملخص شارة النهاية TheIntroDB AniSkip أنمي زر التخطي مفتاح",
        FastForward,
      ],
      ["hotkeys", "اختصارات لوحة المفاتيح", "مفاتيح تخصيص تعارض MPV", Keyboard],
      [
        "prayer",
        "أوقات الصلاة",
        "صلاة أذان مواقيت أم القرى إيقاف تنبيه رمضان",
        MoonStar,
      ],
    ],
  },
  {
    id: "content",
    title: "المصادر والمكتبة",
    Icon: Library,
    pages: [
      [
        "sources",
        "تفضيلات المصادر",
        "أمان تخزين debrid حجم استبعاد CAM جودة سرعة الإنترنت اختبار السرعة Mbps",
        SlidersHorizontal,
      ],
      [
        "sorting",
        "ترتيب مصادر البث",
        "ترتيب النتائج أولوية الإضافات",
        ArrowDownUp,
      ],
      [
        "picker",
        "اختيار المصدر",
        "قائمة المصادر مختصر مفصل تورنت مباشر اسم النسخة",
        MousePointerClick,
      ],
      ["filters", "مرشحات البث", "مرشح جودة 4K HDR أتموس حجم مشاركين", Filter],
      [
        "badges",
        "شارات البث",
        "شارات الصيغة دقة ترميز صوت مظهر الشارات زجاج سائل FR-Badges Frost Glass Minimal",
        BadgeCheck,
      ],
      [
        "badgeRules",
        "قواعد الشارات",
        "قاعدة شارة نمط مجموعة إصدار",
        ListChecks,
      ],
      [
        "p2p",
        "محرك P2P",
        "تورنت اتصالات سرعة تخزين مؤقت cache المحرك المدمج WebTorrent Stremio Service رفع مشاركة TorrServer",
        Share2,
      ],
      [
        "server",
        "خادم البث",
        "Stremio Service خادم عنوان اتصال إصدار MPV",
        ServerCog,
      ],
      [
        "services",
        "خدمات البث وDebrid",
        "Netflix شاهد OSN منصات Debrid Real-Debrid AllDebrid TorBox Premiumize اشتراك",
        Tv,
      ],
      [
        "homeServers",
        "الخوادم المنزلية",
        "Jellyfin Emby خادم نسختك مكتبة منزلية",
        Server,
      ],
      [
        "data",
        "مزوّدو البيانات الوصفية",
        "API TMDB OMDb MDBList Fanart تقييمات صور لغة",
        Database,
      ],
      [
        "ai",
        "البحث بالذكاء الاصطناعي",
        "Groq OpenRouter ذكاء اصطناعي اقتراحات وصف بحث ذكي",
        Sparkles,
      ],
      [
        "library",
        "المكتبة والمحتوى",
        "إخفاء المشاهد البالغين محتوى للكبار مكتبة",
        BookMarked,
      ],
    ],
  },
  {
    id: "files",
    title: "التنزيلات والملفات",
    Icon: Download,
    pages: [
      [
        "downloads",
        "التنزيلات والتخزين",
        "تنزيل تنزيلات دون إنترنت أوفلاين مساحة تخزين لقطات الشاشة مجلد ذاكرة مؤقتة",
        HardDrive,
      ],
    ],
  },
  {
    id: "account",
    title: "الحسابات والربط",
    Icon: Link2,
    pages: [
      [
        "riwaqAccount",
        "حساب رِواق",
        "حساب تسجيل دخول مزامنة أجهزة موقع ويب اسم مستخدم كلمة مرور استرداد سحابة",
        UserRound,
      ],
      [
        "profiles",
        "الملفات الشخصية",
        "ملف شخصي ملفات رمز قفل أطفال واجهة هادئة",
        Users,
      ],
      [
        "connections",
        "الخدمات المرتبطة",
        "Trakt Letterboxd Simkl AniList أنمي Nuvio نوفيو مزامنة قوائم نقل مجموعات",
        Link2,
      ],
    ],
  },
  {
    id: "system",
    title: "النظام والتشخيص",
    Icon: Cpu,
    pages: [
      [
        "backup",
        "النسخ الاحتياطي",
        "نسخة احتياطية استعادة نقل جهاز جديد تصدير تشفير",
        Archive,
      ],
      [
        "updates",
        "التحديثات",
        "إصدار تحديث تنزيل تثبيت قناة بيتا تلقائي جديد",
        RefreshCw,
      ],
      [
        "presence",
        "الحضور والإشعارات",
        "Discord Telegram webhook حالة إشعار",
        Bell,
      ],
      [
        "privacy",
        "الخصوصية",
        "خصوصية سياسة الخصوصية بيانات إحصاءات استخدام تتبع حذف",
        ShieldCheck,
      ],
      [
        "system",
        "الاتصال والتشخيص",
        "Stremio خدمة تشخيص فحص تقرير مشاكل أخطاء MPV إصدار",
        Cpu,
      ],
    ],
  },
];
// MPV's picture and sound, the window frame and MPV's key map belong to the
// desktop player; the web edition plays in the browser (docs/WEB.md), so
// those pages are left out there and their links land on a sensible page.
const WEB_HIDDEN = {
  video: "playback",
  audio: "playback",
  window: "interface",
  hotkeys: "playback",
  // Downloads, the screenshots folder and the torrent cache are desktop
  // features; the web edition has none of them.
  downloads: "privacy",
};
const GROUPS = ALL_GROUPS.map((g) => ({
  ...g,
  pages: g.pages.filter(([id]) => !(isWeb && id in WEB_HIDDEN)),
})).filter((g) => g.pages.length);
const sections = GROUPS.flatMap((g) => g.pages);
const groupOf = (page) =>
  GROUPS.find((g) => g.pages.some(([id]) => id === page));
// Search finds a page by its Arabic and English names in either language.
const pageWords = ([id, title, keywords]) =>
  `${title} ${keywords} ${translate(title, "en")} ${SEARCH_EN[id] || ""}`;
// Pages that moved: an old link still lands somewhere sensible. "start" is
// Settings entered on its own: the first page of the first room, as a room
// opens on its first page (issue #133). Links that mean a page name it.
const MOVED = {
  appearance: "theme",
  start: GROUPS[0].pages[0][0],
  ...(isWeb ? WEB_HIDDEN : {}),
};

export default function SettingsStudio({
  state,
  update,
  act,
  setState,
  notice,
  initialTab = "start",
  onNuvio,
  onProfiles,
  onDownloads,
  onWelcome,
}) {
  const [first] = useState(
    () => takeSettingsPage() || MOVED[initialTab] || initialTab,
  );
  const [tab, setTab] = useState(first),
    [search, setSearch] = useState(""),
    [draft, setDraft] = useState(state.settings),
    [diag, setDiag] = useState(null);
  const [win] = useWindowState();
  // Owner devices (electron/owner.mjs): seven taps on the version badge open
  // the tools; only a device the owner chose shows them afterwards.
  const [ownerOpen, setOwnerOpen] = useState(false),
    [ownerDevice, setOwnerDevice] = useState(false),
    taps = useRef({ count: 0, at: 0 });
  useEffect(() => {
    if (isWeb) return;
    call("ownerState")
      .then((o) => setOwnerDevice(!!(o?.owner || o?.remembered)))
      .catch(() => {});
  }, []);
  const tapBadge = () => {
    if (isWeb) return;
    const now = Date.now();
    const t = taps.current;
    t.count = now - t.at < 1500 ? t.count + 1 : 1;
    t.at = now;
    if (t.count >= 7) {
      t.count = 0;
      setOwnerOpen(true);
    }
  };
  const s = state.settings;
  useEffect(() => {
    setDraft(s);
  }, [s]);
  const visible = sections.filter((page) =>
    search ? matchesWords(pageWords(page), search) : page[0] === tab,
  );
  const save = (key, value) => update("settings", { [key]: value });
  const toggle = (key, title, description) => (
    <div className="setting-row" key={key}>
      <div>
        <b>{title}</b>
        <p>{description}</p>
      </div>
      <button
        className={`toggle ${s[key] ? "on" : ""}`}
        aria-label={title}
        aria-pressed={!!s[key]}
        onClick={() => save(key, !s[key])}
      >
        <span />
      </button>
    </div>
  );
  const select = (key, title, options) => (
    <label className="setting-row">
      <b>{title}</b>
      <select
        aria-label={title}
        value={s[key]}
        onChange={(e) =>
          save(
            key,
            typeof options[0][0] === "number"
              ? Number(e.target.value)
              : e.target.value,
          )
        }
      >
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <div className="page-body studio-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">YOUR RIWAQ, YOUR WAY</span>
          <h1>تفاصيل تصنع تجربتك.</h1>
          <p>من أول بوستر… إلى آخر مشهد.</p>
        </div>
        <div className="version-tools">
          <button className="secondary small" onClick={onWelcome}>
            <Sparkles size={15} /> دليل البداية
          </button>
          {ownerDevice && (
            <button
              className="secondary small owner-entry"
              onClick={() => setOwnerOpen(true)}
            >
              <Crown size={15} /> أدوات المالك
            </button>
          )}
          <span className="version-badge" onClick={tapBadge}>
            BETA{" "}
            {(state.update?.current || "").split(".").slice(0, 2).join(".")}
          </span>
        </div>
      </div>
      {ownerOpen && (
        <OwnerTools
          onClose={() => setOwnerOpen(false)}
          onChange={(o) => setOwnerDevice(!!(o?.owner || o?.remembered))}
        />
      )}
      <div className="studio-layout">
        <nav className="studio-index" aria-label="أقسام الإعدادات">
          <label className="settings-search">
            <Search size={17} />
            <input
              aria-label="البحث في الإعدادات"
              placeholder="ما الذي تريد ضبطه؟"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <div className="studio-index-groups">
            {GROUPS.map((group) => (
              <button
                key={group.id}
                className={
                  group.pages.some(([id]) => id === tab) ? "selected" : ""
                }
                onClick={() => {
                  setTab(group.pages[0][0]);
                  setSearch("");
                }}
              >
                <group.Icon size={21} />
                <b>{group.title}</b>
                <small>
                  {arabicCount(group.pages.length, {
                    one: "قسم واحد",
                    two: "قسمان",
                    few: "{n} أقسام",
                    other: "{n} قسماً",
                  })}
                </small>
              </button>
            ))}
          </div>
          <div className="studio-index-pages">
            {GROUPS.flatMap((group) => group.pages)
              .filter(([id], i, list) =>
                search
                  ? matchesWords(pageWords(list[i]), search)
                  : (
                      GROUPS.find((g) => g.pages.some(([p]) => p === tab)) ||
                      GROUPS[0]
                    ).pages.some(([p]) => p === id),
              )
              .map(([id, title, , Icon]) => (
                <button
                  key={id}
                  className={tab === id ? "selected" : ""}
                  onClick={() => {
                    setTab(id);
                    setSearch("");
                  }}
                >
                  <Icon size={15} />
                  {title}
                </button>
              ))}
          </div>
        </nav>

        <div className="studio-content">
          {visible.length === 0 && (
            <div className="settings-card settings-empty">
              <b>ما لقينا إعداداً بهذا الاسم.</b>
              <p>
                جرّب كلمة أقصر أو مرادفاً، مثل «ترجمة» أو «صلاة» أو «تراكت» أو
                «شعار».
              </p>
              <button className="secondary small" onClick={() => setSearch("")}>
                امسح البحث
              </button>
            </div>
          )}
          {visible.map(([id]) => (
            <React.Fragment key={id}>
              {id === "theme" && (
                <AppearanceStudio state={state} update={update} part="theme" />
              )}
              {id === "themes" && (
                <>
                  <ThemesLibrary
                    state={state}
                    update={update}
                    notice={notice}
                  />
                  <AppearanceStudio
                    state={state}
                    update={update}
                    part="themes"
                  />
                </>
              )}
              {id === "logo" && <LogoPage state={state} update={update} />}
              {id === "type" && (
                <AppearanceStudio state={state} update={update} part="type" />
              )}
              {id === "cards" && (
                <AppearanceStudio state={state} update={update} part="cards" />
              )}
              {id === "ambience" && (
                <AmbiencePage state={state} update={update} />
              )}
              {id === "services" && (
                <ServicesPage
                  state={state}
                  update={update}
                  onSettings={setTab}
                />
              )}
              {id === "homeServers" && (
                <HomeServersPage state={state} update={update} />
              )}
              {id === "p2p" && (
                <P2PPage notice={notice} state={state} update={update} />
              )}
              {id === "prayer" && <PrayerPage state={state} update={update} />}
              {id === "library" && (
                <LibraryPage state={state} update={update} />
              )}
              {id === "details" && (
                <DetailsPage state={state} update={update} />
              )}
              {id === "ai" && <AiPage state={state} update={update} />}
              {id === "video" && (
                <VideoPage
                  state={state}
                  update={update}
                  act={act}
                  notice={notice}
                />
              )}
              {id === "audio" && (
                <AudioPage state={state} update={update} act={act} />
              )}
              {id === "onscreen" && (
                <OnScreenPage state={state} update={update} />
              )}
              {id === "skipping" && (
                <SkipPage state={state} update={update} act={act} />
              )}
              {id === "playerLayout" && (
                <PlayerLayoutPage state={state} update={update} />
              )}
              {id === "awards" && <AwardsPage state={state} update={update} />}
              {id === "server" && <ServerPage state={state} update={update} />}
              {id === "sorting" && (
                <SortingPage state={state} update={update} />
              )}
              {id === "picker" && <PickerPage state={state} update={update} />}
              {id === "filters" && (
                <FiltersPage
                  state={state}
                  update={update}
                  act={act}
                  setState={setState}
                  notice={notice}
                />
              )}
              {id === "badges" && (
                <BadgesPage
                  state={state}
                  update={update}
                  act={act}
                  setState={setState}
                  notice={notice}
                />
              )}
              {id === "badgeRules" && (
                <BadgeRulesPage state={state} update={update} notice={notice} />
              )}
              {id === "window" && (
                <WindowPage state={state} update={update} win={win} />
              )}
              {id === "interface" && (
                <>
                  <AppearanceStudio
                    state={state}
                    update={update}
                    part="interface"
                  />
                  <ScreensaverCard state={state} update={update} />
                  <section className="settings-card">
                    <h2>السلوك</h2>
                    {toggle(
                      "reduceMotion",
                      "تقليل الحركة",
                      "تخفيف الانتقالات وتأثيرات التكبير.",
                    )}
                  </section>
                </>
              )}
              {id === "home" && (
                <>
                  <AppearanceStudio state={state} update={update} part="home" />
                  <section className="settings-card">
                    <h2>جلسة اليوم</h2>
                    {toggle(
                      "showSession",
                      "إظهار جلسة اليوم",
                      "عند إخفائها تبدأ الرئيسية مباشرة بصفوف الأفلام والمسلسلات.",
                    )}
                  </section>
                  <section className="settings-card">
                    <h2>بوصلة ذوقك</h2>
                    {toggle(
                      "tasteCompass",
                      "إظهار بوصلة ذوقك",
                      "تظهر في «اكتشف» وفي الرئيسية. إخفاؤها لا يمسح الأنواع ولا الإعجابات التي حفظتها.",
                    )}
                  </section>
                  <HomeEditor state={state} update={update} notice={notice} />
                </>
              )}
              {id === "downloads" && (
                <DownloadsPage
                  state={state}
                  act={act}
                  onDownloads={onDownloads}
                  onSettings={setTab}
                />
              )}
              {id === "profiles" && (
                <section className="settings-card">
                  <h2>الملفات الشخصية</h2>
                  <p>
                    لكل ملف مكتبته وتقدّمه وإعداداته، ويمكن قفله برمز. الإضافات
                    ومفاتيح الخدمات والاختصارات مشتركة بين الملفات.
                  </p>
                  <div className="button-row">
                    <button className="primary" onClick={onProfiles}>
                      <Users size={16} /> إدارة الملفات الشخصية
                    </button>
                  </div>
                  {toggle(
                    "quietInterface",
                    "واجهة هادئة",
                    "إخفاء دعوات الربط وزر الحساب والملفات من التنقل. يمكنك فتح ملفاتك من هنا.",
                  )}
                </section>
              )}
              {id === "privacy" && <PrivacyPage act={act} notice={notice} />}
              {id === "data" && (
                <>
                  <div className="feature-banner">
                    <Database size={34} />
                    <div>
                      <h2>مصادر متعددة. حكاية أغنى.</h2>
                      <p>
                        أضف مفاتيحك لتحصل على تفاصيل عربية، صور أفضل وتقييمات من
                        عدة منصات. تعمل إضافات ستريميو أيضًا عند غياب هذه
                        الخدمات.
                      </p>
                    </div>
                  </div>
                  <div className="provider-grid">
                    {(state.providers || [])
                      .filter((p) => p.group !== "skip")
                      .map((p) => (
                        <ProviderCard
                          key={p.id}
                          provider={p}
                          update={update}
                          act={act}
                        />
                      ))}
                  </div>
                  <section className="settings-card">
                    {select("metadataLanguage", "لغة بيانات TMDB", [
                      ["ar-SA", "العربية"],
                      ["en-US", "English"],
                      ["ja-JP", "日本語"],
                      ["fr-FR", "Français"],
                    ])}
                    {select("region", "منطقة توفر خدمات المشاهدة", [
                      ["SA", "السعودية"],
                      ["AE", "الإمارات"],
                      ["EG", "مصر"],
                      ["US", "الولايات المتحدة"],
                      ["GB", "المملكة المتحدة"],
                    ])}
                    <p className="subtle">
                      تختلف تغطية البيانات وحدود الاستخدام حسب مزوّد الخدمة.
                      اختبر المفتاح بعد حفظه. تستخدم مفاتيح الخدمات عند فتح صفحة
                      التفاصيل.
                    </p>
                  </section>
                </>
              )}
              {id === "riwaqAccount" && (
                <AccountPage
                  state={state}
                  update={update}
                  act={act}
                  notice={notice}
                />
              )}
              {id === "connections" && (
                <>
                  <div className="feature-banner">
                    <Link2 size={34} />
                    <div>
                      <h2>مكتبتك، عبر المنصات.</h2>
                      <p>
                        استورد قوائمك إلى مكان واحد. ربط ستريميو وإضافاته متاح
                        من بطاقة الحساب في القائمة الرئيسية.
                      </p>
                    </div>
                  </div>
                  <section className="settings-card nuvio-card">
                    <h2>نوفيو</h2>
                    <p>
                      انقل إضافاتك ومجموعاتك ومكتبتك ومستودعات أدواتك من Nuvio
                      Desktop على هذا الجهاز أو من نسخته الاحتياطية، أو الصق
                      مجموعاتك من أي تطبيق نوفيو.
                    </p>
                    <button className="primary" onClick={onNuvio}>
                      <Link2 size={17} /> الربط مع نوفيو
                    </button>
                  </section>
                  {(state.integrations || []).map((integration) => (
                    <IntegrationCard
                      key={integration.id}
                      integration={integration}
                      update={update}
                      act={act}
                      notice={notice}
                    />
                  ))}
                </>
              )}
              {id === "playback" && (
                <>
                  <section className="settings-card">
                    <h2>سينما مدمجة</h2>
                    <p>
                      MPV داخل نافذة رِواق، مع ملء الشاشة ومشغل مصغّر أثناء
                      التصفح.
                    </p>
                    {select("quality", "الجودة المفضلة", [
                      ["2160", "4K · أعلى جودة"],
                      ["1080", "1080p · متوازنة"],
                      ["720", "720p · بيانات أقل"],
                    ])}
                    {toggle(
                      "playerOverlay",
                      "أدوات التحكم فوق الصورة",
                      "شريط تحكم عائم يختفي مع المؤشر، مثل مشغلات السينما. أطفئه إن لم يظهر على جهازك لتعود أدوات التحكم أسفل الصورة.",
                    )}
                    {toggle(
                      "autoFailover",
                      "الانتقال لمصدر آخر عند الفشل",
                      "إن تعذّر تشغيل المصدر يجرّب رِواق المصدر التالي من نفس اللحظة، حتى ثلاث محاولات.",
                    )}
                    {toggle(
                      "videoFill",
                      "تعبئة الشاشة بالصورة",
                      "تقص حواف الأفلام العريضة لتختفي الأشرطة السوداء. مغلق افتراضياً.",
                    )}
                    {toggle(
                      "autoplay",
                      "متابعة المشاهدة تلقائياً",
                      "تشغيل التالي في الطابور، ثم الحلقة التالية إذا كان الطابور فارغاً، بأول مصدر متوافق. مغلق افتراضياً.",
                    )}
                    {toggle(
                      "resumeSameSource",
                      "«نكمل الحكاية» على نفس المصدر",
                      "الضغط على عمل في متابعة المشاهدة يكمل من حيث وقفت على المصدر نفسه بدون قائمة المصادر. إذا ما عاد متاحاً يختار أقرب مصدر من نفس الإضافة، وإلا تظهر القائمة.",
                    )}
                    {toggle(
                      "rememberSeries",
                      "تذكّر اختياراتك لكل مسلسل",
                      "الحلقة التالية تبدأ بنفس الإضافة وفريق الإصدار، ونفس لغة الصوت والترجمة التي اخترتها. يُحفظ الاسم والجودة واللغة فقط، بدون روابط، ولكل ملف شخصي وحده.",
                    )}
                    {Object.keys(s.seriesMemory || {}).length > 0 && (
                      <div className="setting-row">
                        <div>
                          <b>المسلسلات المحفوظة</b>
                          <p>
                            اختياراتك محفوظة لـ
                            {arabicCount(
                              Object.keys(s.seriesMemory).length,
                              SERIES,
                            )}
                            .
                          </p>
                        </div>
                        <button
                          className="secondary small"
                          onClick={() => update("forgetSeries", {})}
                        >
                          انسَ الكل
                        </button>
                      </div>
                    )}
                    {toggle(
                      "pauseOnMinimize",
                      "إيقاف مؤقت عند تصغير التطبيق",
                      "تتوقف المشاهدة عندما تصغر نافذة رِواق.",
                    )}
                    {select("holdSpeed", "الضغط المطوّل على الصورة", [
                      [2, "تسريع ×2 حتى تفلت الزر"],
                      [1.5, "تسريع ×1.5"],
                      [3, "تسريع ×3"],
                      [0, "بدون"],
                    ])}
                    {select(
                      "seekThumbnails",
                      "معاينة الصورة على شريط التقديم",
                      [
                        ["local", "ملفات جهازي وشبكة المنزل فقط"],
                        ["all", "كل المصادر · طلبات أكثر"],
                        ["off", "بدون معاينة"],
                      ],
                    )}
                    {select("seekStep", "خطوة التقديم القصيرة (الأسهم)", [
                      [5, "5 ثوانٍ"],
                      [10, "10 ثوانٍ"],
                      [15, "15 ثانية"],
                      [30, "30 ثانية"],
                    ])}
                    {select(
                      "seekLongStep",
                      "الخطوة الطويلة (Shift مع الأسهم)",
                      [
                        [30, "30 ثانية"],
                        [60, "دقيقة"],
                        [90, "دقيقة ونصف"],
                        [120, "دقيقتان"],
                        [300, "5 دقائق"],
                      ],
                    )}
                    {select("liveBufferSeconds", "مخزون البث المباشر", [
                      [2, "ثانيتان · أقل تأخير"],
                      [4, "4 ثوانٍ"],
                      [8, "8 ثوانٍ · أثبت"],
                      [15, "15 ثانية"],
                    ])}
                  </section>
                </>
              )}
              {id === "sources" && (
                <>
                  <section className="settings-card">
                    <h2>كيف يختار رِواق المصدر</h2>
                    <p>
                      يقرأ المحرّك وصف كل مصدر، يستبعد ما لا يطابق العمل، ثم
                      يرتّب الباقي ويشرح سبب الترتيب داخل صفحة العنوان.
                    </p>
                    {select("streamSafety", "مستوى الاستبعاد", [
                      ["strict", "صارم · يستبعد النسخ الأولية والمشبوهة"],
                      ["balanced", "متوازن · يبقي النسخ الأولية عند الحاجة"],
                      ["off", "مطفأ · لا يستبعد إلا الدعاية والعيّنات"],
                    ])}
                    {toggle(
                      "hideCam",
                      "إخفاء تصوير السينما",
                      "استبعاد المصادر التي تحمل CAM أو Telesync أو Telecine.",
                    )}
                    {toggle(
                      "preferCached",
                      "تفضيل المصادر المخزّنة",
                      "تقديم المصادر الجاهزة على debrid لأنها تبدأ فوراً.",
                    )}
                    {select("streamSizeLimit", "حدّ حجم الملف", [
                      [0, "بلا حدّ"],
                      [5, "5 جيجابايت"],
                      [10, "10 جيجابايت"],
                      [20, "20 جيجابايت"],
                      [50, "50 جيجابايت"],
                    ])}
                  </section>
                  <SpeedCard state={state} update={update} act={act} />
                  <section className="settings-card">
                    <h2>الأولوية العربية</h2>
                    <p>
                      يميّز المحرّك بين «مترجم» و«مدبلج»: الترجمة العربية
                      تُقدَّم عندما تضع
                      <code> ara </code> في لغات الترجمة، والدبلجة تُقدَّم فقط
                      عندما تضعها في لغات الصوت. اضبطهما من قسم الصوت والترجمة.
                    </p>
                  </section>
                </>
              )}
              {id === "hotkeys" && (
                <HotkeyEditor state={state} update={update} notice={notice} />
              )}
              {id === "backup" && (
                <BackupRoom update={update} act={act} notice={notice} />
              )}
              {id === "updates" && (
                <UpdatesCard state={state} update={update} act={act} />
              )}
              {id === "presence" && (
                <PresenceAndAlerts
                  state={state}
                  update={update}
                  act={act}
                  notice={notice}
                />
              )}
              {id === "language" && (
                <LanguageCard state={state} update={update} />
              )}
              {id === "subtitles" && (
                <form
                  className="settings-card"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const result = await update("settings", {
                      subtitleLanguage: draft.subtitleLanguage,
                      audioLanguage: draft.audioLanguage,
                      subtitleSize: Number(draft.subtitleSize),
                      subtitleDelay: Number(draft.subtitleDelay),
                    });
                    if (result) notice("تم حفظ تفضيلات الصوت والترجمة");
                  }}
                >
                  <h2>اسمعها كما تحب. اقرأها بوضوح.</h2>
                  <p>
                    ترتيب اللغات يحدد أولوية المسارات المضمنة عند بدء التشغيل.
                  </p>
                  <div className="settings-fields">
                    {[
                      ["subtitleLanguage", "أولوية لغات الترجمة"],
                      ["audioLanguage", "أولوية لغات الصوت"],
                    ].map(([key, label]) => (
                      <label key={key}>
                        {label}
                        <input
                          dir="ltr"
                          value={draft[key]}
                          onChange={(e) =>
                            setDraft({ ...draft, [key]: e.target.value })
                          }
                        />
                        <small>مثال: ara,ar,eng,en</small>
                      </label>
                    ))}
                    <label>
                      حجم الترجمة
                      <input
                        type="number"
                        min="18"
                        max="80"
                        value={draft.subtitleSize}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            subtitleSize: e.target.value,
                          })
                        }
                      />
                    </label>
                    <label>
                      تأخير الترجمة (ثانية)
                      <input
                        type="number"
                        min="-60"
                        max="60"
                        step="0.1"
                        value={draft.subtitleDelay}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            subtitleDelay: e.target.value,
                          })
                        }
                      />
                    </label>
                  </div>
                  <div
                    className="subtitle-preview"
                    style={{
                      fontSize: `${Math.min(36, Number(draft.subtitleSize) * 0.65)}px`,
                    }}
                  >
                    كل حكاية تستحق أن تُروى.
                  </div>
                  <button className="primary">حفظ تفضيلات الترجمة</button>
                  <p className="subtle">
                    تُطبّق على المشاهدة التالية. يمكنك تعديل الترجمة الحالية من
                    المشغل.
                  </p>
                </form>
              )}
              {id === "system" && (
                <>
                  <DiagnosticsCard notice={notice} />
                  <section className="settings-card">
                    <div className="section-heading">
                      <h2>الاتصال والتشخيص</h2>
                      <button
                        className="secondary"
                        onClick={async () => setDiag(await act("diagnostics"))}
                      >
                        <RefreshCw size={16} />
                        فحص
                      </button>
                    </div>
                    <div className="diagnostics">
                      {[
                        ["MPV", diag?.mpv],
                        ["المشغل المدمج", diag?.video?.embedded],
                        ["Stremio Service", diag?.server],
                        ["تشفير ويندوز", diag?.encryption],
                      ].map(([name, ok]) => (
                        <span key={name} className={ok ? "ok" : ""}>
                          {ok ? (
                            <CheckCircle2 size={16} />
                          ) : (
                            <AlertCircle size={16} />
                          )}{" "}
                          {name} ·{" "}
                          {diag ? (ok ? "جاهز" : "غير متاح") : "لم يُفحص"}
                        </span>
                      ))}
                    </div>
                    <p className="subtle">
                      عنوان خادم البث وإعدادات التورنت في «المصادر والمكتبة ←
                      خادم البث» و«محرك P2P».
                    </p>
                  </section>
                  <section className="settings-card">
                    <h2>رِواق {state.update?.current || ""}</h2>
                    <p>
                      عميل مستقل لإضافات Stremio، بتصميم مستلهم من Harbor وتجربة
                      تشغيل تستفيد من Nuvio ونسخة المجتمع.
                    </p>
                    <p className="subtle">
                      This product uses the TMDB API but is not endorsed or
                      certified by TMDB. بيانات توفر المشاهدة: TMDB / JustWatch.
                      التقييمات والصور ملك لمزوّديها.
                    </p>
                  </section>
                </>
              )}
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}
function ProviderCard({ provider: p, update, act }) {
  const [key, setKey] = useState(""),
    [busy, setBusy] = useState(false);
  const run = async (fn) => {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };
  return (
    <form
      className="provider-card"
      onSubmit={(e) => {
        e.preventDefault();
        run(async () => {
          const r = await update("providerSave", {
            id: p.id,
            key,
            enabled: true,
          });
          if (r) setKey("");
        });
      }}
    >
      <div className="provider-title">
        <span className={`service-mark ${p.id}`}>{p.name[0]}</span>
        <div>
          <h3>{p.name}</h3>
          <small className={p.status === "ok" ? "success-text" : ""}>
            {p.status === "ok"
              ? "تم التحقق"
              : p.status === "error"
                ? "فشل التحقق؛ راجع المفتاح"
                : p.configured
                  ? "محفوظ · لم يُختبر"
                  : "اختياري · غير مضاف"}
          </small>
        </div>
        <button
          type="button"
          className="icon-button"
          aria-label={`موقع ${p.name}`}
          onClick={() => act("openService", { id: p.id })}
        >
          <ArrowUpRight size={17} />
        </button>
      </div>
      <p>{p.description}</p>
      <input
        type="password"
        autoComplete="off"
        spellCheck="false"
        aria-label={`مفتاح ${p.name}`}
        dir="ltr"
        placeholder={
          p.configured
            ? "•••••••• محفوظ — أدخل قيمة لاستبداله"
            : p.id === "tmdb"
              ? "API key or Read Access Token"
              : "API key"
        }
        value={key}
        onChange={(e) => setKey(e.target.value)}
      />
      <div className="provider-actions">
        <button disabled={busy || !key.trim()} className="primary small">
          حفظ
        </button>
        <button
          disabled={busy || !p.configured}
          type="button"
          className="secondary small"
          onClick={() => run(() => update("providerTest", { id: p.id }))}
        >
          {busy ? "جاري…" : "اختبار الاتصال"}
        </button>
        {p.configured && (
          <>
            <button
              type="button"
              className="text-button"
              onClick={() =>
                update("providerSave", { id: p.id, enabled: !p.enabled })
              }
            >
              {p.enabled ? "تعطيل" : "تفعيل"}
            </button>
            <button
              type="button"
              className="icon-button"
              aria-label={`حذف مفتاح ${p.name}`}
              onClick={() => update("providerSave", { id: p.id, clear: true })}
            >
              <Trash2 size={16} />
            </button>
          </>
        )}
      </div>
    </form>
  );
}
function IntegrationCard({ integration: s, update, act, notice }) {
  const [clientId, setClientId] = useState(""),
    [secret, setSecret] = useState(""),
    // Letterboxd: the address the viewer copied from stremboxd.com (issue
    // #170). Kept only until it is installed.
    [address, setAddress] = useState(""),
    [busy, setBusy] = useState(false),
    [device, setDevice] = useState(null),
    // AniList: the token the viewer copies from its PIN page.
    [pin, setPin] = useState(null);
  const id = s.id,
    name = {
      trakt: "Trakt",
      letterboxd: "Letterboxd",
      simkl: "Simkl",
      anilist: "AniList",
    }[id];
  useEffect(() => {
    if (!device) return;
    let cancelled = false,
      timer;
    const poll = async () => {
      try {
        const r = await call("traktPoll", { id });
        if (cancelled) return;
        if (r.connected) {
          setDevice(null);
          await update("integrationSync", { id });
          notice(`تم ربط ${name}`);
        } else if (r.cancelled) setDevice(null);
        else timer = setTimeout(poll, (r.interval || device.interval) * 1000);
      } catch (e) {
        if (!cancelled) {
          setDevice(null);
          notice(e.message);
        }
      }
    };
    timer = setTimeout(poll, device.interval * 1000);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [device]);
  const save = () =>
    update("integrationSave", {
      id,
      ...(clientId ? { clientId } : {}),
      ...(secret ? { clientSecret: secret } : {}),
    });
  const connect = async () => {
    setBusy(true);
    try {
      // Riwaq never builds a Stremboxd address: the viewer pastes the one
      // stremboxd.com issued, and it installs like any addon.
      if (id === "letterboxd") {
        if (await update("stremboxdLink", { url: address })) {
          setAddress("");
          notice("تم تثبيت إضافة Stremboxd");
        }
        return;
      }
      if (!(await save())) return;
      setClientId("");
      setSecret("");
      if (id === "anilist") {
        if (await act("openService", { id: "anilistActivate" })) setPin("");
      } else {
        const d = await act("traktLogin", { id });
        if (d) {
          setDevice(d);
          await act("openService", { id: id + "Activate" });
        }
      }
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className={`settings-card integration-card integration-${id}`}>
      <div className="section-heading">
        <div className="provider-title">
          <span className={`service-mark ${id}`}>{name[0]}</span>
          <div>
            <h2>{name}</h2>
            <small>
              {s.connected
                ? `متصل${s.username ? " · " + s.username : ""}`
                : "غير متصل"}
            </small>
          </div>
        </div>
        <button
          className="text-button"
          onClick={() => act("openService", { id })}
        >
          إعدادات الخدمة <ArrowUpRight size={15} />
        </button>
      </div>
      <p>
        {id === "trakt"
          ? "قوائم الأفلام والمسلسلات، مع تسجيل المشاهدة اختياريًا عند إكمال 90% من العمل."
          : id === "letterboxd"
            ? "قوائمك من Letterboxd عبر إضافة Stremboxd التي يصدر رابطها موقع stremboxd.com، أو استيراد ملفات CSV الرسمية."
            : id === "anilist"
              ? "تتبّع الأنمي اختياري عند إكمال الحلقة، واستيراد قوائم المشاهدة والتخطيط والتوقف والمتروك والإعادة والمكتمل من AniList."
              : "استيراد قوائم الأفلام والمسلسلات والأنمي من Simkl حسب حالة المشاهدة، مع تتبّع تشغيل اختياري."}
      </p>
      {id === "letterboxd" && s.relink && (
        <>
          <p className="inline-warning" role="status">
            أوقف مطوّر Stremboxd روابط الإضافة التي كان رِواق يبنيها من اسم
            مستخدم Letterboxd، لأن روابطها تصدر من موقعه فقط، فأزالها رِواق.
            احصل على رابطك من stremboxd.com والصقه هنا لتعود قوائمك.
          </p>
          <div className="button-row">
            <button
              type="button"
              className="secondary"
              onClick={() => act("openService", { id: "stremboxd" })}
            >
              فتح stremboxd.com <ArrowUpRight size={15} />
            </button>
            <button
              type="button"
              className="text-button"
              onClick={() => update("integrationSave", { id, relink: false })}
            >
              إخفاء التنبيه
            </button>
          </div>
        </>
      )}
      {!s.connected && (
        <>
          <div className="settings-fields">
            {id === "letterboxd" ? (
              <label>
                رابط إضافة Stremboxd
                <input
                  dir="ltr"
                  type="password"
                  autoComplete="off"
                  spellCheck={false}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="stremio://…/manifest.json"
                />
              </label>
            ) : (
              <>
                <label>
                  Client ID
                  <input
                    type="password"
                    autoComplete="off"
                    dir="ltr"
                    placeholder={
                      s.configured
                        ? "محفوظ — اتركه فارغًا للاحتفاظ به"
                        : "Client ID من تطبيقك"
                    }
                    value={clientId}
                    onChange={(e) => setClientId(e.target.value)}
                  />
                </label>
                {id === "trakt" && (
                  <label>
                    Client Secret
                    <input
                      type="password"
                      autoComplete="off"
                      dir="ltr"
                      placeholder={s.hasSecret ? "محفوظ" : "Client Secret"}
                      value={secret}
                      onChange={(e) => setSecret(e.target.value)}
                    />
                  </label>
                )}
              </>
            )}
          </div>
          {id === "trakt" && (
            <ol className="subtle trakt-steps">
              <li>
                افتح صفحة تطبيقاتك في تراكت (زر «إعدادات الخدمة» فوق) وأنشئ
                تطبيقاً جديداً بأي اسم.
              </li>
              <li>
                في خانة Redirect URI اكتب:{" "}
                <code dir="ltr">urn:ietf:wg:oauth:2.0:oob</code>
              </li>
              <li>
                انسخ Client ID وClient Secret هنا، واحفظ، ثم اضغط «ربط» وأدخل
                الرمز في صفحة تراكت.
              </li>
            </ol>
          )}
          {id === "simkl" && (
            <ol className="subtle trakt-steps">
              <li>
                افتح صفحة المطوّرين في Simkl (زر «إعدادات الخدمة» فوق) وأنشئ
                تطبيقاً جديداً بأي اسم.
              </li>
              <li>
                انسخ Client ID هنا واحفظ. تطبيقات Simkl الجديدة (AUTH V2) ما
                تحتاج Client Secret.
              </li>
              <li>
                اضغط «ربط» وأدخل الرمز في صفحة Simkl. التطبيقات القديمة تشتغل
                بنفس الطريقة لين يوقفها Simkl.
              </li>
            </ol>
          )}
          {id === "anilist" && (
            <ol className="subtle trakt-steps">
              <li>
                افتح صفحة المطوّرين في AniList (زر «إعدادات الخدمة» فوق) واضغط
                Create New Client، بأي اسم.
              </li>
              <li>
                في خانة Redirect URL اكتب:{" "}
                <code dir="ltr">https://anilist.co/api/v2/oauth/pin</code>
              </li>
              <li>
                انسخ Client ID (أرقام) هنا واحفظ، ثم اضغط «ربط»: وافق في صفحة
                AniList، وانسخ الرمز الطويل والصقه هنا. ما نطلب كلمة مرورك
                أبداً.
              </li>
            </ol>
          )}
          {id === "letterboxd" && (
            <>
              <ol className="subtle trakt-steps">
                <li>
                  افتح stremboxd.com بزر «فتح stremboxd.com» واختر قوائمك هناك.
                </li>
                <li>
                  انسخ رابط تثبيت الإضافة الذي يعطيك إياه الموقع، وينتهي بـ{" "}
                  <code dir="ltr">manifest.json</code>.
                </li>
                <li>الصقه هنا واضغط «تثبيت الإضافة».</li>
              </ol>
              <p className="subtle">
                لا يبني رِواق رابط Stremboxd ولا يطلب اسم مستخدم Letterboxd أو
                كلمة مروره. يتصل فقط بالرابط الذي لصقته، كأي إضافة، ويحفظه مع
                إضافاتك. لنقل الرابط، استخدم نسخة احتياطية مشفّرة تشمل الأسرار
                أو فعّل مزامنة الأسرار في حساب رِواق.
              </p>
            </>
          )}
        </>
      )}
      {pin !== null && !s.connected && (
        <form
          className="device-code anilist-pin"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              if (await update("anilistConnect", { token: pin })) {
                setPin(null);
                await update("integrationSync", { id });
                notice("تم ربط AniList");
              }
            } finally {
              setBusy(false);
            }
          }}
        >
          <span>الصق الرمز من صفحة AniList</span>
          <textarea
            dir="ltr"
            rows={3}
            autoComplete="off"
            spellCheck={false}
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder="eyJ0eXAiOiJKV1Qi…"
          />
          <div className="button-row">
            <button className="primary" disabled={busy || !pin.trim()}>
              تأكيد
            </button>
            <button
              type="button"
              className="text-button"
              onClick={() => act("openService", { id: "anilistActivate" })}
            >
              فتح صفحة الإذن
            </button>
            <button
              type="button"
              className="text-button"
              onClick={() => setPin(null)}
            >
              إلغاء
            </button>
          </div>
        </form>
      )}
      {device && (
        <div className="device-code">
          <span>أدخل هذا الرمز في موقع {name}</span>
          <strong dir="ltr">{device.code}</strong>
          <small>بانتظار إكمال الربط…</small>
          <button
            className="text-button"
            onClick={() => act("openService", { id: id + "Activate" })}
          >
            فتح صفحة الربط
          </button>
        </div>
      )}
      <div className="button-row">
        {!s.connected && id === "letterboxd" ? (
          <>
            <button
              disabled={busy || !address.trim()}
              className="primary"
              onClick={connect}
            >
              {busy ? "جاري التثبيت…" : "تثبيت الإضافة"}
            </button>
            {!s.relink && (
              <button
                type="button"
                className="secondary"
                onClick={() => act("openService", { id: "stremboxd" })}
              >
                فتح stremboxd.com <ArrowUpRight size={15} />
              </button>
            )}
          </>
        ) : id === "letterboxd" && s.addonCount > 1 ? (
          <p className="subtle">
            اختر إضافة Stremboxd التي تريد إزالتها من صفحة الإضافات.
          </p>
        ) : id === "letterboxd" ? (
          <button
            className="text-button"
            disabled={busy}
            onClick={() => update("integrationDisconnect", { id })}
          >
            إزالة إضافة Stremboxd
          </button>
        ) : !s.connected ? (
          <button
            disabled={busy || !!device || pin !== null}
            className="primary"
            onClick={connect}
          >
            {busy ? "جاري الربط…" : `ربط ${name}`}
          </button>
        ) : (
          <>
            <button
              className="secondary"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await update("integrationSync", { id });
                } finally {
                  setBusy(false);
                }
              }}
            >
              <RefreshCw size={16} />
              {busy ? "جاري المزامنة…" : "مزامنة القوائم"}
            </button>
            <button
              className="text-button"
              onClick={() => update("integrationDisconnect", { id })}
            >
              فصل الحساب
            </button>
          </>
        )}
        {id === "letterboxd" && (
          <button
            disabled={busy}
            className="secondary"
            onClick={async () => {
              setBusy(true);
              try {
                const r = await act("letterboxdImport");
                if (r) {
                  await update("init");
                  // One part per fact, joined with " · ", so each part
                  // translates on its own (core/i18n.mjs).
                  notice(
                    [
                      `استُورد ${r.count} عنوان`,
                      `لم تتم مطابقة ${r.unmatched}`,
                      r.remaining ? `تجاوز الحد ${r.remaining}` : "",
                    ]
                      .filter(Boolean)
                      .join(" · "),
                  );
                }
              } finally {
                setBusy(false);
              }
            }}
          >
            <Download size={16} />
            استيراد CSV
          </button>
        )}
      </div>
      {s.lastSync && <p className="subtle">آخر مزامنة: {when(s.lastSync)}</p>}
      {id === "letterboxd" && s.connected && (
        <p className="subtle">
          إضافة Stremboxd مثبتة مع إضافاتك. لتغيير القوائم أزلها، ثم احصل على
          رابط جديد من stremboxd.com والصقه هنا. إزالتها لا تحذف قوائم CSV
          المستوردة.
        </p>
      )}
      {id === "anilist" && s.connected && s.expiresAt && (
        <p className="subtle">
          ينتهي رمز AniList في {when(s.expiresAt)}؛ بعدها اربط الحساب من جديد.
          فصل الحساب يحذف الرمز من رِواق، ولإلغائه من AniList نفسه احذف التطبيق
          من إعدادات حسابك هناك.
        </p>
      )}
      {id === "anilist" && s.connected && (
        <div className="setting-row">
          <div>
            <b>تسجيل تقدّم الأنمي في AniList</b>
            <p>
              عند إكمال 90% من حلقة أنمي يرفع رِواق تقدّمك في قائمتك، ولا ينقصه
              أبداً ولا يلمس عملاً أكملته. يتعرف على الحلقة من معرّفات AniList
              وMAL وKitsu في الإضافة، ومن IMDb للموسم الأول فقط عبر خدمة ARM
              (يُرسل رقم العمل وحده).{" "}
              {s.pending > 0 && `بانتظار الإرسال: ${s.pending}. `}
              {s.unmatched > 0 && `لم تُطابق: ${s.unmatched}.`}
            </p>
          </div>
          <button
            className={`toggle ${s.trackHistory ? "on" : ""}`}
            aria-label="تسجيل تقدّم الأنمي في AniList"
            aria-pressed={!!s.trackHistory}
            onClick={() =>
              update("integrationSave", { id, trackHistory: !s.trackHistory })
            }
          >
            <span />
          </button>
        </div>
      )}
      {id === "simkl" && s.connected && (
        <div className="setting-row">
          <div>
            <b>تتبّع التشغيل في Simkl</b>
            <p>
              يرسل بدء التشغيل والتوقف المؤقت والإيقاف إلى Simkl، ويسجّل
              المشاهدة عند الإيقاف بعد 80%. لا يُرسل شيء حتى تفعّل هذا الخيار.
            </p>
            {s.pending > 0 && <p>بانتظار الإرسال: {s.pending}</p>}
            {s.trackingError && <p role="status">{s.trackingError}</p>}
          </div>
          <button
            className={`toggle ${s.trackHistory ? "on" : ""}`}
            aria-label="تتبّع التشغيل في Simkl"
            aria-pressed={!!s.trackHistory}
            onClick={() =>
              update("integrationSave", { id, trackHistory: !s.trackHistory })
            }
          >
            <span />
          </button>
        </div>
      )}
      {id === "simkl" && s.connected && (
        <div className="setting-row">
          <div>
            <b>الاستئناف من Simkl</b>
            <p>
              مع كل مزامنة يجيب المواضع اللي وقفت عندها في Simkl، من رِواق أو من
              تطبيق ثاني، إلى «نكمل الحكاية»، ويبدأ التشغيل من نفس النسبة. ما
              يكتب فوق تقدّم أحدث على هذا الجهاز، ويحفظ Simkl المواضع 7 أيام
              للحساب المجاني.
            </p>
          </div>
          <button
            className={`toggle ${s.resume ? "on" : ""}`}
            aria-label="الاستئناف من Simkl"
            aria-pressed={!!s.resume}
            onClick={() => update("integrationSave", { id, resume: !s.resume })}
          >
            <span />
          </button>
        </div>
      )}
      {id === "trakt" && s.connected && (
        <div className="setting-row">
          <div>
            <b>تسجيل المشاهدة في Trakt</b>
            <p>
              يرسل الأعمال والحلقات المكتملة لحسابك. الطلبات المتعثرة تُحفظ
              لإعادة المحاولة مع المزامنة التالية.{" "}
              {s.pending > 0 && `بانتظار الإرسال: ${s.pending}`}
            </p>
          </div>
          <button
            className={`toggle ${s.trackHistory ? "on" : ""}`}
            aria-label="تسجيل المشاهدة في Trakt"
            aria-pressed={s.trackHistory}
            onClick={() =>
              update("integrationSave", { id, trackHistory: !s.trackHistory })
            }
          >
            <span />
          </button>
        </div>
      )}
      {id === "trakt" && s.connected && s.trackHistory && (
        <div className="setting-row">
          <div>
            <b>تسجيل لحظي (Scrobble)</b>
            <p>
              يُظهر في Trakt ما تشاهده الآن، ويسجّله عند الإيقاف إذا تجاوزت 80%،
              ويحفظ موضعك إن توقفت قبل ذلك. بدونه يُرسل العمل فقط بعد اكتماله.
              لا يُحسب العمل مرتين أبداً.
            </p>
          </div>
          <button
            className={`toggle ${s.scrobble ? "on" : ""}`}
            aria-label="تسجيل لحظي في Trakt"
            aria-pressed={!!s.scrobble}
            onClick={() =>
              update("integrationSave", { id, scrobble: !s.scrobble })
            }
          >
            <span />
          </button>
        </div>
      )}
    </section>
  );
}

function HotkeyEditor({ state, update, notice }) {
  const [capturing, setCapturing] = useState("");
  const hotkeys = state.hotkeys || [];
  return (
    <section className="settings-card">
      <h2>اختصارات المشغّل</h2>
      <p>
        رِواق يشغّل MPV بلا إعدادات خارجية، فهذه القائمة هي لوحة المفاتيح كاملة.
        اضغط على الاختصار ثم اضغط المفتاح الجديد.
      </p>
      <div className="hotkey-list">
        {hotkeys.map((action) => (
          <div
            key={action.id}
            className={action.conflict ? "hotkey-row clash" : "hotkey-row"}
          >
            <span>{action.label}</span>
            <button
              className={
                capturing === action.id ? "hotkey-key capturing" : "hotkey-key"
              }
              onClick={() =>
                setCapturing(capturing === action.id ? "" : action.id)
              }
              onKeyDown={async (event) => {
                if (capturing !== action.id) return;
                event.preventDefault();
                const binding = mpvKey(event.nativeEvent);
                if (!binding) return;
                setCapturing("");
                await update("setHotkey", { id: action.id, binding });
              }}
            >
              <kbd dir="ltr">
                {capturing === action.id ? "اضغط مفتاحاً…" : action.binding}
              </kbd>
            </button>
            {!action.isDefault && (
              <button
                className="text-button"
                onClick={() =>
                  update("setHotkey", { id: action.id, binding: null })
                }
              >
                إرجاع
              </button>
            )}
          </div>
        ))}
      </div>
      {hotkeys.some((action) => action.conflict) && (
        <p className="inline-warning">
          <AlertCircle size={15} /> بعض الاختصارات مكرّرة. سيعمل آخر إجراء في
          القائمة.
        </p>
      )}
      <button
        className="secondary small"
        onClick={async () => {
          const result = await update("resetHotkeys");
          if (result) notice("تمت إعادة الاختصارات الافتراضية");
        }}
      >
        إعادة كل الاختصارات
      </button>
    </section>
  );
}

function PresenceAndAlerts({ state, update, act, notice }) {
  const s = state.settings;
  const [appId, setAppId] = useState("");
  const [webhook, setWebhook] = useState("");
  const [bot, setBot] = useState({ token: "", chatId: "" });
  const targets = state.notify || [];
  return (
    <>
      <section className="settings-card">
        <h2>حضور Discord</h2>
        <p>
          مطفأ افتراضياً. يحتاج تطبيق Discord يعمل على جهازك ومعرّف تطبيق خاص بك
          من بوابة مطوّري Discord. لا يُرسل رِواق شيئاً إلى خوادمنا.
        </p>
        <div className="setting-row">
          <div>
            <b>تفعيل الحضور</b>
            <p>
              يظهر في ملفك «يشاهد» مع اسم العمل وبوستره والحلقة وشريط التقدم وزر
              لصفحته على IMDb. سمِّ تطبيقك في بوابة Discord «رِواق» ليظهر بهذا
              الاسم.
            </p>
          </div>
          <button
            className={`toggle ${s.discordPresence ? "on" : ""}`}
            aria-label="تفعيل حضور Discord"
            aria-pressed={!!s.discordPresence}
            onClick={() =>
              update("settings", { discordPresence: !s.discordPresence })
            }
          >
            <span />
          </button>
        </div>
        <div className="setting-row">
          <div>
            <b>إظهار حالة التصفح</b>
            <p>أطفئه لإخفاء التصفح على Discord مع إبقاء حالة المشاهدة.</p>
          </div>
          <button
            className={`toggle ${s.presenceBrowsing !== false ? "on" : ""}`}
            aria-label="إظهار حالة التصفح"
            aria-pressed={s.presenceBrowsing !== false}
            onClick={() =>
              update("settings", {
                presenceBrowsing: s.presenceBrowsing === false,
              })
            }
          >
            <span />
          </button>
        </div>
        <label className="setting-row">
          <b>مستوى التفصيل</b>
          <select
            aria-label="مستوى تفصيل الحضور"
            value={s.presenceDetail}
            onChange={(event) =>
              update("settings", { presenceDetail: event.target.value })
            }
          >
            <option value="title">اسم العمل</option>
            <option value="generic">«يشاهد شيئاً» فقط</option>
            <option value="off">لا شيء</option>
          </select>
        </label>
        <form
          className="stacked-form"
          onSubmit={async (event) => {
            event.preventDefault();
            const result = await update("presenceSave", { appId });
            if (result) notice("تم حفظ معرّف التطبيق");
          }}
        >
          <label>
            معرّف تطبيق Discord
            <input
              value={appId}
              onChange={(event) => setAppId(event.target.value.trim())}
              inputMode="numeric"
              dir="ltr"
              placeholder="000000000000000000"
            />
          </label>
          <button className="secondary small" type="submit">
            حفظ وتفعيل
          </button>
        </form>
      </section>
      <section className="settings-card">
        <h2>إشعارات خارجية</h2>
        <p>اختياري بالكامل، ويستخدم Webhook أو بوتاً تملكه أنت.</p>
        <div className="setting-row">
          <div>
            <b>إشعار عند إنهاء المشاهدة</b>
            <p>يُرسل عنوان العمل إلى الوجهات المفعّلة.</p>
          </div>
          <button
            className={`toggle ${s.notifyOnFinish ? "on" : ""}`}
            aria-label="إشعار عند إنهاء المشاهدة"
            aria-pressed={!!s.notifyOnFinish}
            onClick={() =>
              update("settings", { notifyOnFinish: !s.notifyOnFinish })
            }
          >
            <span />
          </button>
        </div>
        {targets.map((target) => (
          <div key={target.id} className="provider-card">
            <div className="provider-head">
              <b>{target.name}</b>
              <span className={`status ${target.status}`}>
                {target.status === "ok" ? (
                  <CheckCircle2 size={15} />
                ) : target.status === "error" ? (
                  <AlertCircle size={15} />
                ) : null}
                {target.configured
                  ? target.status === "ok"
                    ? "يعمل"
                    : "محفوظ"
                  : "غير مهيأ"}
              </span>
            </div>
            <p>{target.description}</p>
            {target.id === "discord" ? (
              <form
                className="stacked-form"
                onSubmit={async (event) => {
                  event.preventDefault();
                  const result = await update("notifySave", {
                    id: "discord",
                    webhook,
                  });
                  if (result) {
                    setWebhook("");
                    notice("تم حفظ رابط Webhook");
                  }
                }}
              >
                <input
                  value={webhook}
                  onChange={(event) => setWebhook(event.target.value)}
                  dir="ltr"
                  type="url"
                  placeholder="https://discord.com/api/webhooks/…"
                  aria-label="رابط Webhook"
                />
                <div className="button-row">
                  <button className="secondary small" type="submit">
                    حفظ
                  </button>
                  <button
                    className="secondary small"
                    type="button"
                    disabled={!target.configured}
                    onClick={() => update("notifyTest", { id: "discord" })}
                  >
                    <RefreshCw size={14} /> اختبار
                  </button>
                  <button
                    className="secondary small"
                    type="button"
                    onClick={() =>
                      update("notifySave", { id: "discord", clear: true })
                    }
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </form>
            ) : (
              <form
                className="stacked-form"
                onSubmit={async (event) => {
                  event.preventDefault();
                  const result = await update("notifySave", {
                    id: "telegram",
                    token: bot.token,
                    chatId: bot.chatId,
                  });
                  if (result) {
                    setBot({ token: "", chatId: "" });
                    notice("تم حفظ بيانات البوت");
                  }
                }}
              >
                <input
                  value={bot.token}
                  onChange={(event) =>
                    setBot({ ...bot, token: event.target.value })
                  }
                  dir="ltr"
                  placeholder="رمز البوت"
                  aria-label="رمز بوت Telegram"
                />
                <input
                  value={bot.chatId}
                  onChange={(event) =>
                    setBot({ ...bot, chatId: event.target.value })
                  }
                  dir="ltr"
                  placeholder="معرّف المحادثة"
                  aria-label="معرّف محادثة Telegram"
                />
                <div className="button-row">
                  <button className="secondary small" type="submit">
                    حفظ
                  </button>
                  <button
                    className="secondary small"
                    type="button"
                    disabled={!target.configured}
                    onClick={() => update("notifyTest", { id: "telegram" })}
                  >
                    <RefreshCw size={14} /> اختبار
                  </button>
                  <button
                    className="secondary small"
                    type="button"
                    onClick={() =>
                      update("notifySave", { id: "telegram", clear: true })
                    }
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </form>
            )}
            <button
              className="text-button"
              onClick={() => act("openService", { id: target.id })}
            >
              كيف أحصل عليه <ArrowUpRight size={14} />
            </button>
          </div>
        ))}
      </section>
    </>
  );
}

// ar-SA alone picks the Umm al-Qura calendar and Arabic-Indic digits. Release,
// backup and episode dates are Gregorian, so they are shown that way everywhere.
const when = (value) =>
  value
    ? new Date(value).toLocaleString(loc("ar-SA"), {
        dateStyle: "medium",
        timeStyle: "short",
        calendar: "gregory",
        numberingSystem: "latn",
      })
    : "";

/**
 * Backup and restore. The profile file is sealed to this Windows account, so
 * this room is how a viewer carries their library to a reinstall or a new PC.
 */
function BackupRoom({ update, act, notice }) {
  const [pass, setPass] = useState({ one: "", two: "" });
  const [secrets, setSecrets] = useState(false);
  const [left, setLeft] = useState(null);
  const [picked, setPicked] = useState(null);
  const [openPass, setOpenPass] = useState("");
  const [summary, setSummary] = useState(null);
  const [busy, setBusy] = useState(false);
  const mismatch = pass.two && pass.one !== pass.two;
  const leftCount = left
    ? left.configuredAddons +
      left.liveSources +
      left.providers +
      left.integrations +
      left.notify +
      (left.stremio ? 1 : 0)
    : 0;
  return (
    <>
      <section className="settings-card">
        <h2>
          <Archive size={17} /> حفظ نسخة احتياطية
        </h2>
        <p>
          بيانات رِواق مشفّرة بحساب ويندوز الحالي، فإعادة تثبيت ويندوز أو
          الانتقال لجهاز جديد تفقدك مكتبتك ومتابعتك وطابورك وملفاتك الشخصية.
          النسخة الاحتياطية ملف واحد تحمله معك، مشفّر بعبارة مرور لا يعرفها غيرك
          — لا نستطيع استعادتها إن نسيتها.
        </p>
        <form
          className="stacked-form"
          onSubmit={async (event) => {
            event.preventDefault();
            if (pass.one !== pass.two) return;
            setBusy(true);
            const result = await act("backupExport", {
              passphrase: pass.one,
              includeSecrets: secrets,
            });
            setBusy(false);
            if (result?.saved) {
              setLeft(result.left);
              setPass({ one: "", two: "" });
              notice("تم حفظ النسخة الاحتياطية");
            }
          }}
        >
          <label>
            عبارة المرور (8 أحرف على الأقل)
            <input
              type="password"
              autoComplete="new-password"
              value={pass.one}
              onChange={(event) =>
                setPass({ ...pass, one: event.target.value })
              }
            />
          </label>
          <label>
            أعد كتابتها
            <input
              type="password"
              autoComplete="new-password"
              value={pass.two}
              onChange={(event) =>
                setPass({ ...pass, two: event.target.value })
              }
            />
          </label>
          {mismatch && (
            <p className="inline-warning">العبارتان غير متطابقتين</p>
          )}
          <label className="switch-row">
            <input
              type="checkbox"
              checked={secrets}
              onChange={(event) => setSecrets(event.target.checked)}
            />
            تضمين مفاتيحي وحساباتي
          </label>
          {secrets && (
            <p className="inline-warning">
              <LockKeyhole size={15} /> ستحمل النسخة مفاتيح الخدمات وجلسات Trakt
              وSimkl وستريميو وبيانات اشتراكات القنوات وروابط الإضافات المهيأة.
              أمانها بقدر عبارة المرور فقط؛ لا تشاركها ولا تحفظها في مكان عام.
            </p>
          )}
          <button
            className="primary"
            type="submit"
            disabled={busy || mismatch || [...pass.one].length < 8}
          >
            <Download size={16} />{" "}
            {busy ? "جاري التشفير…" : "حفظ نسخة احتياطية"}
          </button>
        </form>
        {left && leftCount > 0 && (
          <p className="subtle">
            لم تُضمَّن عمداً:{" "}
            {[
              left.configuredAddons &&
                arabicCount(left.configuredAddons, {
                  one: "إضافة مهيأة واحدة",
                  two: "إضافتان مهيأتان",
                  few: "{n} إضافات مهيأة",
                  other: "{n} إضافة مهيأة",
                }),
              left.liveSources &&
                arabicCount(left.liveSources, {
                  one: "مصدر قنوات واحد",
                  two: "مصدرا قنوات",
                  few: "{n} مصادر قنوات",
                  other: "{n} مصدر قنوات",
                }),
              left.providers &&
                arabicCount(left.providers, {
                  one: "مفتاح خدمة واحد",
                  two: "مفتاحا خدمة",
                  few: "{n} مفاتيح خدمات",
                  other: "{n} مفتاح خدمة",
                }),
              left.integrations &&
                arabicCount(left.integrations, {
                  one: "حساب منصة واحد",
                  two: "حسابا منصتين",
                  few: "{n} حسابات منصات",
                  other: "{n} حساب منصة",
                }),
              left.notify && "وجهات الإشعارات",
              left.stremio && "تسجيل دخول ستريميو",
            ]
              .filter(Boolean)
              .join("، ")}
            . أعد إضافتها على الجهاز الجديد، أو احفظ نسخة تتضمن المفاتيح.
          </p>
        )}
      </section>
      <section className="settings-card">
        <h2>
          <Upload size={17} /> استعادة نسخة احتياطية
        </h2>
        <p>
          تستبدل الاستعادة الملفات الشخصية ومكتباتها وإعداداتها بما في النسخة.
          المفاتيح التي لا تحملها النسخة تبقى كما هي على هذا الجهاز، وتُحفظ
          نسختك الحالية بجانبها ليمكن التراجع على هذا الجهاز.
        </p>
        {!picked ? (
          <button
            className="secondary"
            onClick={async () => {
              const result = await act("backupPick");
              if (result) {
                setPicked(result);
                setSummary(null);
                setOpenPass("");
              }
            }}
          >
            اختيار ملف .riwaq
          </button>
        ) : (
          <form
            className="stacked-form"
            onSubmit={async (event) => {
              event.preventDefault();
              setBusy(true);
              if (!summary) {
                const result = await act("backupPreview", {
                  token: picked.token,
                  passphrase: openPass,
                });
                if (result) setSummary(result);
              } else {
                const result = await update("backupRestore", {
                  token: picked.token,
                  passphrase: openPass,
                });
                if (result) {
                  notice("تمت استعادة النسخة الاحتياطية");
                  setPicked(null);
                  setSummary(null);
                  setOpenPass("");
                }
              }
              setBusy(false);
            }}
          >
            <p className="backup-file">
              <b dir="ltr">{picked.name}</b>
              <span>
                {when(picked.createdAt)}
                {picked.app ? ` · رِواق ${picked.app}` : ""}
                {picked.includesSecrets
                  ? " · تتضمن المفاتيح"
                  : " · بدون مفاتيح"}
              </span>
            </p>
            <label>
              عبارة المرور
              <input
                type="password"
                autoComplete="current-password"
                autoFocus
                value={openPass}
                onChange={(event) => {
                  setOpenPass(event.target.value);
                  setSummary(null);
                }}
              />
            </label>
            {summary && (
              <dl className="backup-summary">
                <div>
                  <dt>الملفات الشخصية</dt>
                  <dd>{summary.profiles.join("، ")}</dd>
                </div>
                <div>
                  <dt>في المكتبات</dt>
                  <dd>{summary.titles}</dd>
                </div>
                <div>
                  <dt>سجل المشاهدة</dt>
                  <dd>{summary.progress}</dd>
                </div>
                <div>
                  <dt>في الطوابير</dt>
                  <dd>{summary.queue}</dd>
                </div>
                <div>
                  <dt>إضافات</dt>
                  <dd>{summary.addons}</dd>
                </div>
                {summary.liveSources > 0 && (
                  <div>
                    <dt>مصادر قنوات</dt>
                    <dd>{summary.liveSources}</dd>
                  </div>
                )}
              </dl>
            )}
            <div className="button-row">
              <button
                className="primary"
                type="submit"
                disabled={busy || !openPass}
              >
                {summary ? "استعادة الآن" : "فتح ومعاينة"}
              </button>
              <button
                className="secondary"
                type="button"
                onClick={() => {
                  act("backupCancel");
                  setPicked(null);
                  setSummary(null);
                  setOpenPass("");
                }}
              >
                إلغاء
              </button>
            </div>
          </form>
        )}
      </section>
    </>
  );
}
