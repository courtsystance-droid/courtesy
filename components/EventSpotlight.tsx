"use client";
import { FallbackImage } from "./FallbackImage";

import {
  Calendar,
  MapPin,
  Users,
  ArrowUpRight,
  Pencil,
  EyeOff,
  MessageCircle,
} from "lucide-react";
import { ADMIN_WHATSAPP } from "@/lib/constants";
import { ClubEvent } from "@/types/courtsy";

function normalizeWaNumber(raw: string): string {
  let digits = raw.replace(/[^0-9]/g, "");
  if (digits.startsWith("0")) {
    digits = `62${digits.slice(1)}`;
  } else if (digits.startsWith("8")) {
    digits = `62${digits}`;
  }
  return digits;
}

function formatWaDisplay(digits: string): string {
  if (digits.length < 9) return "";
  if (digits.startsWith("62")) {
    const local = digits.slice(2);
    const match = local.match(/^(\d{3})(\d{4})(\d+)$/);
    return match ? `+62 ${match[1]}-${match[2]}-${match[3]}` : `+62 ${local}`;
  }
  return `+${digits}`;
}


/* Pill Notifikasi Ringkas di Bawah Hero */
export function HeroEventPill({ event }: { event: ClubEvent }) {
  if (!event.isActive) return null;

  return (
    <a
      href="#event-spotlight"
      className="group inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-graphite hover:bg-white/10 border border-white/15 transition-colors mb-4"
    >
      <span className="relative flex h-2 w-2 shrink-0">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
      </span>
      <span className="text-[11px] uppercase tracking-wider font-semibold text-white">
        Event:
      </span>
      <span className="text-xs text-silver truncate max-w-[180px] sm:max-w-xs">
        {event.title}
      </span>
      <span className="text-[11px] text-black bg-[#25D366] group-hover:bg-[#1EBE5D] px-2.5 py-0.5 rounded-full font-bold transition-colors shrink-0">
        Info →
      </span>
    </a>
  );
}

/* Section Utama Event Spotlight (Gaya Simple seperti Card Showroom) */
export default function EventSpotlight({
  event,
  isMemberVerified,
  onRegister,
  onEdit,
  onHide,
}: {
  event: ClubEvent;
  isMemberVerified: boolean;
  onRegister: () => void;
  onEdit: () => void;
  onHide: () => void;
}) {
  if (!event.isActive) return null;

  const picDigits = normalizeWaNumber(event.picWa || "");
  const fallbackDigits = normalizeWaNumber(ADMIN_WHATSAPP || "");
  const adminWaDigits = picDigits.length >= 9 ? picDigits : fallbackDigits;
  const adminWaLabel = formatWaDisplay(adminWaDigits);

  const hasExternalLink = Boolean(
    event.registrationLink?.trim() &&
      /^https?:\/\//i.test(event.registrationLink.trim())
  );

  const waMessage = [
    "Halo *Admin Event* (*COURTESY STANCE*),",
    "",
    "• *Keperluan:* Daftar / Tanya Event",
    `• *Event:* ${event.title}`,
    `• *Jadwal:* ${event.date}`,
    `• *Lokasi:* ${event.location}`,
    `• *Kuota:* ${event.slots}`,
    "",
    "_Dikirim melalui Website COURTESY_",
  ].join("\n");

  const adminWaUrl =
    adminWaDigits.length >= 9
      ? `https://wa.me/${adminWaDigits}?text=${encodeURIComponent(waMessage)}`
      : "";

  return (
    <section
      id="event-spotlight"
      className="py-12 md:py-16 px-6 md:px-12 bg-obsidian border-t border-white/5"
    >
      <div className="max-w-7xl mx-auto">
        {isMemberVerified && (
          <div className="mb-3 flex flex-wrap items-center justify-end gap-2">
            <span className="text-[11px] text-muted mr-1">Kontrol Event:</span>
            <button
              type="button"
              onClick={onEdit}
              className="px-3.5 py-1.5 rounded-full bg-graphite border border-white/15 text-xs text-white hover:border-white/40 transition-colors flex items-center gap-1.5"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Edit Event</span>
            </button>
            <button
              type="button"
              onClick={onHide}
              className="px-3.5 py-1.5 rounded-full bg-red-950/60 border border-red-500/30 text-xs text-red-200 hover:bg-red-900/60 transition-colors flex items-center gap-1.5"
            >
              <EyeOff className="w-3.5 h-3.5" />
              <span>Sembunyikan</span>
            </button>
          </div>
        )}

        <div className="rounded-3xl bg-graphite border border-white/10 overflow-hidden shadow-lg hover:border-white/20 transition-colors">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Poster Event */}
            <div className="lg:col-span-5 relative aspect-[16/10] lg:aspect-auto lg:min-h-[300px] bg-obsidian overflow-hidden">
              <FallbackImage
                src={event.bannerImage}
                fallbackSrc="https://placehold.co/900x600/1D1D22/E2E4E9?text=COURTSY+EVENT"
                alt={event.title}
                fill
                sizes="(max-width: 1024px) 100vw, 42vw"
                className="object-cover"
              />
              <span className="absolute top-3.5 left-3.5 px-3 py-1 rounded-full text-[11px] uppercase tracking-wider font-bold bg-emerald-400 text-black">
                Open Regis
              </span>
            </div>

            {/* Detail & Kontak WA Admin */}
            <div className="lg:col-span-7 p-6 md:p-8 flex flex-col justify-between gap-6">
              <div>
                <p className="text-xs uppercase tracking-widest-xl text-chrome font-semibold">
                  {event.subtitle || "Official Event"}
                </p>
                <h2 className="font-serif font-bold text-2xl sm:text-3xl md:text-4xl text-white mt-1.5 mb-2.5 leading-tight">
                  {event.title}
                </h2>
                <p className="text-sm text-muted font-light leading-relaxed line-clamp-3">
                  {event.description}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-5 mt-5 border-t border-white/10">
                  <div className="flex items-start gap-2.5">
                    <Calendar className="w-4 h-4 text-chrome shrink-0 mt-0.5" />
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-muted">
                        Jadwal
                      </p>
                      <p className="text-xs font-medium text-white mt-0.5">
                        {event.date}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-chrome shrink-0 mt-0.5" />
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-muted">
                        Lokasi
                      </p>
                      <p className="text-xs font-medium text-white mt-0.5">
                        {event.location}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <Users className="w-4 h-4 text-chrome shrink-0 mt-0.5" />
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-muted">
                        Kuota
                      </p>
                      <p className="text-xs font-medium text-white mt-0.5">
                        {event.slots}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Footer ala Showroom: WA Admin di kiri, Tombol Aksi di kanan */}
              <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-muted">
                    Admin Event (Klik untuk Chat)
                  </p>
                  {adminWaUrl ? (
                    <a
                      href={adminWaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-white hover:text-[#25D366] transition-colors mt-0.5"
                    >
                      <MessageCircle className="w-4 h-4 text-[#25D366] shrink-0" />
                      <span>{adminWaLabel}</span>
                    </a>
                  ) : (
                    <p className="text-xs text-muted mt-0.5">
                      Nomor WA belum diatur
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={onRegister}
                  className="px-5 py-2.5 rounded-full bg-[#25D366] hover:bg-[#1EBE5D] text-black text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-[0_4px_15px_rgba(37,211,102,0.3)] shrink-0"
                >
                  <span>
                    {hasExternalLink ? "Buka Form Daftar" : "Daftar via WA"}
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
} 