"use client";

import React, { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogPortal } from "@karrio/ui/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuPortal } from "@karrio/ui/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@karrio/ui/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@karrio/ui/components/ui/tooltip";
import { Trash2, Plus, Copy, Settings, CheckCircle, XCircle, MoreHorizontal, Zap } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@karrio/ui/components/ui/table";
import { ConfirmationDialog } from "@karrio/ui/components/confirmation-dialog";
import { useWebhooks, useWebhookMutation } from "@karrio/hooks/webhook";
import { useNotifier } from "@karrio/ui/core/components/notifier";
import { Checkbox } from "@karrio/ui/components/ui/checkbox";
import { Button } from "@karrio/ui/components/ui/button";
import { Input } from "@karrio/ui/components/ui/input";
import { Label } from "@karrio/ui/components/ui/label";
import { Badge } from "@karrio/ui/components/ui/badge";
import { formatDateTimeLong } from "@karrio/lib";
import { NotificationType } from "@karrio/types";
import { EventTypes } from "@karrio/types";
import CodeMirror from "@uiw/react-codemirror";
import { json } from "@codemirror/lang-json";

interface CreateWebhookFormData {
  url: string;
  description: string;
  enabled_events: EventTypes[];
  disabled: boolean;
  secret: string;
}

const TEST_PAYLOADS: Record<string, string> = {
  "plain event": JSON.stringify(
    {
      event: "all",
      data: {
        message: "Dies ist eine einfache Benachrichtigung",
      },
    },
    null,
    2,
  ),
  "shipment purchased": JSON.stringify(
    {
      event: "shipment.purchased",
      data: {
        id: "shp_4998174814864a0690a1d0d626c101e1",
        status: "created",
        carrier_name: "canadapost",
        carrier_id: "canadapost",
        label: "JVBERiqrnC --- gekürztes Base64-Etikett ---",
        tracking_number: "123456789012",
        shipment_identifier: "123456789012",
        selected_rate: {
          id: "rat_fe4608bfc02445b387ada33e0da8d1f1",
          carrier_name: "canadapost",
          carrier_id: "canadapost",
          currency: "CAD",
          service: "canadapost_regular_parcel",
          total_charge: 46.45,
          transit_days: 10,
          extra_charges: [
            { name: "Fuel surcharge", amount: 4.17, currency: "CAD" },
            { name: "SMB Savings", amount: -2.95, currency: "CAD" },
          ],
          meta: null,
          test_mode: true,
        },
        service: "canadapost_priority",
        shipper: {
          postal_code: "V6M2V9",
          city: "Vancouver",
          person_name: "Jane Doe",
          country_code: "CA",
          state_code: "BC",
          address_line1: "5840 Oak St",
        },
        recipient: {
          postal_code: "E1C4Z8",
          city: "Moncton",
          person_name: "John Doe",
          country_code: "CA",
          state_code: "NB",
          address_line1: "125 Church St",
        },
        parcels: [
          {
            weight: 1,
            width: 46,
            height: 46,
            length: 40.6,
            package_preset: "canadapost_corrugated_large_box",
            is_document: false,
            weight_unit: "KG",
            dimension_unit: "CM",
          },
        ],
        label_type: "PDF",
        test_mode: true,
        messages: [],
      },
    },
    null,
    2,
  ),
  "tracker updated": JSON.stringify(
    {
      id: "evt_xxxxxxx",
      type: "tracker_updated",
      data: {
        carrier_id: "ups",
        carrier_name: "ups",
        delivered: false,
        events: [
          { code: "OF", date: "2024-12-17", description: "In Zustellung", location: "Brandon, MB, CA", time: "13:28 PM" },
          { code: "OF", date: "2024-12-16", description: "Wetterbedingt verzögert sich die Zustellung um einen Werktag.", location: "Winnipeg, MB, CA", time: "16:00 PM" },
          { code: "OF", date: "2024-12-15", description: "Im Paketzentrum eingetroffen", location: "Winnipeg, MB, CA", time: "12:00 PM" },
        ],
        id: "trk_174406e4601f40e6abe9d68e42d877a0",
        info: {
          carrier_tracking_link: "https://www.ups.com/track?tracknum=1ZA82D672023568121",
          shipment_service: "UPS Standard",
          source: "api",
        },
        status: "in_transit",
        test_mode: false,
        tracking_number: "1ZA82D672023568121",
      },
      test_mode: false,
      pending_webhooks: 0,
    },
    null,
    2,
  ),
  "tracker created": JSON.stringify(
    {
      id: "evt_xxxxxxx",
      type: "tracker_created",
      data: {
        id: "trk_4523340a1b9d48538987a7cedf162f5a",
        carrier_name: "seko",
        carrier_id: "seko",
        tracking_number: "999880931315",
        info: {
          customer_name: "Zeeshan Malik",
          shipment_service: "SEKO ECOMMERCE STANDARD TRACKED",
          shipment_origin_country: "GB",
          shipment_destination_country: "NL",
          source: "api",
        },
        events: [
          { date: "2024-12-17", description: "Internationaler Transport ins Zielland", location: "EGHAM, SURREY,GB", code: "OP-4", time: "11:06 AM" },
          { date: "2024-12-17", description: "Im Exportzentrum bearbeitet", location: "Egham, Surrey,GB", code: "OP-3", time: "09:18 AM" },
        ],
        delivered: false,
        test_mode: false,
        status: "in_transit",
      },
    },
    null,
    2,
  ),
};

export function WebhooksView() {
  const notifier = useNotifier();
  const { query } = useWebhooks();
  const { createWebhook, updateWebhook, deleteWebhook, testWebhook } = useWebhookMutation();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingWebhook, setEditingWebhook] = useState<any>(null);
  const [testingWebhook, setTestingWebhook] = useState<any>(null);
  const [testPayloadKey, setTestPayloadKey] = useState("plain event");
  const [isTesting, setIsTesting] = useState(false);
  const [showSecrets, setShowSecrets] = useState<Record<string, boolean>>({});
  const [formData, setFormData] = useState<CreateWebhookFormData>({
    url: "",
    description: "",
    enabled_events: [],
    disabled: false,
    secret: "",
  });

  const webhooks = query.data?.webhooks?.edges?.map(edge => edge.node) || [];

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createWebhook.mutateAsync(formData);
      notifier.notify({
        type: NotificationType.success,
        message: "Webhook erfolgreich angelegt"
      });
      setIsCreateOpen(false);
      setFormData({
        url: "",
        description: "",
        enabled_events: [],
        disabled: false,
        secret: "",
      });
      query.refetch();
    } catch (error: any) {
      notifier.notify({
        type: NotificationType.error,
        message: error?.message || "Webhook konnte nicht angelegt werden"
      });
    }
  };

  const handleUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingWebhook) return;

    try {
      await updateWebhook.mutateAsync({
        id: editingWebhook.id,
        ...formData
      });
      notifier.notify({
        type: NotificationType.success,
        message: "Webhook erfolgreich aktualisiert"
      });
      setEditingWebhook(null);
      query.refetch();
    } catch (error: any) {
      notifier.notify({
        type: NotificationType.error,
        message: error?.message || "Webhook konnte nicht aktualisiert werden"
      });
    }
  };

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<any>(null);
  const askDelete = (webhook: any) => { setPendingDelete(webhook); setConfirmOpen(true); };
  const handleDeleteConfirmed = async () => {
    if (!pendingDelete) return;
    try {
      await deleteWebhook.mutateAsync({ id: pendingDelete.id });
      notifier.notify({ type: NotificationType.success, message: "Webhook erfolgreich gelöscht" });
      query.refetch();
    } catch (error: any) {
      notifier.notify({ type: NotificationType.error, message: error?.message || "Webhook konnte nicht gelöscht werden" });
    } finally {
      setPendingDelete(null);
    }
  };

  const handleEdit = (webhook: any) => {
    setEditingWebhook(webhook);
    setFormData({
      url: webhook.url || "",
      description: webhook.description || "",
      enabled_events: webhook.enabled_events || [],
      disabled: webhook.disabled || false,
      secret: webhook.secret || "",
    });
  };

  const handleTest = (webhook: any) => {
    setTestingWebhook(webhook);
    setTestPayloadKey("plain event");
  };

  const handleTestSubmit = async () => {
    if (!testingWebhook) return;
    setIsTesting(true);
    try {
      await testWebhook.mutateAsync({
        id: testingWebhook.id,
        payload: JSON.parse(TEST_PAYLOADS[testPayloadKey]),
      });
      notifier.notify({
        type: NotificationType.success,
        message: "Webhook erfolgreich benachrichtigt",
      });
    } catch (error: any) {
      notifier.notify({
        type: NotificationType.error,
        message: error?.message || "Webhook konnte nicht getestet werden",
      });
    } finally {
      setIsTesting(false);
    }
  };

  const toggleSecret = (webhookId: string) => {
    setShowSecrets(prev => ({
      ...prev,
      [webhookId]: !prev[webhookId]
    }));
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    notifier.notify({
      type: NotificationType.success,
      message: "In die Zwischenablage kopiert"
    });
  };

  const getStatusIcon = (webhook: any) => {
    if (webhook.disabled) {
      return <XCircle className="h-4 w-4 text-red-600" />;
    }
    return <CheckCircle className="h-4 w-4 text-green-600" />;
  };

  const eventTypeOptions = [
    { value: EventTypes.order_created, label: "Bestellung angelegt" },
    { value: EventTypes.order_updated, label: "Bestellung aktualisiert" },
    { value: EventTypes.order_fulfilled, label: "Bestellung erfüllt" },
    { value: EventTypes.order_cancelled, label: "Bestellung storniert" },
    { value: EventTypes.shipment_purchased, label: "Sendung gekauft" },
    { value: EventTypes.shipment_cancelled, label: "Sendung storniert" },
    { value: EventTypes.shipment_fulfilled, label: "Sendung erfüllt" },
    { value: EventTypes.tracker_created, label: "Sendungsverfolgung angelegt" },
    { value: EventTypes.tracker_updated, label: "Sendungsverfolgung aktualisiert" },
  ];

  return (
    <div className="h-full flex flex-col bg-background">
      <div className="px-4 py-3 border-b border-border">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Webhooks</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Webhook-Endpunkte und Ereignis-Abonnements verwalten
            </p>
          </div>
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Webhook anlegen
              </Button>
            </DialogTrigger>
            <DialogPortal container={typeof document !== 'undefined' ? document.getElementById('devtools-portal') as any : undefined}>
              <DialogContent className="devtools-theme dark bg-popover border-border text-foreground">
                <DialogHeader className="bg-popover border-b border-border px-4 py-3">
                  <DialogTitle className="text-foreground">Neuen Webhook anlegen</DialogTitle>
                  <DialogDescription className="text-muted-foreground">
                    Neuen Webhook-Endpunkt hinzufügen, um Ereignisbenachrichtigungen zu empfangen
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleCreateSubmit} className="space-y-4 p-4 pb-8">
                  <div>
                    <Label htmlFor="url" className="text-muted-foreground">Endpunkt-URL</Label>
                    <Input
                      id="url"
                      type="url"
                      placeholder="https://your-domain.com/webhook"
                      value={formData.url}
                      onChange={(e) => setFormData(prev => ({ ...prev, url: e.target.value }))}
                      required
                      className="bg-input border-border text-foreground placeholder:text-muted-foreground"
                    />
                  </div>
                  <div>
                    <Label htmlFor="description" className="text-muted-foreground">Beschreibung</Label>
                    <Input
                      id="description"
                      placeholder="Optionale Beschreibung"
                      value={formData.description}
                      onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                      className="bg-input border-border text-foreground placeholder:text-muted-foreground"
                    />
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Zu abonnierende Ereignisse</Label>
                    <div className="grid grid-cols-2 gap-2 mt-2">
                      {eventTypeOptions.map((option) => (
                        <div key={option.value} className="flex items-center space-x-2">
                          <Checkbox
                            id={option.value}
                            checked={formData.enabled_events.includes(option.value)}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                setFormData(prev => ({
                                  ...prev,
                                  enabled_events: [...prev.enabled_events, option.value]
                                }));
                              } else {
                                setFormData(prev => ({
                                  ...prev,
                                  enabled_events: prev.enabled_events.filter(e => e !== option.value)
                                }));
                              }
                            }}
                          />
                          <Label htmlFor={option.value} className="text-sm text-muted-foreground">
                            {option.label}
                          </Label>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="secret" className="text-muted-foreground">Geheimnis (optional)</Label>
                    <Input
                      id="secret"
                      placeholder="Webhook-Geheimnis zur Signaturprüfung"
                      value={formData.secret}
                      onChange={(e) => setFormData(prev => ({ ...prev, secret: e.target.value }))}
                      className="bg-input border-border text-foreground placeholder:text-muted-foreground"
                    />
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="disabled"
                      checked={formData.disabled}
                      onCheckedChange={(checked) => setFormData(prev => ({ ...prev, disabled: !!checked }))}
                    />
                    <Label htmlFor="disabled" className="text-sm text-muted-foreground">
                      Deaktiviert anlegen
                    </Label>
                  </div>
                  <div className="flex justify-end space-x-2">
                    <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)} className="!text-foreground !bg-card !border-border hover:!bg-primary/10 hover:!border-primary hover:!text-primary">
                      Abbrechen
                    </Button>
                    <Button type="submit" disabled={createWebhook.isLoading}>
                      {createWebhook.isLoading ? "Wird angelegt …" : "Webhook anlegen"}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </DialogPortal>
          </Dialog>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-4">
        {query.isLoading ? (
          <div className="flex items-center justify-center h-full">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-400"></div>
          </div>
        ) : webhooks.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-muted-foreground mb-4">
              <svg className="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-foreground mb-2">Keine Webhooks eingerichtet</h3>
            <p className="text-muted-foreground mb-4">Ersten Webhook anlegen, um Ereignisbenachrichtigungen zu empfangen.</p>
            <Button onClick={() => setIsCreateOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Webhook anlegen
            </Button>
          </div>
        ) : (
          <div className="border-b border-border overflow-x-auto sm:overflow-x-visible" style={{ touchAction: 'pan-x', WebkitOverflowScrolling: 'touch', overscrollBehaviorX: 'contain' }}>
            <div className="inline-block w-full min-w-[900px] sm:min-w-0 align-top">
              <Table className="w-full table-auto">
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-foreground">Endpunkt</TableHead>
                    <TableHead className="text-foreground">Status</TableHead>
                    <TableHead className="text-foreground">Ereignisse</TableHead>
                    <TableHead className="text-foreground">Erstellt</TableHead>
                    <TableHead className="w-12 text-foreground"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {webhooks.map((webhook) => (
                    <TableRow key={webhook.id}>
                      <TableCell className="font-medium">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            {getStatusIcon(webhook)}
                            <span className="truncate text-sm text-foreground">{webhook.url}</span>
                          </div>
                          {webhook.description && (
                            <p className="text-xs text-muted-foreground truncate">
                              {webhook.description}
                            </p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={webhook.disabled ? "destructive" : "default"}>
                          {webhook.disabled ? "Deaktiviert" : "Aktiv"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="max-w-md">
                          {webhook.enabled_events && webhook.enabled_events.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {webhook.enabled_events.slice(0, 2).map((event: EventTypes) => (
                                <Badge key={event} variant="secondary" className="text-xs">
                                  {event}
                                </Badge>
                              ))}
                              {webhook.enabled_events.length > 2 && (
                                <>
                                  <div className="hidden sm:block">
                                    <TooltipProvider>
                                      <Tooltip>
                                        <TooltipTrigger asChild>
                                          <Badge variant="secondary" className="text-xs cursor-default">
                                            +{webhook.enabled_events.length - 2}
                                          </Badge>
                                        </TooltipTrigger>
                                        <TooltipContent side="bottom" sideOffset={6} className="devtools-theme dark bg-popover text-foreground border border-border">
                                          <div className="max-w-xs text-xs space-y-1">
                                            {webhook.enabled_events.slice(2).map((event: EventTypes) => (
                                              <div key={event}>{event}</div>
                                            ))}
                                          </div>
                                        </TooltipContent>
                                      </Tooltip>
                                    </TooltipProvider>
                                  </div>
                                  <div className="sm:hidden">
                                    <DropdownMenu>
                                      <DropdownMenuTrigger asChild>
                                        <Button variant="secondary" size="sm" className="h-5 px-2 text-xs">
                                          +{webhook.enabled_events.length - 2}
                                        </Button>
                                      </DropdownMenuTrigger>
                                      <DropdownMenuPortal container={typeof document !== 'undefined' ? document.getElementById('devtools-portal') as any : undefined}>
                                        <DropdownMenuContent side="bottom" align="start" className="devtools-theme dark bg-popover text-foreground border border-border">
                                          <div className="max-w-xs text-xs space-y-1 px-2 py-1">
                                            {webhook.enabled_events.slice(2).map((event: EventTypes) => (
                                              <div key={event}>{event}</div>
                                            ))}
                                          </div>
                                        </DropdownMenuContent>
                                      </DropdownMenuPortal>
                                    </DropdownMenu>
                                  </div>
                                </>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground">Keine Ereignisse</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm text-muted-foreground">
                          {formatDateTimeLong(webhook.created_at)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 p-0 text-muted-foreground">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuPortal container={typeof document !== 'undefined' ? document.getElementById('devtools-portal') as any : undefined}>
                            <DropdownMenuContent align="end" className="devtools-theme dark bg-popover text-foreground border-border">
                              <DropdownMenuItem onClick={() => handleEdit(webhook)} className="text-foreground focus:bg-primary/20 focus:text-foreground">
                                <Settings className="h-4 w-4 mr-2" />
                                Konfigurieren
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleTest(webhook)} className="text-foreground focus:bg-primary/20 focus:text-foreground">
                                <Zap className="h-4 w-4 mr-2" />
                                Test
                              </DropdownMenuItem>
                              {webhook.secret && (
                                <DropdownMenuItem onClick={() => copyToClipboard(webhook.secret || "")} className="text-foreground focus:bg-primary/20 focus:text-foreground">
                                  <Copy className="h-4 w-4 mr-2" />
                                  Geheimnis kopieren
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuItem onClick={() => copyToClipboard(webhook.url || "")} className="text-foreground focus:bg-primary/20 focus:text-foreground">
                                <Copy className="h-4 w-4 mr-2" />
                                URL kopieren
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => askDelete(webhook)}
                                className="text-destructive"
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Löschen
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenuPortal>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}
      </div>

      {/* Edit Webhook Dialog */}
      <Dialog open={!!editingWebhook} onOpenChange={() => setEditingWebhook(null)}>
        <DialogPortal container={typeof document !== 'undefined' ? document.getElementById('devtools-portal') as any : undefined}>
          <DialogContent className="devtools-theme dark bg-popover border-border text-foreground">
            <DialogHeader className="bg-popover border-b border-border px-4 py-3">
              <DialogTitle className="text-foreground">Webhook bearbeiten</DialogTitle>
              <DialogDescription className="text-muted-foreground">
                Konfiguration des Webhook-Endpunkts aktualisieren
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleUpdateSubmit} className="space-y-4 p-4 pb-8">
              <div>
                <Label htmlFor="edit-url" className="text-muted-foreground">Endpunkt-URL</Label>
                <Input
                  id="edit-url"
                  type="url"
                  value={formData.url}
                  onChange={(e) => setFormData(prev => ({ ...prev, url: e.target.value }))}
                  required
                  className="bg-input border-border text-foreground placeholder:text-muted-foreground"
                />
              </div>
              <div>
                <Label htmlFor="edit-description" className="text-muted-foreground">Beschreibung</Label>
                <Input
                  id="edit-description"
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  className="bg-input border-border text-foreground placeholder:text-muted-foreground"
                />
              </div>
              <div>
                <Label className="text-muted-foreground">Zu abonnierende Ereignisse</Label>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  {eventTypeOptions.map((option) => (
                    <div key={option.value} className="flex items-center space-x-2">
                      <Checkbox
                        id={`edit-${option.value}`}
                        checked={formData.enabled_events.includes(option.value)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setFormData(prev => ({
                              ...prev,
                              enabled_events: [...prev.enabled_events, option.value]
                            }));
                          } else {
                            setFormData(prev => ({
                              ...prev,
                              enabled_events: prev.enabled_events.filter(e => e !== option.value)
                            }));
                          }
                        }}
                      />
                      <Label htmlFor={`edit-${option.value}`} className="text-sm text-muted-foreground">
                        {option.label}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <Label htmlFor="edit-secret" className="text-muted-foreground">Geheimschlüssel</Label>
                <Input
                  id="edit-secret"
                  value={formData.secret}
                  onChange={(e) => setFormData(prev => ({ ...prev, secret: e.target.value }))}
                  className="bg-input border-border text-foreground placeholder:text-muted-foreground"
                />
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="edit-disabled"
                  checked={formData.disabled}
                  onCheckedChange={(checked) => setFormData(prev => ({ ...prev, disabled: !!checked }))}
                />
                <Label htmlFor="edit-disabled" className="text-sm text-muted-foreground">
                  Deaktiviert
                </Label>
              </div>
              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setEditingWebhook(null)} className="!text-foreground !bg-card !border-border hover:!bg-primary/10 hover:!border-primary hover:!text-primary">
                  Abbrechen
                </Button>
                <Button type="submit" disabled={updateWebhook.isLoading}>
                  {updateWebhook.isLoading ? "Wird aktualisiert …" : "Webhook aktualisieren"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </DialogPortal>
      </Dialog>

      {/* Test Webhook Dialog */}
      <Dialog open={!!testingWebhook} onOpenChange={() => setTestingWebhook(null)}>
        <DialogPortal container={typeof document !== 'undefined' ? document.getElementById('devtools-portal') as any : undefined}>
          <DialogContent className="devtools-theme dark bg-popover border-border text-foreground sm:max-w-lg">
            <DialogHeader className="bg-popover border-b border-border px-4 py-3">
              <DialogTitle className="text-foreground">Webhook-Endpunkt testen</DialogTitle>
              <DialogDescription className="text-muted-foreground">
                Testbenachrichtigung an den Webhook-Endpunkt senden
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 p-4 pb-8">
              <div className="text-sm font-medium text-foreground truncate">
                {testingWebhook?.url}
              </div>

              <div>
                <Label className="text-muted-foreground">Benachrichtigungsinhalt</Label>
                <Select value={testPayloadKey} onValueChange={setTestPayloadKey}>
                  <SelectTrigger className="w-full mt-1 text-foreground bg-input border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="devtools-theme dark bg-popover text-foreground border-border">
                    {Object.keys(TEST_PAYLOADS).map((key) => (
                      <SelectItem key={key} value={key} className="text-foreground focus:bg-primary/20 focus:text-foreground">
                        {key}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="border border-border rounded-md overflow-hidden" style={{ maxHeight: "30vh" }}>
                <CodeMirror
                  value={TEST_PAYLOADS[testPayloadKey] || ""}
                  extensions={[json()]}
                  theme="dark"
                  className="text-xs"
                  readOnly
                  basicSetup={{
                    lineNumbers: false,
                    foldGutter: true,
                    dropCursor: false,
                    allowMultipleSelections: false,
                    indentOnInput: false,
                    bracketMatching: true,
                    closeBrackets: false,
                    autocompletion: false,
                    highlightSelectionMatches: false,
                  }}
                />
              </div>

              <div className="flex justify-end space-x-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setTestingWebhook(null)}
                  disabled={isTesting}
                  className="!text-foreground !bg-card !border-border hover:!bg-primary/10 hover:!border-primary hover:!text-primary"
                >
                  Schließen
                </Button>
                <Button
                  onClick={handleTestSubmit}
                  disabled={isTesting}
                >
                  {isTesting ? "Wird gesendet …" : "Testbenachrichtigung"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </DialogPortal>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <ConfirmationDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Webhook löschen"
        description={`Webhook für ${pendingDelete?.url} wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden.`}
        onConfirm={handleDeleteConfirmed}
        confirmLabel="Delete"
      />
    </div>
  );
}
