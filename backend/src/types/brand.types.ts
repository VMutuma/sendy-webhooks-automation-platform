export interface Brand {
  id: number;
  name: string;
  slug: string;
  sendy_url: string;
  sendy_api_key: string | null;
  webhook_secret: string | null;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface CreateBrandDto {
  name: string;
  slug: string;
  sendy_url: string;
  sendy_api_key?: string;
  webhook_secret?: string;
}

export interface UpdateBrandDto {
  name?: string;
  slug?: string;
  sendy_url?: string;
  sendy_api_key?: string;
  webhook_secret?: string;
  is_active?: boolean;
}