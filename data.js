// Edit this file to change the works on the wall.
// Replace each image in /img with a photo of the real piece (any size; JPG or PNG).
// The wall has three spotlights per repeat, so keep the number of works a multiple of 3.
// status: "available", "reserved" or "sold"
// { soon: true, size, img } hangs a canvas with "Coming Soon" and a Notify me button on it (no product page)
// frame: "wood" hangs the work in a wood frame; leave it out for a bare canvas
window.SITE = {
  artist: "Alva Rosenqvist",
  email: "studio@alvarosenqvist.com",
  currency: "SEK",
  works: [
    { id: "untitled-hand", title: "Saudade", year: 2026, medium: "Oil on canvas", size: "80 × 80 cm", price: 12000, status: "sold", img: "img/untitled-hand-2.jpg", frame: "wood",
      text: "A face half hidden behind a hand, painted close and life-like in soft greys, from the curve of the ear to the smile left showing beneath the fingers." },
    { soon: true, size: "100 × 152 cm", img: "img/a3.jpg" },
    { soon: true, size: "160 × 119 cm", img: "img/a4.jpg" },
    { soon: true, size: "110 × 144 cm", img: "img/a5.jpg" },
    { soon: true, size: "120 × 150 cm", img: "img/a6.jpg" },
    { soon: true, size: "150 × 122 cm", img: "img/a7.jpg" }
  ]
};
