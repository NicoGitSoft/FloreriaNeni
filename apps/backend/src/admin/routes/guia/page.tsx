import { defineRouteConfig } from "@medusajs/admin-sdk"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { Link } from "react-router-dom"
import { development } from "../../lib/environment.js"

const actions = [
  ["/inteligencia", "Inteligencia de negocio", "Revisa ventas, costos, navegación voluntaria y entregas. Compara fotos en el mismo dispositivo y posición. En Taller consulta faltantes antes de destacar un ramo."],
  ["/produccion", "Producción e insumos", "En el laboratorio, ejecuta pnpm neni:insumos una vez. En Inventario revisa saldos, precio por envase, merma y meses de temporada. En Producción elige fecha, ramos y cantidades para calcular un lote. Revisa la lista de compras, registra las recepciones y recalcula antes de descontar lo preparado. Las simulaciones no reservan materiales."],
  ["/produccion", "Prueba de abastecimiento", "En Planificar combina un Love Bomb y un ramo de 12 rosas. Necesitarás 52 rosas rojas y 40 rosadas, además del envoltorio. Abre la receta asignada. Si falta material, la tabla separa el consumo del costo de los envases completos. En Ramos posibles consulta la capacidad de cada diseño por separado."],
  ["/products", "Ramos y fotografías", "Entra en un producto y edita la sección Medios. Sube fotos, ordénalas y marca la portada. En Fotografías de Neni puedes alternar entre originales y estudio cuando haya dos versiones. Para crear un ramo, indica su precio en CLP, variante, inventario y canal Neni Web antes de publicar."],
  ["/promotions", "Cupones y preventa", "Elige un código y el porcentaje. Asocia una campaña con fecha de cierre para limitar la preventa. El cliente ingresa su cupón en el carrito o junto al resumen de compra."],
  ["/resenas", "Opiniones de clientes", "Revisa los comentarios pendientes. Puedes publicar u ocultar opiniones en cualquier momento. Las opiniones de demostración están identificadas."],
  ["/orders", "Pedidos del taller", "Guardar datos en el carrito deja una solicitud de fecha y una dedicatoria. Solo aparecerán aquí los pedidos completados. El laboratorio mantiene deshabilitados los pagos."],
]

const Guide = () => {
  const { i18n } = useTranslation()
  const [sample, setSample] = useState<[string, string][]>()
  const [error, setError] = useState("")
  async function loadSample() {
    setError("")
    try {
      const response = await fetch("/admin/neni/simulacion", { credentials: "include" })
      if (!response.ok) throw new Error()
      setSample((await response.json()).rows)
    } catch {
      setError("No se pudo consultar la simulación local.")
    }
  }
  return <section className="bg-ui-bg-base shadow-elevation-card-rest rounded-xl p-6">
    <h1 className="text-xl font-medium">Guía del taller</h1>
    <button type="button" className="my-3 text-ui-fg-interactive" onClick={() => void i18n.changeLanguage("es")}>
      Usar Medusa en español
    </button>
    {actions.map(([url, title, text]) => <div key={title} className="border-t py-4">
      <Link to={url} className="text-ui-fg-interactive font-medium">{title} →</Link>
      <p className="mt-2 text-ui-fg-subtle">{text}</p>
    </div>)}
    {development && <div className="border-t py-4">
      <h2 className="text-lg font-medium">Simulación de compra sin cobro</h2>
      <p className="my-2 text-ui-fg-subtle">En la tienda, agrega Pink Neni, aplica AMOR10 y guarda los datos con ana@example.test. Usa solo datos ficticios. Aquí verás el último carrito guardado con ese correo.</p>
      <button className="text-ui-fg-interactive" onClick={loadSample}>Consultar simulación</button>
      {error && <p role="alert">{error}</p>}
      {sample && (sample.length ? <table className="mt-4 w-full text-left">
        <caption className="text-left mb-2">Carrito de prueba · sin reserva de fecha</caption>
        <tbody>{sample.map(([label, value]) => <tr className="border-t" key={label}>
          <th className="py-2 pr-4 font-medium" scope="row">{label}</th>
          <td className="py-2 whitespace-pre-wrap break-words">{value}</td>
        </tr>)}</tbody>
      </table> : <p role="status">Aún no hay una simulación guardada.</p>)}
    </div>}
  </section>
}

export const config = defineRouteConfig({ label: "Guía del taller" })
export default Guide
