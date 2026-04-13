export type UserRole = "buyer" | "photographer" | "admin";
export type UserStatus = "active" | "pending" | "banned";
export type PhotoStatus = "pending" | "approved" | "rejected";
export type LicenseType = "personal" | "editorial" | "commercial" | "exclusive";

export interface Profile {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  username: string | null;
  cover_url: string | null;
  role: UserRole;
  status: UserStatus;
  bio: string | null;
  location: string | null;
  species_tags: string[] | null;
  gear_list: string | null;
  portfolio_url: string | null;
  total_sales: number;
  total_earnings: number;
  followers_count: number;
  following_count: number;
  rating: number;
  awards: string[] | null;
  publications: string[] | null;
  instagram_url: string | null;
  twitter_url: string | null;
  website_url: string | null;
  created_at: string;
}

export interface DbPhoto {
  id: string;
  photographer_id: string;
  title: string;
  description: string | null;
  location: string | null;
  species_tags: string[] | null;
  preview_path: string;
  original_path: string;
  width: number | null;
  height: number | null;
  file_size_bytes: number | null;
  format: string | null;
  status: PhotoStatus;
  rejection_reason: string | null;
  is_exclusive_sold: boolean;
  license_personal: boolean;
  price_personal: number | null;
  license_editorial: boolean;
  price_editorial: number | null;
  license_commercial: boolean;
  price_commercial: number | null;
  license_exclusive: boolean;
  price_exclusive: number | null;
  print_enabled: boolean;
  print_products: Record<string, number>; // product_type → markup USD
  views_count: number;
  likes_count: number;
  downloads_count: number;
  created_at: string;
  updated_at: string;
}

export interface DbPhotoWithPhotographer extends DbPhoto {
  photographer: Profile;
}

export interface Purchase {
  id: string;
  buyer_id: string;
  photo_id: string;
  license_type: LicenseType;
  amount_paid: number;
  photographer_earnings: number;
  platform_fee: number;
  stripe_payment_intent: string | null;
  created_at: string;
}

/** Lightweight display type used in grids/cards */
export interface Photo {
  id: number | string;
  src: string;
  title: string;
  price: number;
  likes: number;
  views: string;
  species: string;
  license: "Commercial" | "Editorial" | "Personal" | "Exclusive";
  aspectClass: string;
  featured?: boolean;
}

export interface SignUpBuyerData {
  flow: "buyer";
  full_name: string;
  email: string;
  password: string;
}

export interface SignUpPhotographerData {
  flow: "photographer";
  full_name: string;
  email: string;
  password: string;
  bio: string;
  portfolio_url: string;
  location: string;
  species_tags: string[];
  gear_list: string;
}

export type SignUpData = SignUpBuyerData | SignUpPhotographerData;

export type PrintProductType = "poster" | "canvas" | "mug" | "tshirt" | "phone_case";
export type PrintOrderStatus =
  | "pending_payment" | "paid" | "pending_fulfillment"
  | "printing" | "shipped" | "delivered" | "cancelled";

export interface PrintOrder {
  id: string;
  buyer_id: string;
  photo_id: string;
  photographer_id: string;
  product_type: PrintProductType;
  size: string;
  color: string | null;
  printful_variant_id: number | null;
  printful_order_id: string | null;
  printful_external_id: string | null;
  status: PrintOrderStatus;
  tracking_number: string | null;
  tracking_url: string | null;
  selling_price: number;
  printful_cost: number;
  photographer_earnings: number;
  platform_fee: number;
  shipping_name: string;
  shipping_address_1: string;
  shipping_address_2: string | null;
  shipping_city: string;
  shipping_state_code: string | null;
  shipping_country_code: string;
  shipping_zip: string;
  stripe_payment_intent: string | null;
  created_at: string;
  updated_at: string;
}

export interface PrintOrderWithPhoto extends PrintOrder {
  photo: Pick<DbPhoto, "id" | "title" | "preview_path">;
}

export type ArticleType = "guide" | "story" | "technique" | "gear" | "conservation" | "news";
export type ArticleStatus = "draft" | "published";

export interface Article {
  id: string;
  author_id: string;
  title: string;
  slug: string;
  cover_image_url: string | null;
  content: Record<string, unknown>;
  excerpt: string | null;
  article_type: ArticleType;
  species_tags: string[];
  read_time_mins: number;
  view_count: number;
  like_count: number;
  status: ArticleStatus;
  seo_title: string | null;
  seo_description: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ArticleWithAuthor extends Article {
  author: Profile;
}

export interface ArticleComment {
  id: string;
  article_id: string;
  author_id: string;
  content: string;
  created_at: string;
  author: Profile;
}

export type ProjectStatus = "open" | "in_progress" | "completed" | "cancelled";
export type BidStatus = "pending" | "accepted" | "rejected";

export interface Project {
  id: string;
  client_id: string;
  title: string;
  description: string;
  species_required: string[];
  location: string | null;
  budget_min: number;
  budget_max: number;
  deadline: string | null;
  duration_days: number | null;
  deliverables: string | null;
  status: ProjectStatus;
  selected_photographer_id: string | null;
  escrow_amount: number | null;
  escrow_payment_intent: string | null;
  bids_count: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectWithClient extends Project {
  client: Profile;
}

export interface ProjectBid {
  id: string;
  project_id: string;
  photographer_id: string;
  proposed_amount: number;
  cover_letter: string;
  portfolio_samples: string[];
  timeline_days: number;
  status: BidStatus;
  created_at: string;
}

export interface ProjectBidWithPhotographer extends ProjectBid {
  photographer: Profile;
}
