import { T, PI, add, canvasMap, random } from '../stage.js'

// A fight-night ad on the back of the bus blocking the plaza. The same
// red comb and gold headband turn up on the field after dark.
export function championPoster(scene, bus) {
  const map = canvasMap(960, 660, (c, w, h) => {
    const ink = '#171522',
      scarlet = '#dc3026',
      rust = '#872338',
      cream = '#ffedc8',
      gold = '#ffbd46'
    const rng = random(9481)
    const poly = (fill, d) => {
      c.fillStyle = fill
      c.fill(new Path2D(d))
    }
    c.fillStyle = ink
    c.fillRect(0, 0, w, h)
    c.save()
    c.beginPath()
    c.moveTo(451, 0)
    c.lineTo(960, 0)
    c.lineTo(960, h)
    c.lineTo(319, h)
    c.closePath()
    c.clip()
    c.fillStyle = rust
    c.fillRect(0, 0, w, h)
    c.translate(718, 305)
    for (let i = 0; i < 22; i++) {
      c.rotate((2 * PI) / 22)
      poly(scarlet, 'M0 0 L800 -38 L814 29 Z')
    }
    c.fillStyle = gold
    c.beginPath()
    c.arc(0, 0, 212, 0, 2 * PI)
    c.fill()
    c.restore()
    poly(
      ink,
      'M375 660 Q545 544 568 459 L548 460 L597 382 L569 395 L618 317 Q552 225 625 163 Q715 102 788 169 Q843 183 850 253 L908 369 L858 354 L921 446 L876 441 L960 507 L960 660 Z'
    )
    poly(
      scarlet,
      'M613 222 Q546 207 557 94 L618 138 Q602 90 621 34 L688 110 Q729 97 762 19 Q794 87 768 118 Q813 125 852 78 Q840 161 773 174 Q636 166 613 222'
    )
    poly(cream, 'M627 213 Q755 144 803 219 L749 190 L784 247 L703 217 L750 257 L691 247 Q655 238 619 255 Z')
    poly(
      cream,
      'M625 273 L677 295 L692 284 L738 263 L713 301 L749 293 L719 335 L751 325 L688 431 L688 398 L630 471 L652 372 L603 417 L636 328 Z'
    )
    poly(ink, 'M616 270 L693 268 Q675 308 648 303 Z')
    poly(gold, 'M636 277 L669 277 L660 291 L648 289 Z')
    poly(ink, 'M619 280 Q544 292 515 368 L604 348 L664 330 Z')
    poly(gold, 'M615 291 Q559 305 536 349 L635 326 Z')
    poly(scarlet, 'M628 344 Q625 392 577 423 Q542 431 541 394 Q546 362 593 349 Z')
    poly(cream, 'M640 187 L670 131 L702 157 L746 95 L724 157 L819 137 L778 165 Q712 147 640 187 Z')
    poly(
      gold,
      'M591 252 Q694 193 835 216 L851 249 Q689 228 598 269 Z M818 225 Q898 149 960 241 L960 254 Q867 205 845 245 Z M850 234 L960 294 L960 331 L842 259 Z'
    )
    poly(rust, 'M407 660 L540 532 L557 561 L652 464 L632 527 L775 376 L758 463 L883 577 L782 528 L847 660 Z')
    poly(scarlet, 'M466 660 L541 559 L561 573 L620 537 L584 608 L738 489 L694 564 L773 531 L654 660 Z')
    poly(ink, 'M0 544 L960 544 L960 660 L0 660 Z')
    c.textBaseline = 'alphabetic'
    const type = (str, size, x, y, fill, width, face = 'Head') => {
      c.fillStyle = fill
      c.font = size + 'px ' + face + ',sans-serif'
      c.fillText(str, x, y, width)
    }
    c.save()
    c.transform(1, 0, -0.12, 1, 0, 0)
    type('BANGKOK   /   FIGHT NIGHT', 44, 96, 86, gold, 332)
    type('MUAY', 268, 102, 296, cream, 404)
    type('KAI', 278, 120, 513, gold, 356)
    c.restore()
    type('มวยไก่', 65, 67, 619, cream, 199, '"Noto Sans Thai"')
    type('★  THE CHAMPION RETURNS', 53, 289, 619, cream, 461)
    type('20.00', 58, 784, 619, gold, 133)
    c.fillStyle = cream
    for (let i = 0; i < 16000; i++) {
      c.globalAlpha = rng(0.03, 0.25)
      c.fillRect(rng(0, w), rng(0, h), rng(1, 3), rng(1, 4))
    }
    c.globalAlpha = 1
    c.lineWidth = 8
    c.strokeStyle = gold
    c.strokeRect(16, 16, w - 32, h - 32)
  })
  const poster = new T.Mesh(new T.PlaneGeometry(2.31, 1.588), new T.MeshBasicMaterial({ map }))
  return add(scene, poster, bus.x, 2.005, bus.z + 5.283)
}
