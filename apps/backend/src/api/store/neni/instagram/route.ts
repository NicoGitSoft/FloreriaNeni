import type { MedusaResponse, MedusaStoreRequest } from "@medusajs/framework/http"
import { z } from "@medusajs/framework/zod"

const media = z.object({
  username: z.string(),
  permalink: z.string().url(),
  media_type: z.string(),
  media_url: z.string().url().optional(),
  thumbnail_url: z.string().url().optional(),
})

type Photo = { url: string; image: string }
let cache: Photo[] = []
let expires = 0
let refresh: Promise<void> | undefined

async function loadPhotos(token: string) {
  // Bearer header only. Never return Graph's paging URLs or account metadata.
  const url = new URL("https://graph.instagram.com/me/media")
  url.searchParams.set("fields", "username,permalink,media_type,media_url,thumbnail_url")
  url.searchParams.set("limit", "8")
  const result = await fetch(url, {
    headers: { Authorization: "Bearer " + token },
    redirect: "error", signal: AbortSignal.timeout(4500),
  })
  if (!result.ok) return []
  const { data } = z.object({ data: z.array(media) }).parse(await result.json())
  return data.flatMap(item => {
    const image = item.media_type === "VIDEO" ? item.thumbnail_url : item.media_url
    if (!image || item.username.toLowerCase() !== "florerianeni") return []
    const asset = new URL(image)
    if (asset.protocol !== "https:" || !/\.(cdninstagram\.com|fbcdn\.net)$/.test(asset.hostname)) return []
    if (!/^https:\/\/(www\.)?instagram\.com\/(p|reel|tv)\//.test(item.permalink)) return []
    return [{ url: item.permalink, image }]
  }).slice(0, 4)
}

export async function GET(_req: MedusaStoreRequest, res: MedusaResponse) {
  const token = process.env.NENI_INSTAGRAM_ACCESS_TOKEN
  if (!token) return res.json({ photos: [] })
  if (Date.now() >= expires) {
    refresh ??= loadPhotos(token).catch(() => []).then(photos => {
      cache = photos
      expires = Date.now() + (photos.length ? 900_000 : 60_000)
    }).finally(() => { refresh = undefined })
    await refresh
  }
  res.json({ photos: cache })
}
