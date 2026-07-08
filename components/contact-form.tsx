"use client";

import { useActionState, useEffect, useRef } from "react";
import Swal from "sweetalert2";
import { submitContactForm, type FormState } from "@/lib/catalog-actions";

const field =
  "w-full rounded-sharp border border-brand-secondary/25 bg-white px-4 py-3 text-brand-text outline-none focus:border-brand-primary transition-colors";

export function ContactForm({
  locale,
  dict,
}: {
  locale: string;
  dict: {
    name: string;
    phone: string;
    email: string;
    subject: string;
    message: string;
    submit: string;
    sending: string;
    success: string;
    error: string;
  };
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    submitContactForm,
    {},
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) {
      Swal.fire({
        toast: true,
        position: "top",
        icon: "success",
        title: dict.success,
        showConfirmButton: false,
        timer: 3000,
      });
      formRef.current?.reset();
    } else if (state.error) {
      Swal.fire({
        toast: true,
        position: "top",
        icon: "error",
        title: state.error || dict.error,
        showConfirmButton: false,
        timer: 4000,
      });
    }
  }, [state, dict]);

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-6 text-sm">
      <input type="hidden" name="locale" value={locale} />

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5">
          <span className="font-semibold text-brand-text">{dict.name} *</span>
          <input name="name" required placeholder={dict.name} className={field} />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="font-semibold text-brand-text">{dict.phone} *</span>
          <input name="phone" required type="tel" placeholder={dict.phone} className={field} />
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5">
          <span className="font-semibold text-brand-text">{dict.email}</span>
          <input name="email" type="email" placeholder="name@example.com" className={field} />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="font-semibold text-brand-text">{dict.subject}</span>
          <input name="subject" placeholder={dict.subject} className={field} />
        </label>
      </div>

      <label className="flex flex-col gap-1.5">
        <span className="font-semibold text-brand-text">{dict.message} *</span>
        <textarea name="message" required rows={5} placeholder={dict.message} className={field} />
      </label>

      <button
        type="submit"
        disabled={pending}
        className="rounded-sharp bg-brand-primary py-3.5 px-6 font-semibold text-brand-bg transition-colors hover:bg-brand-secondary disabled:opacity-60 text-base"
      >
        {pending ? dict.sending : dict.submit}
      </button>
    </form>
  );
}
