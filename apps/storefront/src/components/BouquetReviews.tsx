import { useState } from "react"
import { getReviews, type ProductRating, type Review } from "../lib/medusa"

export function Score({ score }: { score: ProductRating }) {
  return <span className="bouquet-score">
    <span aria-hidden="true">★ </span>{score.average.toLocaleString("es-CL", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
    {" de 5 · "}{score.count} {score.count === 1 ? "reseña" : "reseñas"}{score.demo && " · Prueba"}
  </span>
}

export function BouquetReviews({ score }: { score: ProductRating }) {
  const [reviews, setReviews] = useState<Review[]>()
  const [error, setError] = useState(false)
  return <details className="bouquet-reviews" onToggle={event => {
    if (reviews || !event.currentTarget.open) return
    setError(false)
    getReviews(score.product_id).then(result => setReviews(result.reviews)).catch(() => setError(true))
  }}>
    <summary><Score score={score} /></summary>
    {error ? <p role="alert">No pudimos cargar las reseñas.</p> :
      !reviews ? <p role="status">Buscando opiniones…</p> :
        <>
          <small>{score.demo ? "Incluye opiniones de demostración" : "Opiniones publicadas de pedidos completados"}{score.count > 10 && " · 10 más recientes"}</small>
          {reviews.map((review, i) => <blockquote key={i}>
            <span aria-label={review.rating + " de 5 estrellas"}>{"★".repeat(review.rating)}</span>
            {review.comment && <p>{review.comment}</p>}
          </blockquote>)}
        </>}
  </details>
}
