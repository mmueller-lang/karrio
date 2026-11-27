import React, { useEffect } from "react";
import { AppComponentProps } from "@karrio/app-store/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@karrio/ui/components/ui/card";
import { Badge } from "@karrio/ui/components/ui/badge";
import { Alert, AlertDescription } from "@karrio/ui/components/ui/alert";
import { Store, CheckCircle, AlertCircle, ExternalLink } from "lucide-react";

export default function ShopifyComponent({ app, context }: AppComponentProps) {
  // Get metafields from installation - check both metafields array and config object
  const getMetafieldValue = (key: string, defaultValue?: any) => {
    // Try metafields array first
    const metafieldValue = app.installation?.metafields?.find(m => m.key === key)?.value;
    if (metafieldValue !== undefined) return metafieldValue;

    // Try config object as fallback (using any to avoid TypeScript errors)
    const configValue = (app.installation as any)?.config?.[key];
    if (configValue !== undefined) return configValue;

    return defaultValue;
  };

  const shopDomain = getMetafieldValue('shopify_shop_domain');
  const accessToken = getMetafieldValue('shopify_access_token');
  const carrierServiceName = getMetafieldValue('carrier_service_name', 'Karrio Shipping');
  const rateCalculationEnabled = getMetafieldValue('enable_rate_calculation', 'true') !== 'false';

  const isConnected = !!(shopDomain && accessToken);

  // Debug logging to help troubleshoot
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      console.log('Shopify Component Debug:', {
        hasInstallation: !!app.installation,
        metafields: app.installation?.metafields,
        config: (app.installation as any)?.config,
        shopDomain,
        hasAccessToken: !!accessToken,
        isConnected,
        apiKey: app.installation?.api_key ? 'present' : 'missing',
        metafieldValues: {
          domain: app.installation?.metafields?.find(m => m.key === 'shopify_shop_domain')?.value,
          token: app.installation?.metafields?.find(m => m.key === 'shopify_access_token')?.value ? 'present' : 'missing',
        }
      });
    }
  }, [app.installation, shopDomain, accessToken, isConnected]);

  const webhookUrl = app.installation?.id
    ? `${process.env.NEXT_PUBLIC_KARRIO_PUBLIC_URL || 'https://api.karrio.io'}/api/apps/shopify/carrier-service/rates/${app.installation.id}`
    : '';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-lg flex items-center justify-center">
          <Store className="h-6 w-6 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Shopify-Integration</h1>
          <p className="text-muted-foreground">
            Shopify-Shop für automatische Versandpreisberechnung verbinden
          </p>
        </div>
      </div>

      {/* Connection Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            Verbindungsstatus
            {isConnected ? (
              <Badge variant="default" className="bg-green-100 text-green-800">
                <CheckCircle className="h-3 w-3 mr-1" />
                Verbunden
              </Badge>
            ) : (
              <Badge variant="destructive">
                <AlertCircle className="h-3 w-3 mr-1" />
                Nicht verbunden
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {isConnected ? (
            <div className="space-y-4">
              <div className="p-3 bg-green-50 rounded-lg border border-green-200">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <span className="text-sm font-medium text-green-800">Erfolgreich verbunden</span>
                </div>
                <p className="text-xs text-green-700">
                  Der Shopify-Shop ist verbunden und bereit für die Versandpreisberechnung
                </p>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Shop-Domain:</span>
                  <span className="text-sm text-muted-foreground">{shopDomain}</span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Carrier Service:</span>
                  <span className="text-sm text-muted-foreground">{carrierServiceName}</span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Preisberechnung:</span>
                  <Badge variant={rateCalculationEnabled ? "default" : "secondary"}>
                    {rateCalculationEnabled ? "Aktiviert" : "Deaktiviert"}
                  </Badge>
                </div>

                {shopDomain && (
                  <div className="pt-2">
                    <a
                      href={`https://${shopDomain}/admin`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-sm text-blue-600 hover:text-blue-800"
                    >
                      Shopify-Admin öffnen
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Shopify-Shop-Verbindung in den App-Einstellungen konfigurieren, um Preisberechnungen zu aktivieren.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Webhook Information */}
      {isConnected && (
        <Card>
          <CardHeader>
            <CardTitle>Webhook-Konfiguration</CardTitle>
            <CardDescription>
              Diese URL in der Carrier-Service-Konfiguration von Shopify verwenden
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium">Carrier-Service-URL:</label>
                <div className="mt-1 p-2 bg-gray-50 rounded border text-sm font-mono break-all">
                  {webhookUrl}
                </div>
              </div>

              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Diese URL im Shopify-Admin unter Einstellungen → Versand und Zustellung → Carrier Services eintragen. Service Discovery aktivieren.
                </AlertDescription>
              </Alert>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick Setup Guide */}
      <Card>
        <CardHeader>
          <CardTitle>Einrichtungsanleitung</CardTitle>
          <CardDescription>
            Mit diesen Schritten Shopify mit Karrio verbinden
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ol className="space-y-3 text-sm">
            <li className="flex gap-3">
              <span className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-800 rounded-full flex items-center justify-center text-xs font-medium">1</span>
              <span>Shopify-Zugangsdaten in den App-Einstellungen konfigurieren</span>
            </li>
            <li className="flex gap-3">
              <span className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-800 rounded-full flex items-center justify-center text-xs font-medium">2</span>
              <span>Im Shopify-Admin zu Einstellungen → Versand und Zustellung wechseln</span>
            </li>
            <li className="flex gap-3">
              <span className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-800 rounded-full flex items-center justify-center text-xs font-medium">3</span>
              <span>Neuen Carrier Service mit der obigen Webhook-URL hinzufügen</span>
            </li>
            <li className="flex gap-3">
              <span className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-800 rounded-full flex items-center justify-center text-xs font-medium">4</span>
              <span>Service Discovery aktivieren und speichern</span>
            </li>
            <li className="flex gap-3">
              <span className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-800 rounded-full flex items-center justify-center text-xs font-medium">5</span>
              <span>Mit einer Testbestellung im Shopify-Checkout testen</span>
            </li>
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}
