"use client";

import React from "react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import { Card, CardContent } from "@karrio/ui/components/ui/card";
import { AppLink } from "@karrio/ui/core/components/app-link";
import { Button } from "@karrio/ui/components/ui/button";
import { useAppMode } from "@karrio/hooks/app-mode";
import { useAPIUsage } from "@karrio/hooks/usage";
import { useUser } from "@karrio/hooks/user";
import { useRouter } from "next/navigation";
import { p } from "@karrio/lib";
import moment from "moment";
import {
  Package,
  MapPin,
  DollarSign,
  ShoppingCart,
  Truck,
  FileText,
  Eye,
  Settings,
  ArrowRight,
  BarChart3
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@karrio/ui/components/ui/select";

export default function DashboardPage() {
  const router = useRouter();
  const { basePath } = useAppMode();
  const {
    query: { data: { user } = {}, isLoading: userLoading, error: userError },
  } = useUser();
  const {
    query: { data: { usage } = {}, isLoading: usageLoading, error: usageError },
    setFilter,
    filter,
    USAGE_FILTERS,
    DAYS_LIST,
    currentFilter,
  } = useAPIUsage();

  // Don't render until user is loaded
  if (userLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-muted-foreground">Übersicht wird geladen …</p>
        </div>
      </div>
    );
  }

  // Handle authentication errors
  if (userError || usageError) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <p className="text-red-600 mb-2">Anmeldung erforderlich</p>
          <p className="text-muted-foreground">Bitte Seite neu laden oder erneut anmelden.</p>
        </div>
      </div>
    );
  }

  const statCards = [
    {
      title: "Sendungen gesamt",
      value: usage?.total_shipments || 0,
      icon: Package,
      color: "text-purple-600",
      bgColor: "bg-purple-50",
      data: usage?.shipment_count,
      dataKey: "count"
    },
    {
      title: "Sendungsverfolgungen gesamt",
      value: usage?.total_trackers || 0,
      icon: MapPin,
      color: "text-purple-600",
      bgColor: "bg-purple-50",
      data: usage?.tracker_count,
      dataKey: "count"
    },
    {
      title: "Bestellvolumen",
      value: `$${usage?.order_volume || 0}`,
      icon: ShoppingCart,
      color: "text-purple-600",
      bgColor: "bg-purple-50",
      data: usage?.order_volumes,
      dataKey: "count"
    },
    {
      title: "Versandkosten",
      value: `$${usage?.total_shipping_spend || 0}`,
      icon: DollarSign,
      color: "text-purple-600",
      bgColor: "bg-purple-50",
      data: usage?.shipping_spend,
      dataKey: "count"
    }
  ];

  const actionCards = [
    {
      title: "Adresse des Versandstandorts hinzufügen",
      description: "Einen oder mehrere Lagerstandorte hinzufügen.",
      icon: MapPin,
      href: "/settings/addresses",
      color: "text-purple-600",
      bgColor: "bg-purple-50"
    },
    {
      title: "Paketdienst-Konten einrichten",
      description: "Paketdienst-Konten verbinden, um mit dem Versand zu beginnen.",
      icon: Truck,
      href: "/connections",
      color: "text-purple-600",
      bgColor: "bg-purple-50"
    },
    {
      title: "Testetikett drucken",
      description: "Testetikett für eine Beispielsendung erstellen.",
      icon: FileText,
      href: "/test/create_label?shipment_id=new",
      color: "text-purple-600",
      bgColor: "bg-purple-50",
      external: true
    },
    {
      title: "Sendungsnummer hinzufügen",
      description: "Eine oder mehrere Sendungen zur Verfolgung hinzufügen.",
      icon: MapPin,
      href: "/trackers?modal=new",
      color: "text-purple-600",
      bgColor: "bg-purple-50"
    },
    {
      title: "API-Verbindung einrichten",
      description: "API-Schlüssel abrufen, um per API zu verbinden.",
      icon: Settings,
      href: "/developers/apikeys",
      color: "text-purple-600",
      bgColor: "bg-purple-50"
    },
    {
      title: "API-Anfragen prüfen",
      description: "API-Anfrageprotokolle und Systemzustand prüfen.",
      icon: Eye,
      href: "/developers/logs",
      color: "text-purple-600",
      bgColor: "bg-purple-50"
    }
  ];

  const renderChart = (data: any[] | null | undefined, dataKey: string = "count") => {
    if (!data || data.length === 0) return null;

    const chartData = DAYS_LIST[currentFilter() || "15 days"].map(
      (day) => ({
        name: day,
        [dataKey]: data.find(
          ({ date }) => moment(date).format("MMM D") === day,
        )?.[dataKey] || 0,
      }),
    );

    return (
      <ResponsiveContainer width="100%" height={120}>
        <BarChart data={chartData}>
          <Tooltip
            contentStyle={{
              background: 'hsl(var(--card))',
              border: '1px solid hsl(var(--border))',
              borderRadius: '8px',
              fontSize: '12px',
              boxShadow: 'none'
            }}
          />
          <Bar dataKey={dataKey} fill="#3b82f6" radius={[4, 4, 0, 0]} />
          <XAxis
            dataKey="name"
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
            interval="preserveStartEnd"
          />
        </BarChart>
      </ResponsiveContainer>
    );
  };

  return (
    <>
      <header className="pb-0 pt-4 is-flex is-justify-content-space-between">
        <span className="title is-4">
          {`Willkommen${!!user?.full_name ? ", " + user.full_name : ""}`}
        </span>
        <div></div>
      </header>

      <div className="mt-6 space-y-8">
        {/* Usage Filter */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg sm:text-xl font-semibold">Nutzungsübersicht</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Versandaktivität und Kennzahlen verfolgen
            </p>
          </div>
          <div className="w-full sm:w-48 sm:ml-auto">
            <Select
              value={JSON.stringify(filter)}
              onValueChange={(value) => setFilter(JSON.parse(value))}
              disabled={usageLoading}
            >
              <SelectTrigger className="w-full text-right border-gray-300 focus:border-blue-500">
                <SelectValue placeholder="Zeitraum wählen" />
              </SelectTrigger>
              <SelectContent align="end">
                {Object.entries(USAGE_FILTERS).map(([key, value]) => (
                  <SelectItem key={key} value={JSON.stringify(value)}>
                    {key}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {usageLoading ? (
            // Loading skeleton for stats cards
            Array.from({ length: 4 }).map((_, index) => (
              <Card key={index} className="border shadow-none">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-12 h-12 bg-gray-200 rounded-lg animate-pulse"></div>
                    <div className="w-4 h-4 bg-gray-200 rounded animate-pulse"></div>
                  </div>
                  <div className="space-y-2 mb-4">
                    <div className="w-24 h-4 bg-gray-200 rounded animate-pulse"></div>
                    <div className="w-16 h-8 bg-gray-200 rounded animate-pulse"></div>
                  </div>
                  <div className="h-[120px] bg-gray-100 rounded animate-pulse"></div>
                </CardContent>
              </Card>
            ))
          ) : (
            statCards.map((stat, index) => {
              const Icon = stat.icon;
              return (
                <Card key={index} className="border shadow-none">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-4">
                      <div className={`p-3 rounded-lg ${stat.bgColor}`}>
                        <Icon className={`h-6 w-6 ${stat.color}`} />
                      </div>
                      <BarChart3 className="h-4 w-4 text-muted-foreground" />
                    </div>

                    <div className="space-y-1 mb-4">
                      <p className="text-sm font-medium text-muted-foreground">
                        {stat.title}
                      </p>
                      <p className="text-2xl font-bold text-gray-900">
                        {stat.value}
                      </p>
                    </div>

                    {/* Mini Chart */}
                    <div className="h-[120px] bg-gray-50 rounded-lg border border-gray-200 p-2">
                      {renderChart(stat.data, stat.dataKey)}
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>

        {/* Unfulfilled Orders Alert */}
        {!!usage?.unfulfilled_orders && usage.unfulfilled_orders > 0 && (
          <Card className="border bg-orange-50 shadow-none">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-lg bg-orange-100">
                    <ShoppingCart className="h-6 w-6 text-orange-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-orange-900">
                      {usage.unfulfilled_orders} Bestellung{usage.unfulfilled_orders > 1 ? "s" : ""} zu erledigen
                    </h3>
                    <p className="text-sm text-orange-700">
                      Offene Bestellungen warten auf Abwicklung
                    </p>
                  </div>
                </div>
                <Button asChild size="sm" className="bg-orange-600 hover:bg-orange-700 shadow-none border-0">
                  <AppLink href="/orders?status=unfulfilled,partial">
                    Bestellungen anzeigen
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </AppLink>
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Quick Actions */}
        <div className="space-y-4">
          <div>
            <h2 className="text-lg sm:text-xl font-semibold">Schnellaktionen</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Häufige Aufgaben für den Einstieg und die Versandverwaltung
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {actionCards.map((action, index) => {
              const Icon = action.icon;
              const href = action.external ? action.href : p`${basePath}${action.href}`;

              return (
                <Card
                  key={index}
                  className="border shadow-none cursor-pointer hover:bg-gray-50 transition-colors"
                  onClick={() => router.push(href)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <div className={`p-3 rounded-lg ${action.bgColor} flex-shrink-0`}>
                        <Icon className={`h-5 w-5 ${action.color}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-sm leading-5 mb-1 text-gray-900">
                          {action.title}
                        </h3>
                        <p className="text-xs text-muted-foreground leading-4">
                          {action.description}
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 text-muted-foreground flex-shrink-0 mt-1" />
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}
