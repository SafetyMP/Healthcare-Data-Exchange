"use client";

import { GatewayReference } from "@/components/clinical/gateway-reference";
import { CasePage } from "@/components/clinical/pilot-case";
import { IS_DEMO } from "@/lib/demo";

export default function DashboardPage() {
  return IS_DEMO ? <CasePage /> : <GatewayReference />;
}
