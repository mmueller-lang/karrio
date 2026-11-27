"use client";

import {
  ManualShipmentStatusEnum,
  ShipmentStatusEnum,
  DocumentTemplateType,
  ShipmentType,
} from "@karrio/types";
import { useDocumentTemplates } from "@karrio/hooks/document-template";
import { useDocumentPrinter, FormatType } from "@karrio/hooks/resource-token";
import { errorToMessages, formatRef, isNone, isNoneOrEmpty, p } from "@karrio/lib";
import { useShipmentMutation } from "@karrio/hooks/shipment";
import { DeleteConfirmationDialog } from "./delete-confirmation-dialog";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useAppMode } from "@karrio/hooks/app-mode";
import { useToast } from "@karrio/ui/hooks/use-toast";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { Button } from "./ui/button";
import { MoreHorizontal, Printer, Copy, XCircle, FileText, Download, Flag, ShoppingCart, Eye, FileDown } from "lucide-react";
import { useKarrio } from "@karrio/hooks/karrio";
import { useAPIMetadata } from "@karrio/hooks/api-metadata";

interface ShipmentMenuComponent
  extends React.InputHTMLAttributes<HTMLDivElement> {
  shipment: ShipmentType;
  templates?: DocumentTemplateType[];
  isViewing?: boolean;
  /** STC: Aktionen als eigene Knöpfe nebeneinander statt im Drei-Punkte-Menü */
  inline?: boolean;
  variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link";
}

export const ShipmentMenu = ({
  shipment,
  isViewing,
  inline = false,
  variant = "ghost",
}: ShipmentMenuComponent): JSX.Element => {
  const router = useRouter();
  const { basePath } = useAppMode();
  const mutation = useShipmentMutation();
  const documentPrinter = useDocumentPrinter();
  const { toast } = useToast();
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    onConfirm: () => Promise<any>;
  } | null>(null);
  const {
    query: { data: { document_templates } = {} },
  } = useDocumentTemplates({
    related_object: "shipment",
    active: true,
  } as any);

  const createLabel = (_: React.MouseEvent) => {
    toast({
      title: "Seite zum Erstellen des Etiketts wird geöffnet …",
      description: "Weiter zum Erstellen eines Etiketts für diese Sendung.",
    });

    if (!!shipment.meta?.orders) {
      router.push(
        p`${basePath}/orders/create_label?shipment_id=${shipment.id}&order_id=${shipment.meta.orders}`,
      );
    } else {
      router.push(p`${basePath}/create_label?shipment_id=${shipment.id}`);
    }
  };

  const displayDetails = (_: React.MouseEvent) => {
    router.push(p`${basePath}/shipments/${shipment.id}`);
  };

  const cancelShipment = (shipment: ShipmentType) => async () => {
    try {
      await mutation.voidLabel.mutateAsync(shipment);

      toast({
        title: "Sendung erfolgreich storniert",
        description: `Sendung ${shipment.tracking_number || shipment.id} wurde storniert.`,
      });
    } catch (error: any) {
      const messages = errorToMessages(error);
      toast({
        variant: "destructive",
        title: "Sendung konnte nicht storniert werden",
        description: messages
          .map((m: any) => (typeof m === "string" ? m : m.message || JSON.stringify(m)))
          .join("; "),
      });

      // Re-throw to prevent dialog from closing
      throw error;
    }
  };

  const changeStatus =
    ({ id }: ShipmentType, status: ManualShipmentStatusEnum) =>
      async () => {
        try {
          await mutation.changeStatus.mutateAsync({ id, status });

          toast({
            title: "Status erfolgreich aktualisiert",
            description: `Sendung wurde als ${formatRef(status.toString())} markiert.`,
          });
        } catch (error: any) {
          const messages = errorToMessages(error);
          toast({
            variant: "destructive",
            title: "Status konnte nicht aktualisiert werden",
            description: messages
              .map((m: any) => (typeof m === "string" ? m : m.message || JSON.stringify(m)))
              .join("; "),
          });

          // Re-throw to prevent dialog from closing
          throw error;
        }
      };

  const duplicateShipment = async (_: React.MouseEvent) => {
    toast({
      title: "Sendung wird dupliziert …",
      description: "Bitte warten, die Sendung wird dupliziert.",
    });

    try {
      console.log("> duplicating shipment...");
      const duplicatedShipment =
        await mutation.duplicateShipment.mutateAsync(shipment);
      console.log("> shipment duplicate created successfully!");

      toast({
        title: "Sendung erfolgreich dupliziert!",
        description: "Seite „Etikett erstellen“ für die neue Sendung wird geöffnet.",
      });

      router.push(
        p`${basePath}/create_label?shipment_id=${duplicatedShipment.id}`,
      );
    } catch (error) {
      console.error("Sendung konnte nicht dupliziert werden:", error);
      toast({
        variant: "destructive",
        title: "Sendung konnte nicht dupliziert werden",
        description: "Bitte erneut versuchen oder den Support kontaktieren, falls das Problem weiterhin besteht.",
      });
    }
  };

  const handleConfirm = async () => {
    if (!confirmAction) return;

    try {
      await confirmAction.onConfirm();
      setConfirmDialogOpen(false);
      setConfirmAction(null);
    } catch (error) {
      console.error('Bestätigungsaktion fehlgeschlagen:', error);
      // Dialog stays open for retry
    }
  };

  // STC: Etikett direkt an den Zebra-Drucker (ZPL über den Server, Endpunkt /v1/stc/shipments/<id>/zebra)
  const karrioClient: any = useKarrio();
  const { metadata: apiMeta }: any = useAPIMetadata();
  const [zebraLaeuft, setZebraLaeuft] = useState(false);
  const hatZpl = !!(shipment as any)?.meta?.stc_zpl;
  const zebraDrucken = async () => {
    setZebraLaeuft(true);
    try {
      const basis = String(apiMeta?.HOST || "").replace(/\/$/, "");
      await karrioClient.axios.post(`${basis}/v1/stc/shipments/${shipment.id}/zebra`);
      toast({ title: "An Zebra gesendet", description: "Das Etikett wird gedruckt." });
    } catch (e: any) {
      const msg = e?.response?.data?.errors?.[0]?.message || e?.message || "Unbekannter Fehler";
      toast({ variant: "destructive", title: "Zebra-Druck fehlgeschlagen", description: msg });
    } finally {
      setZebraLaeuft(false);
    }
  };

  // STC: gleiche Einträge, wahlweise als Menü oder als Knopfleiste (inline)
  const textVon = (k: any): string =>
    typeof k === "string" || typeof k === "number" ? String(k)
      : Array.isArray(k) ? k.map(textVon).join("")
        : k?.props?.children !== undefined ? textVon(k.props.children) : "";
  const STC_SYMBOLE: [RegExp, any][] = [
    [/^Etikett PDF/, FileDown], [/Zebra|^Etikett drucken/, Printer], [/^Rechnung/, FileText], [/duplizieren/, Copy], [/stornieren/, XCircle],
    [/^Etikett kaufen/, ShoppingCart], [/^Markieren/, Flag], [/^Herunterladen/, Download], [/anzeigen/, Eye],
  ];
  const MenuItem = ({ children, onClick, disabled, ...rest }: any) => {
    if (!inline) return <DropdownMenuItem onClick={onClick} disabled={disabled} {...rest}>{children}</DropdownMenuItem>;
    const text = textVon(children);
    const Symbol = (STC_SYMBOLE.find(([r]) => r.test(text)) || [])[1];
    const rot = /stornieren/.test(text);
    return (
      <Button variant="outline" size="sm" onClick={onClick} disabled={disabled}
        className={"h-8 gap-1.5 " + (rot ? "text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700" : "")}>
        {Symbol && <Symbol className="h-4 w-4" />}
        {children}
      </Button>
    );
  };
  const MenuRoot = inline ? ({ children }: any) => <>{children}</> : DropdownMenu;
  const MenuContent = inline
    ? ({ children }: any) => <div className="flex flex-wrap items-center justify-end gap-2">{children}</div>
    : DropdownMenuContent;
  const Trenner = inline ? () => null : DropdownMenuSeparator;

  return (
    <div key={`menu-${shipment.id}`}>
      <MenuRoot>
        {!inline && (<DropdownMenuTrigger asChild>
          <Button
            variant={variant}
            size="icon"
            className="h-8 w-8 p-0 hover:bg-muted"
          >
            <MoreHorizontal className="h-4 w-4" />
            <span className="sr-only">Menü öffnen</span>
          </Button>
        </DropdownMenuTrigger>)}
        <MenuContent
          align="end"
          className="w-56"
          id={`shipment-menu-${shipment.id}`}
          role="menu"
        >

          {!isViewing && (
            <MenuItem onClick={displayDetails}>
              <span>Sendung anzeigen</span>
            </MenuItem>
          )}

          {isNone(shipment.label_url) &&
            shipment.status === ShipmentStatusEnum.draft && (
              <MenuItem onClick={createLabel}>
                <span>Etikett kaufen</span>
              </MenuItem>
            )}

          {!isNone(shipment.label_url) && (
            <MenuItem
              onClick={() => documentPrinter.openShipmentLabel(
                shipment.id,
                { format: (shipment.label_type || "pdf").toLowerCase() as FormatType, doc: "label" }
              )}
              disabled={documentPrinter.isLoading}
            >
              <span>{hatZpl ? "Etikett PDF" : "Etikett drucken"}</span>
            </MenuItem>
          )}
          {!isNone(shipment.label_url) && hatZpl && (
            <MenuItem onClick={zebraDrucken} disabled={zebraLaeuft}>
              <span>{zebraLaeuft ? "Wird an Zebra gesendet …" : "Etikett drucken"}</span>
            </MenuItem>
          )}

          {!isNone(shipment.invoice_url) && (
            <MenuItem
              onClick={() => documentPrinter.openShipmentLabel(
                shipment.id,
                { format: "pdf", doc: "invoice" }
              )}
              disabled={documentPrinter.isLoading}
            >
              <span>Rechnung drucken</span>
            </MenuItem>
          )}

          <MenuItem onClick={duplicateShipment}>
            <span>Sendung duplizieren</span>
          </MenuItem>

          {![
            ShipmentStatusEnum.cancelled,
            ShipmentStatusEnum.delivered,
          ].includes(shipment.status as any) && (
              <MenuItem
                onClick={() => {
                  setConfirmAction({
                    title: "Sendung stornieren",
                    description: `Sendung ${shipment.id} wirklich stornieren? Diese Aktion kann nicht rückgängig gemacht werden.`,
                    confirmLabel: "Submit",
                    onConfirm: cancelShipment(shipment),
                  });
                  setConfirmDialogOpen(true);
                }}
                className="text-destructive focus:text-destructive"
              >
                <span>Sendung stornieren</span>
              </MenuItem>
            )}

          {shipment.carrier_name &&
            isNoneOrEmpty(shipment.tracker_id) &&
            ![
              ShipmentStatusEnum.cancelled,
              ShipmentStatusEnum.delivered,
              ManualShipmentStatusEnum.delivery_failed,
            ].includes(shipment.status as any) && (
              <>
                <Trenner />

                {shipment.status === ShipmentStatusEnum.created && (
                  <MenuItem
                    onClick={() => {
                      setConfirmAction({
                        title: "Sendungsstatus aktualisieren",
                        description: `Sendung ${shipment.id} als ${formatRef(ManualShipmentStatusEnum.in_transit.toString())} markieren?`,
                        confirmLabel: "Apply",
                        onConfirm: changeStatus(
                          shipment,
                          ManualShipmentStatusEnum.in_transit,
                        ),
                      });
                      setConfirmDialogOpen(true);
                    }}
                  >
                    <span>Markieren als {formatRef(ManualShipmentStatusEnum.in_transit.toString())}</span>
                  </MenuItem>
                )}

                {[
                  ShipmentStatusEnum.created,
                  ShipmentStatusEnum.in_transit,
                ].includes(shipment.status as any) && (
                    <MenuItem
                      onClick={() => {
                        setConfirmAction({
                          title: "Sendungsstatus aktualisieren",
                          description: `Sendung ${shipment.id} als ${formatRef(ManualShipmentStatusEnum.needs_attention.toString())} markieren?`,
                          confirmLabel: "Save",
                          onConfirm: changeStatus(
                            shipment,
                            ManualShipmentStatusEnum.needs_attention,
                          ),
                        });
                        setConfirmDialogOpen(true);
                      }}
                    >
                      <span>Markieren als {formatRef(ManualShipmentStatusEnum.needs_attention.toString())}</span>
                    </MenuItem>
                  )}

                {[
                  ShipmentStatusEnum.created,
                  ShipmentStatusEnum.in_transit,
                  ShipmentStatusEnum.needs_attention,
                ].includes(shipment.status as any) && (
                    <MenuItem
                      onClick={() => {
                        setConfirmAction({
                          title: "Sendungsstatus aktualisieren",
                          description: `Sendung ${shipment.id} als ${formatRef(ManualShipmentStatusEnum.delivery_failed.toString())} markieren?`,
                          confirmLabel: "Save",
                          onConfirm: changeStatus(
                            shipment,
                            ManualShipmentStatusEnum.delivery_failed,
                          ),
                        });
                        setConfirmDialogOpen(true);
                      }}
                    >
                      <span>Markieren als {formatRef(ManualShipmentStatusEnum.delivery_failed.toString())}</span>
                    </MenuItem>
                  )}

                {[
                  ShipmentStatusEnum.created,
                  ShipmentStatusEnum.in_transit,
                  ShipmentStatusEnum.needs_attention,
                ].includes(shipment.status as any) && (
                    <MenuItem
                      onClick={() => {
                        setConfirmAction({
                          title: "Sendungsstatus aktualisieren",
                          description: `Sendung ${shipment.id} als ${formatRef(ManualShipmentStatusEnum.delivered.toString())} markieren?`,
                          confirmLabel: "Save",
                          onConfirm: changeStatus(
                            shipment,
                            ManualShipmentStatusEnum.delivered,
                          ),
                        });
                        setConfirmDialogOpen(true);
                      }}
                    >
                      <span>Markieren als {formatRef(ManualShipmentStatusEnum.delivered.toString())}</span>
                    </MenuItem>
                  )}
              </>
            )}

          {(document_templates?.edges || []).length > 0 && (
            <Trenner />
          )}

          {(document_templates?.edges || []).map(({ node: template }) => (
            <MenuItem
              key={template.id}
              onClick={() => documentPrinter.openTemplate(
                template.id,
                { shipments: shipment.id }
              )}
              disabled={documentPrinter.isLoading}
            >
              <span>Herunterladen {template.name}</span>
            </MenuItem>
          ))}
        </MenuContent>
      </MenuRoot>

      {confirmAction && (
        <DeleteConfirmationDialog
          open={confirmDialogOpen}
          onOpenChange={setConfirmDialogOpen}
          title={confirmAction.title}
          description={confirmAction.description}
          confirmLabel={confirmAction.title === "Sendung stornieren" ? "Stornieren" : confirmAction.confirmLabel}
          cancelLabel={confirmAction.title === "Sendung stornieren" ? "Zurück" : "Abbrechen"}
          onConfirm={handleConfirm}
        />
      )}
    </div>
  );
};
