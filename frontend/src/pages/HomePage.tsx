import { useMutation, useQuery } from "@tanstack/react-query";
import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type FormEvent,
  type Ref,
} from "react";
import Lights from '../components/Lights'
import ThemeMenu from '../components/ThemeMenu'
import { isChristmasSeason, useTheme } from '../lib/theme'
import { Link, useLocation, useNavigate } from "react-router-dom";
import landingPhoto from "../assets/landing-photo.jpg";
import * as icons from "../assets/icons";
import InstallApp from "../components/InstallApp";
import SetupChoice from "../components/SetupChoice";
import WhatsNew from "../components/WhatsNew";
import Step, { type StepStatus } from "../components/Step";
import type { Setup } from "../lib/setup";
import {
  Button,
  ButtonLink,
  ErrorText,
  Icon,
  Logo,
  TextInput,
} from "../components/ui";
import { api, getToken } from "../lib/api";
import { createRoom, errorMessage, getMe, normalizeCode } from "../lib/rooms";
import { deviceType } from "../lib/display";
import { detectPlatform } from "../lib/install";
import { CONTACT_EMAIL, useShare } from "../lib/share";

type Health = { status: string; db: boolean; time: string };

/** Only speaks up when the server can't be reached. */
function ServerWarning() {
  const health = useQuery({
    queryKey: ["health"],
    queryFn: () => api<Health>("/health"),
    retry: false,
  });

  if (health.isPending || (health.data?.status === "ok" && health.data.db))
    return null;
  return (
    <p className="text-center text-[13px] text-danger">
      Can’t reach the server right now.
    </p>
  );
}

function ResumeSession() {
  const me = useQuery({
    queryKey: ["me"],
    queryFn: getMe,
    enabled: getToken() !== null,
    retry: false,
  });

  // A cached answer can outlive the session (the room just ended): no token, no card.
  if (
    getToken() === null ||
    !me.data ||
    me.data.room.status !== "open" ||
    me.data.participant.role === "display"
  )
    return null;

  const { room, participant } = me.data;
  const to =
    participant.role === "host" ? `/host/${room.id}` : `/room/${room.id}`;

  return (
    <Link
      to={to}
      className="flex items-center justify-between gap-3 rounded-2xl bg-accent-soft p-4 text-[14px] text-accent"
    >
      <span>
        Back to <strong>{room.name ?? room.code}</strong>
      </span>
      <span aria-hidden>→</span>
    </Link>
  );
}

const SHOW_DEMO = true;

// November 1 to January 6 the Christmas edition of the video plays (snow, parols, a festive score).
const XMAS = isChristmasSeason();
const DEMO_WIDE = XMAS ? "/demo-christmas-wide.mp4" : "/demo-wide.mp4";
const DEMO_WIDE_POSTER = XMAS ? "/demo-christmas-wide-poster.jpg" : "/demo-wide-poster.jpg";
const DEMO_TALL = XMAS ? "/demo-christmas.mp4" : "/demo.mp4";
const DEMO_TALL_POSTER = XMAS ? "/demo-christmas-poster.jpg" : "/demo-poster.jpg";

// Read once per page load, so rendering stays pure.
const YEAR = new Date().getFullYear();
/** A computer is usually the screen that plays the videos; the phone is the remote. */
// A TV is a screen too, but Android and Google TV browsers say "Android", so the platform alone calls them phones.
const DESKTOP = detectPlatform() === "desktop" || deviceType() === "TV";
// Nobody scans a QR code with a computer or a TV: those only show one. Phones and tablets can scan.
const CAN_SCAN = !DESKTOP;
// What to call this device on the button that makes it the screen: phone, tablet, TV or PC.
const THIS_DEVICE = ({ Mobile: "phone", Tablet: "tablet", TV: "TV", PC: "PC" } as const)[deviceType()] ?? "device";
// The button that turns this device into the screen for someone else's room. It is tagged "2 devices", so nobody
// with a single phone mistakes it for their option (that is "2 in 1" when creating a room).
const AS_SCREEN = `Use this ${THIS_DEVICE} as the screen`;

/** Clicking the email copies it and opens a Gmail draft to it in a new tab. */
function ContactFooter() {
  const { status, copy } = useShare();

  return (
    <p className="text-center text-[12px] leading-[1.45] text-muted lg:text-[13px]">
      {/* One straight line, even on a narrow Android phone: the size shrinks a touch instead of wrapping. */}
      <span className="block text-[clamp(10px,3.2vw,12px)] whitespace-nowrap lg:text-[13px]">
        © {YEAR} Videokehan · Contact:{" "}
        <a
          href={`https://mail.google.com/mail/?view=cm&to=${CONTACT_EMAIL}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => copy(CONTACT_EMAIL)}
          className="inline-block py-2 text-accent underline underline-offset-2"
        >
          {status === "copied" ? "Email copied!" : CONTACT_EMAIL}
        </a>
      </span>
      <Link to="/whats-new" className="inline-block px-2 py-3 text-accent underline underline-offset-2">
        What’s new
      </Link>
      {" · "}
      <Link to="/privacy" className="inline-block px-2 py-3 text-accent underline underline-offset-2">
        Privacy
      </Link>
      {" · "}
      <Link to="/terms" className="inline-block px-2 py-3 text-accent underline underline-offset-2">
        Terms
      </Link>
    </p>
  );
}

const DEMO_LABEL =
  "Demo: the host creates a room and connects a TV or laptop as the screen, by typing a code or scanning a QR code, friends join by scanning a QR code, " +
  "everyone adds songs to a shared queue, the video plays with pause and skip from the phone, " +
  "a score with stars and confetti follows, and the host picks a color theme for the whole room";

/** A round "jump 5 seconds" button for the touch controls, with the 5 inside the arrow. */
function SkipButton({
  icon,
  label,
  onPress,
}: {
  icon: string;
  label: string;
  onPress: () => void;
}) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onPress();
      }}
      aria-label={label}
      className="relative flex size-14 items-center justify-center rounded-full bg-black/50"
    >
      <Icon src={icon} size={34} />
      <span className="absolute inset-0 flex items-center justify-center text-[11px] font-bold text-ink">
        5
      </span>
    </button>
  );
}

type DemoHandle = { open: () => void };

/**
 * A looping walkthrough of the host's phone, the TV and a guest's phone, opened
 * from the header's "How it works": side by side on wide screens, stacked on
 * phones. It plays with its tap and typing sounds when the browser allows it
 * (the tap that opened it usually does), and muted otherwise.
 */
function DemoDialog({ ref }: { ref: Ref<DemoHandle> }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const big = useRef<HTMLVideoElement>(null);
  const hideTimer = useRef<number | undefined>(undefined);
  const [wide, setWide] = useState(false);
  // Tap (or click) the video to show the controls; they hide again on their own.
  const [touch, setTouch] = useState(false);
  const [chrome, setChrome] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    if (big.current) big.current.muted = muted;
  }, [muted, wide]);

  /** Play from the start with sound, falling back to muted if the browser refuses. */
  function start() {
    const video = big.current;
    if (!video) return;
    video.currentTime = 0;
    video.muted = muted;
    video.play().catch(() => {
      setMuted(true);
      video.muted = true;
      video.play().catch(() => {});
    });
  }

  useImperativeHandle(ref, () => ({
    open() {
      // Wide video for landscape screens, tall video for phones held upright.
      setWide(
        window.matchMedia("(min-width: 768px) and (orientation: landscape)")
          .matches,
      );
      // Same controls for touch and mouse: they stay out of the way until you tap or click the video.
      setTouch(true);
      dialog.current?.showModal();
      // After React swaps in the wide or tall video.
      window.setTimeout(start, 0);
    },
  }));

  /** Show the tap controls, then hide them after 3s unless the video is paused. */
  function poke() {
    setChrome(true);
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => {
      if (!big.current?.paused) setChrome(false);
    }, 3000);
  }

  function toggleChrome() {
    if (!chrome) return poke();
    window.clearTimeout(hideTimer.current);
    setChrome(false);
  }

  /** Jump back or ahead a few seconds, staying inside the video. */
  function skip(seconds: number) {
    const video = big.current;
    if (!video) return;
    video.currentTime = Math.min(
      Math.max(video.currentTime + seconds, 0),
      video.duration || 0,
    );
  }

  function togglePlay() {
    const video = big.current;
    if (!video) return;
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  }

  function onClose() {
    big.current?.pause();
    window.clearTimeout(hideTimer.current);
    setChrome(false);
    setWide(false);
  }

  return (
    <>
      {/* Closes on Esc (built into <dialog>), the ✕, or a click on the backdrop. */}
      <dialog
        ref={dialog}
        onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
        onClose={onClose}
        className="m-auto max-h-none max-w-none bg-transparent p-0 backdrop:bg-black/85"
      >
        <div className="relative">
          <div className="mb-2 flex min-h-11 items-center pr-12">
            <span className="text-[18px] font-bold">How it works</span>
          </div>
          {/* On touch screens a tap shows or hides the controls, like YouTube. */}
          <div className="relative" onClick={touch ? toggleChrome : undefined}>
            <video
              ref={big}
              key={wide ? "wide" : "tall"}
              src={wide ? DEMO_WIDE : DEMO_TALL}
              poster={wide ? DEMO_WIDE_POSTER : DEMO_TALL_POSTER}
              controls={!touch}
              loop
              playsInline
              aria-label={DEMO_LABEL}
              onPlay={() => setPlaying(true)}
              onPause={() => {
                setPlaying(false);
                window.clearTimeout(hideTimer.current);
                setChrome(true);
              }}
              onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
              onDurationChange={(e) => setDuration(e.currentTarget.duration)}
              onVolumeChange={(e) => setMuted(e.currentTarget.muted)}
              className="block max-h-[90dvh] max-w-[95vw] rounded-2xl"
            />
            {touch && (
              <div
                className={`absolute inset-0 flex flex-col rounded-2xl bg-black/45 transition-opacity duration-300 ${
                  chrome ? "opacity-100" : "pointer-events-none opacity-0"
                }`}
              >
                <div className="flex flex-1 items-center justify-center gap-10">
                  <SkipButton
                    icon={icons.rotateCcw}
                    label="Back 5 seconds"
                    onPress={() => {
                      skip(-5);
                      poke();
                    }}
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      togglePlay();
                      poke();
                    }}
                    aria-label={playing ? "Pause" : "Play"}
                    className="flex size-16 items-center justify-center rounded-full bg-accent"
                  >
                    <Icon
                      src={playing ? icons.pauseOnAccent : icons.playOnAccent}
                      size={28}
                    />
                  </button>
                  <SkipButton
                    icon={icons.rotateCw}
                    label="Forward 5 seconds"
                    onPress={() => {
                      skip(5);
                      poke();
                    }}
                  />
                </div>
                <div className="mx-2 mb-1 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setMuted(!muted);
                      poke();
                    }}
                    aria-label={muted ? "Unmute" : "Mute"}
                    className="flex size-11 shrink-0 items-center justify-center"
                  >
                    <Icon
                      src={muted ? icons.volumeX : icons.volume}
                      size={22}
                    />
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={duration || 0}
                    step={0.1}
                    value={time}
                    aria-label="Seek"
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => {
                      if (big.current)
                        big.current.currentTime = Number(e.target.value);
                      poke();
                    }}
                    className="mr-2 flex-1 accent-accent"
                  />
                </div>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            aria-label="Close the demo"
            className="absolute top-0 right-0 flex size-11 items-center justify-center rounded-full bg-bg/85"
          >
            <Icon src={icons.x} size={20} />
          </button>
        </div>
      </dialog>
    </>
  );
}

const NAME_KEY = "karaoke.name";

function savedName(): string {
  try {
    return localStorage.getItem(NAME_KEY) ?? "";
  } catch {
    return "";
  }
}

function saveName(name: string) {
  try {
    localStorage.setItem(NAME_KEY, name);
  } catch {
    // Storage unavailable; the name just won't be remembered.
  }
}

/** How a step of the Create room form looks: the one to do now is outlined, the ones still to come are dimmed. */
function stepClass(status: StepStatus): string {
  const base = "rounded-2xl transition-[opacity,outline-color] duration-200";
  if (status === "active") return `${base} outline-2 outline-offset-6 outline-accent/60`;
  if (status === "todo") return `${base} opacity-80 outline-2 outline-offset-6 outline-transparent`;
  return `${base} outline-2 outline-offset-6 outline-transparent`;
}

/** "Website entry": create a room (become the host) or join one by code. */
export default function HomePage() {
  const navigate = useNavigate();
  const state = useLocation().state as {
    notice?: string;
    join?: boolean;
    create?: boolean;
  } | null;
  const notice = state?.notice;

  // The scan page's "Enter code instead" lands here with the code field open, and the connect-screen page's
  // "only have one phone?" link with the create form open.
  const [mode, setMode] = useState<"idle" | "create" | "join">(
    state?.join ? "join" : state?.create ? "create" : "idle",
  );
  // The name is remembered on this device. The setup never is: nothing is ticked until the host picks, so a room is
  // never created the wrong way by accident.
  const [name, setName] = useState(savedName);
  const [setup, setSetup] = useState<Setup | null>(null);
  // Guided focus: the form lights up one step at a time. A name is "done" once the host moves on (Next on the
  // keyboard, or tapping elsewhere), not on the first letter, so nothing flickers while they type. A remembered name
  // counts as done already. Steps further down are dimmed, never disabled: they stay tappable.
  const [nameConfirmed, setNameConfirmed] = useState(() => savedName().trim() !== "");
  const step1Done = nameConfirmed && name.trim() !== "";
  const step2Done = setup !== null;
  const activeStep = !step1Done ? 1 : !step2Done ? 2 : 3;
  const statusOf = (n: 1 | 2): StepStatus => ((n === 1 ? step1Done : step2Done) ? "done" : activeStep === n ? "active" : "todo");
  const nameBlock = useRef<HTMLDivElement>(null);
  const devicesBlock = useRef<HTMLDivElement>(null);
  const createButton = useRef<HTMLDivElement>(null);
  const firstStep = useRef(true);
  const [code, setCode] = useState("");
  const demo = useRef<DemoHandle>(null);
  const festive = useTheme() === "pasko";

  const create = useMutation({
    // "On this device": one device is both the remote and the screen.
    mutationFn: () => createRoom(name.trim(), setup === "device"),
    onSuccess: (session) => {
      saveName(name.trim());
      // One device: the next thing to do is pick a song, so go straight to the search.
      navigate(setup === "device" ? `/host/${session.room.id}/search` : `/host/${session.room.id}`);
    },
  });

  function onCreate(e: FormEvent) {
    e.preventDefault();
    // Enter in the name box means "next": it never skips the choice, and it only creates once everything is filled in.
    if (name.trim() && !setup) {
      setNameConfirmed(true);
      (document.activeElement as HTMLElement | null)?.blur();
      return;
    }
    if (!name.trim() || !setup) return;
    create.mutate();
  }

  // When the spotlight moves to the next step, bring that step into view (a small phone may have it below the fold).
  useEffect(() => {
    if (firstStep.current) {
      firstStep.current = false;
      return;
    }
    if (mode !== "create") return;
    const target = activeStep === 1 ? nameBlock.current : activeStep === 2 ? devicesBlock.current : createButton.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
  }, [activeStep, mode]);

  function onJoin(e: FormEvent) {
    e.preventDefault();
    const normalized = normalizeCode(code);
    if (normalized) navigate(`/join/${normalized}`);
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col gap-[22px] px-5 py-6 lg:max-w-2xl">
      {/* Christmas: a string of lights across the top, edge to edge. */}
      {festive && (
        <Lights viewW={400} count={12} swags={3} sag={9} className="-mx-5 -mt-6 -mb-3 max-w-none" style={{ width: 'calc(100% + 2.5rem)' }} />
      )}
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Logo size={34} />
          <span className="text-[25px] font-extrabold">Videokehan</span>
        </div>
        <ThemeMenu />
      </header>

      {festive && (
        <p className="page-in rounded-2xl bg-accent-soft p-3 text-center text-[15px] font-bold text-accent">
          🎄 Pasko na! Sing with your barkada
        </p>
      )}

      {notice && (
        <p className="rounded-xl bg-surface p-3 text-center text-[14px] text-muted">
          {notice}
        </p>
      )}

      {/* The badge is real text on top of the photo, so its size is ours to set. */}
      <div className="relative aspect-[1000/634] w-full overflow-hidden rounded-3xl bg-screen">
        <img
          src={landingPhoto}
          alt="Friends singing karaoke together."
          className="size-full object-cover object-[50%_35%]"
        />
        <p className="absolute bottom-3 left-1/2 flex w-max max-w-[94%] -translate-x-1/2 items-center gap-1.5 rounded-full bg-bg/90 px-3 py-2 text-[clamp(11px,3.5vw,14px)] font-semibold whitespace-nowrap lg:text-[15px]">
          <Icon src={icons.sparkles} size={14} />
          Your friends. Your songs. Your Videokehan.
        </p>
      </div>

      <div className="flex flex-col gap-3">
        <h1 className="text-[30px] leading-[1.05] font-extrabold">
          <span className="text-accent">Birit</span> starts here.
        </h1>
      </div>

      <ResumeSession />

      <WhatsNew />

      <div className="flex flex-col gap-2.5">
        {DESKTOP && (
          <>
            <ButtonLink to="/screen" state={{ asScreen: true }}>
              {AS_SCREEN}
            </ButtonLink>
          </>
        )}

        {mode === "create" ? (
          <form onSubmit={onCreate} className="flex flex-col gap-2.5">
            <div ref={nameBlock} className={`flex flex-col gap-2.5 ${stepClass(statusOf(1))}`}>
              <Step n={1} status={statusOf(1)}>
                Your name
              </Step>
              <TextInput
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  // Editing the name opens its step again.
                  setNameConfirmed(false);
                }}
                onBlur={() => name.trim() && setNameConfirmed(true)}
                onKeyDown={(e) => {
                  if (e.key !== "Enter") return;
                  e.preventDefault();
                  if (!name.trim()) return;
                  setNameConfirmed(true);
                  // Everything filled in: Enter creates. Otherwise it moves on to the choice.
                  if (setup) create.mutate();
                  else e.currentTarget.blur();
                }}
                placeholder="Your name"
                aria-label="Your name"
                maxLength={30}
                autoComplete="nickname"
                enterKeyHint="next"
                autoFocus={!name.trim()}
              />
            </div>
            <div ref={devicesBlock} className={stepClass(statusOf(2))}>
              <SetupChoice
                value={setup}
                onChange={(choice) => {
                  setSetup(choice);
                  // The host has moved past the name (iPhone Safari does not blur the box when a button is tapped).
                  if (name.trim()) setNameConfirmed(true);
                }}
                noun={THIS_DEVICE}
                status={statusOf(2)}
              />
            </div>
            <ErrorText>
              {create.isError && errorMessage(create.error)}
            </ErrorText>
            {/* The button says what is still missing, so it never has to be guessed. */}
            <div ref={createButton}>
              <Button
                // Remounted when it becomes the step to do, so its glow plays once each time.
                key={activeStep === 3 ? "ready" : "waiting"}
                type="submit"
                className={activeStep === 3 ? "glow-once ring-2 ring-accent ring-offset-2 ring-offset-bg" : ""}
                icon={name.trim() && setup ? icons.plusOnAccent : undefined}
                disabled={!name.trim() || !setup || create.isPending}
              >
                {create.isPending
                  ? "Creating…"
                  : !name.trim()
                    ? "Add your name to continue"
                    : !setup
                      ? "Choose 1 or 2 devices to continue"
                      : "Create room"}
              </Button>
            </div>
          </form>
        ) : (
          <Button
            variant={DESKTOP ? "secondary" : "primary"}
            icon={DESKTOP ? undefined : icons.plusOnAccent}
            onClick={() => setMode("create")}
          >
            Create room
          </Button>
        )}

        <div className={`grid gap-2.5 ${CAN_SCAN ? "grid-cols-2" : "grid-cols-1"}`}>
          <Button
            variant="secondary"
            onClick={() => setMode("join")}
            aria-expanded={mode === "join"}
          >
            Enter code
          </Button>
          {CAN_SCAN && (
            <ButtonLink to="/scan" variant="secondary" icon={icons.scanQr}>
              Scan QR
            </ButtonLink>
          )}
        </div>

        {mode === "join" && (
          <form onSubmit={onJoin} className="flex flex-col gap-2.5">
            <TextInput
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Room code"
              aria-label="Room code"
              autoCapitalize="characters"
              autoComplete="off"
              maxLength={8}
              autoFocus
              className="text-center font-bold tracking-[0.3em] uppercase"
            />
            <Button type="submit" disabled={normalizeCode(code).length !== 6}>
              Join room
            </Button>
          </form>
        )}

        {/* For the other half of a two-device setup: this device plays the videos, a friend holds the remote. A
            one-device user wants "Create room" and "On this phone" instead, hence the different wording. */}
        {!DESKTOP && (
          <Link
            to="/screen"
            state={{ asScreen: true }}
            className="flex min-h-14 items-center gap-3 rounded-2xl border border-line px-4 py-3 hover:border-accent"
          >
            <Icon src={icons.monitorLime} size={24} />
            <span className="flex flex-1 flex-col gap-0.5">
              <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="text-[15px] font-bold">{AS_SCREEN}</span>
                <span className="rounded-full bg-surface-2 px-2 py-px text-[12px] font-semibold text-muted">2 devices</span>
              </span>
              <span className="text-[13px] leading-[1.35] text-muted">Another device is the remote.</span>
            </span>
            <Icon src={icons.chevronRight} size={18} />
          </Link>
        )}

        <p className="text-center text-[14px] leading-[1.45] text-muted lg:text-[16px]">
          Free. No sign-up.
        </p>
      </div>

      {/* The how-it-works video. Set SHOW_DEMO to false to hide it again. */}
      {SHOW_DEMO && (
        <>
          <button
            type="button"
            onClick={() => demo.current?.open()}
            aria-label="See how it works"
            className="relative aspect-[1680/800] w-full overflow-hidden rounded-3xl border border-line"
          >
            <img
              src={DEMO_WIDE_POSTER}
              alt=""
              className="size-full object-cover"
            />
            <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/45">
              <span className="flex size-14 items-center justify-center rounded-full bg-accent">
                <Icon src={icons.playOnAccent} size={28} />
              </span>
              <span className="text-[15px] font-bold">See how it works</span>
            </span>
          </button>

          <DemoDialog ref={demo} />
        </>
      )}

      {/* After the demo: a first-time visitor should learn what this is before being asked to install it. */}
      <InstallApp />

      {/* Support card hidden for now — uncomment to bring it back.
      <Link
        to="/support"
        className="flex items-center gap-4 rounded-2xl border border-line bg-surface p-4 hover:border-accent"
      >
        <span
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-peach text-[22px]"
          aria-hidden
        >
          ☕
        </span>
        <span className="flex flex-1 flex-col gap-0.5">
          <span className="text-[16px] font-bold">Support Videokehan</span>
          <span className="text-[14px] leading-[1.35] text-muted">
            Made by one Filipino developer. Your coffee keeps the servers on.
          </span>
        </span>
        <Icon src={icons.chevronRight} size={20} />
      </Link>
      */}

      <ServerWarning />
      <p className="text-center text-[12px] leading-[1.45] text-muted lg:text-[13px]">
        Karaoke videos powered by YouTube
      </p>
      <ContactFooter />
    </main>
  );
}
