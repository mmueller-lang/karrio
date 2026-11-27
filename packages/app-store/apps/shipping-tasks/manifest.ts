import type { AppManifest } from "../../types";

const manifest: AppManifest = {
  id: "shipping-tasks",
  name: "Shipping Tasks",
  slug: "shipping-tasks",
  version: "1.0.0",
  description: "Versandaufgaben und Abläufe mit einer einfachen, in den Karrio-Arbeitsbereich integrierten TODO-Liste verwalten",
  developer: {
    name: "Karrio",
    email: "hello@karrio.io",
    website: "https://karrio.io",
  },
  category: "utility",
  type: "builtin",

  // Static assets
  assets: {
    // logo: "./assets/logo.svg",
    // screenshots: [
    //   "./assets/screenshots/screenshot-1.png",
    // ],
    // readme: "./README.md",
  },
  features: ["shipments", "automation"],
  ui: {
    viewports: ["dashboard", "shipments"],
    settings: true,
  },
  requirements: {
    karrio_version: ">=2024.1.0",
  },
  metadata: {
    tags: ["shipping", "tasks", "todo", "productivity", "workflow"],
    difficulty: "beginner",
    setup_time: "2 minutes",
  },

  // API Configuration
  api: {
    publicEndpoints: [
      'assets/*'
    ],
  },
  // Metafields schema for app configuration
  metafields: [
    {
      key: "default_priority",
      label: "Standard-Aufgabenpriorität",
      type: "text",
      description: "Standardpriorität für neue Aufgaben wählen",
      is_required: true,
      default_value: "medium",
      options: [
        { value: "low", label: "Niedrige Priorität" },
        { value: "medium", label: "Mittlere Priorität" },
        { value: "high", label: "Hohe Priorität" },
        { value: "urgent", label: "Dringend" }
      ],
      validation: {
        enum: ["low", "medium", "high", "urgent"]
      }
    },
    {
      key: "task_categories",
      label: "Aufgabenkategorien",
      type: "text",
      description: "Eigene Aufgabenkategorien festlegen (kommagetrennt)",
      is_required: false,
      default_value: "Pickup, Delivery, Documentation, Customer Service",
      placeholder: "Abholung, Zustellung, Dokumentation, Kundendienst"
    },
    {
      key: "auto_archive_days",
      label: "Erledigte Aufgaben automatisch archivieren (Tage)",
      type: "number",
      description: "Erledigte Aufgaben nach dieser Anzahl Tage automatisch archivieren (0 zum Deaktivieren)",
      is_required: false,
      default_value: 30,
      validation: {
        min: 0,
        max: 365
      }
    },
    {
      key: "enable_notifications",
      label: "Aufgabenbenachrichtigungen aktivieren",
      type: "boolean",
      description: "Browser-Benachrichtigungen für Aufgabenerinnerungen und Änderungen anzeigen",
      is_required: false,
      default_value: true
    },
    {
      key: "daily_task_limit",
      label: "Tägliches Aufgabenlimit",
      type: "number",
      description: "Maximale Anzahl angezeigter Aufgaben pro Tag (hilft beim Fokussieren)",
      is_required: false,
      default_value: 10,
      validation: {
        min: 1,
        max: 50
      }
    },
    {
      key: "workspace_name",
      label: "Anzeigename des Arbeitsbereichs",
      type: "text",
      description: "Eigener Name für die Kopfzeile der Aufgabenliste",
      is_required: false,
      placeholder: "Mein Versand-Arbeitsbereich"
    }
  ]
};

export default manifest;
