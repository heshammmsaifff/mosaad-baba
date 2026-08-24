"use client";

import Swal from "sweetalert2";
import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import type { DeleteResult } from "@/lib/catalog-actions";

export type DeleteDialogDict = {
  title: string;
  productText: string;
  categoryText: string;
  couponText?: string;
  confirm: string;
  cancel: string;
  deleted: string;
  categoryHasProducts: string;
  error: string;
};

export function DeleteButton({
  id,
  locale,
  kind,
  action,
  dict,
}: {
  id: string;
  locale: string;
  kind: "product" | "category" | "coupon" | "generic";
  action: (fd: FormData) => Promise<{ ok: boolean; error?: string }>;
  dict: DeleteDialogDict;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const onClick = async () => {
    const confirmed = await Swal.fire({
      title: dict.title,
      text:
        kind === "category"
          ? dict.categoryText
          : kind === "product"
            ? dict.productText
            : kind === "coupon"
              ? dict.couponText
              : "",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: dict.confirm,
      cancelButtonText: dict.cancel,
      confirmButtonColor: "#C85A32",
      cancelButtonColor: "#1F4E5B",
      reverseButtons: true,
    });
    if (!confirmed.isConfirmed) return;

    const fd = new FormData();
    fd.set("id", id);
    fd.set("locale", locale);

    startTransition(async () => {
      const res = await action(fd);
      if (res.ok) {
        showToast("success", dict.deleted);
        router.refresh();
      } else {
        showToast(
          "error",
          res.error === "has_products" ? dict.categoryHasProducts : dict.error,
        );
      }
    });
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      aria-label={dict.title}
      className="text-brand-text/40 transition-colors hover:text-red-500 disabled:opacity-50"
    >
      <Trash2 size={18} />
    </button>
  );
}

function showToast(icon: "success" | "error", title: string) {
  Swal.fire({
    toast: true,
    position: "top",
    icon,
    title,
    showConfirmButton: false,
    timer: icon === "error" ? 4500 : 2200,
    timerProgressBar: true,
  });
}
