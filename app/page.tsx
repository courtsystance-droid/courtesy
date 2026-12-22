"use client";
import { FallbackImage } from "../components/FallbackImage";

import { useState, useEffect, useCallback } from "react";
import {
  Lock,
  ShieldCheck,
  Menu,
  Plus,
  KeyRound,
  CheckCircle2,
  Pencil,
  Trash2,
  ArrowUpRight,
  CalendarPlus,
} from "lucide-react";
import {
  collection,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  setDoc,
  query,
  orderBy,
} from "firebase/firestore";
import { signInWithEmailAndPassword, signOut } from "firebase/auth";
import HeroSection from "@/components/HeroSection";
import IntroSplash from "@/components/IntroSplash";
import EventSpotlight, { HeroEventPill } from "@/components/EventSpotlight";
import {
  TokenModal,
  UnitModal,
  EventModal,
} from "@/components/CourtsyModals";
import {
  DEFAULT_UNITS,
  DEFAULT_EVENT,
  ADMIN_WHATSAPP,
} from "@/lib/constants";
import { auth, db, isFirebaseConfigured } from "@/lib/firebase";
import { CarUnit, ClubEvent, FilterStatus, ToastItem } from "@/types/courtsy";

/* ================================================================
 * DAFTAR KREATOR LIVERY, CINEMATIC & LINK SOSIAL MEDIA
 * Format nomor WA bebas: "6281234567890" atau "081234567890"
 * Jika dikosongkan sementara, tombol otomatis mengarah ke ADMIN_WHATSAPP
 * ================================================================ */
const LIVERY_CREATORS = [
  {
    id: "lexxa",
    name: "Lexxa",
    style: "Clean OEM+ / Replica",
    desc: "Fokus desain rapi minimalis, garis presisi, dan replika 1:1.",
    wa: "6283121286772",
  },
  {
    id: "enma",
    name: "Enma",
    style: "Tribal Specialist",
    desc: "Chrome 25–55 • Chrome 2 Color 30-up • Race Track 25-up • Race Track (Color Change) 30-up • Vinyl Kaca 15-up.",
    wa: "6285745281223",
  },
  {
    id: "zxyn",
    name: "Zxyn",
    style: "Custom",
    desc: "Vintage.",
    wa: "6285882837099",
  },
] as const;

const CINEMATIC_CREATORS = [
  {
    id: "rijer",
    name: "Rijer",
    style: "Cinematic Agresif",
    desc: "Transisi cepat, beat sync kuat, nuansa street & energi tinggi.",
    wa: "62895327760002",
  },
  {
    id: "enma",
    name: "Enma",
    style: "Cinematic Santai",
    desc: "Rolling shot halus, color grading kalem & vibes cruising malam.",
    wa: "6285745281223",
  },
] as const;

const SOCIAL_LINKS = {
  tiktok: {
    label: "TikTok @courtsy stence",
    url: "https://www.tiktok.com/@crtsystn?_r=1&_t=ZS-9CH3zwIQXRq",
  },
  instagram: {
    label: "Instagram @courtsy.collective",
    url: "https://www.instagram.com/courtesy.stance",
  },
} as const;

function normalizeWaNumber(raw: string): string {
  let digits = raw.replace(/[^0-9]/g, "");
  if (digits.startsWith("0")) {
    digits = `62${digits.slice(1)}`;
  } else if (digits.startsWith("8")) {
    digits = `62${digits}`;
  }
  return digits;
}


export default function CourtsyStancePage() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Showroom, Event & Member Auth State
  const [units, setUnits] = useState<CarUnit[]>(DEFAULT_UNITS);
  const [currentFilter, setCurrentFilter] = useState<FilterStatus>("all");
  const [isMemberVerified, setIsMemberVerified] = useState(false);
  const [introDone, setIntroDone] = useState(false);
  const [clubEvent, setClubEvent] = useState<ClubEvent>(DEFAULT_EVENT);

  // Modals State
  const [tokenModalOpen, setTokenModalOpen] = useState(false);
  const [unitModalOpen, setUnitModalOpen] = useState(false);
  const [editingUnit, setEditingUnit] = useState<CarUnit | null>(null);
  const [eventModalOpen, setEventModalOpen] = useState(false);

  // Toasts State
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = useCallback((message: string) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  // Open & Copy Social Link Helper
  const handleCopySocial = async (label: string, url: string) => {
    window.open(url, "_blank", "noopener,noreferrer");
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        showToast(`Membuka ${label} & link disalin!`);
      }
    } catch {
      // Abaikan error clipboard karena link sudah dibuka
    }
  };

  // Direct WhatsApp Order Helper (tanpa popup form)
  const openWhatsAppOrder = ({
    subject,
    targetWa,
    greetingName,
    lines = [],
    footerLine,
  }: {
    subject: string;
    targetWa?: string;
    greetingName?: string;
    lines?: string[];
    footerLine?: string;
  }) => {
    const cleanedTarget = normalizeWaNumber(targetWa || "");
    const cleanPhone =
      cleanedTarget.length >= 9
        ? cleanedTarget
        : normalizeWaNumber(ADMIN_WHATSAPP);

    if (cleanPhone.length < 9) {
      showToast("Nomor WhatsApp belum diatur dengan benar.");
      return;
    }

    const greeting = greetingName
      ? `Halo *${greetingName}* (*COURTESY STANCE*),`
      : "Halo *COURTESY STANCE*,";

    const messageParts = [
      greeting,
      "",
      `• *Keperluan:* ${subject}`,
      ...lines,
    ];
    if (footerLine) {
      messageParts.push("", footerLine);
    }
    messageParts.push("", "_Dikirim melalui Website COURTESY_");

    const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
      messageParts.join("\n")
    )}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");
    showToast("Membuka WhatsApp...");
  };

  // Load Server Session, Showroom & Event
  useEffect(() => {
    let active = true;

    fetch("/api/member-auth")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.authenticated) setIsMemberVerified(true);
      })
      .catch(() => {});

    if (isFirebaseConfigured && db) {
      const qUnits = query(
        collection(db, "showroom_units"),
        orderBy("createdAt", "desc")
      );
      const unsubUnits = onSnapshot(
        qUnits,
        (snapshot) => {
          if (!snapshot.empty) {
            const liveUnits = snapshot.docs.map((docSnap) => ({
              id: docSnap.id,
              ...(docSnap.data() as Omit<CarUnit, "id">),
            }));
            setUnits(liveUnits);
          } else {
            setUnits(DEFAULT_UNITS);
          }
        },
        (error) => {
          console.error("Firestore units error:", error.code, error.message);
          showToast("Gagal memuat data showroom dari database.");
        }
      );

      const unsubEvent = onSnapshot(
        doc(db, "club_settings", "featured_event"),
        (docSnap) => {
          if (docSnap.exists()) {
            setClubEvent(docSnap.data() as ClubEvent);
          }
        },
        (error) => {
          console.error("Firestore event error:", error.code, error.message);
        }
      );

      return () => {
        active = false;
        unsubUnits();
        unsubEvent();
      };
    } else {
      Promise.resolve().then(() => {
        if (!active) return;
        try {
          const savedUnits = localStorage.getItem("courtsy_units");
          if (savedUnits) setUnits(JSON.parse(savedUnits));

          const savedEvent = localStorage.getItem("courtsy_club_event");
          if (savedEvent) setClubEvent(JSON.parse(savedEvent));
        } catch {
          // Ignore storage error
        }
      });
      return () => {
        active = false;
      };
    }
  }, [showToast]);

  // Navbar scroll effect
  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 60);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Intersection Observer for .reveal-up
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    const elements = document.querySelectorAll(".reveal-up");
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [units, currentFilter, clubEvent.isActive]);

  const updateLocalUnits = (nextUnits: CarUnit[]) => {
    setUnits(nextUnits);
    try {
      localStorage.setItem("courtsy_units", JSON.stringify(nextUnits));
    } catch {
      // Ignore storage quota / privacy mode error
    }
  };

  // Auth Handlers
  const handleLoginSuccess = async (fbCreds?: {
    email: string;
    password: string;
  }) => {
    if (auth && fbCreds?.email && fbCreds?.password) {
      try {
        await signInWithEmailAndPassword(auth, fbCreds.email, fbCreds.password);
      } catch (error) {
        console.warn("Firebase Auth sign-in dilewati/gagal:", error);
      }
    }
    setIsMemberVerified(true);
    setTokenModalOpen(false);
    showToast("Sandi terverifikasi. Akses Member dibuka.");
  };

  const handleLogout = async () => {
    await fetch("/api/member-auth", { method: "DELETE" }).catch(() => {});
    if (auth) await signOut(auth).catch(() => {});
    setIsMemberVerified(false);
    showToast("Akses member dikunci kembali.");
  };

  // Showroom CRUD Handlers
  const handleSaveUnit = async (
    unitPayload: Omit<CarUnit, "id" | "status">,
    existingId?: string
  ) => {
    if (!isMemberVerified) return;

    if (isFirebaseConfigured && db) {
      try {
        if (
          existingId &&
          !existingId.startsWith("unit-") &&
          !existingId.startsWith("akun-")
        ) {
          await updateDoc(doc(db, "showroom_units", existingId), {
            ...unitPayload,
          });
          showToast("Data postingan berhasil diperbarui secara online.");
        } else {
          await addDoc(collection(db, "showroom_units"), {
            ...unitPayload,
            status: "available",
            createdAt: Date.now(),
          });
          showToast("Postingan baru berhasil dipajang secara online!");
        }
      } catch (error) {
        console.error("Firestore save unit error:", error);
        showToast("Gagal menyimpan ke database. Cek aturan Firestore.");
        return;
      }
    } else {
      if (existingId) {
        const updated = units.map((u) =>
          u.id === existingId ? { ...u, ...unitPayload } : u
        );
        updateLocalUnits(updated);
        showToast("Data berhasil diperbarui.");
      } else {
        const newUnit: CarUnit = {
          id: `${unitPayload.listingType}-${Date.now()}`,
          status: "available",
          createdAt: Date.now(),
          ...unitPayload,
        };
        updateLocalUnits([newUnit, ...units]);
        showToast("Postingan baru berhasil dipajang di Showroom!");
      }
    }

    setUnitModalOpen(false);
    setEditingUnit(null);
  };

  const handleToggleStatus = async (id: string) => {
    if (!isMemberVerified) return;
    const target = units.find((u) => u.id === id);
    if (!target) return;

    const nextStatus = target.status === "available" ? "sold" : "available";

    try {
      if (
        isFirebaseConfigured &&
        db &&
        !id.startsWith("unit-") &&
        !id.startsWith("akun-")
      ) {
        await updateDoc(doc(db, "showroom_units", id), { status: nextStatus });
      } else {
        updateLocalUnits(
          units.map((u) => (u.id === id ? { ...u, status: nextStatus } : u))
        );
      }

      showToast(
        `Status ${target.name} diubah menjadi ${
          nextStatus === "sold" ? "SOLD" : "READY"
        }.`
      );
    } catch (error) {
      console.error("Firestore toggle status error:", error);
      showToast("Gagal mengubah status. Cek koneksi atau aturan Firestore.");
    }
  };

  const handleDeleteUnit = async (id: string) => {
    if (!isMemberVerified) return;
    const target = units.find((u) => u.id === id);
    if (
      !window.confirm(
        `Yakin ingin menghapus ${target ? `"${target.name}"` : "postingan ini"} dari showroom?`
      )
    ) {
      return;
    }

    try {
      if (
        isFirebaseConfigured &&
        db &&
        !id.startsWith("unit-") &&
        !id.startsWith("akun-")
      ) {
        await deleteDoc(doc(db, "showroom_units", id));
      } else {
        updateLocalUnits(units.filter((u) => u.id !== id));
      }

      showToast("Postingan dihapus dari showroom.");
    } catch (error) {
      console.error("Firestore delete unit error:", error);
      showToast("Gagal menghapus postingan. Cek koneksi atau aturan Firestore.");
    }
  };

  const handleResetDemo = () => {
    if (!isMemberVerified) return;
    updateLocalUnits([...DEFAULT_UNITS]);
    showToast("Data showroom dikembalikan ke contoh awal.");
  };

  // Event Handlers
  const handleSaveEvent = async (nextEvent: ClubEvent) => {
    if (!isMemberVerified) return;

    if (isFirebaseConfigured && db) {
      try {
        await setDoc(doc(db, "club_settings", "featured_event"), nextEvent);
      } catch (error) {
        console.error("Firestore save event error:", error);
        showToast("Gagal sinkronisasi event ke Firebase. Cek aturan Firestore.");
        return;
      }
    }

    setClubEvent(nextEvent);
    try {
      localStorage.setItem("courtsy_club_event", JSON.stringify(nextEvent));
    } catch {
      // Ignore storage quota / privacy mode error
    }

    setEventModalOpen(false);
    showToast(
      nextEvent.isActive
        ? "Event berhasil ditampilkan secara menonjol di website!"
        : "Event disembunyikan dari halaman pengunjung."
    );
  };

  const filteredUnits = units.filter((u) => {
    if (currentFilter === "all") return true;
    if (currentFilter === "akun") return u.listingType === "akun";
    return u.status === currentFilter;
  });

  return (
    <>
      {/* Intro Video Animation */}
      <IntroSplash onComplete={() => setIntroDone(true)} />

      {/* Toast Notification Container */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="bg-graphite text-silver text-xs px-4 py-3 rounded-2xl shadow-2xl border border-white/15 flex items-center gap-2.5 transition-all duration-300"
          >
            <span className="w-2 h-2 rounded-full bg-white shrink-0" />
            <span>{toast.message}</span>
          </div>
        ))}
      </div>

      {/* Navigation Bar */}
      <header
        className={`fixed top-0 left-0 right-0 z-40 transition-all duration-500 px-6 md:px-12 ${
          isScrolled
            ? "bg-obsidian/85 backdrop-blur-md border-b border-white/10 py-3.5"
            : "py-5"
        }`}
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <a href="#" className="group flex items-center gap-3">
            <span className="w-2 h-2 rounded-full bg-zinc-200 transition-transform duration-300 group-hover:scale-150" />
            <span className="font-serif text-2xl font-semibold tracking-widest text-silver transition-colors duration-300">
              COURTESY
            </span>
          </a>

          {/* Desktop Menu */}
          <nav className="hidden md:flex items-center gap-9 text-sm font-normal text-silver/70 transition-colors duration-300">
            {clubEvent.isActive && (
              <a
                href="#event-spotlight"
                className="text-white font-medium flex items-center gap-1.5 hover:text-silver transition-colors"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>Event</span>
              </a>
            )}
            <a href="#about" className="hover:text-white transition-colors">
              Kolektif
            </a>
            <a href="#showroom" className="hover:text-white transition-colors">
              Showroom &amp; Akun
            </a>
            <a href="#services" className="hover:text-white transition-colors">
              Livery &amp; Cinematic
            </a>
          </nav>

          {/* Action Button */}
          <div className="flex items-center gap-2.5">
            {isMemberVerified && (
              <button
                type="button"
                onClick={() => setEventModalOpen(true)}
                className="text-xs font-semibold px-3.5 py-2.5 rounded-full bg-white/10 hover:bg-white hover:text-black text-white border border-white/25 transition-all flex items-center gap-1.5"
                title="Buat atau Edit Event Club"
              >
                <CalendarPlus className="w-3.5 h-3.5 text-emerald-400" />
                <span className="hidden sm:inline">
                  {clubEvent.isActive ? "Edit Event" : "+ Buat Event"}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                isMemberVerified ? handleLogout() : setTokenModalOpen(true)
              }
              className={`text-xs px-4 py-2.5 rounded-full border transition-all flex items-center gap-2 shadow-sm ${
                isMemberVerified
                  ? "border-white bg-zinc-200 hover:bg-white text-black font-bold"
                  : "border-white/15 bg-white/10 text-silver font-medium backdrop-blur-md hover:border-white/40 hover:text-white"
              }`}
            >
              {isMemberVerified ? (
                <>
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Member Aktif • Kunci</span>
                </>
              ) : (
                <>
                  <Lock className="w-3.5 h-3.5 text-chrome" />
                  <span>Masuk Member</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="md:hidden p-2 rounded-full border border-white/15 bg-white/10 text-silver"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mobile Menu Dropdown */}
        {mobileMenuOpen && (
          <div className="md:hidden mt-3 mx-auto max-w-7xl bg-graphite/95 backdrop-blur-lg rounded-2xl p-5 border border-white/10 shadow-xl">
            <div className="flex flex-col gap-4 text-sm text-silver">
              {clubEvent.isActive && (
                <a
                  href="#event-spotlight"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-1 text-white font-medium flex items-center gap-2"
                >
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  <span>Event &amp; Registrasi</span>
                </a>
              )}
              <a
                href="#about"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1 hover:text-white"
              >
                Tentang Kolektif
              </a>
              <a
                href="#showroom"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1 hover:text-white"
              >
                Showroom &amp; Jual Akun
              </a>
              <a
                href="#services"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1 hover:text-white"
              >
                Jasa Livery &amp; Cinematic
              </a>
            </div>
          </div>
        )}
      </header>

      {/* HERO SECTION */}
      <HeroSection isRevealed={introDone} />

      {/* AREA ALERT / KONTROL EVENT */}
      {clubEvent.isActive ? (
        <div className="bg-obsidian px-6 pt-5 flex justify-center">
          <HeroEventPill event={clubEvent} />
        </div>
      ) : (
        isMemberVerified && (
          <div className="bg-obsidian px-6 pt-6">
            <div className="max-w-7xl mx-auto p-4 rounded-2xl bg-graphite/90 border border-dashed border-white/25 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-white">
                  Banner Event Sedang Disembunyikan dari Pengunjung
                </p>
                <p className="text-[11px] text-muted">
                  Klik tombol di samping kapan saja untuk membuat event baru dan
                  memunculkannya kembali.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEventModalOpen(true)}
                className="px-4 py-2 rounded-full bg-zinc-200 hover:bg-white text-black text-xs font-bold transition-colors flex items-center gap-1.5 shrink-0"
              >
                <CalendarPlus className="w-3.5 h-3.5" />
                <span>+ Buat &amp; Tampilkan Event</span>
              </button>
            </div>
          </div>
        )
      )}

      {/* EVENT SPOTLIGHT & REGISTRASI */}
      <EventSpotlight
        event={clubEvent}
        isMemberVerified={isMemberVerified}
        onRegister={() => {
          const link = clubEvent.registrationLink?.trim();
          if (link && /^https?:\/\//i.test(link)) {
            window.open(link, "_blank", "noopener,noreferrer");
          } else {
            openWhatsAppOrder({
              subject: `Registrasi Event: ${clubEvent.title} (${clubEvent.date})`,
              targetWa: clubEvent.picWa,
              lines: [
                `• *Lokasi:* ${clubEvent.location}`,
                `• *Kuota:* ${clubEvent.slots}`,
              ],
            });
          }
        }}
        onEdit={() => setEventModalOpen(true)}
        onHide={() => handleSaveEvent({ ...clubEvent, isActive: false })}
      />

      {/* 01 — ABOUT SECTION */}
      <section
        id="about"
        className="py-24 md:py-32 px-6 md:px-12 bg-charcoal border-t border-white/5"
      >
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            <div className="lg:col-span-5 reveal-up">
              <div className="relative rounded-3xl overflow-hidden aspect-[4/5] bg-graphite border border-white/10 shadow-2xl">
                <FallbackImage
                  src="/hero-bg.jpeg"
                  fallbackSrc="https://placehold.co/800x1000/1D1D22/E2E4E9?text=COURTESY+ARCHIVE"
                  alt="Courtesy Aesthetic Automotive"
                  fill
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  className="object-cover grayscale contrast-[1.2] opacity-80"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-obsidian/85 via-transparent to-transparent" />
                <div className="absolute bottom-6 left-6 right-6 text-silver">
                  <p className="text-[11px] uppercase tracking-widest text-chrome mb-1">
                    Filosofi Kami
                  </p>
                  <p className="font-serif text-2xl italic text-white">
                    &quot;Rendah di aspal, tinggi dalam etika&quot;
                  </p>
                </div>
              </div>
            </div>

            <div
              className="lg:col-span-7 reveal-up"
              style={{ transitionDelay: "0.15s" }}
            >
              <span className="text-xs uppercase tracking-widest-xl text-chrome font-semibold">
                01 — Tentang Courtesy
              </span>
              <h2 className="font-serif font-bold tracking-tight text-4xl md:text-5xl text-white mt-3 mb-6 leading-tight">
                Bukan sekadar tempat berkumpul, melainkan ruang kurasi karya di
                CPM 2.
              </h2>
              <div className="space-y-4 text-muted font-light leading-relaxed text-base md:text-lg">
                <p className="font-medium text-silver">
                  <strong className="font-semibold text-white">COURTESY</strong>{" "}
                  — Stance, Static &amp; Brotherhood in CPM 2
                </p>
                <p>
                  Selamat datang di{" "}
                  <strong className="font-medium text-silver">
                    Courtesy Stance Market
                  </strong>
                  —destinasi utama bagi para pemain{" "}
                  <em>Car Parking Multiplayer</em> (CPM) untuk jual beli mobil
                  yang aman, terjangkau, dan terpercaya. Kami menghadirkan
                  beragam pilihan koleksi, mulai dari mobil polos hingga mobil{" "}
                  <em>custom livery</em> siap pakai yang dapat disesuaikan
                  dengan gaya Anda.
                </p>
                <p>
                  Selain layanan jual beli, kami juga menyediakan jasa{" "}
                  <em>cinematic</em> game CPM dengan kualitas HD, pengambilan{" "}
                  <em>angle</em> sinematik, serta proses <em>editing</em> yang
                  rapi sesuai paket yang Anda pilih.
                </p>
                <p>
                  Didukung proses yang cepat, admin <em>fast response</em> yang
                  aktif 24 jam, serta pilihan metode pembayaran yang lengkap,
                  kami memastikan setiap transaksi berlangsung praktis dan
                  nyaman. Jika mengalami kendala atau butuh bantuan, silakan
                  klik Tulisan{" "}
                  <strong className="font-medium text-silver">HUBUNGI ADMIN</strong> di
                  di bagian bawah.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 02 — SHOWROOM SECTION */}
      <section
        id="showroom"
        className="py-24 md:py-32 px-6 md:px-12 bg-obsidian border-t border-white/5"
      >
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 reveal-up">
            <div>
              <span className="text-xs uppercase tracking-widest-xl text-chrome font-semibold">
                02 — Private Showroom &amp; Marketplace
              </span>
              <h2 className="font-serif font-bold tracking-tight text-4xl md:text-5xl text-white mt-2">
                Unit &amp; Akun Member CS
              </h2>
              <p className="text-muted text-sm md:text-base mt-2 max-w-xl font-light">
                Koleksi mobil dan akun CPM 2 langsung dari member internal
                Courtesy. Klik unit yang <strong>Ready</strong> untuk langsung
                terhubung ke WhatsApp pemilik unit.
              </p>
            </div>

            {/* Filter & Member Add Action */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex p-1 rounded-full bg-graphite border border-white/10">
                {(
                  [
                    { key: "all", label: "Semua" },
                    { key: "available", label: "Ready" },
                    { key: "sold", label: "Sold" },
                    { key: "akun", label: "Akun CPM 2" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setCurrentFilter(item.key)}
                    className={`px-4 py-1.5 rounded-full text-xs transition-all ${
                      currentFilter === item.key
                        ? "bg-zinc-200 text-black font-bold"
                        : "text-muted font-medium hover:text-white"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {isMemberVerified ? (
                <button
                  type="button"
                  onClick={() => {
                    setEditingUnit(null);
                    setUnitModalOpen(true);
                  }}
                  className="px-5 py-2.5 rounded-full bg-zinc-200 hover:bg-white text-black text-xs font-bold transition-all flex items-center gap-2 shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                  <span>Post Unit / Akun</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setTokenModalOpen(true)}
                  className="px-4 py-2.5 rounded-full border border-white/15 bg-graphite text-silver text-xs font-medium hover:border-white/40 hover:text-white transition-all flex items-center gap-1.5"
                >
                  <KeyRound className="w-3.5 h-3.5 text-chrome" />
                  <span>Kelola Unit (Sandi Member)</span>
                </button>
              )}
            </div>
          </div>

          {/* Member Mode Control Bar */}
          {isMemberVerified && (
            <div className="mb-8 p-4 rounded-2xl bg-graphite text-silver flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border border-white/15 shadow-lg">
              <div className="flex items-center gap-3">
                <span className="p-2 rounded-full bg-white/10 text-white">
                  <ShieldCheck className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-sm font-medium text-white">
                    Mode Member Aktif{" "}
                    <span className="text-chrome font-semibold">
                      (Courtesy Stance Verified)
                    </span>
                  </p>
                  <p className="text-xs text-muted">
                    Kelola postingan unit/akun, ubah status Ready/Sold, atau
                    atur pengumuman Event Club.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setEventModalOpen(true)}
                  className="px-3.5 py-1.5 rounded-full bg-zinc-200 hover:bg-white text-black text-xs font-bold transition-colors flex items-center gap-1.5"
                >
                  <CalendarPlus className="w-3.5 h-3.5" />
                  <span>
                    {clubEvent.isActive ? "Edit Event" : "+ Tampilkan Event"}
                  </span>
                </button>
                {!isFirebaseConfigured && (
                  <button
                    type="button"
                    onClick={handleResetDemo}
                    className="text-xs underline text-muted hover:text-white px-2"
                  >
                    Reset Contoh
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-red-500/20 text-xs text-red-300 border border-white/10 transition-colors"
                >
                  Kunci Kembali
                </button>
              </div>
            </div>
          )}

          {/* Units Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredUnits.length === 0 ? (
              <div className="col-span-full py-16 text-center bg-graphite rounded-3xl border border-white/10">
                <p className="font-serif font-semibold text-2xl text-white">
                  Belum ada postingan pada kategori ini.
                </p>
                <p className="text-xs text-muted mt-1">
                  {isMemberVerified
                    ? 'Klik tombol "+ Post Unit / Akun" untuk menambahkan koleksi.'
                    : "Silakan cek kategori lain atau hubungi admin club."}
                </p>
              </div>
            ) : (
              filteredUnits.map((unit) => {
                const isSold = unit.status === "sold";
                const isAccount = unit.listingType === "akun";
                return (
                  <div
                    key={unit.id}
                    className={`car-card group rounded-3xl bg-graphite border border-white/10 overflow-hidden shadow-lg hover:border-white/25 transition-all flex flex-col justify-between ${
                      isSold ? "opacity-80" : ""
                    }`}
                  >
                    <div>
                      <div className="relative aspect-[16/10] bg-obsidian overflow-hidden">
                        <FallbackImage
                          src={unit.image}
                          fallbackSrc={`https://placehold.co/800x500/1D1D22/E2E4E9?text=${encodeURIComponent(
                            unit.name
                          )}`}
                          alt={unit.name}
                          fill
                          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                          className={`car-card-img object-cover ${
                            isSold ? "grayscale" : ""
                          }`}
                        />

                        {/* Status Pill */}
                        <div className="absolute top-3.5 left-3.5 flex items-center gap-2">
                          <span
                            className={`px-3 py-1 rounded-full text-[11px] uppercase tracking-wider font-bold backdrop-blur-md ${
                              isSold
                                ? "bg-red-950/90 text-red-300 border border-red-500/30"
                                : "bg-emerald-400 text-black"
                            }`}
                          >
                            {isSold ? "Sold" : "Ready"}
                          </span>
                          <span className="px-3 py-1 rounded-full text-[11px] font-medium bg-obsidian/85 text-silver backdrop-blur-md border border-white/15">
                            {isAccount ? "Akun CPM 2" : unit.livery}
                          </span>
                        </div>

                        {/* Member Quick Controls */}
                        {isMemberVerified && (
                          <div className="absolute top-3.5 right-3.5 flex items-center gap-1.5 bg-obsidian/90 backdrop-blur-md p-1.5 rounded-full border border-white/20 shadow-lg">
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(unit.id)}
                              title="Ubah Status Ready / Sold"
                              aria-label="Ubah status Ready atau Sold"
                              className="p-1.5 rounded-full hover:bg-white/15 text-silver transition-colors"
                            >
                              <CheckCircle2
                                className={`w-3.5 h-3.5 ${
                                  isSold ? "text-red-300" : "text-emerald-400"
                                }`}
                              />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingUnit(unit);
                                setUnitModalOpen(true);
                              }}
                              title="Edit Postingan"
                              aria-label="Edit postingan"
                              className="p-1.5 rounded-full hover:bg-white/15 text-silver transition-colors"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteUnit(unit.id)}
                              title="Hapus Postingan"
                              aria-label="Hapus postingan"
                              className="p-1.5 rounded-full hover:bg-red-500/30 text-red-300 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="p-6">
                        <div className="flex items-center justify-between text-xs text-muted mb-1.5">
                          <span className="font-medium text-chrome">
                            {unit.seller}
                          </span>
                          <span>{unit.specs}</span>
                        </div>
                        <h3 className="font-serif text-2xl text-white font-semibold mb-2">
                          {unit.name}
                        </h3>
                        <p className="text-xs text-muted font-light leading-relaxed line-clamp-2">
                          {unit.notes ||
                            "Postingan terkurasi dari garasi member Courtesy."}
                        </p>
                      </div>
                    </div>

                    <div className="px-6 pb-6 pt-4 border-t border-white/10 flex items-center justify-between">
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-muted">
                          Mahar / Harga
                        </p>
                        <p className="text-sm font-semibold text-white">
                          {unit.price}
                        </p>
                      </div>
                      {isSold ? (
                        <span className="px-4 py-2 rounded-full bg-obsidian text-muted border border-white/10 text-xs font-medium cursor-not-allowed">
                          Sold Out
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            openWhatsAppOrder({
                              subject: isAccount
                                ? "Order Akun CPM 2"
                                : "Order Unit Mobil",
                              targetWa: unit.sellerWa,
                              greetingName: unit.seller,
                              lines: [
                                `• *${isAccount ? "Akun" : "Unit"}:* ${unit.name}`,
                                `• *Seller:* ${unit.seller}`,
                                `• *Harga:* ${unit.price}`,
                                `• *Spek:* ${unit.specs}`,
                                ...(!isAccount && unit.livery
                                  ? [`• *Livery:* ${unit.livery}`]
                                  : []),
                                ...(unit.notes?.trim()
                                  ? [`• *Catatan:* ${unit.notes.trim()}`]
                                  : []),
                              ],
                              footerLine: "Apakah masih *Ready*?",
                            })
                          }
                          className="px-4 py-2 rounded-full bg-[#25D366] hover:bg-[#1EBE5D] text-black text-xs font-bold transition-all flex items-center gap-1.5 shadow-[0_4px_15px_rgba(37,211,102,0.3)]"
                        >
                          <span>Order via WA</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* 03 — SERVICES SECTION */}
      <section
        id="services"
        className="py-24 md:py-32 px-6 md:px-12 bg-charcoal text-silver border-t border-white/5"
      >
        <div className="max-w-7xl mx-auto">
          <div className="max-w-2xl mb-16 reveal-up">
            <span className="text-xs uppercase tracking-widest-xl text-chrome font-semibold">
              03 — Creative Studio
            </span>
            <h2 className="font-serif font-bold tracking-tight text-4xl md:text-5xl text-white mt-3 leading-tight">
              Estetika visual yang dikerjakan oleh kreator internal Courtesy.
            </h2>
            <p className="text-muted font-light mt-4 text-sm md:text-base">
              Pilih langsung kreator sesuai gaya yang kamu inginkan untuk
              konsultasi dan pemesanan cepat via WhatsApp.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Service 1: Jasa Livery */}
            <div className="group rounded-3xl bg-graphite border border-white/10 overflow-hidden flex flex-col justify-between reveal-up hover:border-white/20 transition-colors">
              <div>
                <div className="relative h-64 overflow-hidden bg-obsidian">
                  <FallbackImage
                    src="/Tiga Logo.jpg"
                    fallbackSrc="https://placehold.co/900x500/141417/E2E4E9?text=BESPOKE+LIVERY"
                    alt="Custom Livery CPM 2"
                    fill
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-105 opacity-90"
                  />
                  <div className="absolute top-4 left-4 px-3.5 py-1 rounded-full bg-obsidian/85 backdrop-blur-md text-[11px] uppercase tracking-wider text-silver border border-white/15">
                    Bespoke Livery
                  </div>
                </div>

                <div className="p-8 pb-5">
                  <div className="flex items-baseline justify-between gap-4 mb-3">
                    <h3 className="font-serif font-semibold text-3xl text-white">
                      Custom Livery Commission
                    </h3>
                    <span className="text-xs text-chrome font-medium shrink-0">
                      {LIVERY_CREATORS.length} Kreator
                    </span>
                  </div>
                  <p className="text-muted text-sm font-light leading-relaxed mb-5">
                    Pengerjaan detail layer rapi tanpa pecah. Pilih kreator
                    livery sesuai konsep mobil kamu untuk langsung konsultasi.
                  </p>

                  <div className="flex flex-wrap gap-2">
                    {[
                      "Clean Minimalist",
                      "1:1 Replica",
                      "Itasha / Character",
                      "Estimasi 1–3 Hari (Tergantung Antrian)",
                    ].map((tag) => (
                      <span
                        key={tag}
                        className="text-xs px-3 py-1 rounded-full bg-white/5 text-silver/85 border border-white/10"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Pilihan Kreator Livery + Tombol WA Masing-Masing */}
              <div className="px-8 pb-8 pt-2 space-y-3">
                <p className="text-[11px] uppercase tracking-widest text-chrome font-semibold">
                  Pilih Kreator Livery
                </p>
                {LIVERY_CREATORS.map((creator, idx) => (
                  <div
                    key={creator.id}
                    className="p-4 rounded-2xl bg-obsidian/85 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-white/25 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="w-5 h-5 rounded-full bg-white/10 border border-white/15 text-[10px] font-bold text-white flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <p className="text-sm font-semibold text-white truncate">
                          {creator.style} — {creator.name}
                        </p>
                      </div>
                      <p className="text-xs text-muted font-light leading-relaxed">
                        {creator.desc}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        openWhatsAppOrder({
                          subject: "Konsultasi Jasa Custom Livery",
                          targetWa: creator.wa,
                          greetingName: creator.name,
                          lines: [
                            `• *Pilihan Gaya:* ${creator.style}`,
                            `• *Kreator:* ${creator.name}`,
                          ],
                          footerLine:
                            "Saya mau konsultasi dulu terkait konsep livery-nya.",
                        })
                      }
                      className="px-4 py-2.5 rounded-full bg-[#25D366] hover:bg-[#1EBE5D] text-black text-xs font-bold transition-all flex items-center justify-center gap-1.5 shrink-0 shadow-[0_4px_15px_rgba(37,211,102,0.28)]"
                    >
                      <span>Chat WA {creator.name}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Service 2: Jasa Cinematic (Rijer & Enma) */}
            <div
              className="group rounded-3xl bg-graphite border border-white/10 overflow-hidden flex flex-col justify-between reveal-up hover:border-white/20 transition-colors"
              style={{ transitionDelay: "0.15s" }}
            >
              <div>
                <div className="relative h-64 overflow-hidden bg-obsidian">
                  <FallbackImage
                    src="/Logo.jpg"
                    fallbackSrc="https://placehold.co/900x500/141417/E2E4E9?text=CINEMATIC+PRODUCTION"
                    alt="Cinematic Video CPM 2"
                    fill
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-105 opacity-90"
                  />
                  <div className="absolute top-4 left-4 px-3.5 py-1 rounded-full bg-obsidian/85 backdrop-blur-md text-[11px] uppercase tracking-wider text-silver border border-white/15">
                    Visual Production
                  </div>
                </div>

                <div className="p-8 pb-5">
                  <div className="flex items-baseline justify-between gap-4 mb-3">
                    <h3 className="font-serif font-semibold text-3xl text-white">
                      Cinematic &amp; Reels Edit
                    </h3>
                    <span className="text-xs text-chrome font-medium shrink-0">
                      {CINEMATIC_CREATORS.length} Editor
                    </span>
                  </div>
                  <p className="text-muted text-sm font-light leading-relaxed mb-5">
                    Pilih gaya editan video sesuai vibe mobil atau club kamu—
                    mulai dari potongan agresif hingga rolling shot santai.
                  </p>

                  <div className="flex flex-wrap gap-2">
                    {[
                      "Solo Car Showcase",
                      "Club Meet / Convoy",
                      "4K 60fps Grading",
                      "Estimasi 24 Jam",
                    ].map((tag) => (
                      <span
                        key={tag}
                        className="text-xs px-3 py-1 rounded-full bg-white/5 text-silver/85 border border-white/10"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Pilihan Editor Cinematic + Tombol WA Masing-Masing */}
              <div className="px-8 pb-8 pt-2 space-y-3">
                <p className="text-[11px] uppercase tracking-widest text-chrome font-semibold">
                  Pilih Gaya Cinematic
                </p>
                {CINEMATIC_CREATORS.map((creator, idx) => (
                  <div
                    key={creator.id}
                    className="p-4 rounded-2xl bg-obsidian/85 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-white/25 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="w-5 h-5 rounded-full bg-white/10 border border-white/15 text-[10px] font-bold text-white flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <p className="text-sm font-semibold text-white truncate">
                          {creator.style} — {creator.name}
                        </p>
                      </div>
                      <p className="text-xs text-muted font-light leading-relaxed">
                        {creator.desc}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        openWhatsAppOrder({
                          subject: "Konsultasi Jasa Video Cinematic",
                          targetWa: creator.wa,
                          greetingName: creator.name,
                          lines: [
                            `• *Pilihan Gaya:* ${creator.style}`,
                            `• *Editor:* ${creator.name}`,
                          ],
                          footerLine:
                            "Saya mau konsultasi dulu terkait konsep videonya.",
                        })
                      }
                      className="px-4 py-2.5 rounded-full bg-[#25D366] hover:bg-[#1EBE5D] text-black text-xs font-bold transition-all flex items-center justify-center gap-1.5 shrink-0 shadow-[0_4px_15px_rgba(37,211,102,0.28)]"
                    >
                      <span>Chat WA {creator.name}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-white/10 py-14 px-6 md:px-12 bg-charcoal">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div>
            <div className="flex items-center gap-2.5 mb-2">
              <span className="w-2 h-2 rounded-full bg-zinc-200" />
              <span className="font-serif text-2xl font-semibold tracking-widest text-white">
                CON CORTESIA.
              </span>
            </div>
            <p className="text-xs text-muted max-w-sm leading-relaxed">
              Sikap sopan adalah kunci mengemudi, stance adalah cara kami
              berkreasi.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-muted">
            {clubEvent.isActive && (
              <a
                href="#event-spotlight"
                className="text-white hover:text-silver transition-colors"
              >
                Event
              </a>
            )}
            <a href="#about" className="hover:text-white transition-colors">
              Kolektif
            </a>
            <a href="#showroom" className="hover:text-white transition-colors">
              Showroom
            </a>
            <a href="#services" className="hover:text-white transition-colors">
              Studio
            </a>
            <button
              type="button"
              onClick={() =>
                openWhatsAppOrder({
                  subject: "Join Club / Pertanyaan Admin",
                })
              }
              className="hover:text-white transition-colors"
            >
              Hubungi Admin WA
            </button>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() =>
                handleCopySocial(
                  SOCIAL_LINKS.tiktok.label,
                  SOCIAL_LINKS.tiktok.url
                )
              }
              className="p-2.5 rounded-full border border-white/15 bg-graphite hover:border-white/40 transition-colors"
              title="Salin link TikTok"
              aria-label="Salin link TikTok"
            >
              <svg
                className="w-4 h-4 text-silver"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() =>
                handleCopySocial(
                  SOCIAL_LINKS.instagram.label,
                  SOCIAL_LINKS.instagram.url
                )
              }
              className="p-2.5 rounded-full border border-white/15 bg-graphite hover:border-white/40 transition-colors"
              title="Salin link Instagram"
              aria-label="Salin link Instagram"
            >
              <svg
                className="w-4 h-4 text-silver"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
              </svg>
            </button>
          </div>
        </div>
        <div className="max-w-7xl mx-auto mt-10 pt-6 border-t border-white/5 flex flex-col sm:flex-row justify-between items-center text-[11px] text-muted gap-2">
          <p>© 2026 COURTESY Collective. All rights reserved.</p>
          <p>
            DEV.by Jord, Router Edition — WhatsApp &amp; Live Showroom Integrated
          </p>
        </div>
      </footer>

      {/* MODALS */}
      {tokenModalOpen && (
        <TokenModal
          key={String(tokenModalOpen)}
          isOpen={tokenModalOpen}
          onClose={() => setTokenModalOpen(false)}
          onSuccess={handleLoginSuccess}
        />
      )}

      {unitModalOpen && (
        <UnitModal
          key={editingUnit?.id || "new-unit"}
          isOpen={unitModalOpen}
          unitToEdit={editingUnit}
          onClose={() => {
            setUnitModalOpen(false);
            setEditingUnit(null);
          }}
          onSave={handleSaveUnit}
          onToast={showToast}
        />
      )}

      {eventModalOpen && (
        <EventModal
          key={String(eventModalOpen)}
          isOpen={eventModalOpen}
          eventData={clubEvent}
          onClose={() => setEventModalOpen(false)}
          onSave={handleSaveEvent}
          onToast={showToast}
        />
      )}
    </>
  );
}