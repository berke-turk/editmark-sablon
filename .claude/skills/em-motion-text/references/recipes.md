# Motion tarifleri (büyüyen kütüphane)

## Mask reveal başlık
Metin + üstte aynı boyda dikdörtgen maske; maske Y'si 0→100% (inFrames, expo-out). Metin 30 px aşağıdan gelir.

## Sayaç (istatistik)
Text source expression:
```js
var v = effect("Slider")(1); Math.round(v).toLocaleString("tr-TR")
```
Slider 0→hedef, 24 kare, easeOut.

## Kelime stagger
Animator > Range Selector, Based On: Words, Offset −100→100, Advanced > Shape: Ramp Up, Ease High 80.

## Wiggle-free canlılık
Position expression: `value + [0, Math.sin(time*1.3)*3]` — hafif nefes.

## Path trim çizgi
Shape > Trim Paths End 0→100, 18 kare, sonra nokta layer'ları 2 kare arayla scale 0→100.
