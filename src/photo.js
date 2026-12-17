// One last family photograph, rendered in the player's own ending. The camera
// uses an independent frame so the print is the same on phones and desktops.
import * as T from 'three'
import { surface } from './surface.js'

export function printPhoto(view, pose, puppy, thai) {
  const gpu = surface(),
    cam = view.cam
  const w = 1320,
    h = 990,
    margin = 40
  const photo = document.createElement('canvas')
  photo.width = w + margin * 2
  photo.height = h + margin + 177
  const ctx = photo.getContext('2d')
  const target = new T.WebGLRenderTarget(w, h, {
    samples: globalThis.LOW ? 0 : 4,
    colorSpace: T.SRGBColorSpace,
  })
  const pixels = new Uint8Array(w * h * 4)
  const previous = gpu.getRenderTarget(),
    aspect = cam.aspect,
    lens = view.scene.userData.optics
  try {
    gpu.setRenderTarget(target)
    cam.aspect = w / h
    // A print gets its own pixel grid, independent of preview size and grain.
    view.scene.userData.optics = null
    pose()
    gpu.readRenderTargetPixels(target, 0, 0, w, h, pixels)
  } finally {
    view.scene.userData.optics = lens
    target.dispose()
    gpu.setRenderTarget(previous)
    cam.aspect = aspect
    cam.updateProjectionMatrix()
  }
  const paper = '#fff3d8'
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, photo.width, photo.height)
  const img = ctx.createImageData(w, h)
  for (let y = 0; y < h; y++) img.data.set(pixels.subarray(y * w * 4, (y + 1) * w * 4), (h - y - 1) * w * 4)
  ctx.putImageData(img, margin, margin)
  const rays = ctx.createRadialGradient(w * 0.72, 0, 0, w * 0.72, 0, w * 0.88)
  rays.addColorStop(0, '#ffd79045')
  rays.addColorStop(0.64, '#fc8e2f06')
  rays.addColorStop(1, '#60241320')
  ctx.fillStyle = rays
  ctx.fillRect(margin, margin, w, h)
  ctx.fillStyle = '#253041'
  const names = thai
    ? puppy
      ? 'กฤต โมจิ และมะลิ'
      : 'กฤตกับโมจิ'
    : puppy
      ? 'Krit, Mochi & Mali'
      : 'Krit & Mochi'
  ctx.font = thai ? '700 43px "Noto Sans Thai"' : '50px Bold'
  ctx.fillText(names, margin + 7, h + margin + 75)
  ctx.fillStyle = '#795b40'
  ctx.font = thai ? '700 30px "Noto Sans Thai"' : '32px Text'
  ctx.fillText(thai ? 'วันแรกที่เราเดินกลับบ้านด้วยกัน' : 'Our first walk home.', margin + 7, h + margin + 124)
  ctx.save()
  ctx.translate(w - 64, h + margin + 92)
  ctx.rotate(-0.078)
  ctx.fillStyle = ctx.strokeStyle = '#af4c2e'
  ctx.lineWidth = 3
  ctx.strokeRect(-131, -51, 259, 100)
  ctx.textAlign = 'center'
  ctx.font = '46px Head'
  ctx.fillText('GOOD BOY', 0, 0)
  ctx.font = '23px Mono'
  ctx.fillText('B A N G K O K', 0, 30)
  ctx.restore()
  return photo
}

export function download(photo) {
  photo.toBlob((blob) => {
    if (!blob) return
    const url = URL.createObjectURL(blob),
      link = document.createElement('a')
    link.download = 'Good-Boy-Bangkok.png'
    link.href = url
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 12000)
  }, 'image/png')
}
