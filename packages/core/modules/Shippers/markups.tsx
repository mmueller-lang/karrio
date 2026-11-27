"use client";

import React, { useState, useMemo } from 'react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@karrio/ui/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@karrio/ui/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@karrio/ui/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@karrio/ui/components/ui/table";
import { Plus, Search, MoreHorizontal, Edit3, Trash2, DollarSign, Percent, Zap, AlertCircle, Eye } from 'lucide-react';
import { LineChart, Line, CartesianGrid, XAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { useMarkups, useMarkupMutation, useMarkupForm, MarkupType } from "@karrio/hooks/admin-markups";
import { MarkupTypeEnum } from "@karrio/types/graphql/admin-ee";
import { Card, CardContent } from "@karrio/ui/components/ui/card";
import { StatusBadge } from "@karrio/ui/components/status-badge";
import { Button } from "@karrio/ui/components/ui/button";
import { Label } from "@karrio/ui/components/ui/label";
import { Input } from "@karrio/ui/components/ui/input";
import { useToast } from "@karrio/ui/hooks/use-toast";
import { useAdminSystemUsage } from "@karrio/hooks/admin-usage";
import { Checkbox } from "@karrio/ui/components/ui/checkbox";
import { Switch } from "@karrio/ui/components/ui/switch";
import { Alert, AlertDescription } from "@karrio/ui/components/ui/alert";
import { SelectField } from "@karrio/ui/core/components";
import { cn } from "@karrio/ui/lib/utils";
import { useSystemConnections } from "@karrio/hooks/admin-system-connections";
import { CarrierImage } from "@karrio/ui/core/components/carrier-image";
import moment from "moment";

interface CreateMarkupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: any) => Promise<void>;
}

function CreateMarkupDialog({ open, onOpenChange, onSubmit }: CreateMarkupDialogProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const {
    formData,
    updateFormData,
    handleCarrierChange,
    handleServiceChange,
    handleConnectionChange,
    handleOrganizationChange,
    resetForm,
    toMutationInput,
    availableCarriers,
    availableServices,
    systemConnections,
    organizations,
  } = useMarkupForm();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name || !formData.amount) {
      toast({
        title: "Validierungsfehler",
        description: "Bitte alle Pflichtfelder ausfüllen",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(toMutationInput());
      resetForm();
      onOpenChange(false);
    } catch (error: any) {
      toast({
        title: "Fehler beim Anlegen des Aufschlags",
        description: error.message || "Ein Fehler ist aufgetreten",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] p-0 flex flex-col">
        <DialogHeader className="px-4 py-3 border-b sticky top-0 bg-background z-10">
          <DialogTitle>Neuen Aufschlag anlegen</DialogTitle>
          <DialogDescription>
            Neuen Aufschlag einrichten, der auf Versandtarife angewendet wird
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-4 py-3">
          <form id="create-markup-form" onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <Label htmlFor="name">Name des Aufschlags *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => updateFormData({ name: e.target.value })}
                  placeholder="z. B. Treibstoffzuschlag, Bearbeitungsgebühr"
                  required
                />
              </div>

              <div>
                <Label htmlFor="markup_type">Aufschlagsart *</Label>
                <Select
                  value={formData.markup_type}
                  onValueChange={(value) => updateFormData({ markup_type: value as MarkupTypeEnum })}
                >
                  <SelectTrigger id="markup_type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={MarkupTypeEnum.AMOUNT}>Fester Betrag ($)</SelectItem>
                    <SelectItem value={MarkupTypeEnum.PERCENTAGE}>Prozentsatz (%)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="amount">
                  Betrag * {formData.markup_type === MarkupTypeEnum.PERCENTAGE ? '(%)' : '($)'}
                </Label>
                <Input
                  id="amount"
                  type="number"
                  step="0.01"
                  value={formData.amount}
                  onChange={(e) => updateFormData({ amount: e.target.value })}
                  placeholder={formData.markup_type === MarkupTypeEnum.PERCENTAGE ? "5.00" : "10.00"}
                  required
                />
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <Label htmlFor="active">Aktivstatus</Label>
                <p className="text-xs text-muted-foreground">Aktivieren, um diesen Aufschlag auf Tarife anzuwenden</p>
              </div>
              <Switch
                id="active"
                checked={formData.active}
                onCheckedChange={(checked) => updateFormData({ active: checked })}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <Label htmlFor="is_visible">Für Benutzer sichtbar</Label>
                <p className="text-xs text-muted-foreground">Diesen Aufschlag in der Tarifaufschlüsselung anzeigen</p>
              </div>
              <Switch
                id="is_visible"
                checked={formData.is_visible}
                onCheckedChange={(checked) => updateFormData({ is_visible: checked })}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="meta_type">Kategorie</Label>
                <Select
                  value={formData.meta?.type || "none"}
                  onValueChange={(value) => updateFormData({ meta: { ...formData.meta, type: value === "none" ? undefined : value } as any })}
                >
                  <SelectTrigger id="meta_type">
                    <SelectValue placeholder="Kategorie auswählen" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Keine</SelectItem>
                    <SelectItem value="brokerage-fee">Vermittlungsgebühr</SelectItem>
                    <SelectItem value="insurance">Versicherung</SelectItem>
                    <SelectItem value="surcharge">Zuschlag</SelectItem>
                    <SelectItem value="notification">Benachrichtigung</SelectItem>
                    <SelectItem value="address-validation">Adressprüfung</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="meta_plan">Plan</Label>
                <Input
                  id="meta_plan"
                  value={formData.meta?.plan || ""}
                  onChange={(e) => updateFormData({ meta: { ...formData.meta, plan: e.target.value || undefined } as any })}
                  placeholder="z. B. scale, pro, enterprise"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="feature_gate">Funktionsfreigabe</Label>
              <Input
                id="feature_gate"
                value={formData.meta?.feature_gate || ""}
                onChange={(e) => updateFormData({ meta: { ...formData.meta, feature_gate: e.target.value || undefined } as any })}
                placeholder="z. B. insurance, notification, address_validation"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Merkmalsschlüssel der Versandart, damit dieser Aufschlag zur Laufzeit angewendet wird
              </p>
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <Label htmlFor="show_in_preview">In Preislisten-Vorschau anzeigen</Label>
                <p className="text-xs text-muted-foreground">Berechnete Spalte in der Preislisten-Vorschau anzeigen</p>
              </div>
              <Switch
                id="show_in_preview"
                checked={formData.meta?.show_in_preview ?? false}
                onCheckedChange={(checked) => updateFormData({ meta: { ...formData.meta, show_in_preview: checked || undefined } as any })}
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <Label>Paketdienste (leer lassen für alle Paketdienste)</Label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="text-xs text-primary hover:text-primary/80 font-medium"
                    onClick={() => availableCarriers.forEach(c => { if (!formData.carrier_codes.includes(c)) handleCarrierChange(c, true); })}
                  >
                    Alle auswählen
                  </button>
                  <span className="text-xs text-muted-foreground">|</span>
                  <button
                    type="button"
                    className="text-xs text-primary hover:text-primary/80 font-medium"
                    onClick={() => formData.carrier_codes.forEach(c => handleCarrierChange(c, false))}
                  >
                    Leeren
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3 max-h-40 overflow-y-auto border rounded-md p-3">
                {availableCarriers.map((carrier) => (
                  <div key={carrier} className="flex items-center space-x-2">
                    <Checkbox
                      id={`carrier-${carrier}`}
                      checked={formData.carrier_codes.includes(carrier)}
                      onCheckedChange={(checked) => handleCarrierChange(carrier, !!checked)}
                    />
                    <Label
                      htmlFor={`carrier-${carrier}`}
                      className="text-sm font-normal cursor-pointer"
                    >
                      {carrier.toUpperCase()}
                    </Label>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <Label>Versandarten (leer lassen für alle Versandarten)</Label>
                {availableServices.length > 0 && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      className="text-xs text-primary hover:text-primary/80 font-medium"
                      onClick={() => availableServices.forEach(s => { if (!formData.service_codes.includes(s)) handleServiceChange(s, true); })}
                    >
                      Alle auswählen
                    </button>
                    <span className="text-xs text-muted-foreground">|</span>
                    <button
                      type="button"
                      className="text-xs text-primary hover:text-primary/80 font-medium"
                      onClick={() => formData.service_codes.forEach(s => handleServiceChange(s, false))}
                    >
                      Leeren
                    </button>
                  </div>
                )}
              </div>
              {availableServices.length > 0 ? (
                <div className="grid grid-cols-2 gap-3 max-h-40 overflow-y-auto border rounded-md p-3">
                  {availableServices.map((service) => (
                    <div key={service} className="flex items-center space-x-2">
                      <Checkbox
                        id={`service-${service}`}
                        checked={formData.service_codes.includes(service)}
                        onCheckedChange={(checked) => handleServiceChange(service, !!checked)}
                      />
                      <Label
                        htmlFor={`service-${service}`}
                        className="text-sm font-normal cursor-pointer"
                      >
                        {service.replace(/_/g, ' ')}
                      </Label>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-xs text-muted-foreground border rounded-md p-3">
                  {formData.carrier_codes.length > 0
                    ? "Keine Versandarten für die gewählten Paketdienste verfügbar"
                    : "Paketdienste wählen, um nach bestimmten Versandarten zu filtern"
                  }
                </div>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <Label>Verbindungen (leer lassen für alle Verbindungen)</Label>
                {systemConnections.length > 0 && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      className="text-xs text-primary hover:text-primary/80 font-medium"
                      onClick={() => systemConnections.forEach(({ node: c }: any) => { if (!formData.connection_ids.includes(c.id)) handleConnectionChange(c.id, true); })}
                    >
                      Alle auswählen
                    </button>
                    <span className="text-xs text-muted-foreground">|</span>
                    <button
                      type="button"
                      className="text-xs text-primary hover:text-primary/80 font-medium"
                      onClick={() => formData.connection_ids.forEach(id => handleConnectionChange(id, false))}
                    >
                      Leeren
                    </button>
                  </div>
                )}
              </div>
              {systemConnections.length > 0 ? (
                <div className="grid grid-cols-1 gap-2 max-h-40 overflow-y-auto border rounded-md p-3">
                  {systemConnections.map(({ node: connection }: any) => (
                    <div key={connection.id} className="flex items-center space-x-2">
                      <Checkbox
                        id={`connection-${connection.id}`}
                        checked={formData.connection_ids.includes(connection.id)}
                        onCheckedChange={(checked) => handleConnectionChange(connection.id, !!checked)}
                      />
                      <Label
                        htmlFor={`connection-${connection.id}`}
                        className="text-sm font-normal cursor-pointer flex-1"
                      >
                        {connection.display_name || connection.carrier_name} ({connection.carrier_id})
                      </Label>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-xs text-muted-foreground border rounded-md p-3">
                  Keine System-Verbindungen eingerichtet
                </div>
              )}
            </div>

            {organizations.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label>Organisationen (leer lassen für alle Organisationen)</Label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      className="text-xs text-primary hover:text-primary/80 font-medium"
                      onClick={() => organizations.forEach(({ node: o }: any) => { if (!formData.organization_ids.includes(o.id)) handleOrganizationChange(o.id, true); })}
                    >
                      Alle auswählen
                    </button>
                    <span className="text-xs text-muted-foreground">|</span>
                    <button
                      type="button"
                      className="text-xs text-primary hover:text-primary/80 font-medium"
                      onClick={() => formData.organization_ids.forEach(id => handleOrganizationChange(id, false))}
                    >
                      Leeren
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-2 max-h-40 overflow-y-auto border rounded-md p-3">
                  {organizations.map(({ node: org }: any) => (
                    <div key={org.id} className="flex items-center space-x-2">
                      <Checkbox
                        id={`org-${org.id}`}
                        checked={formData.organization_ids.includes(org.id)}
                        onCheckedChange={(checked) => handleOrganizationChange(org.id, !!checked)}
                      />
                      <Label
                        htmlFor={`org-${org.id}`}
                        className="text-sm font-normal cursor-pointer flex-1"
                      >
                        {org.name || org.slug}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </form>
        </div>

        <DialogFooter className="px-4 py-3 border-t sticky bottom-0 bg-background">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              resetForm();
              onOpenChange(false);
            }}
          >
            Abbrechen
          </Button>
          <Button type="submit" form="create-markup-form" disabled={isSubmitting}>
            {isSubmitting ? "Wird angelegt …" : "Aufschlag anlegen"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface EditMarkupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  markup: MarkupType | null;
  onSubmit: (data: any) => Promise<void>;
}

function EditMarkupDialog({ open, onOpenChange, markup, onSubmit }: EditMarkupDialogProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const {
    formData,
    updateFormData,
    handleCarrierChange,
    handleServiceChange,
    handleConnectionChange,
    handleOrganizationChange,
    toMutationInput,
    availableCarriers,
    availableServices,
    systemConnections,
    organizations,
  } = useMarkupForm(markup || undefined);

  React.useEffect(() => {
    if (markup) {
      updateFormData({
        name: markup.name || "",
        amount: markup.amount?.toString() ?? "",
        active: !!markup.active,
        is_visible: markup.is_visible ?? true,
        markup_type: markup.markup_type as MarkupTypeEnum,
        carrier_codes: Array.isArray(markup.carrier_codes) ? markup.carrier_codes : [],
        service_codes: Array.isArray(markup.service_codes) ? markup.service_codes : [],
        connection_ids: Array.isArray(markup.connection_ids) ? markup.connection_ids : [],
        meta: (markup as any)?.meta || {},
      } as any);
    }
  }, [markup?.id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name || !formData.amount) {
      toast({
        title: "Validierungsfehler",
        description: "Bitte alle Pflichtfelder ausfüllen",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({ ...toMutationInput(), id: markup?.id });
      onOpenChange(false);
    } catch (error: any) {
      toast({
        title: "Fehler beim Aktualisieren des Aufschlags",
        description: error.message || "Ein Fehler ist aufgetreten",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] p-0 flex flex-col">
        <DialogHeader className="px-4 py-3 border-b sticky top-0 bg-background z-10">
          <DialogTitle>Aufschlag bearbeiten</DialogTitle>
          <DialogDescription>
            Konfiguration und Einstellungen des Aufschlags aktualisieren
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-4 py-3">
          <form id="edit-markup-form" onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <Label htmlFor="edit-name">Name des Aufschlags *</Label>
                <Input
                  id="edit-name"
                  value={formData.name}
                  onChange={(e) => updateFormData({ name: e.target.value })}
                  placeholder="z. B. Treibstoffzuschlag, Bearbeitungsgebühr"
                  required
                />
              </div>

              <div>
                <Label htmlFor="edit-markup_type">Aufschlagsart *</Label>
                <Select
                  value={formData.markup_type}
                  onValueChange={(value) => updateFormData({ markup_type: value as MarkupTypeEnum })}
                >
                  <SelectTrigger id="edit-markup_type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={MarkupTypeEnum.AMOUNT}>Fester Betrag ($)</SelectItem>
                    <SelectItem value={MarkupTypeEnum.PERCENTAGE}>Prozentsatz (%)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="edit-amount">
                  Betrag * {formData.markup_type === MarkupTypeEnum.PERCENTAGE ? '(%)' : '($)'}
                </Label>
                <Input
                  id="edit-amount"
                  type="number"
                  step="0.01"
                  value={formData.amount}
                  onChange={(e) => updateFormData({ amount: e.target.value })}
                  placeholder={formData.markup_type === MarkupTypeEnum.PERCENTAGE ? "5.00" : "10.00"}
                  required
                />
              </div>
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor="edit-active">Aktivstatus</Label>
              <Switch
                id="edit-active"
                checked={formData.active}
                onCheckedChange={(checked) => updateFormData({ active: checked })}
              />
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor="edit-is_visible">Für Benutzer sichtbar</Label>
              <Switch
                id="edit-is_visible"
                checked={formData.is_visible}
                onCheckedChange={(checked) => updateFormData({ is_visible: checked })}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-meta_type">Kategorie</Label>
                <Select
                  value={formData.meta?.type || "none"}
                  onValueChange={(value) => updateFormData({ meta: { ...formData.meta, type: value === "none" ? undefined : value } as any })}
                >
                  <SelectTrigger id="edit-meta_type">
                    <SelectValue placeholder="Kategorie auswählen" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Keine</SelectItem>
                    <SelectItem value="brokerage-fee">Vermittlungsgebühr</SelectItem>
                    <SelectItem value="insurance">Versicherung</SelectItem>
                    <SelectItem value="surcharge">Zuschlag</SelectItem>
                    <SelectItem value="notification">Benachrichtigung</SelectItem>
                    <SelectItem value="address-validation">Adressprüfung</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="edit-meta_plan">Plan</Label>
                <Input
                  id="edit-meta_plan"
                  value={formData.meta?.plan || ""}
                  onChange={(e) => updateFormData({ meta: { ...formData.meta, plan: e.target.value || undefined } as any })}
                  placeholder="z. B. scale, pro, enterprise"
                />
              </div>
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor="edit-show_in_preview">In Preislisten-Vorschau anzeigen</Label>
              <Switch
                id="edit-show_in_preview"
                checked={formData.meta?.show_in_preview ?? false}
                onCheckedChange={(checked) => updateFormData({ meta: { ...formData.meta, show_in_preview: checked || undefined } as any })}
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <Label>Paketdienste (leer lassen für alle Paketdienste)</Label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="text-xs text-primary hover:text-primary/80 font-medium"
                    onClick={() => availableCarriers.forEach(c => { if (!formData.carrier_codes.includes(c)) handleCarrierChange(c, true); })}
                  >
                    Alle auswählen
                  </button>
                  <span className="text-xs text-muted-foreground">|</span>
                  <button
                    type="button"
                    className="text-xs text-primary hover:text-primary/80 font-medium"
                    onClick={() => formData.carrier_codes.forEach(c => handleCarrierChange(c, false))}
                  >
                    Leeren
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3 max-h-40 overflow-y-auto border rounded-md p-3">
                {availableCarriers.map((carrier) => (
                  <div key={carrier} className="flex items-center space-x-2">
                    <Checkbox
                      id={`edit-carrier-${carrier}`}
                      checked={formData.carrier_codes.includes(carrier)}
                      onCheckedChange={(checked) => handleCarrierChange(carrier, !!checked)}
                    />
                    <Label
                      htmlFor={`edit-carrier-${carrier}`}
                      className="text-sm font-normal cursor-pointer"
                    >
                      {carrier.toUpperCase()}
                    </Label>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <Label>Versandarten (leer lassen für alle Versandarten)</Label>
                {availableServices.length > 0 && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      className="text-xs text-primary hover:text-primary/80 font-medium"
                      onClick={() => availableServices.forEach(s => { if (!formData.service_codes.includes(s)) handleServiceChange(s, true); })}
                    >
                      Alle auswählen
                    </button>
                    <span className="text-xs text-muted-foreground">|</span>
                    <button
                      type="button"
                      className="text-xs text-primary hover:text-primary/80 font-medium"
                      onClick={() => formData.service_codes.forEach(s => handleServiceChange(s, false))}
                    >
                      Leeren
                    </button>
                  </div>
                )}
              </div>
              {availableServices.length > 0 ? (
                <div className="grid grid-cols-2 gap-3 max-h-40 overflow-y-auto border rounded-md p-3">
                  {availableServices.map((service) => (
                    <div key={service} className="flex items-center space-x-2">
                      <Checkbox
                        id={`edit-service-${service}`}
                        checked={formData.service_codes.includes(service)}
                        onCheckedChange={(checked) => handleServiceChange(service, !!checked)}
                      />
                      <Label
                        htmlFor={`edit-service-${service}`}
                        className="text-sm font-normal cursor-pointer"
                      >
                        {service.replace(/_/g, ' ')}
                      </Label>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-xs text-muted-foreground border rounded-md p-3">
                  {formData.carrier_codes.length > 0
                    ? "Keine Versandarten für die gewählten Paketdienste verfügbar"
                    : "Paketdienste wählen, um nach bestimmten Versandarten zu filtern"
                  }
                </div>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <Label>Verbindungen (leer lassen für alle Verbindungen)</Label>
                {systemConnections.length > 0 && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      className="text-xs text-primary hover:text-primary/80 font-medium"
                      onClick={() => systemConnections.forEach(({ node: c }: any) => { if (!formData.connection_ids.includes(c.id)) handleConnectionChange(c.id, true); })}
                    >
                      Alle auswählen
                    </button>
                    <span className="text-xs text-muted-foreground">|</span>
                    <button
                      type="button"
                      className="text-xs text-primary hover:text-primary/80 font-medium"
                      onClick={() => formData.connection_ids.forEach(id => handleConnectionChange(id, false))}
                    >
                      Leeren
                    </button>
                  </div>
                )}
              </div>
              {systemConnections.length > 0 ? (
                <div className="grid grid-cols-1 gap-2 max-h-40 overflow-y-auto border rounded-md p-3">
                  {systemConnections.map(({ node: connection }: any) => (
                    <div key={connection.id} className="flex items-center space-x-2">
                      <Checkbox
                        id={`edit-connection-${connection.id}`}
                        checked={formData.connection_ids.includes(connection.id)}
                        onCheckedChange={(checked) => handleConnectionChange(connection.id, !!checked)}
                      />
                      <Label
                        htmlFor={`edit-connection-${connection.id}`}
                        className="text-sm font-normal cursor-pointer flex-1"
                      >
                        {connection.display_name || connection.carrier_name} ({connection.carrier_id})
                      </Label>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-xs text-muted-foreground border rounded-md p-3">
                  Keine System-Verbindungen eingerichtet
                </div>
              )}
            </div>

            {organizations.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label>Organisationen (leer lassen für alle Organisationen)</Label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      className="text-xs text-primary hover:text-primary/80 font-medium"
                      onClick={() => organizations.forEach(({ node: o }: any) => { if (!formData.organization_ids.includes(o.id)) handleOrganizationChange(o.id, true); })}
                    >
                      Alle auswählen
                    </button>
                    <span className="text-xs text-muted-foreground">|</span>
                    <button
                      type="button"
                      className="text-xs text-primary hover:text-primary/80 font-medium"
                      onClick={() => formData.organization_ids.forEach(id => handleOrganizationChange(id, false))}
                    >
                      Leeren
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-2 max-h-40 overflow-y-auto border rounded-md p-3">
                  {organizations.map(({ node: org }: any) => (
                    <div key={org.id} className="flex items-center space-x-2">
                      <Checkbox
                        id={`edit-org-${org.id}`}
                        checked={formData.organization_ids.includes(org.id)}
                        onCheckedChange={(checked) => handleOrganizationChange(org.id, !!checked)}
                      />
                      <Label
                        htmlFor={`edit-org-${org.id}`}
                        className="text-sm font-normal cursor-pointer flex-1"
                      >
                        {org.name || org.slug}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </form>
        </div>

        <DialogFooter className="px-4 py-3 border-t sticky bottom-0 bg-background">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Abbrechen
          </Button>
          <Button type="submit" form="edit-markup-form" disabled={isSubmitting}>
            {isSubmitting ? "Wird gespeichert …" : "Änderungen speichern"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface DeleteConfirmationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  markup: MarkupType | null;
  onConfirm: () => Promise<void>;
}

function DeleteConfirmationDialog({ open, onOpenChange, markup, onConfirm }: DeleteConfirmationDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const { toast } = useToast();

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await onConfirm();
      onOpenChange(false);
      toast({ title: "Aufschlag erfolgreich gelöscht" });
    } catch (error: any) {
      toast({
        title: "Fehler beim Löschen des Aufschlags",
        description: error.message || "Ein Fehler ist aufgetreten",
        variant: "destructive",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Aufschlag löschen</DialogTitle>
          <DialogDescription>
            Diesen Aufschlag wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden.
          </DialogDescription>
        </DialogHeader>

        {markup && (
          <div className="space-y-4">
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Sie sind dabei, Folgendes zu löschen: <strong>{markup.name}</strong>. Damit wird der Aufschlag bei allen Organisationen entfernt; das lässt sich nicht rückgängig machen.
              </AlertDescription>
            </Alert>

            <div className="bg-gray-50 rounded-lg p-4 space-y-2">
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Name:</span>
                <span className="text-sm font-medium">{markup.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Betrag:</span>
                <span className="text-sm font-medium">
                  {markup.markup_type === 'PERCENTAGE' ? `${markup.amount}%` : `$${markup.amount}`}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Status:</span>
                <StatusBadge status={markup.active ? "active" : "inactive"} />
              </div>
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Abbrechen
          </Button>
          <Button
            variant="destructive"
            onClick={handleDelete}
            disabled={isDeleting}
          >
            {isDeleting ? "Wird gelöscht …" : "Aufschlag löschen"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function MarkupsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedMarkup, setSelectedMarkup] = useState<MarkupType | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selectedTab, setSelectedTab] = useState<'overview' | 'markups'>("overview");

  const { toast } = useToast();

  const {
    query: { data: { usage } = {} },
    setFilter,
    filter,
    USAGE_FILTERS,
    DAYS_LIST,
    currentFilter,
  } = useAdminSystemUsage();

  const usageFilter = filter;
  const { query: markupsQuery, markups } = useMarkups({}, usageFilter);
  const isLoading = markupsQuery.isLoading;

  const { createMarkup, updateMarkup, deleteMarkup } = useMarkupMutation();

  const handleCreateMarkup = async (data: any) => {
    await createMarkup.mutateAsync(data);
    toast({ title: "Aufschlag erfolgreich angelegt" });
    setIsCreateOpen(false);
  };

  const handleEditMarkup = async (data: any) => {
    await updateMarkup.mutateAsync(data);
    toast({ title: "Aufschlag erfolgreich aktualisiert" });
    setIsEditOpen(false);
    setSelectedMarkup(null);
  };

  const handleDeleteMarkup = async () => {
    if (!selectedMarkup) return;
    await deleteMarkup.mutateAsync({ id: selectedMarkup.id });
    setSelectedMarkup(null);
  };

  const markupsList: MarkupType[] = useMemo(() => {
    if (!markups?.edges) return [];
    return markups.edges.map(({ node }) => node);
  }, [markups]);

  const filteredMarkups = markupsList.filter(markup => {
    const matchesSearch = markup.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      markup.id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' ||
      (statusFilter === 'active' && markup.active) ||
      (statusFilter === 'inactive' && !markup.active);

    return matchesSearch && matchesStatus;
  });

  const stats = useMemo(() => {
    const totalMarkups = markupsList.length;
    const activeMarkups = markupsList.filter(markup => markup.active).length;
    const totalMarkupsCharges = usage?.total_addons_charges || 0;

    return {
      totalMarkups,
      activeMarkups,
      totalMarkupsCharges,
    };
  }, [markupsList, usage]);

  const chartData = DAYS_LIST[currentFilter() || "15 days"].map((day) => ({
    name: day,
    charges: usage?.addons_charges?.find(({ date }) => moment(date).format("MMM D") === day)?.amount || 0,
  }));

  const { query: sysConnQuery } = useSystemConnections({}, usageFilter);
  const systemConnections = useMemo(() => (sysConnQuery.data?.system_carrier_connections?.edges || []).map(({ node }: any) => node), [sysConnQuery.data?.system_carrier_connections?.edges]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-muted-foreground">Aufschläge werden geladen …</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Aufschläge</h1>
          <p className="text-sm text-gray-600 mt-1">
            ${stats.totalMarkupsCharges.toLocaleString()}
          </p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-gray-200 gap-4">
        <nav className="flex space-x-8 overflow-x-auto">
          <button
            className={cn(
              "whitespace-nowrap border-b-2 py-4 px-1 text-sm font-medium transition-colors",
              selectedTab === "overview"
                ? "border-purple-500 text-purple-600"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
            )}
            onClick={() => setSelectedTab("overview")}
          >
            Übersicht
          </button>
          <button
            className={cn(
              "whitespace-nowrap border-b-2 py-4 px-1 text-sm font-medium transition-colors",
              selectedTab === "markups"
                ? "border-purple-500 text-purple-600"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
            )}
            onClick={() => setSelectedTab("markups")}
          >
            Aufschläge
          </button>
        </nav>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 py-4">
          <SelectField
            className="is-small"
            value={JSON.stringify(filter)}
            onChange={(e) => setFilter(JSON.parse(e.target.value))}
            style={{ minWidth: "140px" }}
          >
            {Object.entries(USAGE_FILTERS).map(([key, value]) => (
              <option key={key} value={JSON.stringify(value)}>
                {key}
              </option>
            ))}
          </SelectField>
          {selectedTab === 'markups' && (
            <Button onClick={() => setIsCreateOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Aufschlag anlegen
            </Button>
          )}
        </div>
      </div>

      {selectedTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <Card className="border shadow-none">
              <CardContent className="p-4">
                <p className="text-sm text-gray-600">Aktive Aufschläge</p>
                <p className="text-2xl font-semibold text-gray-900">{stats.activeMarkups} / {stats.totalMarkups}</p>
              </CardContent>
            </Card>
            <Card className="border shadow-none">
              <CardContent className="p-4">
                <p className="text-sm text-gray-600">Summe Aufschläge</p>
                <p className="text-2xl font-semibold text-gray-900">${stats.totalMarkupsCharges.toLocaleString()}</p>
              </CardContent>
            </Card>
            <Card className="border shadow-none">
              <CardContent className="p-4">
                <p className="text-sm text-gray-600">System-Verbindungen</p>
                <p className="text-2xl font-semibold text-gray-900">{sysConnQuery.data?.system_carrier_connections?.page_info?.count || 0}</p>
              </CardContent>
            </Card>
          </div>

          <div>
            <div className="flex items-center gap-4 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                <span className="text-sm font-medium">${stats.totalMarkupsCharges.toLocaleString()} Aufschläge gesamt</span>
              </div>
            </div>
            <div style={{ width: "100%", height: "300px" }}>
              {usage?.total_addons_charges ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                    <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '6px', color: 'white', fontSize: '12px' }} formatter={(value: any) => [`$${value.toLocaleString()}`, 'Charges']} />
                    <Line type="linear" dataKey="charges" stroke="#3b82f6" strokeWidth={2} dot={false} name="charges" />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-full bg-gray-50 rounded">
                  <div className="text-center">
                    <Zap className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                    <p className="text-sm text-gray-500">Keine Daten zu Aufschlägen vorhanden</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-medium text-gray-900">System-Verbindungen</h3>
            {(systemConnections || []).length === 0 ? (
              <div className="text-sm text-gray-500">Keine System-Verbindungen</div>
            ) : (
              <div className="space-y-3">
                {systemConnections.map((connection: any) => (
                  <div key={connection.id} className="group relative flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 rounded-lg border border-gray-200 bg-white gap-3">
                    <div className="flex items-start sm:items-center gap-3 flex-1 w-full sm:w-auto">
                      <div className="flex-shrink-0">
                        <CarrierImage
                          carrier_name={connection.credentials?.custom_carrier_name || connection.carrier_name}
                          width={48} height={48}
                          className="rounded-lg"
                          text_color={connection.config?.text_color}
                          background={connection.config?.brand_color}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-1">
                          <div className="font-medium text-gray-900 text-base">{connection.display_name || connection.carrier_name}</div>
                          <div className="flex items-center gap-2">
                            <StatusBadge status={connection.active ? "active" : "inactive"} />
                            {connection.test_mode && <StatusBadge status="test" />}
                          </div>
                        </div>
                        <div className="text-sm text-gray-600 font-mono">{connection.carrier_id || connection.id}</div>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-4 sm:gap-6 text-center sm:text-right w-full sm:w-auto">
                      <div>
                        <div className="text-xs text-gray-500">Sendungen</div>
                        <div className="text-sm font-medium text-gray-900">{(connection.usage?.total_shipments || 0).toLocaleString()}</div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-500">Versandkosten</div>
                        <div className="text-sm font-medium text-gray-900">${(connection.usage?.total_shipping_spend || 0).toLocaleString()}</div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-500">Aufschläge</div>
                        <div className="text-sm font-medium text-gray-900">${(connection.usage?.total_addons_charges || 0).toLocaleString()}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {selectedTab === 'markups' && (
        <div className="space-y-6">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
              <h2 className="text-lg font-medium text-gray-900">Aufschläge verwalten</h2>
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="flex h-9 w-full sm:w-[200px] items-center rounded-md border border-input bg-transparent shadow-sm">
                  <Search className="ml-3 h-4 w-4 text-muted-foreground flex-shrink-0" />
                  <input
                    placeholder="Aufschläge suchen …"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="flex-1 bg-transparent border-0 px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-0"
                  />
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-full sm:w-[140px]">
                    <SelectValue placeholder="Nach Status filtern" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Alle Status</SelectItem>
                    <SelectItem value="active">Aktiv</SelectItem>
                    <SelectItem value="inactive">Inaktiv</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="border-b">
              {filteredMarkups.length === 0 ? (
                <div className="text-center py-12">
                  <Zap className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                  <h3 className="text-lg font-medium text-gray-500 mb-2">
                    Keine Aufschläge gefunden
                  </h3>
                  <p className="text-sm text-gray-400">
                    {searchTerm || statusFilter !== 'all'
                      ? "Keine Aufschläge entsprechen den aktuellen Filtern."
                      : "Legen Sie zum Start Ihren ersten Aufschlag an."
                    }
                  </p>
                  {!searchTerm && statusFilter === 'all' && (
                    <Button className="mt-4" onClick={() => setIsCreateOpen(true)}>
                      <Plus className="mr-2 h-4 w-4" />
                      Ersten Aufschlag anlegen
                    </Button>
                  )}
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Aufschlag</TableHead>
                      <TableHead>Art & Betrag</TableHead>
                      <TableHead>Kategorie</TableHead>
                      <TableHead>Plan</TableHead>
                      <TableHead>Geltungsbereich</TableHead>
                      <TableHead>Sichtbarkeit</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Anzahl Anwendungen</TableHead>
                      <TableHead className="text-right">Summe Aufschläge</TableHead>
                      <TableHead className="w-12"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredMarkups.map((markup) => (
                      <TableRow key={markup.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                              {markup.markup_type === 'PERCENTAGE' ? (
                                <Percent className="h-4 w-4 text-blue-600" />
                              ) : (
                                <DollarSign className="h-4 w-4 text-green-600" />
                              )}
                            </div>
                            <div>
                              <div className="font-medium text-gray-900">
                                {markup.name}
                              </div>
                              <div className="text-sm text-gray-500">
                                ID: {markup.id.slice(-8)}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="font-medium text-gray-900">
                            {markup.markup_type === 'PERCENTAGE' ? `${markup.amount}%` : `$${markup.amount}`}
                          </span>
                        </TableCell>
                        <TableCell>
                          {(markup as any).meta?.type ? (
                            <span className="text-xs px-1.5 py-0.5 bg-purple-100 text-purple-700 rounded capitalize">
                              {(markup as any).meta.type.replace(/-/g, ' ')}
                            </span>
                          ) : (
                            <span className="text-xs text-gray-400">&mdash;</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5">
                            {(markup as any).meta?.plan ? (
                              <span className="text-sm text-gray-700">{(markup as any).meta.plan}</span>
                            ) : (
                              <span className="text-xs text-gray-400">&mdash;</span>
                            )}
                            {(markup as any).meta?.show_in_preview && (
                              <span title="In Preislisten-Vorschau angezeigt"><Eye className="h-3.5 w-3.5 text-blue-500" /></span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {markup.carrier_codes && markup.carrier_codes.length > 0 ? (
                              <>
                                {markup.carrier_codes.slice(0, 2).map(carrier => (
                                  <span
                                    key={carrier}
                                    className="text-xs px-1.5 py-0.5 bg-gray-100 text-gray-700 rounded"
                                  >
                                    {carrier.toUpperCase()}
                                  </span>
                                ))}
                                {markup.carrier_codes.length > 2 && (
                                  <span className="text-xs px-1.5 py-0.5 text-gray-600">
                                    +{markup.carrier_codes.length - 2}
                                  </span>
                                )}
                              </>
                            ) : (
                              <span className="text-xs text-gray-500">Alle Paketdienste</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className={cn(
                            "text-xs px-2 py-1 rounded",
                            markup.is_visible ? "bg-blue-100 text-blue-700" : "bg-gray-100 text-gray-500"
                          )}>
                            {markup.is_visible ? "Sichtbar" : "Ausgeblendet"}
                          </span>
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={markup.active ? "active" : "inactive"} />
                        </TableCell>
                        <TableCell className="text-right text-sm text-gray-600">
                          {markup.usage?.total_shipments?.toLocaleString() || 0}
                        </TableCell>
                        <TableCell className="text-right font-medium text-gray-900">
                          ${markup.usage?.total_addons_charges?.toLocaleString() || 0}
                        </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8 p-0 hover:bg-muted">
                                <MoreHorizontal className="h-4 w-4" />
                                <span className="sr-only">Menü öffnen</span>
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuLabel>Aktionen</DropdownMenuLabel>
                              <DropdownMenuItem onClick={() => {
                                setSelectedMarkup(markup);
                                setIsEditOpen(true);
                              }}>
                                <Edit3 className="mr-2 h-4 w-4" />
                                Aufschlag bearbeiten
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                className="text-red-600"
                                onClick={() => {
                                  setSelectedMarkup(markup);
                                  setIsDeleteOpen(true);
                                }}
                              >
                                <Trash2 className="mr-2 h-4 w-4" />
                                Aufschlag löschen
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>
          </div>
        </div>
      )}

      <CreateMarkupDialog
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        onSubmit={handleCreateMarkup}
      />

      <EditMarkupDialog
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
        markup={selectedMarkup}
        onSubmit={handleEditMarkup}
      />

      <DeleteConfirmationDialog
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        markup={selectedMarkup}
        onConfirm={handleDeleteMarkup}
      />
    </div>
  );
}
