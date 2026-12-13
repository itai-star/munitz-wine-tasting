"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { errorClass, inputClass, labelClass, primaryButtonClass } from "@/components/auth/auth-form-styles"
import { CustomerSchema } from "@/lib/promo"
import type { Customer } from "@/lib/promo"

const FIELDS = [
  { name: "fullName", label: "שם מלא", type: "text", autoComplete: "name" },
  { name: "email", label: "מייל", type: "email", autoComplete: "email" },
  { name: "phone", label: "מספר טלפון", type: "tel", autoComplete: "tel" },
  { name: "address", label: "כתובת (רחוב, מספר, עיר)", type: "text", autoComplete: "street-address" },
  { name: "notes", label: "הערה (לא חובה)", type: "text", autoComplete: "off" },
] as const

type Props = { error: string; onSubmit: (customer: Customer, website: string) => Promise<void> }

export function CustomerFields({ error, onSubmit }: Props) {
  const { register, handleSubmit, formState } = useForm<Customer>({
    resolver: zodResolver(CustomerSchema),
    defaultValues: { fullName: "", email: "", phone: "", address: "", notes: "" },
  })

  return (
    <form
      noValidate
      className="space-y-3"
      onSubmit={handleSubmit((customer, event) => {
        const trap = (event?.target as HTMLFormElement | undefined)?.elements.namedItem("website")
        return onSubmit(customer, trap instanceof HTMLInputElement ? trap.value : "")
      })}
    >
      <h2 className="text-lg font-bold text-stone-800">הפרטים שלכם</h2>
      {FIELDS.map((field) => (
        <div key={field.name}>
          <label htmlFor={field.name} className={labelClass}>{field.label}</label>
          <input
            id={field.name}
            type={field.type}
            autoComplete={field.autoComplete}
            aria-invalid={Boolean(formState.errors[field.name])}
            className={`${inputClass} bg-white`}
            {...register(field.name)}
          />
          {formState.errors[field.name] && (
            <p className="mt-1 text-sm text-red-600">{formState.errors[field.name]?.message}</p>
          )}
        </div>
      ))}
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      {error && <p role="alert" className={errorClass}>{error}</p>}
      <button type="submit" disabled={formState.isSubmitting} className={`${primaryButtonClass} w-full py-3 text-lg`}>
        {formState.isSubmitting ? "שולח..." : "שליחת ההזמנה"}
      </button>
      <p className="text-xs text-stone-500 text-center">
        אין תשלום בעמוד. ניצור איתכם קשר לתיאום תשלום ומשלוח. הפרטים משמשים לטיפול בהזמנה. המכירה מגיל 18.
      </p>
    </form>
  )
}
