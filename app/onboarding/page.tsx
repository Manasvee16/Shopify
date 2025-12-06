// app/onboarding/page.tsx - Tenant onboarding form
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Card, Input, Button, Alert, LoadingSpinner } from '@/components';
import { OnboardingSchema, type OnboardingInput } from '@/lib/validation';

export default function OnboardingPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [formData, setFormData] = useState<OnboardingInput>({
    tenantName: '',
    shopifyShopDomain: '',
    shopifyAccessToken: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  if (status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  if (status === 'unauthenticated') {
    router.push('/login');
    return null;
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      const validation = OnboardingSchema.safeParse(formData);
      if (!validation.success) {
        setError(validation.error.errors[0].message);
        return;
      }

      setLoading(true);
      const response = await fetch('/api/tenants/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create tenant');
      }

      setSuccess('Tenant created successfully! Redirecting to dashboard...');
      setTimeout(() => {
        router.push(`/dashboard?tenantId=${data.tenantId}`);
      }, 1500);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <Card title="Create Your Shopify Store" subtitle="Set up your first tenant">
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && <Alert type="error" title="Error">{error}</Alert>}
          {success && <Alert type="success" title="Success">{success}</Alert>}

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Welcome, {session?.user?.name || session?.user?.email}
              </label>
              <p className="text-sm text-gray-600">
                Let's set up your Shopify store integration.
              </p>
            </div>

            <Input
              label="Tenant Name"
              name="tenantName"
              placeholder="My Store"
              value={formData.tenantName}
              onChange={handleChange}
              disabled={loading}
              required
            />

            <Input
              label="Shopify Shop Domain"
              name="shopifyShopDomain"
              placeholder="mystore.myshopify.com"
              value={formData.shopifyShopDomain}
              onChange={handleChange}
              disabled={loading}
              required
            />

            <Input
              label="Shopify Access Token"
              name="shopifyAccessToken"
              type="password"
              placeholder="shppa_... (get from Shopify Admin)"
              value={formData.shopifyAccessToken}
              onChange={handleChange}
              disabled={loading}
              required
            />

            <p className="text-xs text-gray-500">
              Your access token is securely stored and encrypted.
            </p>
          </div>

          <Button
            type="submit"
            variant="primary"
            disabled={loading}
            className="w-full"
          >
            {loading ? 'Creating Tenant...' : 'Create Tenant & Continue'}
          </Button>
        </form>
      </Card>
    </div>
  );
}
