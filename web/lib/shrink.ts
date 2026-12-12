// Vercel rejects request bodies over 4.5 MB, and phone photos are often bigger.
// Large photos are scaled down in the browser first; 2600px is still plenty for OCR.
const MAX_BYTES = 4_000_000
const MAX_SIDE = 2600

export async function shrink(file: File): Promise<File> {
  if (file.size <= MAX_BYTES) return file
  if (!/\.(jpe?g|png|webp)$/i.test(file.name)) throw new Error("This PDF is over 4 MB. Upload a smaller one, or a photo of the page.")
  const img = await createImageBitmap(file).catch(() => { throw new Error("Couldn't open this image. Try a JPG or PNG.") })
  const scale = Math.min(1, MAX_SIDE / Math.max(img.width, img.height))
  const canvas = document.createElement("canvas")
  canvas.width = Math.round(img.width * scale)
  canvas.height = Math.round(img.height * scale)
  const ctx = canvas.getContext("2d")!
  ctx.fillStyle = "#fff" // transparent PNGs would turn black as JPEG
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  img.close()
  for (const quality of [0.88, 0.7, 0.5]) {
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", quality))
    if (blob && blob.size <= MAX_BYTES) return new File([blob], file.name.replace(/\.\w+$/, ".jpg"), { type: "image/jpeg" })
  }
  throw new Error("This photo is too large. Try a smaller one.")
}
