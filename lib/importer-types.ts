export type Importer = {
  id: string;
  name_ar: string;
  name_en: string | null;
  description_ar: string;
  description_en: string | null;
  specialties_ar: string;
  specialties_en: string | null;
  images: string[];
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  website: string | null;
  is_active: boolean;
  is_pinned: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type ImporterInput = {
  id?: string;
  name_ar: string;
  name_en?: string | null;
  description_ar: string;
  description_en?: string | null;
  specialties_ar: string;
  specialties_en?: string | null;
  images?: string[];
  phone?: string | null;
  whatsapp?: string | null;
  email?: string | null;
  website?: string | null;
  is_active?: boolean;
  is_pinned?: boolean;
  sort_order?: number;
};

export type ImporterOrderStatus =
  | "new"
  | "in_progress"
  | "contacted"
  | "completed"
  | "cancelled";

export type ImporterOrder = {
  id: string;
  importer_id: string | null;
  importer_name: string;
  trader_id: string | null;
  trader_name: string;
  trader_phone: string;
  trader_whatsapp: string | null;
  trader_email: string | null;
  items_description: string;
  quantity_notes: string | null;
  status: ImporterOrderStatus;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
};
