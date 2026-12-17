import { findPromo, findTier, formatShekels } from "@/lib/promo"
import { escapeHtml, sendMail } from "@/server/mail"

// Sending to customers needs a domain that was verified with the mail service.
const DEFAULT_SENDER = "יקב מוניץ <orders@munitz.app>"
const WINERY_ADDRESS = "itai@munitz-winery.co.il"

export type ConfirmationOrder = {
  number: number
  promoCode: string
  fullName: string
  email: string
  phone: string
  address: string
  tier: number
  discount: number
  total: number
  items: { wineName: string; quantity: number; freeQuantity: number }[]
}

function itemRows(items: ConfirmationOrder["items"]): string {
  return items
    .map((item) => {
      const free = item.freeQuantity > 0 ? ` (מתוכם ${item.freeQuantity} במתנה)` : ""
      return `<li>${escapeHtml(item.wineName)}: ${item.quantity}${free}</li>`
    })
    .join("")
}

export async function sendPromoConfirmation(order: ConfirmationOrder): Promise<boolean> {
  const tier = findTier(findPromo(order.promoCode), order.tier)
  const gift = tier?.bonus ? `<p>${tier.bonus}.</p>` : ""

  return sendMail(
    {
      to: order.email,
      from: process.env.PROMO_MAIL_FROM ?? DEFAULT_SENDER,
      replyTo: WINERY_ADDRESS,
      subject: `קיבלנו את ההזמנה שלכם - יקב מוניץ (הזמנה ${order.number})`,
      html: `<div dir="rtl" style="font-family:Arial,sans-serif;line-height:1.7;text-align:right">
<p>${escapeHtml(order.fullName)}, תודה רבה. ההזמנה נקלטה.</p>
<p><b>הזמנה ${order.number} - ${tier?.title ?? ""}</b></p>
<ul>${itemRows(order.items)}</ul>
${gift}
<p><b>לתשלום: ${formatShekels(order.total)}</b> (חסכתם ${formatShekels(order.discount)})</p>
<p>כתובת: ${escapeHtml(order.address)}<br>טלפון: ${escapeHtml(order.phone)}</p>
<p>ניצור איתכם קשר לתיאום תשלום ומשלוח.</p>
<p>איתי ושראל<br>לחיי יין ישראלי🍷</p>
</div>`,
    },
    8000,
  )
}
