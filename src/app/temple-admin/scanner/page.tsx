import { requireRole } from "@/lib/auth";
import { QrScannerPanel } from "@/components/temple-admin/qr-scanner-panel";

export default async function TempleAdminScannerPage() {
  await requireRole(["temple_admin"]);
  return <QrScannerPanel />;
}
