import { track } from "../lib/signals"
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"

import {
  StoreError,
  addCartItem,
  changeCoupon,
  createCart,
  getCart,
  removeCartItem,
  updateCartItem,
  type MedusaCart,
} from "../lib/medusa"

const STORAGE_KEY =
  "neni_cart_id"

type CartContextValue = {
  cart: MedusaCart | null

  loading: boolean
  busy: boolean

  error: string | null

  itemCount: number

  setCoupon: (code: string, remove: boolean) => Promise<void>
  refreshCart: () => Promise<MedusaCart | null>
  replaceCart: (cart: MedusaCart) => void

  addItem: (
    variantId: string,
    quantity?: number,
    product?: string
  ) => Promise<void>

  updateItem: (
    lineItemId: string,
    quantity: number
  ) => Promise<void>

  removeItem: (
    lineItemId: string
  ) => Promise<void>
}

const CartContext =
  createContext<CartContextValue | null>(
    null
  )

export function CartProvider({
  children,
}: {
  children: ReactNode
}) {
  const [cart, setCart] =
    useState<MedusaCart | null>(null)

  const [loading, setLoading] =
    useState(true)

  const [busy, setBusy] =
    useState(false)

  const [error, setError] =
    useState<string | null>(null)

  useEffect(() => {
    async function restoreCart() {
      const cartId =
        localStorage.getItem(
          STORAGE_KEY
        )

      if (!cartId) {
        setLoading(false)
        return
      }

      try {
        const restored =
          await getCart(cartId)

        if (restored.completed_at) {
          localStorage.removeItem(STORAGE_KEY)
          setCart(null)
        } else {
          setCart(restored)
        }

      } catch (err) {
        if (err instanceof StoreError && err.status === 404) {
          localStorage.removeItem(STORAGE_KEY)
        } else {
          setError("No pudimos recuperar tu carrito. Recarga la página para reintentar.")
        }
      } finally {
        setLoading(false)
      }
    }

    restoreCart()
  }, [])

  async function ensureCart():
  Promise<MedusaCart> {
    if (cart) {
      return cart
    }

    // Preserve the previous cart on a timeout. Never replace it with an empty one.
    const previous = localStorage.getItem(STORAGE_KEY)
    if (previous) {
      const restored = await getCart(previous)
      if (!restored.completed_at) return restored
    }

    const created =
      await createCart()

    localStorage.setItem(
      STORAGE_KEY,
      created.id
    )

    setCart(created)

    return created
  }

  async function addItem(
    variantId: string,
    quantity = 1,
    product?: string
  ) {
    const signal=(result:string,empty?:boolean)=>track({kind:"mutation",product,action:"add",result,empty})
    signal("attempt")
    setBusy(true)
    setError(null)

    try {
      const current =
        await ensureCart()

      const existing =
        current.items?.find(
          item =>
            item.variant_id ===
            variantId
        )

      const updated =
        existing
          ? await updateCartItem(
              current.id,
              existing.id,
              existing.quantity +
                quantity
            )
          : await addCartItem(
              current.id,
              variantId,
              quantity
            )

      setCart(updated)
      signal("success", !updated.items?.length)

    } catch (err) {
      signal(err instanceof StoreError?"refused":"network")

      setError(
        err instanceof Error
          ? err.message
          : "No fue posible agregar el producto."
      )

    } finally {
      setBusy(false)
    }
  }

  async function updateItem(
    lineItemId: string,
    quantity: number
  ) {
    if (!cart) {
      return
    }

    if (quantity <= 0) {
      await removeItem(lineItemId)
      return
    }

    const product=cart.items?.find(item=>item.id===lineItemId)?.product_handle
    const signal=(result:string,empty?:boolean)=>track({kind:"mutation",product,action:"update",result,empty})
    signal("attempt")
    setBusy(true)
    setError(null)

    try {
      const updated =
        await updateCartItem(
          cart.id,
          lineItemId,
          quantity
        )

      setCart(updated)
      signal("success", !updated.items?.length)

    } catch (err) {
      signal(err instanceof StoreError?"refused":"network")

      setError(
        "No fue posible actualizar el carrito."
      )

    } finally {
      setBusy(false)
    }
  }

  async function removeItem(
    lineItemId: string
  ) {
    if (!cart) {
      return
    }

    const product=cart.items?.find(item=>item.id===lineItemId)?.product_handle
    const signal=(result:string,empty?:boolean)=>track({kind:"mutation",product,action:"remove",result,empty})
    signal("attempt")
    setBusy(true)
    setError(null)

    try {
      const updated =
        await removeCartItem(
          cart.id,
          lineItemId
        )

      setCart(updated)
      signal("success", !updated.items?.length)

    } catch (err) {
      signal(err instanceof StoreError?"refused":"network")

      setError(
        "No fue posible eliminar el producto."
      )

    } finally {
      setBusy(false)
    }
  }

  async function setCoupon(code: string, remove: boolean) {
    if (!cart || busy) return
    setBusy(true)
    try {
      const updated = await changeCoupon(cart.id, code, remove)
      setCart(updated)
      if (!remove && !updated.promotions?.some(p => p.code === code)) {
        throw new StoreError(400, "Cupón no aplicable.")
      }
    } finally {
      setBusy(false)
    }
  }

  async function refreshCart(): Promise<MedusaCart | null> {
    if (!cart) {
      return null
    }

    const refreshed = await getCart(cart.id)
    setCart(refreshed)
    return refreshed
  }

  const itemCount =
    useMemo(
      () =>
        cart?.items?.reduce(
          (
            total,
            item
          ) =>
            total +
            item.quantity,
          0
        ) ?? 0,
      [cart]
    )

  return (
    <CartContext.Provider
      value={{
        cart,

        loading,
        busy,

        error,

        itemCount,
        setCoupon,
        refreshCart,
        replaceCart: setCart,

        addItem,
        updateItem,
        removeItem,
      }}
    >
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const context =
    useContext(CartContext)

  if (!context) {
    throw new Error(
      "useCart debe usarse dentro de CartProvider."
    )
  }

  return context
}
