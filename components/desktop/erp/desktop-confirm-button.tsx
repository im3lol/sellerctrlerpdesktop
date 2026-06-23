"use client";

import { useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { confirmDesktopDocumentAction } from "@/app/(desktop)/desktop/actions/erp-documents";
import { Button } from "@/components/ui/button";

export function DesktopConfirmButton({ type, number }: { type: "purchase" | "sales" | "purchaseReceipt" | "purchaseInvoice" | "supplierPayment" | "purchaseReturn" | "salesDelivery" | "salesInvoice" | "customerReceipt" | "salesReturn" | "stockTransfer" | "stockAdjustment" | "journalEntry"; number: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await confirmDesktopDocumentAction({ type, number });
          if (result.ok) toast.success("تم التأكيد بدون ترحيل تلقائي");
          else toast.error(result.error ?? "تعذر التأكيد");
        })
      }
    >
      {pending && <Loader2 className="size-4 animate-spin" />}
      تأكيد
    </Button>
  );
}
