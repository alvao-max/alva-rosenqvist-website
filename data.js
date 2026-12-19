// Edit this file to change the works on the wall.
// Replace each image in /img with a photo of the real piece (any size; JPG or PNG).
// The wall has three spotlights per repeat, so keep the number of works a multiple of 3.
// status: "available", "reserved" or "sold"
// { soon: true, size, img } hangs a canvas with "Coming Soon" and a Notify me button on it (no product page)
// frame: "wood" hangs the work in a wood frame; leave it out for a bare canvas
window.SITE = {
  artist: "Alva Rosenqvist",
  email: "studio@alvarosenqvist.com",
  currency: "EUR",
  works: [
    { id: "untitled-hand", title: "Saudade", year: 2026, medium: "Oil on canvas", size: "80 × 80 cm", price: 1100, status: "sold", img: "img/untitled-hand-2.jpg", frame: "wood",
      text: "A face half hidden behind a hand, painted close and life-like in soft greys, from the curve of the ear to the smile left showing beneath the fingers." },
    { id: "caught-in-the-moment", title: "Caught in the moment", year: 2026, medium: "Oil on canvas", size: "89 × 116 cm", price: 830, status: "available", img: "img/caught-in-the-moment.jpg", frame: "wood",
      text: "A woman caught mid-laugh, head thrown back and hair sweeping across the canvas, painted in soft blacks and whites." },
    { id: "stilla", title: "Stilla", year: 2026, medium: "Oil on canvas", size: "100 × 120 cm", price: 1400, status: "sold", img: "img/stilla.jpg", frame: "wood",
      text: "A face held between two hands, looking straight out at the viewer, painted in warm sepia from the stray strands of hair to the freckles across the nose." },
    { id: "tulips", title: "Untitled (Tulips)", year: 2026, medium: "Oil on canvas", size: "100 × 100 cm", status: "available", img: "img/tulips.jpg", frame: "wood",
      text: "Copper tulips and bright blue cornflowers reaching out of the dark on bending stems." },
    { decor: "calla-stand" },
    { soon: true, size: "110 × 144 cm", img: "img/a5.jpg", frame: "wood" },
    { soon: true, size: "120 × 150 cm", img: "img/a6.jpg", frame: "wood" },
    { decor: "cream-stand" },
    { soon: true, size: "150 × 122 cm", img: "img/a7.jpg", frame: "wood" },
    { soon: true, size: "100 × 130 cm", img: "img/a8.jpg", frame: "wood" },
    { soon: true, size: "130 × 100 cm", img: "img/a9.jpg", frame: "wood" }
  ]
};
