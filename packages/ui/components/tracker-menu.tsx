"use client";

import { useTrackerMutation } from "@karrio/hooks/tracker";
import { useToast } from "@karrio/ui/hooks/use-toast";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { Button } from "./ui/button";
import { MoreHorizontal } from "lucide-react";

interface TrackerMenuProps {
  tracker: {
    id: string;
    tracking_number: string;
    carrier_name: string;
  };
  onDelete?: () => void;
  className?: string;
}

export const TrackerMenu = ({
  tracker,
  onDelete,
  className,
}: TrackerMenuProps): JSX.Element => {
  const mutation = useTrackerMutation();
  const { toast } = useToast();

  const handleResendWebhooks = async () => {
    try {
      await mutation.resendWebhooks.mutateAsync({
        entityIds: [tracker.id],
      });
      toast({
        title: "Webhooks erneut gesendet",
        description: `Webhook-Benachrichtigungen für Sendungsverfolgung ${tracker.tracking_number} ausgelöst.`,
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Webhooks konnten nicht erneut gesendet werden",
        description: error?.message || "Beim erneuten Senden der Webhooks ist ein Fehler aufgetreten.",
      });
    }
  };

  const handleRefreshTracking = async () => {
    try {
      await mutation.refreshTracker.mutateAsync({
        tracking_number: tracker.tracking_number,
        carrier_name: tracker.carrier_name,
      });
      toast({
        title: "Sendungsverfolgung aktualisiert",
        description: `Verfolgungsdaten für ${tracker.tracking_number} erneut vom Paketdienst abgerufen.`,
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Sendungsverfolgung konnte nicht aktualisiert werden",
        description: error?.message || "Beim Aktualisieren der Sendungsverfolgung ist ein Fehler aufgetreten.",
      });
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={`h-8 w-8 p-0 hover:bg-muted ${className || ""}`}
        >
          <MoreHorizontal className="h-4 w-4" />
          <span className="sr-only">Menü öffnen</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem
          onClick={handleRefreshTracking}
          disabled={mutation.refreshTracker.isLoading}
        >
          <span>Sendungsverfolgung aktualisieren</span>
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={handleResendWebhooks}
          disabled={mutation.resendWebhooks.isLoading}
        >
          <span>Webhooks erneut senden</span>
        </DropdownMenuItem>
        {onDelete && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={onDelete}
              className="text-destructive focus:text-destructive"
            >
              <span>Sendungsverfolgung löschen</span>
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
