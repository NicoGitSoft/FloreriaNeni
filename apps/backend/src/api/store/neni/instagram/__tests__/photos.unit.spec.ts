import { GET } from "../route"

function photos() {
  let result: unknown
  return GET({} as never, { json(data: unknown) { result = data } } as never).then(() => result)
}

afterEach(() => { jest.restoreAllMocks() })

it("uses the local collection offline, then filters and caches Instagram media for Neni only", async () => {
  jest.replaceProperty(process, "env", {})
  const post = {
    username: "florerianeni", permalink: "https://www.instagram.com/p/example/",
    media_type: "IMAGE", media_url: "https://photos.cdninstagram.com/example.jpg",
  }
  const send = jest.spyOn(global, "fetch").mockResolvedValue(Response.json({
    data: [
      post, { ...post, username: "other" },
      { ...post, media_url: "https://cdninstagram.com.example.org/1" },
      { ...post, permalink: "javascript:alert(1)" },
      { ...post, media_type: "VIDEO", thumbnail_url: "https://photos.fbcdn.net/video.jpg" },
    ],
    paging: { next: "private" },
  }))
  expect(await photos()).toEqual({ photos: [] })
  expect(send).not.toHaveBeenCalled()
  process.env.NENI_INSTAGRAM_ACCESS_TOKEN = "test-only"
  const result = { photos: [
    { url: post.permalink, image: post.media_url },
    { url: post.permalink, image: "https://photos.fbcdn.net/video.jpg" },
  ] }
  expect(await Promise.all([photos(), photos()])).toEqual([result, result])
  expect(await photos()).toEqual(result)
  expect(send).toHaveBeenCalledTimes(1)
  expect(String(send.mock.calls[0][0])).not.toContain("test-only")
})
