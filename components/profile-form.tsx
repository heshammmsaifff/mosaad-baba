"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export type ProfileFormDict = {
  title: string;
  fullName: string;
  phone: string;
  city: string;
  save: string;
  saving: string;
  saved: string;
  error: string;
};

export type ProfileValues = { fullName: string; phone: string; city: string };

export function ProfileForm({
  userId,
  dict,
  initial,
  onSaved,
  onCancel,
  cancelLabel,
}: {
  userId: string;
  dict: ProfileFormDict;
  initial: ProfileValues;
  onSaved?: (values: ProfileValues) => void;
  onCancel?: () => void;
  cancelLabel?: string;
}) {
  const [fullName, setFullName] = useState(initial.fullName);
  const [phone, setPhone] = useState(initial.phone);
  const [city, setCity] = useState(initial.city);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">(
    "idle",
  );

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("saving");
    const values: ProfileValues = {
      fullName: fullName.trim(),
      phone: phone.trim(),
      city: city.trim(),
    };
    const supabase = createClient();
    const { error } = await supabase
      .from("mb_profiles")
      .update({
        full_name: values.fullName || null,
        phone: values.phone || null,
        city: values.city || null,
      })
      .eq("id", userId);
    if (error) {
      setStatus("error");
      return;
    }
    setStatus("saved");
    onSaved?.(values);
  };

  return (
    <form onSubmit={onSubmit} className="flex w-full flex-col gap-4">
      <div className="grid gap-2">
        <Label htmlFor="pf-full-name">{dict.fullName}</Label>
        <Input
          id="pf-full-name"
          value={fullName}
          onChange={(e) => {
            setFullName(e.target.value);
            setStatus("idle");
          }}
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="pf-phone">{dict.phone}</Label>
        <Input
          id="pf-phone"
          type="tel"
          inputMode="tel"
          dir="ltr"
          value={phone}
          onChange={(e) => {
            setPhone(e.target.value);
            setStatus("idle");
          }}
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="pf-city">{dict.city}</Label>
        <Input
          id="pf-city"
          value={city}
          onChange={(e) => {
            setCity(e.target.value);
            setStatus("idle");
          }}
        />
      </div>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={status === "saving"}>
          {status === "saving" ? dict.saving : dict.save}
        </Button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-sharp border border-brand-secondary px-4 py-2 text-sm font-medium text-brand-secondary transition-colors hover:bg-brand-secondary hover:text-brand-bg"
          >
            {cancelLabel ?? "Cancel"}
          </button>
        )}
        {status === "error" && (
          <span className="text-sm text-red-500">{dict.error}</span>
        )}
      </div>
    </form>
  );
}
