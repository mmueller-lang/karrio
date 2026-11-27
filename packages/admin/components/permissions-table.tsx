"use client";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@karrio/ui/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@karrio/ui/components/ui/table";
import { Badge } from "@karrio/ui/components/ui/badge";
import { Shield, Key } from "lucide-react";
import {
  GetPermissionGroups_permission_groups_edges_node as PermissionGroup,
} from "@karrio/types/graphql/admin/types";

interface PermissionsTableProps {
  permissionGroups: Array<{ node: PermissionGroup }>;
  isLoading: boolean;
}

// Static permissions data based on typical Django/Karrio permissions
const KARRIO_PERMISSIONS = [
  {
    id: "view_user",
    name: "View User",
    description: "Kann Benutzerkonten und Profile einsehen",
    category: "User Management",
  },
  {
    id: "add_user",
    name: "Add User",
    description: "Kann neue Benutzerkonten anlegen",
    category: "User Management",
  },
  {
    id: "change_user",
    name: "Change User",
    description: "Kann Benutzerkontodaten ändern",
    category: "User Management",
  },
  {
    id: "delete_user",
    name: "Delete User",
    description: "Kann Benutzerkonten entfernen",
    category: "User Management",
  },
  {
    id: "view_shipment",
    name: "View Shipment",
    description: "Kann Sendungsdaten einsehen",
    category: "Shipping",
  },
  {
    id: "add_shipment",
    name: "Add Shipment",
    description: "Kann neue Sendungen anlegen",
    category: "Shipping",
  },
  {
    id: "change_shipment",
    name: "Change Shipment",
    description: "Kann Sendungsdetails ändern",
    category: "Shipping",
  },
  {
    id: "delete_shipment",
    name: "Delete Shipment",
    description: "Kann Sendungen entfernen",
    category: "Shipping",
  },
  {
    id: "view_carrier",
    name: "View Carrier",
    description: "Kann Paketdienst-Verbindungen einsehen",
    category: "Carriers",
  },
  {
    id: "add_carrier",
    name: "Add Carrier",
    description: "Kann Paketdienst-Verbindungen anlegen",
    category: "Carriers",
  },
  {
    id: "change_carrier",
    name: "Change Carrier",
    description: "Kann Paketdienst-Einstellungen ändern",
    category: "Carriers",
  },
  {
    id: "delete_carrier",
    name: "Delete Carrier",
    description: "Kann Paketdienst-Verbindungen entfernen",
    category: "Carriers",
  },
  {
    id: "view_tracker",
    name: "View Tracker",
    description: "Kann Sendungsverfolgung einsehen",
    category: "Tracking",
  },
  {
    id: "add_tracker",
    name: "Add Tracker",
    description: "Kann Sendungsverfolgungen anlegen",
    category: "Tracking",
  },
  {
    id: "view_order",
    name: "View Order",
    description: "Kann Bestellinformationen einsehen",
    category: "Orders",
  },
  {
    id: "add_order",
    name: "Add Order",
    description: "Kann neue Bestellungen anlegen",
    category: "Orders",
  },
  {
    id: "change_order",
    name: "Change Order",
    description: "Kann Bestelldetails ändern",
    category: "Orders",
  },
  {
    id: "view_ratesheet",
    name: "View Rate Sheet",
    description: "Kann Preislisten einsehen",
    category: "Pricing",
  },
  {
    id: "add_ratesheet",
    name: "Add Rate Sheet",
    description: "Kann Preislisten anlegen",
    category: "Pricing",
  },
  {
    id: "change_ratesheet",
    name: "Change Rate Sheet",
    description: "Kann Preislisten ändern",
    category: "Pricing",
  },
  {
    id: "view_webhook",
    name: "View Webhook",
    description: "Kann Webhook-Konfigurationen einsehen",
    category: "Integration",
  },
  {
    id: "add_webhook",
    name: "Add Webhook",
    description: "Kann Webhook-Konfigurationen anlegen",
    category: "Integration",
  },
  {
    id: "view_apikey",
    name: "View API Key",
    description: "Kann API-Schlüssel-Informationen einsehen",
    category: "API Access",
  },
  {
    id: "add_apikey",
    name: "Add API Key",
    description: "Kann API-Schlüssel erzeugen",
    category: "API Access",
  },
];

function getCategoryBadgeVariant(category: string) {
  switch (category) {
    case "User Management": return "default";
    case "Shipping": return "secondary";
    case "Carriers": return "outline";
    case "Tracking": return "secondary";
    case "Orders": return "outline";
    case "Pricing": return "default";
    case "Integration": return "secondary";
    case "API Access": return "outline";
    default: return "secondary";
  }
}

export function PermissionsTable({ permissionGroups, isLoading }: PermissionsTableProps) {
  if (isLoading) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

  // Group permissions by category
  const groupedPermissions = KARRIO_PERMISSIONS.reduce((acc, permission) => {
    if (!acc[permission.category]) {
      acc[permission.category] = [];
    }
    acc[permission.category].push(permission);
    return acc;
  }, {} as Record<string, typeof KARRIO_PERMISSIONS>);

  return (
    <div className="space-y-6">
      {/* Permission Groups */}
      {permissionGroups.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Key className="h-5 w-5" />
              Berechtigungsgruppen ({permissionGroups.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Gruppenname</TableHead>
                  <TableHead>Mitglieder</TableHead>
                  <TableHead>Erstellt</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {permissionGroups.map(({ node: group }) => (
                  <TableRow key={group.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Shield className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">{group.name}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">0 Mitglieder</Badge>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm text-muted-foreground">Systemstandard</span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* System Permissions by Category */}
      {Object.entries(groupedPermissions).map(([category, permissions]) => (
        <Card key={category}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              {category} Berechtigungen ({permissions.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Berechtigung</TableHead>
                  <TableHead>Beschreibung</TableHead>
                  <TableHead>Code</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {permissions.map((permission) => (
                  <TableRow key={permission.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Badge variant={getCategoryBadgeVariant(category)}>
                          {permission.name}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm text-muted-foreground">
                        {permission.description}
                      </span>
                    </TableCell>
                    <TableCell>
                      <code className="text-xs bg-muted px-2 py-1 rounded">
                        {permission.id}
                      </code>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}