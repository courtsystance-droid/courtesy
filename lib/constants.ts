import { CarUnit, ClubEvent } from "@/types/courtsy";

// Isi nomor WhatsApp khusus Admin COURTESY (format 628xxx tanpa + atau spasi).
// Catatan: nilai ini tampil publik di sisi klien, hindari memakai nomor pribadi sensitif.
export const ADMIN_WHATSAPP = "62895327760002";

export const DEFAULT_EVENT: ClubEvent = {
  // Ubah ke false jika tidak ingin banner contoh muncul sesaat sebelum data Firestore termuat
  isActive: true,
  title: "COURTESY MIDNIGHT RUN & STANCE MEET VOL. 04",
  subtitle: "Official Club Gathering & Rolling Shot Session",
  date: "Sabtu, 21.00 WIB — Selesai",
  location: "Server Indo • City & Highway",
  slots: "Terbatas 30 Mobil • Clean Fitment",
  description:
    "Kumpul santai, sesi foto line-up bersama tim media Courtesy, serta konvoi malam melintasi rute tol kota. Terbuka untuk member dan tamu undangan dengan konsep mobil bersih.",
  bannerImage:
    "https://images.unsplash.com/photo-1511919884226-fd3cad34687c?auto=format&fit=crop&w=1200&q=80",
  picWa: "",
  registrationLink: "",
};

// Catatan: jika data ini disalin manual ke Firestore, tambahkan field `createdAt` (number)
// agar ikut muncul di query orderBy("createdAt", "desc") pada app/page.tsx.
export const DEFAULT_UNITS: CarUnit[] = [
  {
    id: "unit-1",
    listingType: "unit",
    name: "BMW M3 G81 Touring",
    seller: "CS • Arkan",
    sellerWa: "",
    price: "Rp 35.000 / 25M In-Game",
    specs: "1695 HP • Static Fitment",
    livery: "Clean OEM+",
    status: "available",
    image:
      "https://images.unsplash.com/photo-1617531653332-bd46c24f2068?auto=format&fit=crop&w=900&q=80",
    notes:
      "ID CPM2: 8829104 • Suspensi sudah disetel rapat tanpa gesrot, velg BBS LM custom.",
  },
  {
    id: "unit-2",
    listingType: "unit",
    name: "Porsche 911 GT3 (992)",
    seller: "CS • Kevin",
    sellerWa: "",
    price: "Rp 50.000 / 40M In-Game",
    specs: "1695 HP • Track Stance",
    livery: "Bespoke Livery",
    status: "available",
    image:
      "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=900&q=80",
    notes:
      "Detail karbon kap mesin & wing rapi, siap dipakai car meet maupun rolling.",
  },
  {
    id: "akun-1",
    listingType: "akun",
    name: "Akun Kolektor CPM 2 (65 Mobil + 50M Coin)",
    seller: "CS • Reyhan",
    sellerWa: "",
    price: "Rp 150.000 (Nego Halus)",
    specs: "50M Coin • Full Unlock",
    livery: "Koleksi Lengkap",
    status: "available",
    image:
      "https://images.unsplash.com/photo-1544636331-e26879cd4d9b?auto=format&fit=crop&w=900&q=80",
    notes:
      "Akun aman tangan pertama, isi garasi mayoritas mobil stance & livery rapi siap pakai.",
  },
];

// Tidak lagi dipakai oleh komponen yang sudah discan; aman dihapus jika tidak diimpor file lain.
export const PRESET_IMAGES = [
  {
    label: "BMW M-Series",
    url: "https://images.unsplash.com/photo-1617531653332-bd46c24f2068?auto=format&fit=crop&w=900&q=80",
  },
  {
    label: "Porsche GT3",
    url: "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=900&q=80",
  },
  {
    label: "JDM Silvia / GTR",
    url: "https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=900&q=80",
  },
  {
    label: "Mercedes AMG",
    url: "https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=900&q=80",
  },
];