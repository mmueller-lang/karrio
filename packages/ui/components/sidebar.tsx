"use client"

import * as React from "react"
import {
  Home,
  Truck,
  MapPin,
  Zap,
  Terminal,
  Shield,
  Inbox,
  List,
  Building2,
  BarChart3,
  Workflow,
  Package,
  Calculator,
} from "lucide-react"


import { NavMain } from "@karrio/ui/components/nav-main"
import { TeamSwitcher } from "@karrio/ui/components/team-switcher"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from "@karrio/ui/components/ui/sidebar"
import { useAPIMetadata } from "@karrio/hooks/api-metadata"
import { useUser } from "@karrio/hooks/user"
import { useAppMode } from "@karrio/hooks/app-mode"

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { metadata } = useAPIMetadata();
  const { testMode } = useAppMode();
  const {
    query: { data: { user } = {} },
  } = useUser();

  // Navigation items based on Karrio features - matching expanded-sidebar.tsx exactly
  const navMain = [
    {
      title: "Start",
      url: "/",
      icon: Home,
    },
    {
      title: "Sendungen",
      url: "/shipments",
      icon: Truck,
    },
    {
      title: "Abholungen",
      url: "/pickups",
      icon: Package,
    },
    {
      title: "Sendungsverfolgungen",
      url: "/trackers",
      icon: MapPin,
    },
    {
      title: "Preisübersicht",
      url: "/rates-overview",
      icon: Calculator,
    },
    ...(metadata?.ORDERS_MANAGEMENT ? [{
      title: "Bestellungen",
      url: "/orders",
      icon: Inbox,
    }] : []),
  ];

  // Resources items (moved from submenu to main nav)
  const productItems = [
    {
      title: "Paketdienste",
      url: "/connections",
      icon: List,
    },
    ...(metadata?.SHIPPING_RULES ? [{
      title: "Versandregeln",
      url: "/shipping-rules",
      icon: Zap,
    }] : []),
    ...(metadata?.WORKFLOW_MANAGEMENT ? [{
      title: "Workflows",
      url: "/workflows",
      icon: Workflow,
    }] : []),
    ...(metadata?.ADVANCED_ANALYTICS ? [{
      title: "Berichte",
      url: "/reports",
      icon: BarChart3,
    }] : []),
    ...(metadata?.MULTI_ORGANIZATIONS && user?.is_superuser ? [{
      title: "Absender",
      url: "/shippers",
      icon: Building2,
      items: [
        {
          title: "Übersicht",
          url: "/shippers/overview",
        },
        {
          title: "Konten",
          url: "/shippers/accounts",
        },
        {
          title: "Aufschläge",
          url: "/shippers/markups",
        },
      ],
    }] : []),
    ...(metadata?.ADMIN_DASHBOARD && user?.is_staff ? [{
      title: "Plattform",
      url: "/admin",
      icon: Shield,
      items: [
        { title: "Konsole", url: "/admin" },
        { title: "Mitarbeiter & Berechtigungen", url: "/admin/staff" },
        { title: "Paketdienst-Netzwerk", url: "/admin/carriers" },
      ],
    }] : []),
  ];

  return (
    <Sidebar
      collapsible="icon"
      {...props}
      className={testMode ? "mt-[4px]" : ""}
    >
      <SidebarHeader>
        <TeamSwitcher />
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={navMain} />
        {productItems.length > 0 && <NavMain items={productItems} label="Produkte" />}
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem className="hidden lg:block">
            <SidebarMenuButton
              onClick={() => {
                const event = new CustomEvent('toggle-developer-tools');
                window.dispatchEvent(event);
              }}
              tooltip="Entwicklertools"
            >
              <Terminal className="size-4" />
              <span>Entwickler</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
