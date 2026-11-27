import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
    try {
        // Check if required Shopify OAuth environment variables are set
        const clientId = process.env.SHOPIFY_APP_KEY;
        const clientSecret = process.env.SHOPIFY_APP_SECRET;

        const supported = !!(clientId && clientSecret);

        return NextResponse.json({
            supported,
            message: supported
                ? 'OAuth-Ablauf ist verfügbar'
                : 'OAuth-Umgebungsvariablen nicht konfiguriert – manuelle Einrichtung erforderlich'
        });
    } catch (error) {
        console.error('Fehler bei der Prüfung der OAuth-Unterstützung:', error);
        return NextResponse.json({
            supported: false,
            message: 'OAuth-Unterstützung konnte nicht geprüft werden'
        });
    }
}
