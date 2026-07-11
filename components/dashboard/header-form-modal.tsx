"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil } from "lucide-react";
import { Modal } from "@/components/dashboard/modal";
import { HeaderForm } from "@/components/dashboard/header-form";
import type { HeaderRow } from "@/lib/catalog";
import type { Dictionary } from "@/i18n/dictionaries";

export function HeaderFormModal({
  locale,
  dict,
  header,
}: {
  locale: string;
  dict: Dictionary["dashboard"];
  header?: HeaderRow;
}) {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  return (
    <>
      {header ? (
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
          {dict.newHeader}
        </button>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={header ? dict.edit : dict.newHeader}
      >
        <HeaderForm
          locale={locale}
          dict={dict}
          header={header}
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
