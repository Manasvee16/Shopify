// lib/shopify/client.ts - Shopify REST Admin API Client

import axios, { AxiosInstance } from 'axios';
import { SHOPIFY_API_VERSION } from './constants';

export interface ShopifyClientConfig {
  shopDomain: string;
  accessToken: string;
}

export interface PaginationParams {
  limit?: number;
  since_id?: string;
  fields?: string;
}

export class ShopifyClient {
  private axiosInstance: AxiosInstance;
  private shopDomain: string;
  private accessToken: string;

  constructor(config: ShopifyClientConfig) {
    this.shopDomain = config.shopDomain;
    this.accessToken = config.accessToken;

    this.axiosInstance = axios.create({
      baseURL: `https://${this.shopDomain}/admin/api/${SHOPIFY_API_VERSION}`,
      headers: {
        'X-Shopify-Access-Token': this.accessToken,
        'Content-Type': 'application/json',
      },
      timeout: 30000,
    });
  }

  /**
   * Make a GET request to Shopify API
   * @param path - API endpoint path (e.g., '/customers.json')
   * @param params - Query parameters
   * @returns Response data
   */
  private async get<T>(path: string, params?: Record<string, any>): Promise<T> {
    try {
      const response = await this.axiosInstance.get<T>(path, { params });
      return response.data;
    } catch (error) {
      this.handleError(error, `GET ${path}`);
      throw error;
    }
  }

  /**
   * Make a POST request to Shopify API
   */
  private async post<T>(path: string, data?: any): Promise<T> {
    try {
      const response = await this.axiosInstance.post<T>(path, data);
      return response.data;
    } catch (error) {
      this.handleError(error, `POST ${path}`);
      throw error;
    }
  }

  /**
   * Handle Shopify API errors
   */
  private handleError(error: any, context: string): void {
    if (axios.isAxiosError(error)) {
      const status = error.response?.status;
      const message = error.response?.data?.errors || error.message;

      console.error(`Shopify API Error [${context}]:`, {
        status,
        message,
        data: error.response?.data,
      });

      if (status === 401) {
        throw new Error('Shopify: Invalid access token');
      }
      if (status === 429) {
        throw new Error('Shopify: Rate limited');
      }
      if (status === 404) {
        throw new Error('Shopify: Resource not found');
      }
    }

    throw error;
  }

  /**
   * Extract 'next' link from Link header for pagination
   */
  private getNextLink(linkHeader?: string): string | null {
    if (!linkHeader) return null;

    const links = linkHeader.split(',');
    for (const link of links) {
      if (link.includes('rel="next"')) {
        const match = link.match(/<([^>]+)>/);
        return match ? match[1] : null;
      }
    }

    return null;
  }

  /**
   * Parse cursor from 'next' link
   */
  private extractCursorFromLink(link: string): string | null {
    const match = link.match(/after=([^&]+)/);
    return match ? decodeURIComponent(match[1]) : null;
  }

  /**
   * Fetch all pages of a resource with pagination
   */
  private async fetchAllPages<T>(
    path: string,
    params: PaginationParams = {}
  ): Promise<T[]> {
    const results: T[] = [];
    let hasNextPage = true;
    let currentParams = { limit: 250, ...params };

    while (hasNextPage) {
      try {
        const response = await this.axiosInstance.get(path, {
          params: currentParams,
        });

        const resourceKey = this.getResourceKeyFromPath(path);
        const data = response.data[resourceKey] || [];
        results.push(...data);

        // Check for next page
        const linkHeader = response.headers.link;
        const nextCursor = this.extractCursorFromLink(linkHeader || '');

        if (nextCursor) {
          currentParams.after = nextCursor;
        } else {
          hasNextPage = false;
        }
      } catch (error) {
        this.handleError(error, `Paginated GET ${path}`);
        throw error;
      }
    }

    return results;
  }

  /**
   * Extract resource key from API path (e.g., 'customers' from '/customers.json')
   */
  private getResourceKeyFromPath(path: string): string {
    const match = path.match(/\/(\w+)\.json/);
    if (!match) throw new Error(`Cannot determine resource key from path: ${path}`);
    return match[1];
  }

  /**
   * Fetch all customers with pagination
   * Shopify API: GET /admin/api/2024-01/customers.json
   */
  async fetchCustomers(params?: PaginationParams): Promise<any[]> {
    try {
      return await this.fetchAllPages('/customers.json', {
        limit: 250,
        ...params,
      });
    } catch (error) {
      console.error('Error fetching customers:', error);
      throw error;
    }
  }

  /**
   * Fetch all products with pagination
   * Shopify API: GET /admin/api/2024-01/products.json
   */
  async fetchProducts(params?: PaginationParams): Promise<any[]> {
    try {
      return await this.fetchAllPages('/products.json', {
        limit: 250,
        fields: 'id,title,handle,vendor,product_type,status,created_at,updated_at',
        ...params,
      });
    } catch (error) {
      console.error('Error fetching products:', error);
      throw error;
    }
  }

  /**
   * Fetch all orders with pagination
   * Shopify API: GET /admin/api/2024-01/orders.json
   */
  async fetchOrders(params?: PaginationParams): Promise<any[]> {
    try {
      return await this.fetchAllPages('/orders.json', {
        limit: 250,
        fields:
          'id,order_number,total_price,subtotal_price,total_tax,currency,financial_status,fulfillment_status,created_at,updated_at,customer,line_items',
        ...params,
      });
    } catch (error) {
      console.error('Error fetching orders:', error);
      throw error;
    }
  }

  /**
   * Fetch a single product by ID
   */
  async fetchProduct(productId: string | number): Promise<any> {
    try {
      const response = await this.get(`/products/${productId}.json`);
      return response;
    } catch (error) {
      console.error(`Error fetching product ${productId}:`, error);
      throw error;
    }
  }

  /**
   * Fetch a single customer by ID
   */
  async fetchCustomer(customerId: string | number): Promise<any> {
    try {
      const response = await this.get(`/customers/${customerId}.json`);
      return response;
    } catch (error) {
      console.error(`Error fetching customer ${customerId}:`, error);
      throw error;
    }
  }

  /**
   * Fetch a single order by ID
   */
  async fetchOrder(orderId: string | number): Promise<any> {
    try {
      const response = await this.get(`/orders/${orderId}.json`);
      return response;
    } catch (error) {
      console.error(`Error fetching order ${orderId}:`, error);
      throw error;
    }
  }

  /**
   * Fetch shop information
   */
  async fetchShop(): Promise<any> {
    try {
      const response = await this.get('/shop.json');
      return response;
    } catch (error) {
      console.error('Error fetching shop:', error);
      throw error;
    }
  }

  /**
   * Create a webhook
   */
  async createWebhook(topic: string, address: string): Promise<any> {
    try {
      const data = {
        webhook: {
          topic,
          address,
          format: 'json',
        },
      };
      const response = await this.post('/webhooks.json', data);
      return response;
    } catch (error) {
      console.error('Error creating webhook:', error);
      throw error;
    }
  }

  /**
   * Get all webhooks
   */
  async fetchWebhooks(): Promise<any[]> {
    try {
      const response = await this.get<{ webhooks: any[] }>('/webhooks.json');
      return response.webhooks;
    } catch (error) {
      console.error('Error fetching webhooks:', error);
      throw error;
    }
  }

  /**
   * Delete a webhook
   */
  async deleteWebhook(webhookId: string | number): Promise<void> {
    try {
      await this.axiosInstance.delete(`/webhooks/${webhookId}.json`);
    } catch (error) {
      console.error(`Error deleting webhook ${webhookId}:`, error);
      throw error;
    }
  }
}

/**
 * Factory function to create a Shopify client
 */
export function createShopifyClient(
  shopDomain: string,
  accessToken: string
): ShopifyClient {
  return new ShopifyClient({ shopDomain, accessToken });
}
