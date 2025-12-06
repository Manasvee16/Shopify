import axios from 'axios';

export interface ShopifyAuthConfig {
  apiKey: string;
  apiSecret: string;
  redirectUri: string;
}

export interface ShopifyAccessToken {
  access_token: string;
  scope: string;
  expires_in?: number;
}

export class ShopifyClient {
  private accessToken: string;
  private storeUrl: string;
  private apiVersion = '2024-01';

  constructor(storeUrl: string, accessToken: string) {
    this.storeUrl = storeUrl.replace(/^https?:\/\//, '').replace(/\/$/, '');
    this.accessToken = accessToken;
  }

  private getHeaders() {
    return {
      'X-Shopify-Access-Token': this.accessToken,
      'Content-Type': 'application/json',
    };
  }

  private getBaseUrl() {
    return `https://${this.storeUrl}/admin/api/${this.apiVersion}`;
  }

  async getCustomers(query?: { limit?: number; status?: string }) {
    const limit = query?.limit || 250;
    const url = `${this.getBaseUrl()}/customers.json?limit=${limit}`;
    const response = await axios.get(url, { headers: this.getHeaders() });
    return response.data.customers;
  }

  async getOrders(query?: { limit?: number; status?: string; created_at_min?: string }) {
    const limit = query?.limit || 250;
    let url = `${this.getBaseUrl()}/orders.json?limit=${limit}`;
    if (query?.status) url += `&status=${query.status}`;
    if (query?.created_at_min) url += `&created_at_min=${query.created_at_min}`;
    const response = await axios.get(url, { headers: this.getHeaders() });
    return response.data.orders;
  }

  async getProducts(query?: { limit?: number }) {
    const limit = query?.limit || 250;
    const url = `${this.getBaseUrl()}/products.json?limit=${limit}`;
    const response = await axios.get(url, { headers: this.getHeaders() });
    return response.data.products;
  }

  async getShop() {
    const url = `${this.getBaseUrl()}/shop.json`;
    const response = await axios.get(url, { headers: this.getHeaders() });
    return response.data.shop;
  }

  async createWebhook(topic: string, address: string) {
    const url = `${this.getBaseUrl()}/webhooks.json`;
    const payload = {
      webhook: {
        topic,
        address,
        format: 'json',
      },
    };
    const response = await axios.post(url, payload, { headers: this.getHeaders() });
    return response.data.webhook;
  }

  async getWebhooks() {
    const url = `${this.getBaseUrl()}/webhooks.json`;
    const response = await axios.get(url, { headers: this.getHeaders() });
    return response.data.webhooks;
  }

  async deleteWebhook(webhookId: string) {
    const url = `${this.getBaseUrl()}/webhooks/${webhookId}.json`;
    await axios.delete(url, { headers: this.getHeaders() });
  }
}

export async function exchangeAuthCodeForToken(
  shop: string,
  code: string,
  config: ShopifyAuthConfig
): Promise<ShopifyAccessToken> {
  const url = `https://${shop}/admin/oauth/access_token`;
  const payload = {
    client_id: config.apiKey,
    client_secret: config.apiSecret,
    code,
  };

  const response = await axios.post(url, payload);
  return response.data;
}

export function generateAuthorizationUrl(
  shop: string,
  apiKey: string,
  redirectUri: string,
  scopes: string[] = [
    'read_customers',
    'read_orders',
    'read_products',
    'write_webhooks',
    'read_webhooks',
  ]
): string {
  const params = new URLSearchParams({
    client_id: apiKey,
    scope: scopes.join(','),
    redirect_uri: redirectUri,
    state: Math.random().toString(36).substring(7),
  });

  return `https://${shop}/admin/oauth/authorize?${params.toString()}`;
}
