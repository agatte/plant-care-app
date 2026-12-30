import { randomUUID } from 'node:crypto'

// The local preview uses the real upload route but keeps sample photos in RAM.
// Nothing leaves the loopback server. In particular, never configure a Cloudinary account.
export function samplePhotos(preview, app, cloud) {
  const photos = new Map()
  const prefix = 'https://sample.invalid/preview-photos/'
  preview.get('/preview-photos/:id', (req, res) => {
    const photo = photos.get(req.params.id)
    if (!photo) return res.sendStatus(404)
    res.set({ 'Content-Security-Policy': "default-src 'none'", 'X-Content-Type-Options': 'nosniff',
      'Cross-Origin-Resource-Policy': 'same-origin' }).type('image/' + photo.type).send(photo.bytes)
  })
  return () => {
    cloud.config = () => ({ cloud_name: 'sample', api_key: 'sample', api_secret: 'sample' })
    cloud.uploader.upload_stream = (_options, done) => ({
      on() {},
      end(bytes) {
        const type = bytes[0] === 255 && bytes[1] === 216 ? 'jpeg' :
          bytes.toString('hex', 0, 8) === '89504e470d0a1a0a' ? 'png' :
            bytes.toString('ascii', 8, 12) === 'WEBP' ? 'webp' :
              bytes.toString('ascii', 0, 3) === 'GIF' ? 'gif' : null
        if (!type || photos.size >= 20) return done(new Error('Use a JPEG, PNG, WebP or GIF in the sample garden'))
        const id = randomUUID()
        photos.set(id, { bytes, type })
        done(null, { secure_url: prefix + id })
      },
    })
    app.set('json replacer', (key, value) => key === 'imageUrl' && value?.startsWith(prefix)
      ? '/preview-photos/' + value.slice(prefix.length) : value)
  }
}
