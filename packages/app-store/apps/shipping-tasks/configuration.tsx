"use client";
import React, { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@karrio/ui/components/ui/card";
import { Input } from "@karrio/ui/components/ui/input";
import { Label } from "@karrio/ui/components/ui/label";
import { Button } from "@karrio/ui/components/ui/button";
import { Badge } from "@karrio/ui/components/ui/badge";
import { Switch } from "@karrio/ui/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@karrio/ui/components/ui/select";
import { CheckCircle2, Clock, AlertTriangle, Zap, Bell, Save, RotateCcw } from "lucide-react";
import { Separator } from "@karrio/ui/components/ui/separator";
import { Textarea } from "@karrio/ui/components/ui/textarea";
import type { AppConfigurationContext } from "../../types";

export default function ShippingTasksConfiguration({
  app,
  context,
  karrio,
  onConfigChange,
  onSave,
  onCancel,
}: AppConfigurationContext) {
  // Initialize state from current configuration
  const [config, setConfig] = useState({
    default_priority: app.installation?.metafields?.find(m => m.key === 'default_priority')?.value || 'medium',
    task_categories: app.installation?.metafields?.find(m => m.key === 'task_categories')?.value || 'Pickup, Delivery, Documentation, Customer Service',
    auto_archive_days: parseInt(app.installation?.metafields?.find(m => m.key === 'auto_archive_days')?.value) || 30,
    enable_notifications: app.installation?.metafields?.find(m => m.key === 'enable_notifications')?.value === 'true' || true,
    daily_task_limit: parseInt(app.installation?.metafields?.find(m => m.key === 'daily_task_limit')?.value) || 10,
    workspace_name: app.installation?.metafields?.find(m => m.key === 'workspace_name')?.value || '',
  });

  const [isLoading, setIsLoading] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  // Priority options with icons and descriptions
  const priorityOptions = [
    { value: 'low', label: 'Niedrige Priorität', icon: '🟢', description: 'Nicht dringende Aufgaben' },
    { value: 'medium', label: 'Mittlere Priorität', icon: '🟡', description: 'Normale Aufgaben' },
    { value: 'high', label: 'Hohe Priorität', icon: '🟠', description: 'Wichtige Aufgaben' },
    { value: 'urgent', label: 'Dringend', icon: '🔴', description: 'Kritische Aufgaben' },
  ];

  // Track changes to enable/disable save button
  useEffect(() => {
    const currentConfig = {
      default_priority: app.installation?.metafields?.find(m => m.key === 'default_priority')?.value || 'medium',
      task_categories: app.installation?.metafields?.find(m => m.key === 'task_categories')?.value || 'Pickup, Delivery, Documentation, Customer Service',
      auto_archive_days: parseInt(app.installation?.metafields?.find(m => m.key === 'auto_archive_days')?.value) || 30,
      enable_notifications: app.installation?.metafields?.find(m => m.key === 'enable_notifications')?.value === 'true' || true,
      daily_task_limit: parseInt(app.installation?.metafields?.find(m => m.key === 'daily_task_limit')?.value) || 10,
      workspace_name: app.installation?.metafields?.find(m => m.key === 'workspace_name')?.value || '',
    };

    const hasChanged = JSON.stringify(config) !== JSON.stringify(currentConfig);
    setHasChanges(hasChanged);
  }, [config, app.installation?.metafields]);

  const handleConfigChange = (key: string, value: any) => {
    setConfig(prev => ({
      ...prev,
      [key]: value
    }));
    onConfigChange(key, value);
  };

  const handleSave = async () => {
    setIsLoading(true);
    try {
      // Convert boolean to string for backend compatibility
      const configToSave = {
        ...config,
        enable_notifications: config.enable_notifications.toString(),
        auto_archive_days: config.auto_archive_days.toString(),
        daily_task_limit: config.daily_task_limit.toString(),
      };

      // Update all config values
      Object.entries(configToSave).forEach(([key, value]) => {
        onConfigChange(key, value);
      });

      await onSave();
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    const originalConfig = {
      default_priority: app.installation?.metafields?.find(m => m.key === 'default_priority')?.value || 'medium',
      task_categories: app.installation?.metafields?.find(m => m.key === 'task_categories')?.value || 'Pickup, Delivery, Documentation, Customer Service',
      auto_archive_days: parseInt(app.installation?.metafields?.find(m => m.key === 'auto_archive_days')?.value) || 30,
      enable_notifications: app.installation?.metafields?.find(m => m.key === 'enable_notifications')?.value === 'true' || true,
      daily_task_limit: parseInt(app.installation?.metafields?.find(m => m.key === 'daily_task_limit')?.value) || 10,
      workspace_name: app.installation?.metafields?.find(m => m.key === 'workspace_name')?.value || '',
    };
    setConfig(originalConfig);
  };

  // Parse categories for display
  const categories = config.task_categories.split(',').map(c => c.trim()).filter(Boolean);

  return (
    <div className="flex flex-col h-full relative">
      {/* Scrollable Content */}
      <div className="grid gap-6 pb-32 p-4">
        {/* Workspace Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5" />
              Arbeitsbereich-Einstellungen
            </CardTitle>
            <CardDescription>
              Aufgaben-Arbeitsbereich anpassen
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="workspace_name">Anzeigename des Arbeitsbereichs</Label>
              <Input
                id="workspace_name"
                value={config.workspace_name}
                onChange={(e) => handleConfigChange('workspace_name', e.target.value)}
                placeholder={`${context.user?.name || 'My'} Versand-Arbeitsbereich`}
              />
              <p className="text-xs text-muted-foreground">
                Eigener Name für die Kopfzeile der Aufgabenliste
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Task Behavior */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5" />
              Aufgabenverhalten
            </CardTitle>
            <CardDescription>
              Festlegen, wie Aufgaben angelegt und priorisiert werden
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Default Priority */}
            <div className="space-y-3">
              <Label>Standard-Aufgabenpriorität</Label>
              <Select
                value={config.default_priority}
                onValueChange={(value) => handleConfigChange('default_priority', value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {priorityOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      <div className="flex items-center gap-2">
                        <span>{option.icon}</span>
                        <div>
                          <div className="font-medium">{option.label}</div>
                          <div className="text-xs text-muted-foreground">{option.description}</div>
                        </div>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Standardpriorität für neue Aufgaben wählen
              </p>
            </div>

            <Separator />

            {/* Daily Task Limit */}
            <div className="space-y-2">
              <Label htmlFor="daily_task_limit">Tägliches Aufgabenlimit</Label>
              <div className="flex items-center gap-4">
                <Input
                  id="daily_task_limit"
                  type="number"
                  min={1}
                  max={50}
                  value={config.daily_task_limit}
                  onChange={(e) => handleConfigChange('daily_task_limit', parseInt(e.target.value) || 10)}
                  className="w-20"
                />
                <span className="text-sm text-muted-foreground">Aufgaben pro Tag</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Maximale Anzahl angezeigter Aufgaben pro Tag (hilft beim Fokussieren)
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Categories */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Aufgabenkategorien
            </CardTitle>
            <CardDescription>
              Eigene Kategorien zum Ordnen der Aufgaben festlegen
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="task_categories">Kategorien (kommagetrennt)</Label>
              <Textarea
                id="task_categories"
                value={config.task_categories}
                onChange={(e) => handleConfigChange('task_categories', e.target.value)}
                placeholder="Abholung, Zustellung, Dokumentation, Kundendienst"
                rows={3}
                className="resize-none"
              />
              <p className="text-xs text-muted-foreground">
                Kategorien durch Kommas trennen. Sie stehen beim Anlegen von Aufgaben zur Auswahl.
              </p>
            </div>

            {/* Category Preview */}
            {categories.length > 0 && (
              <div className="space-y-2">
                <Label className="text-sm">Kategorie-Vorschau:</Label>
                <div className="flex flex-wrap gap-2">
                  {categories.map((category, index) => (
                    <Badge key={index} variant="secondary" className="text-xs">
                      {category}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Automation */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Automatisierung
            </CardTitle>
            <CardDescription>
              Automatische Aufgabenverwaltung konfigurieren
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Auto Archive */}
            <div className="space-y-2">
              <Label htmlFor="auto_archive_days">Erledigte Aufgaben automatisch archivieren</Label>
              <div className="flex items-center gap-4">
                <Input
                  id="auto_archive_days"
                  type="number"
                  min={0}
                  max={365}
                  value={config.auto_archive_days}
                  onChange={(e) => handleConfigChange('auto_archive_days', parseInt(e.target.value) || 0)}
                  className="w-20"
                />
                <span className="text-sm text-muted-foreground">Tage (0 zum Deaktivieren)</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Erledigte Aufgaben nach dieser Anzahl Tage automatisch archivieren
              </p>
            </div>

            <Separator />

            {/* Notifications */}
            <div className="flex items-center justify-between p-4 border rounded-md">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Bell className="h-4 w-4" />
                  <Label className="font-medium">Aufgabenbenachrichtigungen</Label>
                </div>
                <p className="text-xs text-muted-foreground">
                  Browser-Benachrichtigungen für Aufgabenerinnerungen und Änderungen anzeigen
                </p>
              </div>
              <Switch
                checked={config.enable_notifications}
                onCheckedChange={(checked) => handleConfigChange('enable_notifications', checked)}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Sticky Save Button - Floating at bottom of scrollable content */}
      <div className="sticky bottom-0 left-0 right-0 bg-white/95 backdrop-blur-sm border-t shadow-lg p-4 bg-background">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            {hasChanges ? (
              <>
                <div className="w-2 h-2 bg-orange-500 rounded-full animate-pulse"></div>
                Nicht gespeicherte Änderungen
              </>
            ) : (
              <>
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                Alle Änderungen gespeichert
              </>
            )}
          </div>
          <div className="flex items-center gap-3">
            {hasChanges && (
              <Button variant="outline" onClick={handleReset} disabled={isLoading}>
                <RotateCcw className="h-4 w-4 mr-2" />
                Zurücksetzen
              </Button>
            )}
            <Button
              onClick={handleSave}
              disabled={!hasChanges || isLoading}
              className="min-w-[120px]"
            >
              <Save className="h-4 w-4 mr-2" />
              {isLoading ? 'Wird gespeichert …' : 'Änderungen speichern'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
