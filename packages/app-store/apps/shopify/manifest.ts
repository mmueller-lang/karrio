import { AppManifest } from '@karrio/app-store/types';

export const manifest: AppManifest = {
  // Basic App Information
  id: 'shopify',
  name: 'Shopify',
  slug: 'shopify',
  description: 'Shopify-Shop mit Karrio verbinden für automatische Versandpreisberechnung und Etikettenerstellung',
  version: '1.0.0',
  type: 'builtin',
  category: 'ecommerce',

  // Static assets
  assets: {
    logo: './assets/logo.svg',
    screenshots: [
      './assets/screenshots/configuration.png',
      './assets/screenshots/oauth-setup.png',
      './assets/screenshots/rate-calculation.png',
    ],
    readme: './README.md',
  },

  // Developer Information
  developer: {
    name: 'Karrio',
    email: 'support@karrio.io',
    website: 'https://karrio.io',
  },

  // App Configuration
  ui: {
    viewports: ['dashboard'],
    settings: true,
  },

  // Features
  features: ['shipments', 'webhooks'],

  // Essential Configuration Fields
  metafields: [
    // Shopify Store Connection
    {
      key: 'shopify_shop_domain',
      label: 'Shop-Domain',
      type: 'text',
      description: 'Shopify-Shop-Domain (z. B. mystore.myshopify.com)',
      is_required: true,
      validation: {
        format: '^[a-zA-Z0-9][a-zA-Z0-9-]*\\.myshopify\\.com$',
      },
    },
    {
      key: 'shopify_access_token',
      label: 'Zugriffstoken',
      type: 'password',
      description: 'Zugriffstoken der privaten Shopify-App',
      is_required: true,
      sensitive: true,
    },

    // Carrier Service Configuration
    {
      key: 'carrier_service_name',
      label: 'Name des Carrier Service',
      type: 'text',
      description: 'Im Shopify-Checkout angezeigter Name',
      default_value: 'Karrio Shipping',
      is_required: false,
    },
    {
      key: 'enable_rate_calculation',
      label: 'Preisberechnung aktivieren',
      type: 'boolean',
      description: 'Shopify erlauben, Versandpreise von Karrio abzufragen',
      default_value: true,
      is_required: false,
    },

    // Operational Settings
    {
      key: 'default_package_weight',
      label: 'Standard-Paketgewicht (kg)',
      type: 'number',
      description: 'Standardgewicht für Artikel ohne Gewichtsangabe',
      default_value: 0.5,
      is_required: false,
    },
    {
      key: 'rate_markup_percentage',
      label: 'Preisaufschlag (%)',
      type: 'number',
      description: 'Prozentualer Aufschlag auf Versandpreise',
      default_value: 0,
      is_required: false,
    },
  ],

  // OAuth Configuration
  oauth: {
    required: true,
    scopes: ['read_orders', 'write_shipping'],
  },

  // Webhook Configuration
  webhooks: {
    events: ['shipment.created'],
    endpoint: '/api/apps/shopify/webhooks',
  },

  // API Configuration
  api: {
    // Public endpoints that don't require authentication
    publicEndpoints: [
      'test-connection',
      'oauth/check-support',
      'oauth/authorize',
      'oauth/callback',
      'assets/*'
    ],
  },
};
