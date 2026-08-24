"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil } from "lucide-react";
import { Modal } from "@/components/dashboard/modal";
import { ImporterForm } from "@/components/dashboard/importer-form";
import type { Importer } from "@/lib/importer-types";
import type { Dictionary } from "@/i18n/dictionaries";

export function ImporterFormModal({
  locale,
  dict,
  importer,
}: {
  locale: string;
  dict: Dictionary["dashboard"];
  importer?: Importer;
}) {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  const newImporterLabel =
    (dict as any).newImporter ??
    (locale === "ar" ? "إضافة مستورد جديد" : "Add New Importer");

  return (
    <>
      {importer ? (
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
          {newImporterLabel}
        </button>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={importer ? dict.edit : newImporterLabel}
      >
        <ImporterForm
          locale={locale}
          dict={dict}
          importer={importer}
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
