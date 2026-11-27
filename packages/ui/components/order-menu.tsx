"use client";

import {
  DocumentTemplateType,
  OrderType,
  OrderStatusEnum,
} from "@karrio/types";
import { useDocumentTemplates } from "@karrio/hooks/document-template";
import { useDocumentPrinter } from "@karrio/hooks/resource-token";
import { DeleteConfirmationDialog } from "./delete-confirmation-dialog";
import React, { useState } from "react";
import { useOrderMutation } from "@karrio/hooks/order";
import { useRouter } from "next/navigation";
import { useAppMode } from "@karrio/hooks/app-mode";
import { useToast } from "@karrio/ui/hooks/use-toast";
import { p } from "@karrio/lib";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { Button } from "./ui/button";
import { MoreHorizontal } from "lucide-react";

interface OrderMenuComponent extends React.InputHTMLAttributes<HTMLDivElement> {
  order: OrderType;
  templates?: DocumentTemplateType[];
  isViewing?: boolean;
  variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link";
}

export const OrderMenu = ({
  order,
  isViewing,
  variant = "ghost",
}: OrderMenuComponent): JSX.Element => {
  const router = useRouter();
  const { basePath } = useAppMode();
  const documentPrinter = useDocumentPrinter();
  const mutation = useOrderMutation();
  const { toast } = useToast();
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    onConfirm: () => Promise<any>;
  } | null>(null);
  const {
    query: { data: { document_templates } = {}, isLoading: templatesLoading },
  } = useDocumentTemplates({
    related_object: "order",
    active: true,
  } as any);

  const templates = document_templates?.edges || [];

  const displayDetails = (_: React.MouseEvent) => {
    toast({
      title: "Bestelldetails werden geöffnet …",
      description: "Weiter zu den Bestelldetails.",
    });

    router.push(p`${basePath}/orders/${order.id}`);
  };

  const navigateToCreateLabel = (_: React.MouseEvent) => {
    toast({
      title: "Seite zum Erstellen des Etiketts wird geöffnet …",
      description: "Weiter zum Erstellen eines Etiketts für diese Bestellung.",
    });

    router.push(p`${basePath}/orders/create_label?shipment_id=${computeShipmentId(order)}&order_id=${order?.id}`);
  };

  const navigateToEditOrder = (_: React.MouseEvent) => {
    toast({
      title: "Seite zum Bearbeiten der Bestellung wird geöffnet …",
      description: "Weiter zum Bearbeiten dieses Bestellentwurfs.",
    });

    router.push(p`${basePath}/draft_orders/${order?.id}`);
  };

  const cancelOrder = (order: OrderType) => async () => {
    await mutation.cancelOrder.mutateAsync(order);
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

  const computeShipmentId = (order: OrderType) => {
    return order.shipments.find((s) => s.status === "draft")?.id || "new";
  };

  return (
    <div key={`menu-${order.id}`}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant={variant}
            size="icon"
            className="h-8 w-8 p-0 hover:bg-muted"
          >
            <MoreHorizontal className="h-4 w-4" />
            <span className="sr-only">Menü öffnen</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="w-56"
          id={`order-menu-${order.id}`}
          role="menu"
        >
          {["unfulfilled", "partial"].includes(order?.status) && (
            <DropdownMenuItem onClick={navigateToCreateLabel} className="cursor-pointer">
              <span>Etikett erstellen</span>
            </DropdownMenuItem>
          )}

          {(order.shipments || []).filter(
            (s) => !["cancelled", "draft"].includes(s.status),
          ).length > 0 && (
            <DropdownMenuItem
              onClick={() => {
                const format = (order.shipments || []).filter((s) => !["cancelled", "draft"].includes(s.status))[0].label_type?.toLowerCase() || "pdf";
                documentPrinter.openOrderLabels([order.id], { format: format as any });
              }}
              disabled={documentPrinter.isLoading}
              className="cursor-pointer"
            >
              <span>{`Versandlabel${
                (order.shipments || []).filter((s) => !["cancelled", "draft"].includes(s.status)).length > 1 ? "s" : ""
              } drucken`}</span>
            </DropdownMenuItem>
          )}

          {!isViewing && (
            <DropdownMenuItem onClick={displayDetails} className="cursor-pointer">
              <span>Bestellung ansehen</span>
            </DropdownMenuItem>
          )}

          {order.source === "draft" && order.shipments.length === 0 && (
            <>
              <DropdownMenuItem onClick={navigateToEditOrder} className="cursor-pointer">
                <span>Bestellung bearbeiten</span>
              </DropdownMenuItem>
              {order.status !== "cancelled" && (
                <DropdownMenuItem
                  onClick={() => {
                    setConfirmAction({
                      title: "Bestellung löschen",
                      description: `Bestellung ${order.id} wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden.`,
                      confirmLabel: "Submit",
                      onConfirm: () => mutation.deleteOrder.mutateAsync({ id: order.id }),
                    });
                    setConfirmDialogOpen(true);
                  }}
                  className="text-destructive focus:text-destructive cursor-pointer"
                >
                  <span>Bestellung löschen</span>
                </DropdownMenuItem>
              )}
            </>
          )}

          {order.status === OrderStatusEnum.Unfulfilled && (
            <DropdownMenuItem
              onClick={() => {
                setConfirmAction({
                  title: "Bestellung stornieren",
                  description: `Bestellung ${order.id} wirklich stornieren? Diese Aktion kann nicht rückgängig gemacht werden.`,
                  confirmLabel: "Submit",
                  onConfirm: cancelOrder(order),
                });
                setConfirmDialogOpen(true);
              }}
              className="text-destructive focus:text-destructive cursor-pointer"
            >
              <span>Bestellung stornieren</span>
            </DropdownMenuItem>
          )}

          {templates.length > 0 &&
            !["fulfilled", "partial", "delivered", "cancelled"].includes(
              order?.status || "",
            ) && <DropdownMenuSeparator />}

          {templates.map(({ node: template }) => (
            <DropdownMenuItem
              key={template.id}
              onClick={() => documentPrinter.openTemplate(template.id, { orders: order.id })}
              disabled={documentPrinter.isLoading}
              className="cursor-pointer"
            >
              <span>Herunterladen {template.name}</span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      {confirmAction && (
        <DeleteConfirmationDialog
          open={confirmDialogOpen}
          onOpenChange={setConfirmDialogOpen}
          title={confirmAction.title}
          description={confirmAction.description}
          confirmLabel={confirmAction.title === "Cancel Order" ? "Cancel" : undefined}
          cancelLabel={confirmAction.title === "Cancel Order" ? "Go Back" : undefined}
          onConfirm={handleConfirm}
        />
      )}
    </div>
  );
};