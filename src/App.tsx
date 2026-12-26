import { supabase } from './supabase'
import './App.css'

import React from "react";
import { ChevronDown, ChevronRight, ChevronLeft, Download, Minus, Plus, Mail, Menu, Play, X } from "lucide-react";

type MenuSection = {
  title: string;
  highlight: string;
  items: string[];
};

type MinistryItem = {
  number: string;
  title: string;
  text: string;
};


type RouteKey = "home" | "about" | "for-one-soul" | "for-all-church" | "join-us" | "inspire-worship" | "infinite-school" | "notices" | "newsletter" | "bulletin";

type SectionKey =
  | "vision-mission"
  | "representative"
  | "faq"
  | "seoul-tuesday-service"
  | "discipleship"
  | "youth-training"
  | "mission-support"
  | "support"
  | null;

type MenuTarget = {
  route: RouteKey;
  section?: SectionKey;
};

type HeaderProps = {
  menu: MenuSection[];
  navigateTo: (route: RouteKey, section?: SectionKey) => void;
  getMenuItemTarget: (sectionTitle: string, item: string) => MenuTarget | null;
  hoveredIndex: number | null;
  handleEnter: (idx: number) => void;
  handleLeave: () => void;
  hoverTimeout: React.MutableRefObject<ReturnType<typeof setTimeout> | null>;
  mobileOpen: boolean;
  setMobileOpen: React.Dispatch<React.SetStateAction<boolean>>;
  openIndex: number | null;
  setOpenIndex: React.Dispatch<React.SetStateAction<number | null>>;
  showHero?: boolean;
};

type SectionTabsProps = {
  items: { key: Exclude<SectionKey, null>; label: string }[];
  activeSection: SectionKey;
  onSelect: (key: Exclude<SectionKey, null>) => void;
};

type HeroPageProps = {
  eyebrow: string;
  title: React.ReactNode;
  description: string;
  image: string;
  imageAlt: string;
};

type SplitSectionProps = {
  id: string;
  sectionRef?: React.Ref<HTMLElement>;
  eyebrow: string;
  title: React.ReactNode;
  body: string;
  note?: string;
  image: string;
  imageAlt: string;
};

const menu: MenuSection[] = [
  {
    title: "About",
    highlight: "사역의 비전과 핵심 가치를 소개합니다.",
    items: ["Vision & Mission", "대표 소개", "FAQ"],
  },
  {
    title: "for one SOUL",
    highlight: "예배와 말씀, 제자훈련 중심 사역",
    items: ["서울화요말씀집회", "제자훈련"],
  },
  {
    title: "for CHURCH",
    highlight: "교회와 선교 현장을 돕는 지원 사역",
    items: ["청년공동체 제자훈련 지원", "청년사역자, 해외선교사 지원"],
  },
  {
    title: "for MUSIC",
    highlight: "",
    items: ["Inspire Worship", "Infinite School"],
  },
  {
    title: "Join Us",
    highlight: "후원으로 사역에 동참하는 방법을 안내합니다.",
    items: ["후원하기"],
  },
  {
    title: "Notice",
    highlight: "공지와 뉴스레터, 집회 자료 모음",
    items: ["공지사항", "인스파이어 뉴스레터", "서울말씀집회 주보"],
  },
];

const ministries: MinistryItem[] = [
  {
    number: "01",
    title: "서울화요말씀집회",
    text: "정기 집회를 통해 청년과 성도들이 복음과 말씀 안에서 삶의 방향을 다시 세우도록 돕습니다.",
  },
  {
    number: "02",
    title: "제자훈련",
    text: "단기 이벤트가 아니라 실제 삶의 변화와 사역의 성숙으로 이어지는 훈련 과정을 운영합니다.",
  },
  {
    number: "03",
    title: "교회·선교 현장 지원",
    text: "지역교회, 청년공동체, 선교사역을 실제 필요에 맞게 지원하는 협력 모델을 구축합니다.",
  },
];

type StoryItem = Pick<BoardPost, "id" | "board" | "title" | "date" | "attachment_type" | "attachment_path">;
const storyCovers: Record<BoardKey, string[]> = {
  "notices": [
    "https://images.unsplash.com/photo-1519491050282-cf00c82424b4?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1517048676732-d65bc937f952?auto=format&fit=crop&w=900&q=80"
  ],
  "newsletter": [
    "https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=900&q=80"
  ],
  "bulletin": [
    "https://images.unsplash.com/photo-1504052434569-70ad5836ab65?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1517457373958-b7bdd4587205?auto=format&fit=crop&w=900&q=80"
  ]
};

function useLatestStories(enabled: boolean) {
  const [stories, setStories] = React.useState<(StoryItem & { image: string })[] | null>(null);
  const [failed, setFailed] = React.useState(false);
  const [revision, retry] = React.useReducer((n: number) => n + 1, 0);
  React.useEffect(() => {
    if (!enabled) { setStories(null); return; }
    const controller = new AbortController();
    setFailed(false);

    const boards = Object.keys(boardTitles) as BoardKey[];
    Promise.allSettled(boards.map(async board => {
      const { data, error } = await supabase.from("board_posts")
        .select("id, board, title, date, attachment_type, attachment_path")
        .eq("board", board).eq("is_published", true)
        .order("date", { ascending: false }).order("id", { ascending: false })
        .limit(2).abortSignal(controller.signal);
      if (error) throw error;
      return ((data ?? []) as StoryItem[]).map((post, i) => ({ ...post, image: storyCovers[board][i] }));
    })).then(results => {
      if (controller.signal.aborted) return;
      setFailed(results.some(result => result.status === "rejected"));
      setStories(results.flatMap(result => result.status === "fulfilled" ? result.value : [])
        .sort((a, b) => b.date.localeCompare(a.date)));
    });
    window.addEventListener("focus", retry);
    return () => {
      controller.abort();
      window.removeEventListener("focus", retry);
    };
  }, [enabled, revision]);
  return { stories, failed, retry };
}

function SiteHeader({
  menu,
  navigateTo,
  getMenuItemTarget,
  hoveredIndex,
  handleEnter,
  handleLeave,
  hoverTimeout,
  mobileOpen,
  setMobileOpen,
  openIndex,
  setOpenIndex,
  showHero = false,
}: HeaderProps) {
  React.useEffect(() => {
    if (!mobileOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", dismiss);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", dismiss);
    };
  }, [mobileOpen, setMobileOpen]);
  return (
    <header
      className={`relative bg-[#0C63AB] text-[#FFFDF6] ${
        showHero ? "overflow-hidden" : "overflow-visible z-40"
      }`}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.14),transparent_30%),radial-gradient(circle_at_bottom_left,rgba(255,255,255,0.10),transparent_25%)]" />

      <div className="relative mx-auto max-w-7xl px-6 py-6 lg:px-10">
        <div className="flex items-center justify-between gap-4">
          <button type="button" onClick={() => navigateTo("home")} className="flex cursor-pointer items-center">
            <img src="/inspirelogoWhite.webp" alt="인스파이어 홈" width={987} height={347} className="h-8 w-auto lg:h-10" />
          </button>

          <div className="hidden items-center gap-3 lg:flex">
            <a
              href="#"
              className="rounded-full border border-white/20 px-5 py-2.5 text-sm text-white/90 transition hover:bg-white/10"
            >
              Contact
            </a>
            <a
              href="#support" onClick={event => { event.preventDefault(); navigateTo("join-us", "support"); }}
              className="rounded-full bg-[#F8D400] px-5 py-2.5 text-sm font-medium text-[#12304F] transition hover:-translate-y-0.5"
            >
              후원하기
            </a>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="rounded-full border border-white/20 p-3 lg:hidden"
            aria-label="메뉴 열기"
            aria-expanded={mobileOpen}
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>

        <nav className="relative mt-8 hidden border-t border-white/20 pt-4 lg:block" onMouseLeave={handleLeave}>
          <div className="flex items-center gap-8">
            {menu.map((section, idx) => (
              <button
                key={section.title}
                type="button"
                className="flex items-center gap-1 py-2 text-sm font-medium text-white/90 transition hover:text-white"
                onMouseEnter={() => handleEnter(idx)}
              >
                {section.title}
                <ChevronDown
                  className={`h-4 w-4 transition duration-200 ${hoveredIndex === idx ? "rotate-180" : ""}`}
                />
              </button>
            ))}
          </div>

          <div
            className={`absolute left-0 right-0 top-full z-30 pt-4 transition duration-200 ${
              hoveredIndex !== null
                ? "pointer-events-auto translate-y-0 opacity-100"
                : "pointer-events-none -translate-y-1 opacity-0"
            }`}
            onMouseEnter={() => {
              if (hoverTimeout.current) clearTimeout(hoverTimeout.current);
            }}
          >
            {hoveredIndex !== null && (
              <div className="mx-auto max-w-7xl rounded-xl bg-[#FFFDF6] px-10 py-10 text-[#12304F] shadow-lg">
                <div className="grid grid-cols-[280px_1fr] gap-12">
                  <div className="border-r border-[#7FA7C9]/35 pr-8">
                    <p className="text-xs uppercase tracking-[0.2em] text-[#7FA7C9]">{menu[hoveredIndex].title}</p>
                    {["About", "for one SOUL", "for CHURCH", "Join Us"].includes(menu[hoveredIndex].title) ? (
                      <button
                        type="button"
                        onClick={() =>
                          navigateTo(
                            menu[hoveredIndex].title === "About"
                              ? "about"
                              : menu[hoveredIndex].title === "for one SOUL"
                                ? "for-one-soul"
                                : menu[hoveredIndex].title === "for CHURCH"
                                  ? "for-all-church"
                                  : "join-us",
                          )
                        }
                        className="mt-3 inline-flex text-2xl font-light text-[#12304F] transition hover:text-[#0C63AB]"
                      >
                        {menu[hoveredIndex].title}
                      </button>
                    ) : (
                      <h3 className="mt-3 text-2xl font-light text-[#12304F]">{menu[hoveredIndex].title}</h3>
                    )}
                    <p className="mt-3 text-sm leading-7 text-[#4A6787]">{menu[hoveredIndex].highlight}</p>
                  </div>

                  <div className="grid grid-cols-4 gap-x-10 gap-y-4">
                    {menu[hoveredIndex].items.map((item) => {
                      const itemTarget = getMenuItemTarget(menu[hoveredIndex].title, item);
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() => {
                            if (itemTarget) navigateTo(itemTarget.route, itemTarget.section ?? null);
                          }}
                          className="group/item flex w-full items-center justify-between border-b border-[#7FA7C9]/25 py-3 text-left text-sm text-[#25486B] transition hover:text-[#0C63AB]"
                        >
                          <span>{item}</span>
                          <ChevronRight className="h-4 w-4 opacity-0 transition group-hover/item:opacity-100" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </nav>

        {showHero && (
          <section className="py-14 lg:py-20">
            <div className="max-w-6xl">
              <p className="text-sm uppercase tracking-[0.35em] text-white/65">We Are Inspire</p>
              <h1 className="mt-5 max-w-4xl text-4xl font-light leading-tight md:text-6xl lg:max-w-none lg:whitespace-nowrap lg:text-[min(5.8vw,4.5rem)] lg:leading-tight">
                Inspire a Soul with the Word
                <br />
                Inspire all Church with a Soul
              </h1>
              <p className="mt-6 max-w-2xl text-base leading-8 text-white/85 md:text-lg">
                인스파이어(inspire)는 하나님의 말씀을 통해 한 영혼을 일깨우고(inspire), 그를 통해 모든교회를
                격려하여(inspire) 건강하게 세우는 말씀사역단체입니다.
              </p>

              <div className="mt-10 flex flex-wrap gap-4">
                <button
                  type="button"
                  onClick={() => navigateTo("about", "vision-mission")}
                  className="inline-flex items-center gap-2 rounded-full bg-[#F8D400] px-6 py-3 text-sm font-medium text-[#12304F] transition hover:-translate-y-0.5"
                >
                  사역 소개 보기
                  <ChevronRight className="h-4 w-4" />
                </button>
                <a
                  href="https://m.youtube.com/@Inspire-worship?ra=m" target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-white/25 px-6 py-3 text-sm font-medium text-white transition hover:bg-white/10"
                >
                  <Play className="h-4 w-4" />
                  예배 Live
                </a>
              </div>
            </div>
          </section>
        )}
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 lg:hidden" onClick={() => setMobileOpen(false)}>
          <div onClick={(event) => event.stopPropagation()} className="absolute right-0 top-0 h-[100dvh] w-[90%] max-w-sm overflow-y-auto overscroll-contain bg-[#FFFDF6] p-6 text-[#12304F] shadow-xl">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">Menu</p>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="min-h-11 min-w-11 rounded-full p-2 text-[#25486B] transition hover:bg-[#E9E38A]/40"
                aria-label="Close mobile menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-6 space-y-4">
              {menu.map((section, idx) => (
                <div key={section.title} className="border-b border-[#7FA7C9]/35 pb-3">
                  <button
                    type="button"
                    onClick={() => setOpenIndex(openIndex === idx ? null : idx)}
                    className="flex min-h-11 w-full items-center justify-between gap-3 text-left text-base font-medium"
                  >
                    {section.title}
                    <ChevronDown className={`h-4 w-4 transition ${openIndex === idx ? "rotate-180" : ""}`} />
                  </button>

                  {openIndex === idx && (
                    <div className="mt-3 space-y-2">
                      {section.items.map((item) => {
                        const itemTarget = getMenuItemTarget(section.title, item);
                        return (
                          <button
                            key={item}
                            type="button"
                            onClick={() => {
                              if (itemTarget) navigateTo(itemTarget.route, itemTarget.section ?? null);
                            }}
                            className="block min-h-11 w-full rounded-md px-3 py-3 text-left text-sm text-[#4A6787] transition hover:bg-[#E9E38A]/40"
                          >
                            {item}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-8 space-y-3">
              <a href="#support" onClick={event => { event.preventDefault(); navigateTo("join-us", "support"); }} className="block w-full rounded-lg bg-[#0C63AB] px-4 py-3 text-center text-sm text-[#FFFDF6]">
                후원하기
              </a>
              <a href="#" className="block w-full rounded-lg border border-[#7FA7C9]/35 px-4 py-3 text-center text-sm">
                Contact
              </a>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

type AdminAuthValue = {
  userId: string | null;
  authReady: boolean;
  authBusy: boolean;
  authError: string;
  authNotice: string;
  openLogin: () => void;
  logout: () => Promise<void>;
  logoutGuardRef: React.RefObject<(() => boolean) | null>;
};

const AdminAuthContext = React.createContext<AdminAuthValue | null>(null);

function useAdminAuth() {
  const auth = React.useContext(AdminAuthContext);
  if (!auth) throw new Error("관리자 로그인 컨텍스트가 없습니다.");
  return auth;
}

function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const [userId, setUserId] = React.useState<string | null>(null);
  const [authReady, setAuthReady] = React.useState(false);
  const [authBusy, setAuthBusy] = React.useState(false);
  const busyRef = React.useRef(false);
  const logoutGuardRef = React.useRef<(() => boolean) | null>(null);
  const [loginOpen, setLoginOpen] = React.useState(false);
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [loginError, setLoginError] = React.useState("");
  const [authError, setAuthError] = React.useState("");
  const [authNotice, setAuthNotice] = React.useState("");
  const dialogRef = React.useRef<HTMLDialogElement>(null);

  React.useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user.id ?? null);
      setAuthReady(true);
    });
    return () => subscription.unsubscribe();
  }, []);

  React.useEffect(() => {
    if (!loginOpen) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (!dialog.open) dialog.showModal();
    dialog.querySelector<HTMLInputElement>("#admin-email")?.focus();
    return () => {
      if (dialog.open) dialog.close();
      document.body.style.overflow = previousOverflow;
    };
  }, [loginOpen]);

  function closeLogin() {
    if (busyRef.current) return;
    setLoginOpen(false); setPassword(""); setLoginError("");
  }

  function openLogin() {
    if (!authReady || busyRef.current) return;
    setPassword(""); setLoginError(""); setAuthError(""); setAuthNotice("");
    setLoginOpen(true);
  }

  async function login(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busyRef.current) return;
    busyRef.current = true; setAuthBusy(true); setLoginError("");
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error || !data.user) throw new Error("로그인하지 못했습니다. 이메일과 비밀번호를 확인해 주세요.");
      if (data.user.id !== ADMIN_USER_ID) {
        const { error: logoutError } = await supabase.auth.signOut({ scope: "local" });
        if (logoutError) throw new Error("관리자 계정이 아닙니다. 창을 닫고 푸터에서 로그아웃한 뒤 다시 시도해 주세요.");
        throw new Error("이 계정에는 관리자 권한이 없습니다.");
      }
      setUserId(data.user.id); setLoginOpen(false);
      setAuthNotice("관리자로 로그인했습니다.");
    } catch (error) {
      setLoginError(error instanceof Error ? error.message : "로그인하지 못했습니다. 다시 시도해 주세요.");
    } finally {
      setPassword(""); busyRef.current = false; setAuthBusy(false);
    }
  }

  async function logout() {
    if (busyRef.current || !authReady) return;
    if (logoutGuardRef.current && !logoutGuardRef.current()) return;
    busyRef.current = true; setAuthBusy(true); setAuthError(""); setAuthNotice("");
    try {
      const { error } = await supabase.auth.signOut({ scope: "local" });
      if (error) throw error;
      setUserId(null); setPassword(""); setLoginOpen(false);
    } catch {
      setAuthError("로그아웃하지 못했습니다. 다시 시도해 주세요.");
    } finally {
      busyRef.current = false; setAuthBusy(false);
    }
  }

  return <AdminAuthContext.Provider value={{ userId, authReady, authBusy, authError, authNotice, openLogin, logout, logoutGuardRef }}>
    {children}
    <dialog ref={dialogRef} aria-labelledby="admin-login-title" aria-describedby="admin-login-description"
      className="m-auto max-h-[90dvh] w-[90vw] max-w-md overflow-y-auto rounded-2xl border-0 bg-[#FFFDF6] p-6 text-[#12304F] shadow-2xl backdrop:bg-black/50 sm:p-8"
      onCancel={event => { event.preventDefault(); closeLogin(); }}
      onClick={event => {
        if (event.target !== event.currentTarget) return;
        const rect = event.currentTarget.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) closeLogin();
      }}>
      <div className="flex items-center justify-between gap-4">
        <h2 id="admin-login-title" className="text-2xl font-medium">관리자 로그인</h2>
        <button type="button" onClick={closeLogin} disabled={authBusy} aria-label="로그인 창 닫기"
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-[#7FA7C9]/15 disabled:opacity-40">
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
      <p id="admin-login-description" className="mt-3 text-sm leading-6 text-[#4A6787]">인스파이어 게시글을 관리하는 계정으로 로그인해 주세요.</p>
      {loginOpen && <form onSubmit={event => void login(event)} className="mt-6">
        <fieldset disabled={authBusy} className="space-y-5">
          <label className="block text-sm font-medium" htmlFor="admin-email">이메일
            <input id="admin-email" className={boardInput} type="email" autoComplete="username" required value={email} onChange={event => setEmail(event.target.value)} />
          </label>
          <label className="block text-sm font-medium" htmlFor="admin-password">비밀번호
            <input id="admin-password" className={boardInput} type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} />
          </label>
          {loginError && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{loginError}</p>}
          <button type="submit" className="min-h-12 w-full rounded-lg bg-[#0C63AB] px-5 py-3 font-medium text-white transition hover:bg-[#12304F] disabled:opacity-50">
            {authBusy ? "로그인 중…" : "로그인"}
          </button>
        </fieldset>
      </form>}
    </dialog>
  </AdminAuthContext.Provider>;
}

function SiteFooter() {
  const { userId, authReady, authBusy, authError, authNotice, openLogin, logout } = useAdminAuth();
  return (
    <footer className="border-t border-[#7FA7C9]/35 bg-[#F7F4D6]">
      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-12 lg:grid-cols-[1fr_1fr] lg:px-10">
        <div>
          <p className="text-xs uppercase tracking-[0.35em] text-[#5E7C9D]">Inspire Ministry</p>
          <h4 className="mt-4 text-2xl font-light">Inspire a Soul with the Word <br className="hidden lg:block" />Inspire all Church with a Soul</h4>
          <p className="mt-4 max-w-xl leading-7 text-[#4A6787]">
            인스파이어(inspire)는 하나님의 말씀을 통해 한 영혼을 일깨우고(inspire), 그를 통해 모든 교회를 격려하여(inspire) 건강하게 세우는 말씀사역단체입니다.
          </p>
        </div>

        <div className="grid gap-8 sm:grid-cols-2">
          <div>
            <p className="text-sm font-medium text-[#12304F]">Contact</p>
            <ul className="mt-4 flex flex-wrap items-center gap-3 text-[#4A6787]">
              <li><a className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-[#7FA7C9]/40 transition hover:bg-[#0C63AB] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0C63AB]"
                href="mailto:inspire3927@gmail.com" aria-label="이메일 보내기: inspire3927@gmail.com" title="이메일 보내기">
                <Mail aria-hidden="true" className="h-5 w-5" />
              </a></li>
              <li><a className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-[#7FA7C9]/40 transition hover:bg-[#0C63AB] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0C63AB]"
                href="https://www.youtube.com/@Inspire-worship" target="_blank" rel="noopener noreferrer" aria-label="인스파이어 유튜브 (새 창)" title="유튜브">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" className="h-5 w-5">
                  <rect x="2" y="5" width="20" height="14" rx="4" />
                  <path d="m10 9 5 3-5 3Z" fill="currentColor" stroke="none" />
                </svg>
              </a></li>
              <li><a className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-[#7FA7C9]/40 transition hover:bg-[#0C63AB] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0C63AB]"
                href="https://www.instagram.com/inspire_worship_" target="_blank" rel="noopener noreferrer" aria-label="인스파이어 인스타그램 (새 창)" title="인스타그램">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" className="h-5 w-5">
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                </svg>
              </a></li>
            </ul>
          </div>
          <div>
            <p className="text-sm font-medium text-[#12304F]">Links</p>
            <ul className="mt-4 space-y-3 text-[#4A6787]">
              <li><a href="#">개인정보처리방침</a></li>
              <li><a href="#">이용약관</a></li>
              <li><a href="#support">후원 안내</a></li>
              <li>
                <button type="button" disabled={!authReady || authBusy} onClick={() => { if (userId) void logout(); else openLogin(); }}
                  className="relative block text-left after:absolute after:inset-x-0 after:-inset-y-2 disabled:opacity-50">
                  {authBusy ? "처리 중…" : userId ? "로그아웃" : "관리자 로그인"}
                </button>
                {authError && <p role="alert" className="mt-2 text-sm text-red-800">{authError}</p>}
                {authNotice && <p role="status" className="mt-2 text-sm">{authNotice}</p>}
              </li>
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}

function PageHero({ eyebrow, title, description, image, imageAlt }: HeroPageProps) {
  return (
    <section className="relative overflow-hidden bg-[#0C63AB] text-[#FFFDF6]">
      <div className="absolute inset-0 opacity-35">
        <img src={image} alt={imageAlt} className="h-full w-full object-cover" />
      </div>
      <div className="relative mx-auto max-w-5xl px-5 py-12 sm:px-6 sm:py-20 text-center lg:py-28">
        <p className="text-sm uppercase tracking-[0.35em] text-white/70">{eyebrow}</p>
        <h1 className="mt-6 text-3xl font-light leading-tight md:text-5xl lg:text-6xl">{title}</h1>
        <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-white/85 md:text-lg">{description}</p>
      </div>
    </section>
  );
}

function SectionTabs({ items, activeSection, onSelect }: SectionTabsProps) {
  return (
    <section className="border-b border-[#7FA7C9]/35 bg-[#FFFDF6]">
      <div className="mx-auto flex max-w-7xl flex-wrap justify-center gap-x-6 gap-y-3 px-6 py-5 text-center lg:px-10">
        {items.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => onSelect(item.key)}
            className={`min-h-11 px-2 py-2 text-sm font-medium transition ${
              activeSection === item.key ? "text-[#0C63AB]" : "text-[#4A6787]"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
    </section>
  );
}

function SplitSection({ id, sectionRef, eyebrow, title, body, note, image, imageAlt }: SplitSectionProps) {
  return (
    <section ref={sectionRef} id={id} className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16 lg:px-16 lg:py-24">
      <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-16">
        <div className="max-w-lg">
          <p className="text-sm uppercase tracking-[0.25em] text-[#0C63AB]">{eyebrow}</p>
          <h2 className="mt-5 text-3xl font-light leading-tight sm:text-4xl lg:text-5xl">{title}</h2>
          <p className="mt-6 text-base leading-relaxed text-[#4A6787] lg:text-lg">{body}</p>
          {note && <p className="mt-4 text-xs leading-relaxed text-[#4A6787] lg:text-sm">{note}</p>}
        </div>

        <div className="overflow-hidden bg-[#FFFDF6] shadow-sm">
          <img src={image} alt={imageAlt} className="aspect-[4/5] w-full object-cover object-center lg:aspect-[5/4]" />
        </div>
      </div>
    </section>
  );
}

function useSectionNavigation(defaultSection: Exclude<SectionKey, null>) {
  const [activeSection, setActiveSection] = React.useState<SectionKey>(defaultSection);
  const refs = React.useRef<Record<string, HTMLElement | null>>({});

  const registerRef = (key: string) => (node: HTMLElement | null) => {
    refs.current[key] = node;
  };

  const scrollToSection = (key: Exclude<SectionKey, null>) => {
    window.location.hash = key;
    setActiveSection(key);
    refs.current[key]?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  React.useEffect(() => {
    const handleHashScroll = () => {
      const hash = window.location.hash.slice(1);
      if (pageRoutes.includes(hash as RouteKey)) {
        setActiveSection(null);
        window.scrollTo({ top: 0, behavior: "auto" });
        return;
      }
      const next = refs.current[hash];
      if (next) {
        next.scrollIntoView({ behavior: "smooth", block: "start" });
        setActiveSection(hash as Exclude<SectionKey, null>);
      }
    };

    handleHashScroll();
    window.addEventListener("hashchange", handleHashScroll);
    return () => window.removeEventListener("hashchange", handleHashScroll);
  }, [defaultSection]);

  return { activeSection, scrollToSection, registerRef };
}

function AboutPage({ ...headerProps }: Omit<HeaderProps, "showHero">) {
  const { activeSection, scrollToSection, registerRef } = useSectionNavigation("vision-mission");

  return (
    <div className="min-h-screen bg-[#FFFDF6] text-[#12304F]">
      <SiteHeader {...headerProps} showHero={false} />
      <PageHero
        eyebrow="About"
        title={
          <>
            하나님의 말씀으로 모든 곳을
            <br />
            채우는 Inspire
          </>
        }
        description="인스파이어의 비전과 사역의 방향, 그리고 함께 걸어갈 사람과 질문에 대한 안내를 한 곳에 담았습니다."
        image="https://images.unsplash.com/photo-1517048676732-d65bc937f952?auto=format&fit=crop&w=1600&q=80"
        imageAlt="About background"
      />

      <main>
        <SectionTabs
          items={[
            { key: "vision-mission", label: "Vision & Mission" },
            { key: "representative", label: "대표 소개" },
            { key: "faq", label: "FAQ" },
          ]}
          activeSection={activeSection}
          onSelect={scrollToSection}
        />

        <section ref={registerRef("vision-mission")} id="vision-mission" className="mx-auto max-w-4xl px-5 py-12 sm:px-6 sm:py-20 text-center">
          <p className="text-sm uppercase tracking-[0.3em] text-[#0C63AB]">Vision & Mission</p>
          <h2 className="mt-6 text-3xl font-light leading-tight md:text-4xl lg:text-5xl">
            Inspire All with The Word!
          </h2>
          <p className="mt-8 text-lg leading-8 text-[#4A6787]">
            Inspire는 in(안으로)과 spire(숨을 불어넣다)가 합쳐진 단어입니다. 인스파이어(Inspire) 모든 곳에 하나님의 말씀을 불어넣는 말씀사역단체입니다.
          </p>
        </section>

        <section className="bg-[#F7F4D6] py-20">
          <div className="mx-auto max-w-5xl px-6 text-center">
            <h3 className="text-2xl font-light leading-relaxed md:text-3xl">
              "Inspire a Soul with the Word,
              <br />
              Inspire all Church with a Soul"
            </h3>
          </div>
        </section>

        <SplitSection
          id="representative"
          sectionRef={registerRef("representative")}
          eyebrow="Representative"
          title="Who We Are"
          body="샬롬! 인스파이어 대표 김세형 목사입니다. 오랜시간 청년사역의 현장에서 깨닫게 된 진리는 우리 하나님은 전능하신 분이라는 것입니다. 
          현실은 교회들의 미래가 걱정될 정도로 청년들이 교회를 떠나가고 있지만, 전능하신 주님께서 이 땅의 청년들에게 다시 숨결을 불어넣어 부흥의 파도를 일으키시리라 확신합니다. 
          이를 위해 말씀사역단체인 인스파이어는 각 지역교회 청년들이 자신의 교회를 떠나지 않고도 말씀으로 채워지고, 훈련되어 부흥을 일으키는 예수님의 신실한 제자가 되도록 그들을 지원하며 섬기고자 합니다.
          이스라엘 역사상 가장 암울한 시대에 거룩하고 순결한 7,000명을 예비하신 것처럼 인스파이어를 통해 이 시대에 예수님의 순결하고 신실한 제자들이 준비되고 예비되길 소망합니다. "
          image="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=1400&q=80"
          imageAlt="대표 소개"
        />

        <section aria-label="대표 경력 및 학력" className="mx-auto max-w-7xl px-5 pb-12 sm:px-8 sm:pb-16 lg:px-16 lg:pb-24">
          <div className="grid gap-10 border-t border-[#7FA7C9]/45 pt-10 md:grid-cols-2 md:gap-12">
            <div>
              <h4 className="text-lg font-medium">경력 및 사역</h4>
              <ul className="mt-4 space-y-1 text-sm leading-7 text-[#4A6787] lg:text-base">
                <li>(현) 인스파이어 대표</li>
                <li>(현) 포항택전교회 협동목사</li>
                <li>(전) 사랑의교회 부목사 대학 7부 &amp; 대청부 담당</li>
              </ul>
            </div>
            <div>
              <h4 className="text-lg font-medium">학력</h4>
              <ul className="mt-4 space-y-1 text-sm leading-7 text-[#4A6787] lg:text-base">
                <li>고려대학교 전기∙전자∙전파 공학부 졸업.</li>
                <li>총신대학교 신학대학원 목회학 석사(M. Div.) 졸업.</li>
                <li>총신대학교 일반대학원 역사신학 석사(Th. M.) 수료.</li>
              </ul>
            </div>
          </div>
        </section>

        <section ref={registerRef("faq")} id="faq" className="mx-auto max-w-6xl px-5 py-12 sm:px-6 sm:py-20">
          <div className="max-w-3xl">
            <p className="text-sm uppercase tracking-[0.3em] text-[#0C63AB]">FAQ</p>
            <h2 className="mt-4 text-3xl font-light md:text-4xl">자주 묻는 질문</h2>
          </div>
          <div className="mt-12 space-y-4">
            {[
              ["인스파이어는 어떤 단체인가요?", "하나님의 말씀으로 모든 곳(한 영혼, 지역교회들, 예배, 음악 등)을 채우는 청년말씀사역단체입니다."],
              ["누가 참여할 수 있나요?", "지역교회 성도, 청년공동체, 사역자 등 말씀과 훈련이 필요한 누구나 함께할 수 있습니다."],
              ["사역 협력은 어떻게 문의하나요?", "후원 및 협력 문의 메뉴를 통해 연결하거나 대표 이메일로 문의할 수 있습니다."],
            ].map(([question, answer]) => (
              <article key={question} className="rounded-[1.5rem] border border-[#7FA7C9]/35 bg-[#FFFDF6] p-6">
                <h3 className="text-lg font-medium text-[#12304F]">{question}</h3>
                <p className="mt-3 leading-7 text-[#4A6787]">{answer}</p>
              </article>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

function ForOneSoulPage({ ...headerProps }: Omit<HeaderProps, "showHero">) {
  const { activeSection, scrollToSection, registerRef } = useSectionNavigation("seoul-tuesday-service");

  return (
    <div className="min-h-screen bg-[#FFFDF6] text-[#12304F]">
      <SiteHeader {...headerProps} showHero={false} />
      <PageHero
        eyebrow="For One Soul"
        title={
          <>
            Inspire One Soul
            <br />
            with The Word!
          </>
        }
        description="하나님의 말씀으로 한 영혼을 채우는 인스파이어!"
        image="https://images.unsplash.com/photo-1504052434569-70ad5836ab65?auto=format&fit=crop&w=1600&q=80"
        imageAlt="예배 배경"
      />

      <main>
        <SectionTabs
          items={[
            { key: "seoul-tuesday-service", label: "서울화요말씀집회" },
            { key: "discipleship", label: "제자훈련" },
          ]}
          activeSection={activeSection}
          onSelect={scrollToSection}
        />

        <SplitSection
          id="seoul-tuesday-service"
          sectionRef={registerRef("seoul-tuesday-service")}
          eyebrow="Seoul Bible Worship"
          title="한 영혼을 말씀전문가로 양성하는 Inspire 정기말씀집회"
          body="인스파이어 서울말씀집회는 하나님의 말씀을 더욱 깊이 연구하고 지켜내기 위한 인스파이어 정기집회입니다.
          하나님의 말씀으로 한 영혼이 충만히 채워져 늘 새 힘과 능력으로 우리 교회들을 세우고 부흥시키기를 소망합니다."
          note="★ 서울말씀집회를 시작으로 각 지역말씀집회로 확장될 예정입니다"
          image="https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=1400&q=80"
          imageAlt="서울화요말씀집회"
        />

        <section className="bg-[#F7F4D6] py-20">
          <div className="mx-auto max-w-7xl px-6 lg:px-10">
            <div className="grid gap-6 md:grid-cols-3">
              {[
                ["예배 중심", "정기적인 말씀집회와 예배를 통해 한 영혼의 삶을 실제로 다시 세웁니다."],
                ["말씀 중심", "집회의 강론과 찬양, 전체 흐름이 같은 메시지를 향하도록 구성됩니다."],
                ["교회 중심", "개인의 변화가 지역교회와 공동체를 건강하게 세우도록 돕습니다."],
              ].map(([title, body]) => (
                <article key={title} className="rounded-[2rem] bg-[#FFFDF6] p-8 shadow-sm">
                  <h3 className="text-2xl font-light text-[#12304F]">{title}</h3>
                  <p className="mt-4 leading-8 text-[#4A6787]">{body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section ref={registerRef("discipleship")}>
          <SplitSection
            id="discipleship"
            eyebrow="Discipleship Training"
            title={
              <>
                한 영혼을 예수님의 온전한 제자로 세우는
                <br />
                Inspire 제자훈련
              </>
            }
            body="인스파이어 제자훈련은 청년 제자훈련프로그램을 받을 수 없는 지역교회 청년들을 대상으로 진행됩니다.
            인스파이어는 말씀으로 채워진 청년들이 더욱 힘있게 자신의 교회를 섬기며 세워나갈 수 있도록 지속적인 지원을 아낌없이 제공합니다."
            image="https://images.unsplash.com/photo-1517048676732-d65bc937f952?auto=format&fit=crop&w=1400&q=80"
            imageAlt="제자훈련"
          />
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

function ForAllChurchPage({ ...headerProps }: Omit<HeaderProps, "showHero">) {
  const { activeSection, scrollToSection, registerRef } = useSectionNavigation("youth-training");

  return (
    <div className="min-h-screen bg-[#FFFDF6] text-[#12304F]">
      <SiteHeader {...headerProps} showHero={false} />
      <PageHero
        eyebrow="For All Church"
        title={
          <>
            Inspire the Church
            <br />
            with The Word!
          </>
        }
        description="청년공동체와 사역 현장에 실제로 필요한 지원을 연결하여, 교회와 사역자가 건강하게 다음 세대를 세워갈 수 있도록 돕습니다."
        image="https://images.unsplash.com/photo-1517048676732-d65bc937f952?auto=format&fit=crop&w=1600&q=80"
        imageAlt="사역 지원 배경"
      />

      <main>
        <SectionTabs
          items={[
            { key: "youth-training", label: "청년공동체 제자훈련 지원" },
            { key: "mission-support", label: "청년사역자, 해외선교사 지원" },
          ]}
          activeSection={activeSection}
          onSelect={scrollToSection}
        />

        <section ref={registerRef("youth-training")}>
          <SplitSection
            id="youth-training"
            eyebrow="Youth Community"
            title={
              <>
                지역교회 청년공동체를 말씀중심 공동체로!
                <br />
                Inspire 교회지원 사역
              </>
            }
            body="청년공동체 제자훈련 지원은 지역교회가 감당해야 할 핵심 사역에 더 집중할 수 있도록, 훈련과 운영, 실제 프로그램을 함께 설계하고 지원하는 사역입니다."
            image="https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=1400&q=80"
            imageAlt="청년공동체 제자훈련 지원"
          />
        </section>

        <section className="bg-[#F7F4D6] py-20">
          <div className="mx-auto max-w-7xl px-6 lg:px-10">
            <div className="grid gap-6 md:grid-cols-3">
              {[
                ["현장 중심", "각 교회의 상황에 맞는 실제적이고 유연한 지원 구조를 설계합니다."],
                ["집중 지원", "핵심 사역에 더 집중할 수 있도록 인력과 시간의 부담을 덜어줍니다."],
                ["지속 가능성", "단발성 이벤트가 아니라 장기적으로 이어질 수 있는 구조를 만듭니다."],
              ].map(([title, body]) => (
                <article key={title} className="rounded-[2rem] bg-[#FFFDF6] p-8 shadow-sm">
                  <h3 className="text-2xl font-light text-[#12304F]">{title}</h3>
                  <p className="mt-4 leading-8 text-[#4A6787]">{body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section ref={registerRef("mission-support")}>
          <SplitSection
            id="mission-support"
            eyebrow="Support Ministry"
            title={
              <>
                청년목회자, 청년선교사를 위한
                <br />
                Inspire 의료지원 사역
              </>
            }
            body="청년사역자와 해외선교사가 지속적으로 사역을 감당할 수 있도록 실제적인 필요를 살피고, 교회의 미래를 위한 안정적인 지원 구조를 만들어가는 사역입니다."
            image="https://images.unsplash.com/photo-1517457373958-b7bdd4587205?auto=format&fit=crop&w=1400&q=80"
            imageAlt="청년사역자, 해외선교사 지원"
          />
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

function GivingGuide() {
  const email = "inspire3927@gmail.com";
  const [draft, setDraft] = React.useState("");
  const [feedback, setFeedback] = React.useState("");
  function review(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const amount = Number(form.get("amount")).toLocaleString("ko-KR");
    setDraft(["인스파이어 정기후원을 신청합니다.", "", "이름: " + String(form.get("donor")).trim(), "회신 이메일: " + form.get("reply"), "월 후원 희망 금액: " + amount + "원", "", "정기후원 방법을 안내해 주세요."].join("\n"));
  }
  async function copyDraft() {
    try {
      await navigator.clipboard.writeText(draft);
      setFeedback("신청 내용을 복사했습니다. 이메일에 붙여 넣고 보내 주세요.");
    } catch { setFeedback("위 신청 내용을 직접 선택해 복사해 주세요."); }
  }
  const input = "mt-2 block w-full rounded-xl border border-[#7FA7C9]/60 bg-white px-4 py-3 text-base outline-offset-2 focus:outline-[#0C63AB]";
  const primary = "inline-flex min-h-12 cursor-pointer items-center justify-center rounded-full bg-[#0C63AB] px-6 py-3 text-sm font-medium text-white hover:bg-[#12304F]";
  return <>
    <h2 className="text-3xl font-light leading-tight sm:text-4xl lg:text-5xl">한 영혼과 교회를 세우는 후원</h2>
    <p className="mt-5 max-w-2xl leading-7 text-[#4A6787]">보내주신 후원은 말씀집회와 제자훈련, 청년 사역자와 해외 선교사를 지원하는 데 쓰입니다.</p>
    <div className="mt-10 grid items-start gap-6 lg:grid-cols-2 lg:gap-10">
      <form className="min-w-0 rounded-[2rem] border border-[#7FA7C9]/40 bg-white p-6 sm:p-10" onSubmit={review} onChange={() => { setDraft(""); setFeedback(""); }}>
        <p className="text-sm uppercase tracking-[0.22em] text-[#0C63AB]">Monthly Giving</p>
        <h3 className="mt-3 text-3xl font-light">정기후원 신청</h3>
        <p className="mt-4 leading-7 text-[#4A6787]">신청 내용을 이메일로 보내주시면 후원 방법을 안내해 드립니다. 자동이체는 등록되지 않습니다.</p>
        <div className="my-7 space-y-5 text-sm">
          <label className="block">이름<input className={input} name="donor" autoComplete="name" required maxLength={60} pattern={".*\\S.*"} /></label>
          <label className="block">회신 이메일<input className={input} type="email" name="reply" autoComplete="email" required maxLength={254} /></label>
          <label className="block">월 후원 희망 금액 (원)<input className={input} name="amount" type="number" inputMode="numeric" min="1" max="999999999999" step="1" required placeholder="예시 10000" /></label>
        </div>
        {!draft ? <button className={primary} type="submit">신청 내용 확인 <ChevronRight className="ml-2 h-4 w-4" /></button> :
          <div aria-live="polite">
            <p className="whitespace-pre-wrap break-words rounded-xl bg-[#F1F6FA] p-4 text-sm leading-6">{draft}</p>
            <p className="my-4 text-sm leading-6">아직 전송되지 않았습니다. 메일 앱에서 보내기를 눌러 주세요. 앱이 열리지 않으면 신청 내용을 복사해 {email}으로 보내 주세요.</p>
            <div className="flex flex-wrap gap-3">
              <a className={primary} href={"mailto:" + email + "?subject=" + encodeURIComponent("인스파이어 정기후원 신청") + "&body=" + encodeURIComponent(draft)}>메일 앱에서 작성</a>
              <button type="button" className="cursor-pointer px-2 py-3 text-sm text-[#0C63AB] underline" onClick={copyDraft}>신청 내용 복사</button>
            </div>
            <p className="text-sm">{feedback}</p>
          </div>}
      </form>
      <div className="min-w-0 rounded-[2rem] bg-[#F7F4D6] p-6 sm:p-10">
        <p className="text-sm uppercase tracking-[0.22em] text-[#0C63AB]">One-time Giving</p>
        <h3 className="mt-3 text-3xl font-light">일시후원</h3>
        <p className="mt-4 leading-7 text-[#4A6787]">원하시는 때에 자유로운 금액으로 한 번 후원하실 수 있습니다.</p>
        <div className="my-7 rounded-2xl bg-white/75 p-6">
          <p className="text-base font-medium sm:text-xl">신한 XXX-XXX-XXXXXX</p>
          <p className="mt-1 mb-3 text-sm text-[#4A6787]">(예금주: 김세형)</p>
          <p className="text-sm leading-6 text-[#4A6787]">실제 후원 계좌는 이메일로 문의해 주세요.</p>
        </div>
        <a className="inline-flex items-center gap-2 text-[#0C63AB] hover:underline" href={"mailto:" + email + "?subject=" + encodeURIComponent("일시후원 계좌 문의")}><Mail size={18} />후원 계좌 문의</a>
        <p className="mt-2 text-sm text-[#4A6787]">{email}</p>
      </div>
    </div>
  </>;
}

function JoinUsPage({ ...headerProps }: Omit<HeaderProps, "showHero">) {
  const { activeSection, scrollToSection, registerRef } = useSectionNavigation("support");

  return (
    <div className="min-h-screen bg-[#FFFDF6] text-[#12304F]">
      <SiteHeader {...headerProps} showHero={false} />
      <PageHero
        eyebrow="Join Us"
        title={
          <>
            함께 기도하고,
            <br />
            함께 세워갈 수 있습니다
          </>
        }
        description="인스파이어의 사역에 동참하는 가장 직접적인 방법은 후원입니다. 한 영혼과 교회를 세우는 일에 함께 참여해 주세요."
        image="https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&w=1600&q=80"
        imageAlt="Join Us background"
      />

      <main>
        <SectionTabs
          items={[{ key: "support", label: "후원하기" }]}
          activeSection={activeSection}
          onSelect={scrollToSection}
        />

        <section ref={registerRef("support")} id="support" className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16 lg:px-16 lg:py-24">
          <GivingGuide />
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

type BoardKey = "notices" | "newsletter" | "bulletin";
type BoardPost = {
  id: string; board: BoardKey; title: string; date: string;
  body: string; is_published: boolean;
  attachment_path: string | null; attachment_name: string | null;
  attachment_type: string | null; attachment_size: number | null;
};
type PostDraft = Omit<BoardPost, "id"> & { id?: string };
const ADMIN_USER_ID = "f2e6eeed-4343-4567-aef5-79da9c2a7a89";
const boardTitles: Record<BoardKey, string> = {
  notices: "공지사항", newsletter: "인스파이어 뉴스레터", bulletin: "서울말씀집회 주보",
};
const boardButton = "min-h-11 rounded-lg border border-[#7FA7C9]/50 px-4 py-2 text-sm transition hover:bg-[#7FA7C9]/10 disabled:opacity-40";
const boardInput = "mt-2 block w-full rounded-lg border border-[#7FA7C9]/50 bg-white px-4 py-3 text-base";

const ATTACHMENT_BUCKET = "inspire-board-files";
const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;

async function inspectAttachment(file: File): Promise<{ mime: string; extension: string }> {
  if (file.size === 0) throw new Error("빈 파일은 첨부할 수 없습니다.");
  if (file.size > MAX_ATTACHMENT_BYTES) throw new Error("첨부파일은 10MB 이하로 선택해 주세요.");
  const bytes = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const starts = (...signature: number[]) => signature.every((byte, index) => bytes[index] === byte);
  const text = new TextDecoder().decode(bytes);
  if (starts(0xff, 0xd8, 0xff)) return { mime: "image/jpeg", extension: "jpg" };
  if (starts(137, 80, 78, 71, 13, 10, 26, 10)) return { mime: "image/png", extension: "png" };
  if (text.startsWith("GIF87a") || text.startsWith("GIF89a")) return { mime: "image/gif", extension: "gif" };
  if (text.startsWith("RIFF") && text.slice(8, 12) === "WEBP") return { mime: "image/webp", extension: "webp" };
  if (text.startsWith("%PDF-")) return { mime: "application/pdf", extension: "pdf" };
  throw new Error("JPG, PNG, GIF, WebP 이미지 또는 PDF 파일을 선택해 주세요.");
}

// PDF.js is loaded only when a PDF attachment is opened.
type PdfDocument = import("pdfjs-dist").PDFDocumentProxy;
type PdfLoadingTask = import("pdfjs-dist").PDFDocumentLoadingTask;
type PdfRenderTask = import("pdfjs-dist").RenderTask;
async function preparePdf(file: Blob) {
  const [pdfjs, worker] = await Promise.all([
    import("pdfjs-dist/legacy/build/pdf.mjs"),
    import("pdfjs-dist/legacy/build/pdf.worker.min.mjs?url"),
  ]);
  const data = new Uint8Array(await file.arrayBuffer());
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const assets = new URL(import.meta.env.BASE_URL + "pdfjs/", window.location.origin).href;
  return () => pdfjs.getDocument({
    data, cMapUrl: assets + "cmaps/", cMapPacked: true,
    standardFontDataUrl: assets + "standard_fonts/",
    wasmUrl: assets + "wasm/", iccUrl: assets + "iccs/",
    isEvalSupported: false, maxImageSize: 40_000_000,
    isOffscreenCanvasSupported: false, isImageDecoderSupported: false,
  });
}

function StoryCover({ post }: { post: StoryItem & { image: string } }) {
  const ref = React.useRef<HTMLImageElement>(null);
  const [preview, setPreview] = React.useState("");
  const path = post.attachment_path;
  const pdf = post.attachment_type === "application/pdf";
  const image = post.attachment_type?.startsWith("image/");
  React.useEffect(() => {
    if (!path || (!pdf && !image) || !ref.current) return;
    let active = true;
    let url = "";
    let task: PdfLoadingTask | undefined;
    let render: PdfRenderTask | undefined;
    async function load() {
      const { data, error } = await supabase.storage.from(ATTACHMENT_BUCKET).download(path!);
      if (!active || error || !data) return;
      if (pdf) {
        const open = await preparePdf(data);
        if (!active) return;
        task = open();
        const doc = await task.promise;
        if (!active) return;
        const page = await doc.getPage(1);
        if (!active) return;
        const size = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: Math.min(600 / size.width, 1200 / size.height) });
        const canvas = document.createElement("canvas");
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        render = page.render({ canvas, viewport });
        await render.promise;
        if (active) setPreview(canvas.toDataURL("image/jpeg", 0.88));
      } else {
        url = URL.createObjectURL(data);
        setPreview(url);
      }
    }
    function release() {
      if (task) void task.destroy().catch(() => {});
      task = undefined;
    }
    function start() { void load().catch(() => {}).finally(release); }
    let observer: IntersectionObserver | undefined;
    if (typeof IntersectionObserver === "undefined") start();
    else {
      observer = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          observer?.disconnect();
          start();
        }
      }, { rootMargin: "500px" });
      observer.observe(ref.current);
    }
    return () => {
      active = false;
      observer?.disconnect();
      render?.cancel();
      release();
      if (url) URL.revokeObjectURL(url);
    };
  }, [path, pdf, image]);
  return <img ref={ref} src={preview || post.image} alt="" loading="lazy"
    onError={() => { if (preview) setPreview(""); }}
    className={"h-48 w-full shrink-0 bg-white object-cover" + (pdf && preview ? " object-top" : "")} />;
}


const attachmentAction = "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm text-[#4A6787] transition hover:bg-[#7FA7C9]/10 hover:text-[#0C63AB] focus-visible:outline-2 focus-visible:outline-[#0C63AB] disabled:opacity-40";

function BoardPdfPreview({ file, name }: { file: Blob; name: string }) {
  const [pdf, setPdf] = React.useState<PdfDocument | null>(null);
  const [page, setPage] = React.useState(1);
  const [zoom, setZoom] = React.useState(100);
  const [error, setError] = React.useState("");
  const [renderError, setRenderError] = React.useState("");
  const [rendering, setRendering] = React.useState(true);
  const [retry, setRetry] = React.useState(0);
  const [width, setWidth] = React.useState(0);
  const [pageSize, setPageSize] = React.useState({ width: 0, height: 0 });
  const viewportRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    let active = true;
    let loadingTask: PdfLoadingTask | undefined;
    async function load() {
      try {
        const open = await preparePdf(file);
        if (!active) return;
        loadingTask = open();
        const document = await loadingTask.promise;
        if (active) setPdf(document);
      } catch {
        if (active) setError("PDF 미리보기를 불러오지 못했습니다. 다시 시도하거나 원본을 다운로드해 주세요.");
      }
    }
    void load();
    return () => {
      active = false;
      if (loadingTask) void loadingTask.destroy().catch(() => {});
    };
  }, [file, retry]);

  React.useEffect(() => {
    const element = viewportRef.current;
    if (!element) return;
    const measure = () => setWidth(Math.max(0, element.clientWidth - 24));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  React.useEffect(() => {
    if (!pdf || !width) return;
    setRenderError("");
    let active = true;
    let renderTask: PdfRenderTask | undefined;
    let buffer: HTMLCanvasElement | undefined;
    async function render() {
      try {
        const pdfPage = await pdf!.getPage(page);
        if (!active) return;
        const base = pdfPage.getViewport({ scale: 1 });
        const scale = Math.min(width, 760) / base.width * zoom / 100;
        const display = pdfPage.getViewport({ scale });
        const density = Math.min(window.devicePixelRatio || 1, width < 600 ? 1.5 : 2,
          Math.sqrt(12_000_000 / (display.width * display.height)),
          4096 / Math.max(display.width, display.height));
        const viewport = pdfPage.getViewport({ scale: scale * density });
        // Render into an offscreen element, then copy completed pixels. Old renders
        // cannot overwrite a newer page when the reader changes page or zoom.
        buffer = document.createElement("canvas");
        buffer.width = Math.max(1, Math.floor(viewport.width));
        buffer.height = Math.max(1, Math.floor(viewport.height));
        renderTask = pdfPage.render({ canvas: buffer, viewport });
        await renderTask.promise;
        const canvas = canvasRef.current;
        if (!active || !canvas) return;
        canvas.width = buffer.width;
        canvas.height = buffer.height;
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Canvas unavailable");
        context.drawImage(buffer, 0, 0);
        setPageSize({ width: display.width, height: display.height });
        setRendering(false);
      } catch {
        if (active) {
          setRenderError("미리보기를 표시하지 못했습니다. 아래 PDF 열기로 원본을 확인해 주세요.");
          setRendering(false);
        }
      } finally {
        if (buffer) buffer.width = buffer.height = 0;
      }
    }
    void render();
    return () => { active = false; renderTask?.cancel(); };
  }, [pdf, page, zoom, width]);

  function goToPage(next: number) {
    if (!pdf || next < 1 || next > pdf.numPages || next === page) return;
    setRendering(true); setRenderError(""); setPage(next);
    viewportRef.current?.scrollTo({ top: 0, left: 0 });
  }
  function changeZoom(next: number) {
    const value = Math.max(75, Math.min(200, next));
    if (value === zoom) return;
    setRendering(true); setRenderError(""); setZoom(value);
  }

  return <div aria-label="PDF 미리보기" className="min-w-0">
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-[#7FA7C9]/30 py-1">
      <div className="flex items-center gap-1">
        <button type="button" className={attachmentAction} aria-label="이전 페이지" disabled={!pdf || page <= 1} onClick={() => goToPage(page - 1)}><ChevronLeft size={18} /></button>
        <span aria-live="polite" className="min-w-[4rem] text-center text-sm tabular-nums">{page} / {pdf?.numPages ?? "–"}</span>
        <button type="button" className={attachmentAction} aria-label="다음 페이지" disabled={!pdf || page >= pdf.numPages} onClick={() => goToPage(page + 1)}><ChevronRight size={18} /></button>
      </div>
      <div className="flex items-center gap-1">
        <button type="button" className={attachmentAction} aria-label="축소" disabled={!pdf || zoom <= 75} onClick={() => changeZoom(zoom - 25)}><Minus size={16} /></button>
        <button type="button" className={attachmentAction + " tabular-nums"} title="100%로 맞추기" aria-label="원래 크기로 맞추기" disabled={!pdf || zoom === 100} onClick={() => changeZoom(100)}>{zoom}%</button>
        <button type="button" className={attachmentAction} aria-label="확대" disabled={!pdf || zoom >= 200} onClick={() => changeZoom(zoom + 25)}><Plus size={16} /></button>
      </div>
    </div>
    <div ref={viewportRef} tabIndex={0} aria-label="PDF 페이지 보기 및 스크롤" aria-busy={!error && rendering}
      className="relative max-h-[72vh] min-h-40 overflow-auto bg-[#7FA7C9]/10 p-3 focus-visible:outline-2 focus-visible:outline-[#0C63AB] sm:max-h-[80vh]">
      {error ? <div className="py-8 text-center text-sm" role="alert"><p>{error}</p>
        <button type="button" className={attachmentAction} onClick={() => { setError(""); setPdf(null); setRendering(true); setRetry(n => n + 1); }}>다시 시도</button></div>
        : renderError ? <p className="p-6 text-center text-sm" role="alert">{renderError}</p> : null}
      {!error && !renderError && rendering && <p role="status" className="px-3 py-4 text-center text-sm text-[#4A6787]">PDF 페이지를 불러오는 중입니다…</p>}
      <div hidden={!!error || !!renderError || !pageSize.width} className="w-max min-w-full">
        <canvas ref={canvasRef} role="img" aria-label={name + " " + page + "페이지"}
          className="mx-auto block max-w-none bg-white" style={{ width: pageSize.width, height: pageSize.height, visibility: rendering ? "hidden" : "visible" }} />
      </div>
    </div>
  </div>;
}

function BoardAttachment({ post }: { post: BoardPost }) {
  const [previewUrl, setPreviewUrl] = React.useState("");
  const [pdfFile, setPdfFile] = React.useState<Blob | null>(null);
  const [previewError, setPreviewError] = React.useState("");
  const [downloadError, setDownloadError] = React.useState("");
  const [downloading, setDownloading] = React.useState(false);
  const downloadBusy = React.useRef(false);
  const [retry, setRetry] = React.useState(0);
  const path = post.attachment_path;
  const isImage = !!post.attachment_type?.startsWith("image/");
  const isPdf = post.attachment_type === "application/pdf";

  React.useEffect(() => {
    if (!path || (!isImage && !isPdf)) return;
    let active = true;
    let objectUrl = "";
    async function preview() {
      try {
        const { data, error } = await supabase.storage.from(ATTACHMENT_BUCKET).download(path!);
        if (error || !data) throw new Error("첨부파일을 불러오지 못했습니다.");
        if (!active) return;
        if (isPdf) {
          const file = data.slice(0, data.size, "application/pdf");
          objectUrl = URL.createObjectURL(file);
          setPreviewUrl(objectUrl);
          setPdfFile(file);
        }
        else {
          objectUrl = URL.createObjectURL(data);
          setPreviewUrl(objectUrl);
        }
      } catch {
        if (active) setPreviewError("첨부파일을 불러오지 못했습니다. 다시 시도해 주세요.");
      }
    }
    void preview();
    return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [path, isImage, isPdf, retry]);

  async function download() {
    if (!path || downloadBusy.current) return;
    downloadBusy.current = true;
    setDownloading(true); setDownloadError("");
    try {
      const { data, error } = await supabase.storage.from(ATTACHMENT_BUCKET).download(path);
      if (error || !data) throw new Error("다운로드하지 못했습니다.");
      const url = URL.createObjectURL(data);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = Array.from(post.attachment_name || "첨부파일", char => char.charCodeAt(0) < 32 || char === "/" || char.charCodeAt(0) === 92 ? "_" : char).join("");
      document.body.appendChild(anchor); anchor.click(); anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch {
      setDownloadError("다운로드하지 못했습니다. 글의 공개 여부나 로그인 상태를 확인해 주세요.");
    } finally { downloadBusy.current = false; setDownloading(false); }
  }

  if (!path) return null;
  return <div className="min-w-0 space-y-2">
    {previewError ? <div role="alert" className="py-4 text-sm"><p>{previewError}</p>
      <button type="button" className={attachmentAction} onClick={() => { setPreviewUrl(""); setPreviewError(""); setRetry(value => value + 1); }}>다시 불러오기</button></div>
      : isImage ? previewUrl ? <img src={previewUrl} alt={post.attachment_name || "게시글 첨부 이미지"}
        className="mx-auto block h-auto max-w-full" onError={() => setPreviewError("이미지를 표시하지 못했습니다. 다시 시도해 주세요.")} />
        : <p role="status" className="text-sm text-[#4A6787]">이미지를 불러오는 중입니다…</p>
      : isPdf ? pdfFile ? <BoardPdfPreview file={pdfFile} name={post.attachment_name || "첨부 PDF"} />
        : <p role="status" className="text-sm text-[#4A6787]">PDF를 불러오는 중입니다…</p> : null}
    <div className="flex flex-wrap items-center justify-end gap-3">
      {isPdf && previewUrl && <a className={attachmentAction} href={previewUrl} target="_blank" rel="noopener noreferrer">PDF 열기</a>}
      <button type="button" title={post.attachment_name || "첨부파일 다운로드"} className={attachmentAction} disabled={downloading} onClick={() => void download()}>
        <Download size={15} aria-hidden="true" />{downloading ? "다운로드 중…" : isPdf ? "PDF 다운로드" : isImage ? "이미지 다운로드" : "다운로드"}
      </button>
    </div>
    {downloadError && <p role="alert" className="text-sm text-red-800">{downloadError}</p>}
  </div>;
}

type BoardLocation = { query: string; page: number; postId: string | null };
function readBoardLocation(board: BoardKey): BoardLocation {
  const [route, params = ""] = window.location.hash.slice(1).split("?", 2);
  const values = new URLSearchParams(route === board ? params : "");
  const page = Number(values.get("page") ?? "1");
  return { query: values.get("q") ?? "", page: Number.isSafeInteger(page) && page > 0 && page <= Math.floor(Number.MAX_SAFE_INTEGER / 10) ? page : 1, postId: values.get("post") || null };
}
function boardHash(board: BoardKey, location: BoardLocation) {
  const params = new URLSearchParams();
  if (location.query) params.set("q", location.query);
  if (location.page > 1) params.set("page", String(location.page));
  if (location.postId) params.set("post", location.postId);
  const suffix = params.toString();
  return `#${board}${suffix ? `?${suffix}` : ""}`;
}

function BoardPage({ board, ...headerProps }: Omit<HeaderProps, "showHero"> & { board: BoardKey }) {
  const { userId, authReady, logoutGuardRef } = useAdminAuth();
  const [view, setView] = React.useState(() => readBoardLocation(board));
  const viewRef = React.useRef(view);
  const { query, page, postId } = view;
  const [search, setSearch] = React.useState(() => query.trim());
  function updateView(next: BoardLocation, mode: "push" | "replace" = "replace") {
    const hash = boardHash(board, next);
    if (hash !== window.location.hash) {
      const url = `${window.location.pathname}${window.location.search}${hash}`;
      if (mode === "push") window.history.pushState({ boardListHash: boardHash(board, { ...next, postId: null }) }, "", url);
      else window.history.replaceState(null, "", url);
    }
    viewRef.current = next;
    setView(next);
  }
  function setPage(next: number | ((value: number) => number)) {
    const current = viewRef.current;
    updateView({ ...current, page: typeof next === "function" ? next(current.page) : next });
  }
  function setQuery(next: string) {
    updateView({ ...viewRef.current, query: next, page: 1 });
  }
  function returnToList(useBack = false) {
    if (window.location.hash.slice(1).split("?", 1)[0] !== board) return;
    const next = { ...viewRef.current, postId: null };
    if (useBack && window.history.state?.boardListHash === boardHash(board, next)) window.history.back();
    else updateView(next);
  }
  const [revision, setRevision] = React.useState(0);
  const [result, setResult] = React.useState<{ key: string; posts: BoardPost[]; total: number } | null>(null);
  const [loadError, setLoadError] = React.useState<{ key: string; message: string } | null>(null);
  const [detail, setDetail] = React.useState<{ key: string; post: BoardPost | null; error: string } | null>(null);
  const [draft, setDraft] = React.useState<PostDraft | null>(null);
  const [attachmentFile, setAttachmentFile] = React.useState<File | null>(null);
  const [removeAttachment, setRemoveAttachment] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const busyRef = React.useRef(false);
  const [message, setMessage] = React.useState("");
  const [actionError, setActionError] = React.useState("");
  const isAdmin = userId === ADMIN_USER_ID;
  const requestKey = JSON.stringify([board, userId, search, page, revision]);
  const currentResult = result?.key === requestKey ? result : null;
  const currentError = loadError?.key === requestKey ? loadError.message : "";
  const loading = !authReady || query.trim() !== search || (!currentResult && !currentError);
  const detailKey = JSON.stringify([board, userId, postId, revision]);
  const currentDetail = detail?.key === detailKey ? detail : null;
  const selected = postId ? currentDetail?.post ?? null : null;
  const pages = Math.max(1, Math.ceil((currentResult?.total ?? 0) / 10));

  React.useEffect(() => {
    const guard = () => {
      if (busyRef.current) {
        window.alert("저장 또는 삭제가 완료된 뒤 로그아웃해 주세요.");
        return false;
      }
      return !draft || window.confirm("작성 중인 내용을 버리고 로그아웃할까요?");
    };
    logoutGuardRef.current = guard;
    return () => { if (logoutGuardRef.current === guard) logoutGuardRef.current = null; };
  }, [draft, logoutGuardRef]);

  React.useEffect(() => {
    const timer = window.setTimeout(() => setSearch(query.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  React.useEffect(() => {
    const syncView = () => {
      if (window.location.hash.slice(1).split("?", 1)[0] !== board) return;
      const next = readBoardLocation(board);
      const previous = viewRef.current;
      if (boardHash(board, next) === boardHash(board, previous)) return;
      if (busyRef.current || (draft && !window.confirm("작성 중인 내용을 버리고 이동할까요?"))) {
        window.history.pushState(null, "", boardHash(board, previous));
        return;
      }
      if (draft) { setDraft(null); setAttachmentFile(null); setRemoveAttachment(false); }
      setActionError(""); setMessage("");
      viewRef.current = next;
      setView(next);
    };
    window.addEventListener("popstate", syncView);
    window.addEventListener("hashchange", syncView);
    return () => {
      window.removeEventListener("popstate", syncView);
      window.removeEventListener("hashchange", syncView);
    };
  }, [board, draft]);

  React.useEffect(() => {
    if (!authReady || !postId) return;
    let active = true;
    const controller = new AbortController();
    async function loadDetail() {
      try {
        let request = supabase.from("board_posts")
          .select("id, board, title, date, body, is_published, attachment_path, attachment_name, attachment_type, attachment_size")
          .eq("board", board).eq("id", postId!);
        if (!isAdmin) request = request.eq("is_published", true);
        const { data, error } = await request.abortSignal(controller.signal).maybeSingle();
        if (error) throw error;
        if (active) setDetail({ key: detailKey, post: data as BoardPost | null, error: "" });
      } catch {
        if (active) setDetail({ key: detailKey, post: null, error: "게시글을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요." });
      }
    }
    void loadDetail();
    return () => { active = false; controller.abort(); };
  }, [authReady, board, isAdmin, postId, detailKey]);

  React.useEffect(() => {
    if (!authReady || postId || query.trim() !== search) return;
    let active = true;
    const controller = new AbortController();
    async function loadPosts() {
      try {
        let request = supabase.from("board_posts")
          .select("id, board, title, date, body, is_published, attachment_path, attachment_name, attachment_type, attachment_size", { count: "exact" })
          .eq("board", board);
        if (!isAdmin) request = request.eq("is_published", true);
        if (search) {
          const pattern = JSON.stringify(`%${search.replace(/[\\%_]/g, "\\$&")}%`);
          request = request.or(`title.ilike.${pattern},body.ilike.${pattern}`);
        }
        const { data, count, error } = await request
          .order("date", { ascending: false }).order("id", { ascending: false })
          .range((page - 1) * 10, page * 10 - 1).abortSignal(controller.signal);
        if (!active) return;
        if (error) throw error;
        const lastPage = Math.max(1, Math.ceil((count ?? 0) / 10));
        if (page > lastPage) { setPage(lastPage); return; }
        setResult({ key: requestKey, posts: (data ?? []) as BoardPost[], total: count ?? 0 });
      } catch {
        if (active) setLoadError({ key: requestKey, message: "게시물을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요." });
      }
    }
    void loadPosts();
    return () => { active = false; controller.abort(); };
  }, [authReady, board, isAdmin, page, requestKey, search, postId, query]);

  React.useEffect(() => {
    if (!draft) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [draft]);

  async function runAction(action: () => Promise<void>) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true); setActionError(""); setMessage("");
    try { await action(); }
    catch (error) {
      setActionError(error instanceof Error ? error.message : "요청을 처리하지 못했습니다. 다시 시도해 주세요.");
    } finally { busyRef.current = false; setBusy(false); }
  }

  function savePost(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || !isAdmin) return;
    const editing = draft;
    const file = attachmentFile;
    if (!editing.title.trim()) { setActionError("제목을 입력해 주세요."); return; }
    void runAction(async () => {
      let attachment = {
        attachment_path: removeAttachment ? null : editing.attachment_path,
        attachment_name: removeAttachment ? null : editing.attachment_name,
        attachment_type: removeAttachment ? null : editing.attachment_type,
        attachment_size: removeAttachment ? null : editing.attachment_size,
      };
      if (file) {
        const format = await inspectAttachment(file);
        const newPath = `${board}/${crypto.randomUUID()}.${format.extension}`;
        setUploading(true);
        try {
          const { error } = await supabase.storage.from(ATTACHMENT_BUCKET).upload(newPath, file, {
            contentType: format.mime, cacheControl: "0", upsert: false,
          });
          if (error) throw new Error("첨부파일을 업로드하지 못했습니다. 저장소 설정과 관리자 권한을 확인해 주세요.");
        } finally { setUploading(false); }
        attachment = { attachment_path: newPath, attachment_name: file.name,
          attachment_type: format.mime, attachment_size: file.size };
      }
      const payload = { board, title: editing.title.trim(), date: editing.date,
        body: editing.body, is_published: editing.is_published, ...attachment };
      const request = editing.id
        ? supabase.from("board_posts").update(payload).eq("id", editing.id).eq("board", board)
        : supabase.from("board_posts").insert(payload);
      let failed: boolean;
      try {
        const { data, error } = await request.select("id").single();
        failed = !!error || !data;
      } catch { failed = true; }
      if (failed) {
        // A response can be lost after the database commits. Keep an uploaded file
        // until its association is known, rather than deleting a possibly linked file.
        throw new Error("저장 결과를 확인하지 못했습니다. 입력한 내용은 유지됩니다. 중복 저장을 피하려면 다른 탭에서 게시글 목록을 확인한 뒤 다시 시도해 주세요.");
      }
      setDraft(null); setAttachmentFile(null); setRemoveAttachment(false);
      returnToList(); setPage(1); setRevision(value => value + 1);
      const savedMessage = editing.is_published ? "게시글을 공개 저장했습니다." : "게시글을 비공개로 저장했습니다.";
      setMessage(savedMessage);
      if (editing.attachment_path && editing.attachment_path !== attachment.attachment_path) {
        try {
          const { error } = await supabase.storage.from(ATTACHMENT_BUCKET).remove([editing.attachment_path]);
          if (error) throw error;
        } catch {
          setMessage(`${savedMessage} 이전 첨부파일의 저장소 정리는 완료하지 못했습니다. 게시글에는 새 설정이 적용됐습니다.`);
        }
      }
    });
  }

  function deletePost(post: BoardPost) {
    if (!isAdmin || !window.confirm(`“${post.title}” 게시글과 첨부파일을 삭제할까요? 삭제하면 복구할 수 없습니다.`)) return;
    void runAction(async () => {
      const { data, error } = await supabase.from("board_posts").delete()
        .eq("id", post.id).eq("board", board).select("id").single();
      if (error || !data) throw new Error("삭제 결과를 확인하지 못했습니다. 게시글 목록을 새로 확인해 주세요.");
      returnToList(); setRevision(value => value + 1); setMessage("게시글을 삭제했습니다.");
      if (post.attachment_path) {
        try {
          const { error: fileError } = await supabase.storage.from(ATTACHMENT_BUCKET).remove([post.attachment_path]);
          if (fileError) throw fileError;
        } catch {
          setMessage("게시글은 삭제했습니다. 첨부파일의 저장소 정리는 완료하지 못했지만 방문자는 접근할 수 없습니다.");
        }
      }
    });
  }

  const guardedHeaderProps = { ...headerProps, navigateTo: (route: RouteKey, section?: SectionKey) => {
    if (busy) return;
    if (draft && !window.confirm("작성 중인 내용을 버리고 이동할까요?")) return;
    headerProps.navigateTo(route, section);
  }};

  return (
    <div className="min-h-screen bg-[#FFFDF6] text-[#12304F]">
      <SiteHeader {...guardedHeaderProps} showHero={false} />
      <section className="bg-[#0C63AB] px-5 py-14 text-center text-[#FFFDF6] md:py-20">
        <p className="text-sm tracking-[0.3em] text-white/70">NOTICE</p>
        <h1 className="mt-4 text-3xl font-light md:text-5xl">{boardTitles[board]}</h1>
      </section>
      <nav aria-label="게시판 선택" className="flex flex-wrap justify-center gap-2 border-b border-[#7FA7C9]/35 px-4 py-4 sm:gap-6">
        {(Object.keys(boardTitles) as BoardKey[]).map(key => (
          <button key={key} type="button" disabled={busy} aria-current={key === board ? "page" : undefined}
            onClick={() => { if (key !== board) guardedHeaderProps.navigateTo(key); }}
            className={`min-h-11 px-3 py-2 text-sm ${key === board ? "font-semibold text-[#0C63AB]" : "text-[#4A6787]"}`}>
            {boardTitles[key]}
          </button>
        ))}
      </nav>
      <main className="mx-auto min-h-[45vh] max-w-5xl px-5 py-12 md:py-16">

        {message && <p role="status" className="mb-6 rounded-lg bg-[#F7F4D6] p-4">{message}</p>}
        {actionError && <p role="alert" className="mb-6 rounded-lg bg-red-50 p-4 text-red-800">{actionError}</p>}
        {draft && isAdmin ? <form onSubmit={savePost} className="rounded-xl border border-[#7FA7C9]/35 p-5 sm:p-8">
          <h2 className="text-2xl font-medium">{draft.id ? "게시글 수정" : "새 게시글"}</h2>
          <fieldset disabled={busy} className="mt-6 space-y-5">
            <label className="block">제목<input className={boardInput} required value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })} /></label>
            <label className="block">날짜<input className={boardInput} type="date" required value={draft.date} onChange={e => setDraft({ ...draft, date: e.target.value })} /></label>
            <label className="block">내용<textarea className={boardInput} rows={12} value={draft.body} onChange={e => setDraft({ ...draft, body: e.target.value })} /></label>
            <div className="space-y-3">
              <label className="block">첨부파일
                <input className={boardInput} type="file" accept=".jpg,.jpeg,.png,.gif,.webp,.pdf,image/jpeg,image/png,image/gif,image/webp,application/pdf"
                  onChange={event => {
                    const file = event.target.files?.[0] ?? null;
                    setActionError("");
                    if (file && (file.size === 0 || file.size > MAX_ATTACHMENT_BYTES)) {
                      event.target.value = ""; setAttachmentFile(null);
                      setActionError("비어 있지 않은 10MB 이하 파일을 선택해 주세요."); return;
                    }
                    setAttachmentFile(file);
                    if (file) setRemoveAttachment(false);
                  }} />
              </label>
              <p className="text-sm text-[#4A6787]">게시글당 이미지 또는 PDF 1개 · 최대 10MB · 저장하면 적용됩니다.</p>
              {attachmentFile ? <p className="break-all text-sm">선택한 파일: {attachmentFile.name}</p>
                : draft.attachment_path && <p className="break-all text-sm">현재 파일: {draft.attachment_name}</p>}
              {draft.attachment_path && !attachmentFile && <label className="flex items-center gap-3 text-sm">
                <input type="checkbox" checked={removeAttachment} onChange={event => setRemoveAttachment(event.target.checked)} />기존 첨부파일 삭제
              </label>}
            </div>
            <label className="flex items-center gap-3"><input type="checkbox" checked={draft.is_published} onChange={e => setDraft({ ...draft, is_published: e.target.checked })} />공개하기 — 체크하면 방문자에게 표시됩니다.</label>
            <div className="flex flex-wrap gap-3">
              <button className={boardButton} type="submit">{uploading ? "파일 업로드 중…" : busy ? "저장 중…" : "저장"}</button>
              <button className={boardButton} type="button" onClick={() => { if (window.confirm("작성 중인 내용을 버릴까요?")) { setDraft(null); setAttachmentFile(null); setRemoveAttachment(false); setActionError(""); } }}>취소</button>
            </div>
          </fieldset>
        </form> : selected && (selected.is_published || isAdmin) ? <article>
          <h2 className="break-words text-2xl font-medium">{selected.title}</h2>
          <time className="mt-3 block text-sm text-[#4A6787]" dateTime={selected.date}>{selected.date}{!selected.is_published && " · 비공개"}</time>
          <div className="my-8 min-w-0 space-y-6 border-y border-[#7FA7C9]/35 py-8">
            {selected.body.trim() && <div className="whitespace-pre-wrap break-words leading-8">{selected.body}</div>}
            <BoardAttachment key={`${selected.id}:${selected.attachment_path}:${userId}`} post={selected} />
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="button" className={boardButton} disabled={busy} onClick={() => returnToList(true)}>목록으로</button>
            {isAdmin && <>
              <button type="button" className={boardButton} disabled={busy} onClick={() => { setDraft({ ...selected }); setAttachmentFile(null); setRemoveAttachment(false); setActionError(""); setMessage(""); }}>수정</button>
              <button type="button" className={boardButton} disabled={busy} onClick={() => deletePost(selected)}>삭제</button>
            </>}
          </div>
        </article> : postId ? <div className="space-y-4 py-12 text-center">
          <p role={currentDetail?.error ? "alert" : "status"}>{!authReady || !currentDetail ? "게시글을 불러오는 중입니다…" : currentDetail.error || "게시글이 없거나 열람할 수 없습니다."}</p>
          {currentDetail?.error && <button type="button" className={boardButton} onClick={() => setRevision(value => value + 1)}>다시 시도</button>}
          <button type="button" className={boardButton} onClick={() => returnToList(true)}>목록으로</button>
        </div> : <>
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <p className="text-sm text-[#4A6787]" aria-live="polite">{currentResult ? `총 ${currentResult.total}개의 게시물` : ""}</p>
            <div className="flex w-full items-end gap-2 sm:w-auto">
              <label className="block min-w-0 flex-1 sm:w-72"><span className="sr-only">게시물 검색</span>
                <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="제목 또는 내용 검색" className={boardInput} />
              </label>
              {authReady && isAdmin &&
            <button type="button" className={boardButton + " h-[50px] shrink-0 whitespace-nowrap"} disabled={busy || !!draft} onClick={() => {
              const now = new Date();
              const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
              setDraft({ board, title: "", date, body: "", is_published: false,
                attachment_path: null, attachment_name: null, attachment_type: null, attachment_size: null });
              setAttachmentFile(null); setRemoveAttachment(false);
              setMessage(""); setActionError("");
            }}>글쓰기</button>}
            </div>
          </div>
          <div className="border-t-2 border-[#12304F]" aria-busy={loading}>
            {loading ? <p role="status" className="py-16 text-center">게시물을 불러오는 중입니다…</p>
              : currentError ? <div role="alert" className="space-y-4 py-16 text-center"><p>{currentError}</p><button type="button" className={boardButton} onClick={() => setRevision(value => value + 1)}>다시 시도</button></div>
              : currentResult?.posts.length === 0 ? <p role="status" className="py-20 text-center text-[#4A6787]">{search ? "검색 결과가 없습니다." : "등록된 게시물이 없습니다."}</p>
              : currentResult?.posts.map(post => <button key={post.id} type="button" onClick={() => { updateView({ ...viewRef.current, postId: post.id }, "push"); setMessage(""); setActionError(""); window.scrollTo({ top: 0, behavior: "auto" }); }}
                className="flex w-full flex-col gap-2 border-b border-[#7FA7C9]/35 px-2 py-5 text-left transition hover:bg-[#7FA7C9]/10 sm:flex-row sm:items-center sm:justify-between">
                <span className="min-w-0 break-words font-medium">{post.title}{!post.is_published && <span className="ml-2 text-xs text-[#4A6787]">비공개</span>}</span>
                <time dateTime={post.date} className="shrink-0 text-sm text-[#4A6787]">{post.date}</time>
              </button>)}
          </div>
          {currentResult && pages > 1 && <nav aria-label="게시판 페이지" className="mt-8 flex items-center justify-center gap-4">
            <button type="button" disabled={page <= 1} onClick={() => setPage(value => value - 1)} className={boardButton}>이전</button>
            <span aria-live="polite">{page} / {pages}</span>
            <button type="button" disabled={page >= pages} onClick={() => setPage(value => value + 1)} className={boardButton}>다음</button>
          </nav>}
        </>}
      </main>
      <SiteFooter />
    </div>
  );
}

const sectionRoutes: Record<Exclude<SectionKey, null>, RouteKey> = {
  "vision-mission": "about",
  representative: "about",
  faq: "about",
  "seoul-tuesday-service": "for-one-soul",
  discipleship: "for-one-soul",
  "youth-training": "for-all-church",
  "mission-support": "for-all-church",
  support: "join-us",
};

const pageRoutes: RouteKey[] = ["about", "for-one-soul", "for-all-church", "join-us", "inspire-worship", "infinite-school", "notices", "newsletter", "bulletin"];

function getRouteFromHash(): RouteKey {
  if (typeof window === "undefined") return "home";
  const section = window.location.hash.slice(1);
  const boardRoute = section.split("?", 1)[0];
  if (boardRoute === "notices" || boardRoute === "newsletter" || boardRoute === "bulletin") return boardRoute;
  if (pageRoutes.includes(section as RouteKey)) return section as RouteKey;
  return Object.prototype.hasOwnProperty.call(sectionRoutes, section)
    ? sectionRoutes[section as Exclude<SectionKey, null>]
    : "home";
}

export default function ChurchHomepageMockup() {
  return <AdminAuthProvider><ChurchWebsite /></AdminAuthProvider>;
}

function ChurchWebsite() {
  const { userId } = useAdminAuth();
  const [route, setRoute] = React.useState<RouteKey>(getRouteFromHash);

  React.useEffect(() => {
    const syncRoute = () => setRoute(getRouteFromHash());
    window.addEventListener("hashchange", syncRoute);
    window.addEventListener("popstate", syncRoute);
    return () => {
      window.removeEventListener("hashchange", syncRoute);
      window.removeEventListener("popstate", syncRoute);
    };
  }, []);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [openIndex, setOpenIndex] = React.useState<number | null>(null);
  const [hoveredIndex, setHoveredIndex] = React.useState<number | null>(null);
  const hoverTimeout = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const storyCarouselRef = React.useRef<HTMLDivElement | null>(null);
  const { stories, failed, retry } = useLatestStories(route === "home");

  const navigateTo = (nextRoute: RouteKey, section: SectionKey = null) => {
    const targetSection = nextRoute === "home" ? null : section;
    const nextHash = nextRoute === "home" ? "" : `#${targetSection ?? nextRoute}`;
    if (window.location.hash !== nextHash) {
      window.history.pushState(null, "", `${window.location.pathname}${window.location.search}${nextHash}`);
    }
    setRoute(nextRoute);
    setHoveredIndex(null);
    setMobileOpen(false);
    setOpenIndex(null);

    requestAnimationFrame(() => {
      window.dispatchEvent(new HashChangeEvent("hashchange"));
      if (!targetSection) window.scrollTo({ top: 0, behavior: "auto" });
    });
  };

  const getMenuItemTarget = (sectionTitle: string, item: string): MenuTarget | null => {
    const map: Record<string, MenuTarget> = {
      "Notice:공지사항": { route: "notices" },
      "Notice:인스파이어 뉴스레터": { route: "newsletter" },
      "Notice:서울말씀집회 주보": { route: "bulletin" },
      "for MUSIC:Inspire Worship": { route: "inspire-worship" },
      "for MUSIC:Infinite School": { route: "infinite-school" },
      "About:Vision & Mission": { route: "about", section: "vision-mission" },
      "About:대표 소개": { route: "about", section: "representative" },
      "About:FAQ": { route: "about", section: "faq" },
      "for one SOUL:서울화요말씀집회": { route: "for-one-soul", section: "seoul-tuesday-service" },
      "for one SOUL:제자훈련": { route: "for-one-soul", section: "discipleship" },
      "for CHURCH:청년공동체 제자훈련 지원": { route: "for-all-church", section: "youth-training" },
      "for CHURCH:청년사역자, 해외선교사 지원": { route: "for-all-church", section: "mission-support" },
      "Join Us:후원하기": { route: "join-us", section: "support" },
    };
    return map[`${sectionTitle}:${item}`] ?? null;
  };

  const handleEnter = (idx: number) => {
    if (hoverTimeout.current) clearTimeout(hoverTimeout.current);
    setHoveredIndex(idx);
  };

  const handleLeave = () => {
    hoverTimeout.current = setTimeout(() => setHoveredIndex(null), 150);
  };

  const scrollStories = (direction: "left" | "right") => {
    if (!storyCarouselRef.current) return;
    storyCarouselRef.current.scrollBy({
      left: direction === "left" ? -320 : 320,
      behavior: "smooth",
    });
  };

  const headerProps = {
    menu,
    navigateTo,
    getMenuItemTarget,
    hoveredIndex,
    handleEnter,
    handleLeave,
    hoverTimeout,
    mobileOpen,
    setMobileOpen,
    openIndex,
    setOpenIndex,
  };

  React.useEffect(() => {
    return () => {
      if (hoverTimeout.current) clearTimeout(hoverTimeout.current);
    };
  }, []);

  if (route === "notices" || route === "newsletter" || route === "bulletin") {
    return <BoardPage key={`${route}:${userId ?? "visitor"}`} board={route} {...headerProps} />;
  }
  if (route === "inspire-worship" || route === "infinite-school") {
    return (
      <div className="min-h-screen bg-[#FFFDF6] text-[#12304F]">
        <SiteHeader {...headerProps} showHero={false} />
        <main className="min-h-[60vh]" aria-label={route === "inspire-worship" ? "Inspire Worship" : "Infinite School"} />
        <SiteFooter />
      </div>
    );
  }

  if (route === "about") return <AboutPage {...headerProps} />;
  if (route === "for-one-soul") return <ForOneSoulPage {...headerProps} />;
  if (route === "for-all-church") return <ForAllChurchPage {...headerProps} />;
  if (route === "join-us") return <JoinUsPage {...headerProps} />;

  return (
    <div className="min-h-screen bg-[#FFFDF6] text-[#12304F]">
      <SiteHeader {...headerProps} showHero />

      <main>
        <section className="mx-auto max-w-7xl px-5 py-12 sm:px-6 sm:py-20 lg:px-10">
          <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
            <div>
              <p className="text-sm font-medium uppercase tracking-[0.3em] text-[#0C63AB]">Ministry</p>
              <h3 className="mt-4 text-3xl font-light leading-tight lg:text-5xl">
                이 외의 일은 고사하고
                <br />
                날마다 내 속에 눌리는 일이 있으니
                <br />
                곧 모든 교회를 위하여 염려하는 것이라
              </h3>
              <p className="mt-6 text-lg leading-8 text-[#4A6787]">
                교회와 한 영혼을 향한 부담에서 시작된 사역입니다. 말씀과 제자훈련을 통해 실제 삶의 변화가
                일어나도록 돕습니다.
              </p>
            </div>

            <div className="space-y-5">
              {ministries.map((item) => (
                <article
                  key={item.title}
                  className="rounded-[2rem] border border-[#7FA7C9]/35 bg-[#FFFDF6] p-7 transition hover:-translate-y-1 hover:shadow-sm"
                >
                  <div className="flex items-start gap-5">
                    <div className="text-3xl font-light text-[#0C63AB]">{item.number}</div>
                    <div>
                      <h4 className="text-2xl font-light">{item.title}</h4>
                      <p className="mt-3 leading-7 text-[#4A6787]">{item.text}</p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-5 py-12 sm:px-6 sm:py-20 lg:px-10">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-sm font-medium uppercase tracking-[0.3em] text-[#0C63AB]">Story / Notice</p>
              <h3 className="mt-4 text-3xl font-light lg:text-5xl">사역 소식과 이야기</h3>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => scrollStories("left")}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-[#7FA7C9]/35 text-[#25486B] transition hover:border-[#7FA7C9] hover:bg-[#E9E38A]/40"
                aria-label="이전 스토리 보기"
              >
                <ChevronRight className="h-5 w-5 rotate-180" />
              </button>
              <button
                type="button"
                onClick={() => scrollStories("right")}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-[#7FA7C9]/35 text-[#25486B] transition hover:border-[#7FA7C9] hover:bg-[#E9E38A]/40"
                aria-label="다음 스토리 보기"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="mt-12">
            {failed && <p role="status" className="mb-5">일부 소식을 불러오지 못했습니다. <button type="button" className="underline" onClick={() => retry()}>다시 시도</button></p>}
            <div
              ref={storyCarouselRef}
              className="-mt-3 flex snap-x snap-mandatory gap-4 sm:gap-6 overflow-x-auto pt-3 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden scroll-smooth"
            >
              {!stories && <p role="status">소식을 불러오는 중입니다.</p>}
              {stories?.length === 0 && !failed && <p>아직 등록된 소식이 없습니다.</p>}
              {stories?.map(post => (
                <a
                  key={post.board + post.id}
                  href={boardHash(post.board, { query: "", page: 1, postId: post.id })}
                  onClick={event => {
                    if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) requestAnimationFrame(() => window.scrollTo(0, 0));
                  }}
                  className="group flex w-[82vw] max-w-[280px] shrink-0 snap-start flex-col overflow-hidden rounded-[2rem] border border-[#7FA7C9]/35 bg-[#FFFDF6] transition hover:-translate-y-1 hover:shadow-sm"
                >
                  <StoryCover key={post.attachment_path ?? post.id} post={post} />
                  <div className="flex flex-1 flex-col p-6">
                    <p className="text-sm text-[#0C63AB]">{boardTitles[post.board]}</p>
                    <h4 className="mt-3 mb-5 line-clamp-3 break-words text-lg font-light leading-snug">{post.title}</h4>
                    <div className="mt-auto flex items-center justify-between text-sm text-[#5E7C9D]">
                      <time dateTime={post.date}>{post.date.replace(/-/g, ".")}</time>
                      {post.attachment_type === "application/pdf" && <span>PDF</span>}
                    </div>
                    <span className="mt-4 inline-flex items-center gap-2 text-sm text-[#0C63AB]">
                      자세히 보기 <ChevronRight className="h-4 w-4 transition group-hover:translate-x-1" />
                    </span>
                  </div>
                </a>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-[#0C63AB] py-20 text-[#FFFDF6]">
          <div className="mx-auto grid max-w-7xl gap-8 px-6 lg:grid-cols-[1fr_1fr] lg:px-10">
            <div>
              <p className="text-sm uppercase tracking-[0.3em] text-white/60">Call To Action</p>
              <h3 className="mt-4 text-3xl font-light leading-tight lg:text-5xl">
                함께 기도하고,
                <br />
                함께 세워갈 수 있습니다.
              </h3>
              <p className="mt-6 max-w-xl text-lg leading-8 text-white/75">
                정기후원과 일시후원으로 인스파이어의 사역에 함께해 주세요.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {["정기후원 신청", "후원 안내", "뉴스레터 구독", "예배/집회 안내"].map((item) => (
                <a
                  key={item}
                  href={item === "예배/집회 안내" ? "#seoul-tuesday-service" : item.includes("후원") ? "#support" : "#"}
                  className="rounded-[1.5rem] border border-white/15 bg-white/10 p-6 transition hover:bg-white/15"
                >
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-lg">{item}</span>
                    <ChevronRight className="h-5 w-5" />
                  </div>
                </a>
              ))}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
