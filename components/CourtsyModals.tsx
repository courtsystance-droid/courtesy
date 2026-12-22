"use client";
import NextImage from "next/image";

import { useRef, useState } from "react";
import {
  X,
  AlertCircle,
  Unlock,
  Car,
  UserCheck,
  ImagePlus,
  Loader2,
  Trash2,
  CheckCircle2,
  Upload,
  MessageCircle,
} from "lucide-react";
import { CarUnit, ClubEvent, ListingType } from "@/types/courtsy";

/* ================================================================
 * HELPER: RAPIKAN NOMOR WHATSAPP (08... / +62... / 8... -> 628...)
 * ================================================================ */
function normalizeWaNumber(raw: string): string {
  let digits = raw.replace(/[^0-9]/g, "");
  if (digits.startsWith("0")) {
    digits = `62${digits.slice(1)}`;
  } else if (digits.startsWith("8")) {
    digits = `62${digits}`;
  }
  return digits;
}

/* ================================================================
 * HELPER: KOMPRESI GAMBAR OTOMATIS AGAR AMAN DI FIRESTORE (< 1 MB)
 * ================================================================ */
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);
const MAX_INPUT_FILE_BYTES = 15 * 1024 * 1024;
const TARGET_DATA_URL_CHARS = 260_000;
const HARD_MAX_DATA_URL_CHARS = 550_000;

function formatDataUrlKB(dataUrl: string): number {
  const base64Part = dataUrl.split(",")[1] || "";
  const bytes = Math.round((base64Part.length * 3) / 4);
  return Math.max(1, Math.round(bytes / 1024));
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("File gambar tidak dapat dibaca."));
    img.src = src;
  });
}

async function compressImageToDataUrl(
  file: File,
  maxWidth: number,
  maxHeight: number
): Promise<{ dataUrl: string; sizeKB: number }> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type.toLowerCase())) {
    throw new Error("Format tidak didukung. Gunakan file JPG, PNG, atau WEBP.");
  }
  if (file.size > MAX_INPUT_FILE_BYTES) {
    throw new Error("Ukuran file asli terlalu besar (maksimal 15 MB).");
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    if (!img.width || !img.height) {
      throw new Error("Dimensi gambar tidak valid.");
    }

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Browser tidak mendukung kompresi gambar.");
    }

    let scale = Math.min(1, maxWidth / img.width, maxHeight / img.height);
    let result = "";
    const qualities = [0.82, 0.72, 0.62, 0.52];

    for (let pass = 0; pass < 3; pass++) {
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));
      canvas.width = width;
      canvas.height = height;

      ctx.fillStyle = "#121215";
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      const firstWebp = canvas.toDataURL("image/webp", qualities[0]);
      const supportsWebp = firstWebp.startsWith("data:image/webp");
      const mimeType = supportsWebp ? "image/webp" : "image/jpeg";

      result = supportsWebp
        ? firstWebp
        : canvas.toDataURL(mimeType, qualities[0]);

      if (result.length <= TARGET_DATA_URL_CHARS) {
        return { dataUrl: result, sizeKB: formatDataUrlKB(result) };
      }

      for (let i = 1; i < qualities.length; i++) {
        result = canvas.toDataURL(mimeType, qualities[i]);
        if (result.length <= TARGET_DATA_URL_CHARS) {
          return { dataUrl: result, sizeKB: formatDataUrlKB(result) };
        }
      }

      scale *= 0.75;
    }

    if (result && result.length <= HARD_MAX_DATA_URL_CHARS) {
      return { dataUrl: result, sizeKB: formatDataUrlKB(result) };
    }

    throw new Error(
      "Gambar masih terlalu besar setelah dikompres. Coba crop atau pilih gambar lain."
    );
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function extractImageFromClipboard(
  e: React.ClipboardEvent<HTMLElement>
): File | null {
  const items = e.clipboardData?.items;
  if (items) {
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.kind === "file" && item.type.startsWith("image/")) {
        return item.getAsFile();
      }
    }
  }
  const files = e.clipboardData?.files;
  if (files && files.length > 0 && files[0].type.startsWith("image/")) {
    return files[0];
  }
  return null;
}

function useImageUpload({
  maxWidth,
  maxHeight,
  onSelectDataUrl,
  onToast,
}: {
  maxWidth: number;
  maxHeight: number;
  onSelectDataUrl: (dataUrl: string) => void;
  onToast?: (msg: string) => void;
}) {
  const requestIdRef = useRef(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState("");
  const [sizeKB, setSizeKB] = useState<number | null>(null);

  const processFile = async (file: File | null | undefined) => {
    if (!file) return;
    const reqId = ++requestIdRef.current;
    setError("");
    setIsProcessing(true);
    try {
      const compressed = await compressImageToDataUrl(
        file,
        maxWidth,
        maxHeight
      );
      if (reqId !== requestIdRef.current) return;
      onSelectDataUrl(compressed.dataUrl);
      setSizeKB(compressed.sizeKB);
      onToast?.(`Foto siap disimpan (${compressed.sizeKB} KB).`);
    } catch (err) {
      if (reqId !== requestIdRef.current) return;
      const msg =
        err instanceof Error ? err.message : "Gagal memproses gambar.";
      setError(msg);
      onToast?.(msg);
    } finally {
      if (reqId === requestIdRef.current) {
        setIsProcessing(false);
      }
    }
  };

  const clearMeta = () => {
    requestIdRef.current += 1;
    setIsProcessing(false);
    setError("");
    setSizeKB(null);
  };

  return { isProcessing, error, sizeKB, processFile, clearMeta };
}

function ImageUploadField({
  label,
  value,
  isProcessing,
  error,
  sizeKB,
  onFileSelect,
  onClear,
}: {
  label: string;
  value: string;
  isProcessing: boolean;
  error: string;
  sizeKB: number | null;
  onFileSelect: (file: File) => Promise<void> | void;
  onClear: () => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [failedSrc, setFailedSrc] = useState("");

  const isDataUrl = value.startsWith("data:image/");
  const displaySizeKB = sizeKB ?? (isDataUrl ? formatDataUrlKB(value) : null);
  const hasPreview = Boolean(value.trim()) && failedSrc !== value;

  return (
    <div className="space-y-2">
      <label className="block text-xs font-medium text-silver">{label}</label>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const picked = e.target.files?.[0];
          if (picked && !isProcessing) {
            setFailedSrc("");
            void onFileSelect(picked);
          }
          e.target.value = "";
        }}
      />

      {/* Area Klik / Drag & Drop / Paste Langsung */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => !isProcessing && fileInputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (!isProcessing) fileInputRef.current?.click();
          }
        }}
        onDragEnter={(e) => {
          e.preventDefault();
          if (!isProcessing) setIsDragging(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!isProcessing && !isDragging) setIsDragging(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setIsDragging(false);
          }
        }}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          if (isProcessing) return;
          const dropped = e.dataTransfer.files?.[0];
          if (dropped) {
            setFailedSrc("");
            void onFileSelect(dropped);
          }
        }}
        className={`relative rounded-2xl border border-dashed transition-all cursor-pointer overflow-hidden focus:outline-none focus:border-silver ${
          isDragging
            ? "border-emerald-400 bg-emerald-400/10"
            : "border-white/20 bg-obsidian hover:border-white/40"
        }`}
      >
        {isProcessing ? (
          <div className="py-10 px-4 flex flex-col items-center justify-center gap-2 text-center">
            <Loader2 className="w-6 h-6 text-silver animate-spin" />
            <p className="text-xs font-medium text-white">
              Mengompres gambar otomatis...
            </p>
            <p className="text-[11px] text-muted">
              Menyesuaikan ukuran agar ringan &amp; aman di database
            </p>
          </div>
        ) : hasPreview ? (
          <div className="relative">
            <div className="relative aspect-[16/9] w-full bg-black/40 overflow-hidden">
              <NextImage
                src={value}
                alt="Preview gambar"
                fill
                unoptimized
                sizes="(max-width: 768px) 100vw, 600px"
                onError={() => setFailedSrc(value)}
                className="object-cover"
              />
            </div>
            <div className="px-3 py-2.5 bg-obsidian/95 border-t border-white/10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="text-[11px] text-silver truncate">
                  {isDataUrl
                    ? `File siap disimpan (${displaySizeKB} KB)`
                    : "Gambar tersimpan"}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] text-white font-medium flex items-center gap-1 transition-colors"
                >
                  <Upload className="w-3 h-3" />
                  <span>Ganti</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setFailedSrc("");
                    onClear();
                  }}
                  className="p-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/30 text-red-300 transition-colors"
                  title="Hapus gambar"
                  aria-label="Hapus gambar"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="py-7 px-4 flex flex-col items-center justify-center gap-2 text-center">
            <div className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center">
              <ImagePlus className="w-5 h-5 text-silver" />
            </div>
            <div>
              <p className="text-xs font-medium text-white">
                Klik pilih foto, seret file ke sini, atau tekan{" "}
                <kbd className="px-1.5 py-0.5 rounded bg-white/10 border border-white/15 text-[10px]">
                  Ctrl+V
                </kbd>
              </p>
              <p className="text-[11px] text-muted mt-0.5">
                JPG, PNG, atau WEBP • Otomatis dikompres agar ringan
              </p>
            </div>
          </div>
        )}
      </div>

      {error && (
        <p className="text-xs text-red-400 flex items-center gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

/* MODAL 0: LOGIN MEMBER DENGAN VERIFIKASI SERVER (KOSONG & ANTI-AUTOFILL) */
export function TokenModal({
  isOpen,
  onClose,
  onSuccess,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (fbCreds?: { email: string; password: string }) => void;
}) {
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleClose = () => {
    setPasscode("");
    setError("");
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    const cleanPasscode = passcode.trim();
    if (!cleanPasscode) {
      setError("Sandi wajib diisi.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/member-auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode: cleanPasscode }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        authenticated?: boolean;
        error?: string;
        fbEmail?: string;
        fbPassword?: string;
      };

      if (res.ok && data.authenticated) {
        setPasscode("");
        // CATATAN: Ke depannya ganti fbEmail/fbPassword dengan custom token dari Firebase Admin SDK.
        onSuccess(
          data.fbEmail && data.fbPassword
            ? { email: data.fbEmail, password: data.fbPassword }
            : undefined
        );
      } else {
        setError(data.error || "Sandi salah. Akses ditolak.");
      }
    } catch {
      setError("Gagal terhubung ke server verifikasi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="bg-graphite rounded-3xl max-w-sm w-full p-6 md:p-8 border border-white/15 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <div>
            <span className="text-[11px] uppercase tracking-widest text-chrome font-semibold">
              Member Gate
            </span>
            <h3 className="font-serif font-semibold text-2xl text-white mt-0.5">
              Sandi Member CS
            </h3>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Tutup modal sandi member"
            className="p-2 rounded-full hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5 text-muted" />
          </button>
        </div>

        <p className="text-xs text-muted leading-relaxed mb-5">
          Masukkan{" "}
          <strong className="text-white font-medium">
            Sandi Internal Club
          </strong>{" "}
          untuk membuka akses kelola Showroom dan Event.
        </p>

        <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-silver mb-1.5">
              Sandi Club *
            </label>
            <input
              type="password"
              name="courtsy_secret_gate_input"
              id="courtsy_secret_gate_input"
              required
              autoFocus
              disabled={loading}
              value={passcode}
              onChange={(e) => {
                setPasscode(e.target.value);
                if (error) setError("");
              }}
              placeholder=""
              autoComplete="new-password"
              data-lpignore="true"
              data-form-type="other"
              className="w-full px-4 py-3 rounded-xl bg-obsidian border border-white/15 text-sm text-white tracking-widest focus:outline-none focus:border-silver disabled:opacity-50"
            />
            {error && (
              <p className="text-xs text-red-400 mt-1.5 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{error}</span>
              </p>
            )}
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2.5 rounded-full text-xs font-medium text-muted hover:text-white"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 rounded-full bg-zinc-200 hover:bg-white text-black font-bold text-xs transition-colors flex items-center gap-2 disabled:opacity-50"
            >
              <Unlock className="w-3.5 h-3.5" />
              <span>{loading ? "Memeriksa..." : "Masuk"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* MODAL 1: TAMBAH / EDIT UNIT MOBIL ATAU AKUN CPM 2 */
export function UnitModal({
  isOpen,
  unitToEdit,
  onClose,
  onSave,
  onToast,
}: {
  isOpen: boolean;
  unitToEdit: CarUnit | null;
  onClose: () => void;
  onSave: (
    unit: Omit<CarUnit, "id" | "status">,
    existingId?: string
  ) => Promise<void> | void;
  onToast: (msg: string) => void;
}) {
  const [listingType, setListingType] = useState<ListingType>(
    unitToEdit?.listingType || "unit"
  );
  const [name, setName] = useState(unitToEdit?.name || "");
  const [seller, setSeller] = useState(unitToEdit?.seller || "CS • ");
  const [sellerWa, setSellerWa] = useState(unitToEdit?.sellerWa || "");
  const [waError, setWaError] = useState("");
  const [price, setPrice] = useState(unitToEdit?.price || "");
  const [specs, setSpecs] = useState(unitToEdit?.specs || "");
  const [livery, setLivery] = useState(
    unitToEdit?.livery && unitToEdit.livery !== "Koleksi Lengkap"
      ? unitToEdit.livery
      : "Clean OEM+"
  );
  const [image, setImage] = useState(unitToEdit?.image || "");
  const [notes, setNotes] = useState(unitToEdit?.notes || "");
  const [isSaving, setIsSaving] = useState(false);

  const imageUpload = useImageUpload({
    maxWidth: 1000,
    maxHeight: 750,
    onSelectDataUrl: (dataUrl) => setImage(dataUrl),
    onToast,
  });

  if (!isOpen) return null;

  const cleanPreviewWa = normalizeWaNumber(sellerWa);

  const handleModalPaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    if (imageUpload.isProcessing) return;
    const pastedFile = extractImageFromClipboard(e);
    if (pastedFile) {
      e.preventDefault();
      void imageUpload.processFile(pastedFile);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (imageUpload.isProcessing || isSaving) return;

    const cleanName = name.trim();
    const cleanSeller = seller.trim();
    const cleanPrice = price.trim();
    const cleanSpecs = specs.trim();
    const normalizedWa = normalizeWaNumber(sellerWa.trim());

    if (
      !cleanName ||
      !cleanSeller ||
      cleanSeller === "CS •" ||
      !cleanPrice ||
      !cleanSpecs
    ) {
      onToast("Pastikan nama, seller, harga, dan spesifikasi terisi lengkap.");
      return;
    }

    if (normalizedWa.length < 9) {
      setWaError(
        "Nomor WA seller wajib diisi dengan benar (minimal 9 digit, contoh: 0812xxx atau 62812xxx)."
      );
      return;
    }

    const fallbackImage = `https://placehold.co/800x500/1D1D22/E2E4E9?text=${encodeURIComponent(
      cleanName || "COURTESY STANCE"
    )}`;

    setIsSaving(true);
    try {
      await onSave(
        {
          listingType,
          name: cleanName,
          seller: cleanSeller,
          sellerWa: normalizedWa,
          price: cleanPrice,
          specs: cleanSpecs,
          livery: listingType === "akun" ? "Koleksi Lengkap" : livery,
          image: image.trim() || fallbackImage,
          notes: notes.trim(),
        },
        unitToEdit?.id
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      onPaste={handleModalPaste}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
    >
      <div className="bg-graphite rounded-3xl max-w-lg w-full p-6 md:p-8 border border-white/15 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <span className="text-[11px] uppercase tracking-widest text-chrome font-semibold">
              Showroom Manager
            </span>
            <h3 className="font-serif font-semibold text-2xl text-white mt-0.5">
              {unitToEdit ? "Edit Data Postingan" : "Post Jualan Baru"}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal postingan"
            className="p-2 rounded-full hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5 text-muted" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-silver mb-1.5">
              Jenis Jualan *
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setListingType("unit");
                  if (livery === "Koleksi Lengkap") setLivery("Clean OEM+");
                }}
                className={`py-2.5 px-4 rounded-xl border text-xs flex items-center justify-center gap-2 transition-all ${
                  listingType === "unit"
                    ? "bg-zinc-200 text-black font-bold border-white"
                    : "bg-obsidian text-muted font-medium border-white/15 hover:text-white"
                }`}
              >
                <Car className="w-4 h-4" />
                <span>Unit Mobil</span>
              </button>
              <button
                type="button"
                onClick={() => setListingType("akun")}
                className={`py-2.5 px-4 rounded-xl border text-xs flex items-center justify-center gap-2 transition-all ${
                  listingType === "akun"
                    ? "bg-zinc-200 text-black font-bold border-white"
                    : "bg-obsidian text-muted font-medium border-white/15 hover:text-white"
                }`}
              >
                <UserCheck className="w-4 h-4" />
                <span>Jual Akun CPM 2</span>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-silver mb-1.5">
              {listingType === "akun"
                ? "Judul Akun *"
                : "Nama Mobil / Base Unit *"}
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={
                listingType === "akun"
                  ? "Contoh: Akun Sultan CPM 2 (50M Coin + 70 Mobil)"
                  : "Contoh: BMW M3 G81 Touring / Nissan Silvia S15"
              }
              className="w-full px-4 py-2.5 rounded-xl bg-obsidian border border-white/15 text-sm text-white focus:outline-none focus:border-silver"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-silver mb-1.5">
                Nama Member (Seller) *
              </label>
              <input
                type="text"
                required
                value={seller}
                onChange={(e) => setSeller(e.target.value)}
                placeholder="Contoh: CS • Arkan"
                className="w-full px-4 py-2.5 rounded-xl bg-obsidian border border-white/15 text-sm text-white focus:outline-none focus:border-silver"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-silver mb-1.5">
                Harga / Mahar *
              </label>
              <input
                type="text"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="Contoh: Rp 35.000 / 25M In-Game"
                className="w-full px-4 py-2.5 rounded-xl bg-obsidian border border-white/15 text-sm text-white focus:outline-none focus:border-silver"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-silver mb-1.5">
                {listingType === "akun"
                  ? "Spek Akun (Coin / Jumlah Mobil) *"
                  : "Spesifikasi Mesin / Tune *"}
              </label>
              <input
                type="text"
                required
                value={specs}
                onChange={(e) => setSpecs(e.target.value)}
                placeholder={
                  listingType === "akun"
                    ? "Contoh: 50M Coin • Full Unlock"
                    : "Contoh: 1695 HP • Static Fitment"
                }
                className="w-full px-4 py-2.5 rounded-xl bg-obsidian border border-white/15 text-sm text-white focus:outline-none focus:border-silver"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-silver mb-1.5">
                Nomor WhatsApp Seller *
              </label>
              <input
                type="tel"
                required
                value={sellerWa}
                onChange={(e) => {
                  setSellerWa(e.target.value);
                  if (waError) setWaError("");
                }}
                placeholder="0812xxx atau 62812xxx"
                className="w-full px-4 py-2.5 rounded-xl bg-obsidian border border-white/15 text-sm text-white focus:outline-none focus:border-silver"
              />
            </div>
          </div>

          {waError ? (
            <p className="text-xs text-red-400 flex items-center gap-1.5 -mt-2">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{waError}</span>
            </p>
          ) : (
            <p className="text-[11px] text-muted flex items-center gap-1.5 -mt-2">
              <MessageCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>
                {cleanPreviewWa.length >= 9
                  ? `Order unit ini langsung masuk ke WA: ${cleanPreviewWa}`
                  : "Setiap seller isi nomor WA sendiri agar pembeli langsung terhubung ke pemilik unit."}
              </span>
            </p>
          )}

          {listingType === "unit" && (
            <div>
              <label className="block text-xs font-medium text-silver mb-1.5">
                Kategori Livery
              </label>
              <select
                value={livery}
                onChange={(e) => setLivery(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-obsidian border border-white/15 text-sm text-white focus:outline-none focus:border-silver"
              >
                <option value="Clean OEM+">Clean OEM+</option>
                <option value="Bespoke Livery">Bespoke Livery</option>
                <option value="Full Replica">Full Replica</option>
                <option value="Itasha / Art">Itasha / Art</option>
              </select>
            </div>
          )}

          <ImageUploadField
            label="Foto Unit / Akun (Upload File atau Tempel Ctrl+V)"
            value={image}
            isProcessing={imageUpload.isProcessing}
            error={imageUpload.error}
            sizeKB={imageUpload.sizeKB}
            onFileSelect={imageUpload.processFile}
            onClear={() => {
              imageUpload.clearMeta();
              setImage("");
            }}
          />

          <div>
            <label className="block text-xs font-medium text-silver mb-1.5">
              Catatan Singkat &amp; ID CPM 2 Seller
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contoh: ID CPM2: 8829104 • Fitment sudah rapi, siap rekber admin CS..."
              className="w-full px-4 py-2.5 rounded-xl bg-obsidian border border-white/15 text-sm text-white focus:outline-none focus:border-silver"
            />
          </div>

          <div className="pt-3 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-full text-xs font-medium text-muted hover:text-white"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={imageUpload.isProcessing || isSaving}
              className="px-6 py-2.5 rounded-full bg-zinc-200 hover:bg-white text-black font-bold text-xs transition-colors disabled:opacity-50"
            >
              {imageUpload.isProcessing
                ? "Memproses Foto..."
                : isSaving
                ? "Menyimpan..."
                : "Simpan ke Showroom"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* MODAL 2: TAMBAH / EDIT EVENT CLUB (KHUSUS MEMBER) */
export function EventModal({
  isOpen,
  eventData,
  onClose,
  onSave,
  onToast,
}: {
  isOpen: boolean;
  eventData: ClubEvent;
  onClose: () => void;
  onSave: (updatedEvent: ClubEvent) => Promise<void> | void;
  onToast?: (msg: string) => void;
}) {
  const [title, setTitle] = useState(eventData.title);
  const [subtitle, setSubtitle] = useState(eventData.subtitle);
  const [date, setDate] = useState(eventData.date);
  const [location, setLocation] = useState(eventData.location);
  const [slots, setSlots] = useState(eventData.slots);
  const [description, setDescription] = useState(eventData.description);
  const [bannerImage, setBannerImage] = useState(eventData.bannerImage);
  const [picWa, setPicWa] = useState(eventData.picWa || "");
  const [picWaError, setPicWaError] = useState("");
  const [registrationLink, setRegistrationLink] = useState(
    eventData.registrationLink || ""
  );
  const [linkError, setLinkError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const imageUpload = useImageUpload({
    maxWidth: 1200,
    maxHeight: 800,
    onSelectDataUrl: (dataUrl) => setBannerImage(dataUrl),
    onToast,
  });

  if (!isOpen) return null;

  const handleModalPaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    if (imageUpload.isProcessing) return;
    const pastedFile = extractImageFromClipboard(e);
    if (pastedFile) {
      e.preventDefault();
      void imageUpload.processFile(pastedFile);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (imageUpload.isProcessing || isSaving) return;

    const cleanTitle = title.trim();
    const cleanSubtitle = subtitle.trim();
    const cleanDate = date.trim();
    const cleanLocation = location.trim();
    const cleanSlots = slots.trim();
    const cleanDescription = description.trim();
    const rawPicWa = picWa.trim();
    const cleanPicWa = rawPicWa ? normalizeWaNumber(rawPicWa) : "";
    const cleanLink = registrationLink.trim();

    if (
      !cleanTitle ||
      !cleanSubtitle ||
      !cleanDate ||
      !cleanLocation ||
      !cleanSlots ||
      !cleanDescription
    ) {
      onToast?.("Pastikan semua kolom wajib event sudah terisi.");
      return;
    }

    if (rawPicWa && cleanPicWa.length < 9) {
      setPicWaError(
        "Nomor WA panitia minimal 9 digit (contoh: 0812xxx atau 62812xxx)."
      );
      return;
    }

    if (cleanLink && !/^https?:\/\//i.test(cleanLink)) {
      setLinkError("Link form harus diawali http:// atau https://.");
      return;
    }

    setIsSaving(true);
    try {
      await onSave({
        isActive: true,
        title: cleanTitle,
        subtitle: cleanSubtitle,
        date: cleanDate,
        location: cleanLocation,
        slots: cleanSlots,
        description: cleanDescription,
        bannerImage:
          bannerImage.trim() ||
          "https://images.unsplash.com/photo-1511919884226-fd3cad34687c?auto=format&fit=crop&w=1200&q=80",
        picWa: cleanPicWa,
        registrationLink: cleanLink,
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      onPaste={handleModalPaste}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
    >
      <div className="bg-graphite rounded-3xl max-w-lg w-full p-6 md:p-8 border border-white/15 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <span className="text-[11px] uppercase tracking-widest text-chrome font-semibold">
              Event Manager
            </span>
            <h3 className="font-serif font-semibold text-2xl text-white mt-0.5">
              Publikasikan / Edit Event
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal event"
            className="p-2 rounded-full hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5 text-muted" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-silver mb-1.5">
              Judul Event Utama *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: COURTESY MIDNIGHT RUN VOL. 05"
              className="w-full px-4 py-2.5 rounded-xl bg-obsidian border border-white/15 text-sm text-white focus:outline-none focus:border-silver"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-silver mb-1.5">
                Sub-judul / Kategori *
              </label>
              <input
                type="text"
                required
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Contoh: Stance Meet & Rolling Shot"
                className="w-full px-4 py-2.5 rounded-xl bg-obsidian border border-white/15 text-sm text-white focus:outline-none focus:border-silver"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-silver mb-1.5">
                Jadwal &amp; Jam *
              </label>
              <input
                type="text"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                placeholder="Contoh: Sabtu, 21.00 WIB"
                className="w-full px-4 py-2.5 rounded-xl bg-obsidian border border-white/15 text-sm text-white focus:outline-none focus:border-silver"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-silver mb-1.5">
                Lokasi / Map CPM 2 *
              </label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Contoh: Server Indo • Highway"
                className="w-full px-4 py-2.5 rounded-xl bg-obsidian border border-white/15 text-sm text-white focus:outline-none focus:border-silver"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-silver mb-1.5">
                Kuota / Syarat Mobil *
              </label>
              <input
                type="text"
                required
                value={slots}
                onChange={(e) => setSlots(e.target.value)}
                placeholder="Contoh: 30 Slot • Clean Stance"
                className="w-full px-4 py-2.5 rounded-xl bg-obsidian border border-white/15 text-sm text-white focus:outline-none focus:border-silver"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-silver mb-1.5">
              Deskripsi Singkat Event *
            </label>
            <textarea
              rows={2}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Jelaskan alur acara, dresscode mobil, atau hadiah..."
              className="w-full px-4 py-2.5 rounded-xl bg-obsidian border border-white/15 text-sm text-white focus:outline-none focus:border-silver"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-silver mb-1.5">
                WA Panitia Event (Opsional)
              </label>
              <input
                type="tel"
                value={picWa}
                onChange={(e) => {
                  setPicWa(e.target.value);
                  if (picWaError) setPicWaError("");
                }}
                placeholder="62812xxx (Kosong = WA Admin CS)"
                className="w-full px-4 py-2.5 rounded-xl bg-obsidian border border-white/15 text-sm text-white focus:outline-none focus:border-silver"
              />
              {picWaError && (
                <p className="text-xs text-red-400 mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{picWaError}</span>
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs font-medium text-silver mb-1.5">
                Link Form Luar (Opsional)
              </label>
              <input
                type="url"
                value={registrationLink}
                onChange={(e) => {
                  setRegistrationLink(e.target.value);
                  if (linkError) setLinkError("");
                }}
                placeholder="https://forms.gle/... (Kosong = via WA)"
                className="w-full px-4 py-2.5 rounded-xl bg-obsidian border border-white/15 text-sm text-white focus:outline-none focus:border-silver"
              />
              {linkError && (
                <p className="text-xs text-red-400 mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{linkError}</span>
                </p>
              )}
            </div>
          </div>

          <ImageUploadField
            label="Poster / Banner Event (Upload File atau Tempel Ctrl+V)"
            value={bannerImage}
            isProcessing={imageUpload.isProcessing}
            error={imageUpload.error}
            sizeKB={imageUpload.sizeKB}
            onFileSelect={imageUpload.processFile}
            onClear={() => {
              imageUpload.clearMeta();
              setBannerImage("");
            }}
          />

          <div className="pt-3 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-full text-xs font-medium text-muted hover:text-white"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={imageUpload.isProcessing || isSaving}
              className="px-6 py-2.5 rounded-full bg-zinc-200 hover:bg-white text-black font-bold text-xs transition-colors disabled:opacity-50"
            >
              {imageUpload.isProcessing
                ? "Memproses Poster..."
                : isSaving
                ? "Menyimpan..."
                : "Tampilkan Event di Website"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}