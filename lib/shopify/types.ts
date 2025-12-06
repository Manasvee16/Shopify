// Types for Shopify API responses
export interface ShopifyCustomer {
  id: number;
  email: string | null;
  first_name: string;
  last_name: string;
  phone: string | null;
  total_spent: string;
  orders_count: number;
}

export interface ShopifyOrder {
  id: number;
  order_number: number;
  total_price: string;
  subtotal_price: string;
  total_tax: string;
  total_shipping: string;
  currency: string;
  status: string;
  financial_status: string;
  fulfillment_status: string;
  created_at: string;
  customer: ShopifyCustomer | null;
  line_items: ShopifyLineItem[];
}

export interface ShopifyLineItem {
  id: number;
  product_id: number;
  variant_id: number;
  title: string;
  quantity: number;
  price: string;
  sku: string | null;
}

export interface ShopifyProduct {
  id: number;
  title: string;
  body_html: string;
  vendor: string;
  status: string;
}

export interface ShopifyWebhook {
  id: number;
  topic: string;
  address: string;
}
