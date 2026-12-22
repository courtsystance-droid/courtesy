export type ListingType = "unit" | "akun";
export type UnitStatus = "available" | "sold";
export type FilterStatus = "all" | UnitStatus | "akun";

export interface CarUnit {
  id: string;
  listingType: ListingType;
  name: string;
  seller: string;
  sellerWa?: string;
  price: string;
  specs: string;
  livery: string;
  status: UnitStatus;
  image: string;
  notes?: string;
  createdAt?: number;
}

export type CarUnitPayload = Omit<CarUnit, "id" | "status" | "createdAt">;

export interface ClubEvent {
  isActive: boolean;
  title: string;
  subtitle: string;
  date: string;
  location: string;
  slots: string;
  description: string;
  bannerImage: string;
  picWa?: string;
  registrationLink?: string;
}

export interface ToastItem {
  id: number;
  message: string;
}