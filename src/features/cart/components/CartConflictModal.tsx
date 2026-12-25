"use client";

import { useTranslations } from "next-intl";
import { AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { useCartStore } from "@/stores/cart.store";
import { cartApi } from "@/services/api";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export function CartConflictModal() {
  const t = useTranslations("cart");
  const tCommon = useTranslations("common");
  const pendingConflict = useCartStore((s) => s.pendingConflict);
  const confirmReplaceCart = useCartStore((s) => s.confirmReplaceCart);
  const dismissConflict = useCartStore((s) => s.dismissConflict);

  const handleReplace = async () => {
    if (!pendingConflict) return;
    const item = pendingConflict.item;
    confirmReplaceCart();
    await cartApi.syncCart([item]);
    toast.success(t("replacedCartToast", { name: item.medicineName }));
  };

  return (
    <Dialog
      open={Boolean(pendingConflict)}
      onOpenChange={(open) => {
        if (!open) dismissConflict();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <DialogTitle>{t("conflictTitle")}</DialogTitle>
          <DialogDescription className="pt-1 leading-relaxed">
            {t("conflictDesc")}{" "}
            <span className="font-semibold text-slate-900">
              {pendingConflict?.currentPharmacyName}
            </span>
            .
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={dismissConflict}>
            {tCommon("cancel")}
          </Button>
          <Button onClick={handleReplace}>{t("conflictConfirm")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
