"use client";
// SCHLEIF-TEC (Zweig stc): Preisübersicht – Versandarten aller aktiven Paketdienste je Zielland mit Preis und Laufzeit.
// Absender ist die Standardadresse (Einstellungen → Adressen). Im Testmodus kommen die Preise aus der Testumgebung.
import React from "react";
import { useKarrio } from "@karrio/hooks/karrio";
import { useAppMode } from "@karrio/hooks/app-mode";
import { useDefaultTemplates } from "@karrio/hooks/default-template";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@karrio/ui/components/ui/card";
import { Button } from "@karrio/ui/components/ui/button";
import { Input } from "@karrio/ui/components/ui/input";
import { Label } from "@karrio/ui/components/ui/label";
import { Checkbox } from "@karrio/ui/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@karrio/ui/components/ui/table";

type Ziel = { code: string; name: string; city: string; postal_code: string; address_line1: string; state_code?: string };

// Beispieladressen in den Hauptstädten bzw. großen Städten der Zielländer
const ZIELE: Ziel[] = [
  { code: "AT", name: "Österreich", city: "Wien", postal_code: "1060", address_line1: "Mariahilfer Straße 1" },
  { code: "DE", name: "Deutschland", city: "München", postal_code: "80331", address_line1: "Marienplatz 1" },
  { code: "CH", name: "Schweiz", city: "Zürich", postal_code: "8001", address_line1: "Bahnhofstrasse 1" },
  { code: "IT", name: "Italien", city: "Mailand", postal_code: "20121", address_line1: "Via Dante 1" },
  { code: "FR", name: "Frankreich", city: "Paris", postal_code: "75001", address_line1: "Rue de Rivoli 1" },
  { code: "NL", name: "Niederlande", city: "Amsterdam", postal_code: "1012 JS", address_line1: "Dam 1" },
  { code: "PL", name: "Polen", city: "Warschau", postal_code: "00-001", address_line1: "Marszalkowska 1" },
  { code: "CZ", name: "Tschechien", city: "Prag", postal_code: "11000", address_line1: "Vaclavske namesti 1" },
  { code: "HU", name: "Ungarn", city: "Budapest", postal_code: "1051", address_line1: "Vaci utca 1" },
  { code: "SE", name: "Schweden", city: "Stockholm", postal_code: "11152", address_line1: "Drottninggatan 1" },
  { code: "GB", name: "Großbritannien", city: "London", postal_code: "SW1A 1AA", address_line1: "Downing Street 10" },
  { code: "US", name: "USA", city: "New York", postal_code: "10001", address_line1: "350 5th Ave", state_code: "NY" },
];

type Rate = {
  carrier_name: string; carrier_id: string; service: string; total_charge: number; currency: string;
  transit_days?: number | null; meta?: { service_name?: string } | null;
};
type Ergebnis = { rates: Rate[]; fehler?: string };

const euro = (wert: number, waehrung: string) =>
  new Intl.NumberFormat("de-AT", { style: "currency", currency: waehrung || "EUR" }).format(wert);

const dienstName = (r: Rate) =>
  r.meta?.service_name || r.service.replace(/^[a-z]+_/, "").replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

export default function RatesOverviewPage() {
  const karrio = useKarrio();
  const { testMode } = useAppMode();
  const { query } = useDefaultTemplates();
  const absender = (query.data as any)?.default_templates?.default_address;

  const [gewicht, setGewicht] = React.useState("2");
  const [laenge, setLaenge] = React.useState("30");
  const [breite, setBreite] = React.useState("20");
  const [hoehe, setHoehe] = React.useState("15");
  const [laender, setLaender] = React.useState<string[]>(ZIELE.map((z) => z.code));
  const [ergebnisse, setErgebnisse] = React.useState<Record<string, Ergebnis>>({});
  const [laeuft, setLaeuft] = React.useState(false);

  const umschalten = (code: string) =>
    setLaender((l) => (l.includes(code) ? l.filter((c) => c !== code) : [...l, code]));

  const abfragen = async () => {
    if (!absender) return;
    setLaeuft(true);
    setErgebnisse({});
    const shipper = {
      company_name: absender.company_name, person_name: absender.person_name || "Versand",
      address_line1: absender.address_line1, address_line2: absender.address_line2,
      city: absender.city, postal_code: absender.postal_code, state_code: absender.state_code,
      country_code: absender.country_code, phone_number: absender.phone_number, email: absender.email,
    };
    const parcels = [{
      weight: parseFloat(gewicht.replace(",", ".")) || 1, weight_unit: "KG",
      length: parseFloat(laenge) || undefined, width: parseFloat(breite) || undefined,
      height: parseFloat(hoehe) || undefined, dimension_unit: "CM",
    }];
    const ziele = ZIELE.filter((z) => laender.includes(z.code));
    // höchstens drei Anfragen gleichzeitig, damit die Paketdienste nicht drosseln
    let i = 0;
    const arbeiter = async () => {
      while (i < ziele.length) {
        const z = ziele[i++];
        const recipient = {
          company_name: "Muster GmbH", person_name: "Empfänger", address_line1: z.address_line1,
          city: z.city, postal_code: z.postal_code, country_code: z.code, state_code: z.state_code,
          phone_number: "+43123456789", residential: false,
        };
        let ergebnis: Ergebnis;
        try {
          const { data } = await (karrio as any).proxy.fetchRates({ rateRequest: { shipper, recipient, parcels } });
          // je Paketdienst und Versandart nur den günstigsten Tarif behalten
          const beste: Record<string, Rate> = {};
          for (const r of (data?.rates || []) as Rate[]) {
            const k = `${r.carrier_id}|${r.service}`;
            if (!beste[k] || r.total_charge < beste[k].total_charge) beste[k] = r;
          }
          const msgs = (data?.messages || []).map((m: any) => m.message).filter(Boolean);
          ergebnis = { rates: Object.values(beste).sort((a, b) => a.total_charge - b.total_charge),
                       fehler: Object.keys(beste).length ? undefined : (msgs[0] || "Keine Versandart verfügbar") };
        } catch (e: any) {
          const d = e?.response?.data;
          const msg = d?.messages?.[0]?.message || d?.errors?.[0]?.message || e?.message || "Abfrage fehlgeschlagen";
          ergebnis = { rates: [], fehler: msg };
        }
        setErgebnisse((alt) => ({ ...alt, [z.code]: ergebnis }));
      }
    };
    await Promise.all([arbeiter(), arbeiter(), arbeiter()]);
    setLaeuft(false);
  };

  // Spalten: alle gefundenen Versandarten (Paketdienst + Dienst), sortiert nach dem niedrigsten Preis
  const spalten = React.useMemo(() => {
    const min: Record<string, { titel: string; carrier: string; preis: number }> = {};
    for (const e of Object.values(ergebnisse)) for (const r of e.rates) {
      const k = `${r.carrier_id}|${r.service}`;
      // Paketdienst steht schon in der Zeile darüber → im Dienstnamen nicht wiederholen („UPS UPS Standard“)
      const titel = dienstName(r).replace(new RegExp(`^${r.carrier_name}\\s+`, "i"), "");
      if (!min[k] || r.total_charge < min[k].preis) min[k] = { titel, carrier: r.carrier_name.toUpperCase(), preis: r.total_charge };
    }
    return Object.entries(min).sort((a, b) => a[1].preis - b[1].preis).map(([k, v]) => ({ key: k, ...v }));
  }, [ergebnisse]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Preisübersicht</h1>
        <p className="text-sm text-muted-foreground">
          Versandarten und Preise aller aktiven Paketdienste je Zielland, ab der Standardadresse.
          {testMode && <strong className="ml-1 text-orange-600">Testmodus: Preise aus der Testumgebung der Paketdienste.</strong>}
        </p>
      </div>

      <Card className="border shadow-none">
        <CardHeader>
          <CardTitle className="text-base">Paket</CardTitle>
          <CardDescription>
            {absender
              ? <>Absender: {absender.company_name || absender.person_name}, {absender.address_line1}, {absender.postal_code} {absender.city}, {absender.country_code}</>
              : <span className="text-red-600">Keine Standardadresse – bitte unter Einstellungen → Adressen eine Adresse als Standard festlegen.</span>}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 max-w-2xl">
            <div className="space-y-1"><Label htmlFor="po-gewicht">Gewicht (kg)</Label><Input id="po-gewicht" value={gewicht} onChange={(e) => setGewicht(e.target.value)} inputMode="decimal" /></div>
            <div className="space-y-1"><Label htmlFor="po-laenge">Länge (cm)</Label><Input id="po-laenge" value={laenge} onChange={(e) => setLaenge(e.target.value)} inputMode="numeric" /></div>
            <div className="space-y-1"><Label htmlFor="po-breite">Breite (cm)</Label><Input id="po-breite" value={breite} onChange={(e) => setBreite(e.target.value)} inputMode="numeric" /></div>
            <div className="space-y-1"><Label htmlFor="po-hoehe">Höhe (cm)</Label><Input id="po-hoehe" value={hoehe} onChange={(e) => setHoehe(e.target.value)} inputMode="numeric" /></div>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {ZIELE.map((z) => (
              <label key={z.code} className="flex items-center gap-2 text-sm cursor-pointer">
                <Checkbox checked={laender.includes(z.code)} onCheckedChange={() => umschalten(z.code)} />
                {z.name}
              </label>
            ))}
          </div>
          <Button onClick={abfragen} disabled={laeuft || !absender || laender.length === 0}>
            {laeuft ? "Preise werden abgerufen …" : "Preise abrufen"}
          </Button>
        </CardContent>
      </Card>

      {Object.keys(ergebnisse).length > 0 && (
        <Card className="border shadow-none">
          <CardContent className="p-0 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="min-w-[140px]">Zielland</TableHead>
                  {spalten.map((s) => (
                    <TableHead key={s.key} className="text-right whitespace-nowrap">
                      <div className="text-xs text-muted-foreground">{s.carrier}</div>
                      {s.titel}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {ZIELE.filter((z) => ergebnisse[z.code]).map((z) => {
                  const e = ergebnisse[z.code];
                  const billigst = e.rates.length ? Math.min(...e.rates.map((r) => r.total_charge)) : null;
                  return (
                    <TableRow key={z.code}>
                      <TableCell className="font-medium">{z.name}<div className="text-xs text-muted-foreground">{z.city}</div></TableCell>
                      {e.fehler && !e.rates.length
                        ? <TableCell colSpan={Math.max(spalten.length, 1)} className="text-sm text-red-600">{e.fehler}</TableCell>
                        : spalten.map((s) => {
                          const r = e.rates.find((x) => `${x.carrier_id}|${x.service}` === s.key);
                          const guenstigst = !!r && r.total_charge === billigst;
                          return (
                            <TableCell key={s.key} className="text-right whitespace-nowrap">
                              {r ? <>
                                {/* günstigster Preis der Zeile als grünes Label */}
                                <span className={guenstigst ? "inline-block rounded-md bg-green-600 px-2 py-0.5 font-semibold text-white" : ""}
                                  title={guenstigst ? "Günstigste Versandart für dieses Land" : undefined}>
                                  {euro(r.total_charge, r.currency)}
                                </span>
                                <div className="text-xs text-muted-foreground mt-0.5">{r.transit_days ? `${r.transit_days} ${r.transit_days === 1 ? "Tag" : "Tage"}` : "–"}</div>
                              </> : <span className="text-muted-foreground">–</span>}
                            </TableCell>
                          );
                        })}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
      {laeuft && <p className="text-sm text-muted-foreground">{Object.keys(ergebnisse).length} von {laender.length} Ländern abgefragt …</p>}
      <p className="text-xs text-muted-foreground">
        Preise inkl. Zuschlägen laut Paketdienst, abhängig vom Volumengewicht. Beispieladressen je Land; abweichende PLZ/Zonen können andere Preise ergeben.
      </p>
    </div>
  );
}
