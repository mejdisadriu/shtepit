"use client";

import { useRouter } from "next/navigation";
import { useTransition, type FormEvent } from "react";
import { toast } from "sonner";

import { uploadPropertyImageAction } from "@/app/(app)/[orgSlug]/properties/actions";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/field";

export function PropertyPhotoUpload({
  orgSlug,
  propertyId,
}: {
  orgSlug: string;
  propertyId: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fd = new FormData(form);
    fd.set("orgSlug", orgSlug);
    fd.set("propertyId", propertyId);
    startTransition(async () => {
      const result = await uploadPropertyImageAction(fd);
      if (result.status === "success") {
        toast.success(result.message);
        form.reset();
        router.refresh();
      } else {
        toast.error(result.message ?? "Upload failed.");
      }
    });
  }

  return (
    <form className="flex flex-wrap items-end gap-3" onSubmit={onSubmit}>
      <div>
        <Label htmlFor={`photo-${propertyId}`}>Upload photo</Label>
        <input
          id={`photo-${propertyId}`}
          name="file"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/*"
          required
          className="mt-1 block text-[13px] file:mr-3 file:rounded-[var(--radius-md)] file:border-0 file:bg-muted file:px-3 file:py-1.5 file:text-[13px] file:font-semibold"
        />
      </div>
      <Button type="submit" size="sm" loading={pending}>
        Upload
      </Button>
    </form>
  );
}
