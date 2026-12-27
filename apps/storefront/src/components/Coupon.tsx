import { useState } from "react"
import { StoreError, formatCLP } from "../lib/medusa"
import { useCart } from "./CartContext"

export function Coupon({ disabled = false }: { disabled?: boolean }) {
  const { cart, setCoupon, busy } = useCart()
  const [code, setCode] = useState("")
  const [error, setError] = useState("")
  if (!cart?.items?.length) return null

  async function submit(value: string, remove = false) {
    setError("")
    try {
      await setCoupon(value, remove)
      setCode("")
    } catch (err) {
      setError(!remove && err instanceof StoreError && err.status === 400
        ? "Este cupón no está vigente o no aplica a tu selección."
        : "No pudimos actualizar el cupón. Vuelve a intentarlo.")
    }
  }

  const manual = cart.promotions?.filter(p => !p.is_automatic) ?? []
  return <div className="neni-coupon">
    {manual.length ? manual.map(p =>
      <div className="coupon-row" key={p.code}>
        <strong>Cupón · {p.code}</strong>
        <button type="button" disabled={busy || disabled} onClick={() => void submit(p.code, true)}>Quitar</button>
      </div>
    ) : <form className="coupon-row" onSubmit={event => {
      event.preventDefault()
      if (!busy && !disabled && code.trim()) void submit(code.trim().toUpperCase())
    }}>
      <input aria-label="Código de descuento" placeholder="Código de descuento" maxLength={80}
        autoCapitalize="characters" spellCheck={false} value={code} disabled={busy || disabled}
        onChange={event => { setCode(event.target.value); setError("") }} />
      <button type="submit" disabled={busy || disabled || !code.trim()}>Aplicar</button>
    </form>}
    {error && <small role="alert">{error}</small>}
    <div role="status">
      {!!cart.discount_total && <>
        <div className="coupon-row"><span>Antes del descuento</span><span>{formatCLP(cart.original_total)}</span></div>
        <div className="coupon-row"><span>Ahorras</span><strong>−{formatCLP(cart.discount_total)}</strong></div>
      </>}
    </div>
  </div>
}
