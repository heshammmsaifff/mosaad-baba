"use client";

import Swal from "sweetalert2";
import { Eye, Phone } from "lucide-react";
import { deleteContactMessage } from "@/lib/catalog-actions";
import { DeleteButton } from "./delete-button";
import type { Dictionary } from "@/i18n/dictionaries";

export type ContactMessage = {
  id: string;
  name: string;
  email: string | null;
  phone: string;
  subject: string | null;
  message: string;
  created_at: string;
};

export function ContactMessagesList({
  locale,
  messages,
  dict,
}: {
  locale: string;
  messages: ContactMessage[];
  dict: Dictionary["dashboard"];
}) {
  const showMessage = (msg: ContactMessage) => {
    Swal.fire({
      title: `<span class="text-lg font-bold">${msg.subject || (locale === "ar" ? "رسالة تواصل" : "Contact Message")}</span>`,
      html: `
        <div dir="${locale === "ar" ? "rtl" : "ltr"}" class="text-start flex flex-col gap-3 font-sans text-brand-text">
          <p class="text-sm"><strong>${locale === "ar" ? "من" : "From"}:</strong> ${msg.name}</p>
          <p class="text-sm"><strong>${locale === "ar" ? "الهاتف" : "Phone"}:</strong> <a href="tel:${msg.phone}" class="text-brand-primary underline">${msg.phone}</a></p>
          <p class="text-sm"><strong>${locale === "ar" ? "البريد الإلكتروني" : "Email"}:</strong> ${msg.email || (locale === "ar" ? "غير متوفر" : "N/A")}</p>
          <hr class="border-brand-secondary/10 my-2"/>
          <p class="leading-relaxed bg-brand-secondary/5 p-4 rounded-sharp text-sm whitespace-pre-wrap">${msg.message}</p>
        </div>
      `,
      confirmButtonText: locale === "ar" ? "إغلاق" : "Close",
      confirmButtonColor: "#c85a32",
      customClass: { popup: "rounded-sharp" },
    });
  };

  return (
    <div className="overflow-x-auto shadow-sm border border-brand-secondary/15 rounded-sharp bg-white">
      <table className="w-full text-start bg-white text-sm" dir={locale === "ar" ? "rtl" : "ltr"}>
        <thead>
          <tr className="bg-brand-secondary/5 text-brand-text/70 uppercase tracking-widest border-b border-brand-secondary/15">
            <th className="px-6 py-4 text-start font-bold">المرسل</th>
            <th className="px-6 py-4 text-start font-bold">التواصل</th>
            <th className="px-6 py-4 text-start font-bold">التاريخ</th>
            <th className="px-6 py-4 text-center font-bold">الإجراءات</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-brand-secondary/10">
          {messages.map((msg) => (
            <tr key={msg.id} className="hover:bg-brand-secondary/5 transition-colors">
              <td className="px-6 py-4 font-medium text-brand-text">
                {msg.name}
              </td>
              <td className="px-6 py-4 text-brand-text/80">
                <div className="flex flex-col gap-0.5">
                  <span className="flex items-center gap-1.5">
                    <Phone size={12} className="text-brand-primary" />
                    <a href={`tel:${msg.phone}`} className="hover:underline font-mono">{msg.phone}</a>
                  </span>
                  {msg.email && (
                    <span className="text-xs text-brand-text/50">{msg.email}</span>
                  )}
                </div>
              </td>
              <td className="px-6 py-4 text-brand-text/60 text-xs">
                {new Date(msg.created_at).toLocaleDateString(locale === "ar" ? "ar-EG" : "en-US", {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </td>
              <td className="px-6 py-4 text-center">
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => showMessage(msg)}
                    className="text-brand-secondary hover:text-brand-primary transition-colors p-1"
                    title="View Message"
                  >
                    <Eye size={18} />
                  </button>
                  <DeleteButton
                    id={msg.id}
                    locale={locale}
                    kind="generic"
                    action={deleteContactMessage}
                    dict={dict.deleteDialog}
                  />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
