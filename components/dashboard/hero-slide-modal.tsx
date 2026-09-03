"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil } from "lucide-react";
import { Modal } from "@/components/dashboard/modal";
import { HeroSlideForm } from "@/components/dashboard/hero-slide-form";
import type { HeroSlideRow } from "@/lib/catalog";
import type { Dictionary } from "@/i18n/dictionaries";

export function HeroSlideModal({
  locale,
  dict,
  slide,
}: {
  locale: string;
  dict: Dictionary["dashboard"];
  slide?: HeroSlideRow;
}) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const title = slide ? dict.edit : ((dict as any).newHeroSlide ?? "سلايد جديد");

  return (
    <>
      {slide ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={dict.edit}
          className="text-brand-secondary transition-colors hover:text-brand-primary p-1.5 rounded-sharp hover:bg-brand-secondary/10"
        >
          <Pencil size={18} />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 rounded-sharp bg-brand-primary px-5 py-2.5 text-sm font-medium text-brand-bg transition-colors hover:bg-brand-secondary shadow-sm"
        >
          <Plus size={16} />
          {(dict as any).newHeroSlide ?? "شريحة جديدة"}
        </button>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={title}
      >
        <HeroSlideForm
          locale={locale}
          dict={dict}
          slide={slide}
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
