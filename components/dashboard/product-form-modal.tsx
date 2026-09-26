"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil } from "lucide-react";
import { Modal } from "@/components/dashboard/modal";
import { ProductForm } from "@/components/dashboard/product-form";
import { useProductTaxonomy } from "@/components/dashboard/product-taxonomy-context";
import type { ProductRow } from "@/lib/catalog";
import type { Dictionary } from "@/i18n/dictionaries";

export function ProductFormModal({
  locale,
  dict,
  product,
  canFeature = true,
  isSeller = false,
}: {
  locale: string;
  dict: Dictionary["dashboard"];
  product?: ProductRow;
  canFeature?: boolean;
  isSeller?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  // Read from context rather than props: these lists are identical for every
  // row, and as props they were serialised once per row into the payload.
  const { categories, subcategories, featuredCount, bestSellerCount } =
    useProductTaxonomy();

  return (
    <>
      {product ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={dict.edit}
          className="text-brand-secondary transition-colors hover:text-brand-primary"
        >
          <Pencil size={18} />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 rounded-sharp bg-brand-primary px-5 py-2.5 text-sm font-medium text-brand-bg transition-colors hover:bg-brand-secondary"
        >
          <Plus size={16} />
          {dict.newProduct}
        </button>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={product ? dict.edit : dict.newProduct}
      >
        <ProductForm
          locale={locale}
          dict={dict}
          categories={categories}
          subcategories={subcategories}
          featuredCount={featuredCount}
          bestSellerCount={bestSellerCount}
          product={product}
          canFeature={canFeature}
          isSeller={isSeller}
          onCancel={() => setOpen(false)}
          onSaved={() => {
            setOpen(false);
            router.refresh();
          }}
        />
      </Modal>
    </>
  );
}
