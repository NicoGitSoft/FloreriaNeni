import { Measurement } from "./Measurement"
import { track } from "../lib/signals"
import { StoreError as CheckoutError } from "../lib/medusa"
import {
  useEffect,
  useState,
  type FormEvent,
} from "react"

import "../styles/commerce.css"
import { Coupon } from "./Coupon"
import { CartProvider, useCart } from "./CartContext"
import {
  formatCLP,
  getChileTodayForDateInput,
  saveNeniCheckout,
  type MedusaCart,
  type NeniCheckoutInput,
} from "../lib/medusa"

type CheckoutFields = {
  first_name: string
  last_name: string
  email: string
  phone: string
  fulfillment_method: "pickup" | "delivery"
  gift_message: string
  requested_date: string
  recipient_name: string
  recipient_phone: string
  address_1: string
  address_2: string
  city: string
  province: string
  postal_code: string
}

const emptyFields: CheckoutFields = {
  first_name: "",
  last_name: "",
  email: "",
  phone: "",
  fulfillment_method: "pickup",
  gift_message: "",
  requested_date: "",
  recipient_name: "",
  recipient_phone: "",
  address_1: "",
  address_2: "",
  city: "",
  province: "",
  postal_code: "",
}

function fieldsFromCart(cart: MedusaCart): CheckoutFields {
  const saved = cart.metadata?.neni_checkout
  const address = cart.shipping_address

  return {
    first_name: saved?.first_name ?? address?.first_name ?? "",
    last_name: saved?.last_name ?? address?.last_name ?? "",
    email: cart.email ?? "",
    phone: saved?.phone ?? address?.phone ?? "",
    fulfillment_method: saved?.fulfillment_method ?? "pickup",
    gift_message: saved?.gift_message ?? "",
    requested_date: saved?.requested_date ?? "",
    recipient_name: saved?.recipient_name ?? "",
    recipient_phone: saved?.recipient_phone ?? "",
    address_1: address?.address_1 ?? "",
    address_2: address?.address_2 ?? "",
    city: address?.city ?? "",
    province: address?.province ?? "",
    postal_code: address?.postal_code ?? "",
  }
}

function CheckoutForm() {
  const { cart, busy, loading, error: restoreError, refreshCart, replaceCart } = useCart()
  const [fields, setFields] = useState(emptyFields)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (cart) {
      setFields(fieldsFromCart(cart))
    }
  // A promotion refreshes this same cart. Keep any unsaved delivery and card fields.
  }, [cart?.id])

  function updateField<Key extends keyof CheckoutFields>(
    key: Key,
    value: CheckoutFields[Key]
  ) {
    setFields((current) => ({ ...current, [key]: value }))
    setSaved(false)
    setError(null)
  }

  async function submitCheckout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!cart || busy || saving) {
      return
    }

    setSaving(true)
    setError(null)
    setSaved(false)

    const checkout: NeniCheckoutInput = {
      first_name: fields.first_name,
      last_name: fields.last_name,
      email: fields.email,
      phone: fields.phone,
      fulfillment_method: fields.fulfillment_method,
      gift_message: fields.gift_message.trim(),
      requested_date: fields.requested_date,
      ...(fields.fulfillment_method === "delivery"
        ? {
            delivery_address: {
              recipient_name: fields.recipient_name.trim() || undefined,
              recipient_phone: fields.recipient_phone.trim() || undefined,
              address_1: fields.address_1,
              address_2: fields.address_2,
              city: fields.city,
              province: fields.province,
              postal_code: fields.postal_code,
            },
          }
        : {}),
    }

    const method=fields.fulfillment_method
    track({kind:"delivery",method,result:"attempt"})
    try {
      const updated = await saveNeniCheckout(cart.id, checkout)
      track({kind:'delivery',method,result:'saved'})
      replaceCart(updated)
      try {
        await refreshCart()
      } catch {
        // Keep the successful Store response as the persisted fallback.
      }
      setSaved(true)
    } catch (checkoutError) {
      track({kind:"delivery",method,result:checkoutError instanceof CheckoutError ?
        checkoutError.status===409?"unavailable":checkoutError.status>=500?"server":"validation":"network"})
      setError(
        checkoutError instanceof Error
          ? checkoutError.message
          : "No pudimos guardar tus datos. Inténtalo nuevamente."
      )
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div className="checkout-page"><p role="status">Cargando tu carrito...</p></div>
  }

  if (!cart && restoreError) {
    return <div className="checkout-page" role="alert">{restoreError} <a href="/checkout">Reintentar</a></div>
  }

  if (!cart?.items?.length) {
    return (
      <div className="checkout-page checkout-page--empty">
        <a className="checkout-back" href="/">Volver a las flores</a>
        <span className="checkout-kicker">Tu carrito · Neni</span>
        <h1>Tu carrito está esperando una flor.</h1>
        <p>Agrega un diseño del taller para continuar con tus datos.</p>
      </div>
    )
  }

  return (
    <div className="checkout-page">
      <header className="checkout-heading">
        <a className="checkout-back" href="/">Volver a las flores</a>
        <span className="checkout-kicker">Tu carrito · Neni</span>
        <h1>Cuéntanos cómo recibir tu ramo.</h1>
        <p>Guardaremos tus datos en el carrito para que puedas retomarlo después.</p>
      </header>

      <div className="checkout-layout">
        <form className="checkout-form" onSubmit={submitCheckout}>
          <fieldset className="checkout-fieldset">
            <legend>Datos de contacto</legend>
            <p className="checkout-note">Puedes continuar como invitado, sin crear una cuenta.</p>
            <div className="checkout-fields checkout-fields--two">
              <label>
                Nombre
                <input
                  autoComplete="given-name"
                  maxLength={100}
                  name="first_name"
                  onChange={(event) => updateField("first_name", event.target.value)}
                  required
                  value={fields.first_name}
                />
              </label>
              <label>
                Apellido
                <input
                  autoComplete="family-name"
                  maxLength={100}
                  name="last_name"
                  onChange={(event) => updateField("last_name", event.target.value)}
                  required
                  value={fields.last_name}
                />
              </label>
            </div>
            <div className="checkout-fields checkout-fields--two">
              <label>
                Email
                <input
                  autoComplete="email"
                  maxLength={254}
                  name="email"
                  onChange={(event) => updateField("email", event.target.value)}
                  required
                  type="email"
                  value={fields.email}
                />
              </label>
              <label>
                Teléfono
                <input
                  autoComplete="tel"
                  inputMode="tel"
                  maxLength={24}
                  name="phone"
                  onChange={(event) => updateField("phone", event.target.value)}
                  required
                  type="tel"
                  value={fields.phone}
                />
              </label>
            </div>
          </fieldset>

          <fieldset className="checkout-fieldset">
            <legend>¿Cómo prefieres recibirlo?</legend>
            <div className="checkout-methods">
              <label className={fields.fulfillment_method === "pickup" ? "is-selected" : ""}>
                <input
                  checked={fields.fulfillment_method === "pickup"}
                  name="fulfillment_method"
                  onChange={() => updateField("fulfillment_method", "pickup")}
                  type="radio"
                  value="pickup"
                />
                <span>Retiro</span>
              </label>
              <label className={fields.fulfillment_method === "delivery" ? "is-selected" : ""}>
                <input
                  checked={fields.fulfillment_method === "delivery"}
                  name="fulfillment_method"
                  onChange={() => updateField("fulfillment_method", "delivery")}
                  type="radio"
                  value="delivery"
                />
                <span>Despacho</span>
              </label>
            </div>

            {fields.fulfillment_method === "delivery" && (
              <div className="checkout-delivery-fields">
                <p className="checkout-note">Si es un regalo, indica quién lo recibe. Si dejas estos campos vacíos, usaremos tus datos de contacto.</p>
                <div className="checkout-fields checkout-fields--two">
                  <label>
                    Nombre de quien recibe
                    <input name="recipient_name" autoComplete="shipping name" maxLength={150}
                      value={fields.recipient_name} onChange={event => updateField("recipient_name", event.target.value)} />
                  </label>
                  <label>
                    Teléfono de quien recibe
                    <input name="recipient_phone" autoComplete="shipping tel" type="tel" maxLength={24}
                      value={fields.recipient_phone} onChange={event => updateField("recipient_phone", event.target.value)} />
                  </label>
                </div>
                <label>
                  Dirección
                  <input
                    autoComplete="address-line1"
                    maxLength={255}
                    name="address_1"
                    onChange={(event) => updateField("address_1", event.target.value)}
                    required
                    value={fields.address_1}
                  />
                </label>
                <label>
                  Departamento, oficina o referencia <span>(opcional)</span>
                  <input
                    autoComplete="address-line2"
                    maxLength={255}
                    name="address_2"
                    onChange={(event) => updateField("address_2", event.target.value)}
                    value={fields.address_2}
                  />
                </label>
                <div className="checkout-fields checkout-fields--two">
                  <label>
                    Comuna
                    <input
                      autoComplete="address-level2"
                      maxLength={100}
                      name="city"
                      onChange={(event) => updateField("city", event.target.value)}
                      required
                      value={fields.city}
                    />
                  </label>
                  <label>
                    Región <span>(opcional)</span>
                    <input
                      autoComplete="address-level1"
                      maxLength={100}
                      name="province"
                      onChange={(event) => updateField("province", event.target.value)}
                      value={fields.province}
                    />
                  </label>
                </div>
                <label>
                  Código postal <span>(opcional)</span>
                  <input
                    autoComplete="postal-code"
                    maxLength={30}
                    name="postal_code"
                    onChange={(event) => updateField("postal_code", event.target.value)}
                    value={fields.postal_code}
                  />
                </label>
              </div>
            )}
          </fieldset>

          <fieldset className="checkout-fieldset">
            <legend>Fecha solicitada</legend>
            <label className="checkout-date-field">
              Día que tienes en mente
              <input
                min={getChileTodayForDateInput()}
                name="requested_date"
                onChange={(event) => updateField("requested_date", event.target.value)}
                required
                type="date"
                value={fields.requested_date}
              />
            </label>
            <p className="checkout-note">
              La fecha es tentativa. El taller no prepara ramos los domingos.
            </p>
          </fieldset>

          <fieldset className="checkout-fieldset gift-card">
            <legend>Una tarjeta para tu ramo</legend>
            <label htmlFor="gift-message">Dedicatoria opcional</label>
            <textarea id="gift-message" name="gift_message" rows={4} maxLength={400}
              placeholder="Escribe tu mensaje y recuerda firmarlo."
              value={fields.gift_message} onChange={event => updateField("gift_message", event.target.value)} />
            <small>{fields.gift_message.length} / 400</small>
            <details>
              <summary>Ideas para acompañar tus flores</summary>
              {["Gracias por hacer más bonitos mis días.", "Te abrazo en este momento de dolor. Mis más sinceras condolencias."].map(message =>
                <button key={message} type="button" disabled={fields.gift_message.length + message.length + 1 > 400}
                  onClick={() => updateField("gift_message", [fields.gift_message, message].filter(Boolean).join("\n"))}>
                  Añadir «{message}»
                </button>)}
            </details>
          </fieldset>
          {error && <p className="checkout-error" role="alert">{error}</p>}
          {saved && (
            <div className="checkout-success" role="status">
              <strong>Datos guardados en tu carrito.</strong>
              <p>{fields.requested_date.split("-").reverse().join("/")} · {fields.fulfillment_method === "delivery"
                ? [fields.recipient_name || fields.first_name, fields.address_1, fields.address_2, fields.city].filter(Boolean).join(", ")
                : "Retiro en el taller"}</p>
              {fields.gift_message.trim() && <p className="saved-card">«{fields.gift_message.trim()}»</p>}
              <p>Todavía no se ha enviado un pedido al taller ni se ha reservado una fecha.</p>
            </div>
          )}

          <p className="checkout-note">Por ahora puedes guardar tus datos. Los pedidos y pagos en línea aún no están habilitados.</p>
          <button className="checkout-submit" disabled={saving || busy} type="submit">
            {saving ? "Guardando tus datos..." : "Guardar datos"}
          </button>
        </form>

        <aside className="checkout-order" aria-label="Resumen del carrito">
          <h2>Tu selección</h2>
          <div className="checkout-order__items">
            {cart.items.map((item) => (
              <article className="checkout-order__item" key={item.id}>
                <div>
                  <strong>{item.product_title ?? item.title ?? "Ramo Neni"}</strong>
                  <small>{item.quantity} {item.quantity === 1 ? "unidad" : "unidades"}</small>
                </div>
                <span>{formatCLP(item.unit_price === undefined ? item.total : item.unit_price * item.quantity)}</span>
              </article>
            ))}
          </div>
          <Coupon disabled={saving} />
          <div className="checkout-order__subtotal">
            <span>Total de ramos</span>
            <strong>{formatCLP(cart.total)}</strong>
          </div>
          <p>Valores en pesos chilenos. El despacho se cotiza por separado.</p>
        </aside>
      </div>
    </div>
  )
}

export default function CheckoutPage() {
  return (
    <CartProvider>
      <CheckoutForm />
      <Measurement checkout />
    </CartProvider>
  )
}
