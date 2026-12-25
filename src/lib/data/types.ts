export type ProductCategory =
  | 'prints-frames'
  | 'drinkware'
  | 'apparel-carry'
  | 'desk-objects';

export type ModelType =
  | 'framed-print'
  | 'mug'
  | 'mason-jar'
  | 'bottle'
  | 'tote-bag'
  | 't-shirt'
  | 'keychain';

export type ProductOrientation = 'portrait' | 'landscape' | 'square' | 'object';

export type ProductTone = 'warm' | 'monochrome' | 'architectural' | 'vibrant';

export type ProductEventType =
  | 'view'
  | 'linger'
  | 'whatsapp_click'
  | 'call_click'
  | 'inquiry_submit';

export type InquiryStatus = 'new' | 'contacted' | 'archived';

export interface ProductVariant {
  id: string;
  name: string;
  color_hex?: string;
  image_url?: string;
  price_inr?: number | null;
}

export interface Product {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  category: ProductCategory;
  product_type: string;
  has_subtype: boolean;
  product_subtype: string;
  model_type: ModelType;
  model_url?: string;
  model_print_aspect?: number | null;
  is_3d_enabled: boolean;
  has_variants: boolean;
  variant_type: string;
  variants: ProductVariant[];
  starting_price_inr: number;
  dimensions: string;
  material_spec: string;
  finishes: string[];
  orientation: ProductOrientation;
  tone: ProductTone;
  image_url: string;
  gallery_urls: string[];
  is_featured: boolean;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProductInput {
  slug?: string;
  title: string;
  subtitle: string;
  description: string;
  category: ProductCategory;
  product_type?: string;
  has_subtype?: boolean;
  product_subtype?: string;
  model_type: ModelType;
  model_url?: string;
  model_print_aspect?: number | null;
  is_3d_enabled?: boolean;
  has_variants?: boolean;
  variant_type?: string;
  variants?: ProductVariant[];
  starting_price_inr: number;
  dimensions: string;
  material_spec: string;
  finishes: string[];
  orientation: ProductOrientation;
  tone: ProductTone;
  image_url: string;
  gallery_urls: string[];
  is_featured: boolean;
  is_published: boolean;
}

export interface ProductEvent {
  id: string;
  product_id: string;
  session_id: string;
  event_type: ProductEventType;
  duration_seconds: number;
  created_at: string;
}

export interface ProductAnalyticsItem {
  product_id: string;
  title: string;
  slug: string;
  category: ProductCategory;
  product_type: string;
  product_subtype: string;
  model_type: ModelType;
  image_url: string;
  is_published: boolean;
  views: number;
  unique_sessions: number;
  total_linger_seconds: number;
  avg_linger_seconds: number;
  whatsapp_clicks: number;
  call_clicks: number;
  inquiries_count: number;
  contact_clicks: number;
  last_visited_at: string | null;
}

export interface AnalyticsOverview {
  total_views: number;
  total_linger_seconds: number;
  avg_linger_seconds: number;
  total_contact_clicks: number;
  published_products: number;
  total_products: number;
  new_inquiries: number;
  storage_mode: 'supabase' | 'local';
  schema_pending?: boolean;
  products: ProductAnalyticsItem[];
}

export interface Inquiry {
  id: string;
  product_id: string | null;
  product_title: string | null;
  customer_name: string;
  customer_contact: string;
  preferred_finish: string | null;
  message: string;
  status: InquiryStatus;
  created_at: string;
}

export interface InquiryInput {
  product_id?: string | null;
  product_title?: string | null;
  customer_name: string;
  customer_contact: string;
  preferred_finish?: string | null;
  message: string;
}

export interface StudioSettings {
  id: string;
  studio_name: string;
  tagline: string;
  phone: string;
  whatsapp_number: string;
  email: string;
  address: string;
  hours: string;
  maps_url: string;
  instagram_url: string;
  instagram_handle: string;
  updated_at: string;
}

export interface LocalDatabase {
  products: Product[];
  events: ProductEvent[];
  inquiries: Inquiry[];
  settings: StudioSettings;
}
