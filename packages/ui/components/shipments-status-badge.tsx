"use client";

import React from "react";
import { ShipmentStatusEnum } from "@karrio/types";
import { formatRef } from "@karrio/lib";
import { cn } from "@karrio/ui/lib/utils";

// STC: deutsche Bezeichnungen der Sendungs-, Bestell- und Auftragsstatus
const STATUS_DE: Record<string, string> = {
  draft: "Entwurf", unfulfilled: "offen", pending: "ausstehend", cancelled: "storniert", unknown: "unbekannt",
  partial: "teilweise", created: "angelegt", purchased: "gekauft", in_transit: "unterwegs", transit: "unterwegs",
  running: "läuft", fulfilled: "erfüllt", delivered: "zugestellt", shipped: "versendet", success: "erfolgreich",
  out_for_delivery: "in Zustellung", ready_for_pickup: "abholbereit", on_hold: "angehalten", delivery_delayed: "verspätet",
  needs_attention: "prüfen", delivery_failed: "Zustellung fehlgeschlagen", failed: "fehlgeschlagen", picked_up: "abgeholt",
  scheduled: "geplant", closed: "abgeschlossen", open: "offen", completed: "abgeschlossen", active: "aktiv", inactive: "inaktiv",
};

interface ShipmentsStatusBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  status?: string | ShipmentStatusEnum;
}

export const ShipmentsStatusBadge = ({
  status,
  className,
  ...props
}: ShipmentsStatusBadgeProps): JSX.Element => {
  const getStatusStyles = (status: string) => {
    const styles = {
      draft: "bg-violet-50 text-violet-500",
      unfulfilled: "bg-violet-50 text-violet-500", 
      pending: "bg-violet-50 text-violet-500",
      cancelled: "bg-gray-50 text-gray-500",
      unknown: "bg-gray-50 text-gray-500",
      partial: "bg-cyan-50 text-cyan-500",
      created: "bg-blue-50 text-blue-500",
      in_transit: "bg-cyan-50 text-cyan-500",
      transit: "bg-cyan-50 text-cyan-500", 
      running: "bg-cyan-50 text-cyan-500",
      fulfilled: "bg-green-50 text-green-500",
      delivered: "bg-green-50 text-green-500",
      shipped: "bg-green-50 text-green-500",
      success: "bg-green-50 text-green-500",
      out_for_delivery: "bg-cyan-500 text-white",
      ready_for_pickup: "bg-cyan-500 text-white",
      on_hold: "bg-yellow-50 text-yellow-500",
      delivery_delayed: "bg-yellow-50 text-yellow-500",
      needs_attention: "bg-yellow-50 text-yellow-500", 
      delivery_failed: "bg-red-50 text-red-500",
      failed: "bg-red-50 text-red-500",
    };
    
    return styles[status as keyof typeof styles] || "bg-gray-50 text-gray-500";
  };

  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-1 rounded text-xs font-semibold",
        getStatusStyles(status || ""),
        className
      )}
      {...props}
    >
      {STATUS_DE[(status || "") as string] || formatRef(status || "").toLocaleLowerCase()}
    </span>
  );
};