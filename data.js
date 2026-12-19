// Edit this file to change the works on the wall.
// Replace each image in /img with a photo of the real piece (any size; JPG or PNG).
// The wall has three spotlights per repeat, so keep the number of works a multiple of 3.
// status: "available", "reserved" or "sold"
// frame: "wood" hangs the work in a wood frame; leave it out for a bare canvas
window.SITE = {
  artist: "Alva Rosenqvist",
  email: "studio@alvarosenqvist.com",
  currency: "SEK",
  works: [
    { id: "untitled-hand", title: "Untitled", year: 2026, medium: "Oil on canvas", size: "80 × 80 cm", price: 12000, status: "available", img: "img/untitled-hand-2.jpg", frame: "wood",
      text: "A face half hidden behind a hand, painted close and life-like in soft greys, from the curve of the ear to the smile left showing beneath the fingers." },
    { id: "untitled-gaze", title: "Untitled", year: 2026, medium: "Oil on canvas", size: "100 × 120 cm", price: 15000, status: "available", img: "img/untitled-gaze.jpg", frame: "wood",
      text: "A face held between two hands, looking straight out at the viewer, painted in warm sepia from the stray strands of hair to the freckles across the nose." },
    { id: "aska", title: "Aska", year: 2025, medium: "Acrylic and graphite on canvas", size: "100 × 152 cm", price: 52000, status: "reserved", img: "img/a3.jpg",
      text: "A quiet, nearly monochrome surface where the graphite catches the light at an angle. Best seen close." },
    { id: "ang", title: "Äng", year: 2025, medium: "Oil on linen", size: "160 × 119 cm", price: 81000, status: "available", img: "img/a4.jpg",
      text: "Sap green and Naples yellow drawn out in long horizontal passes, like a field seen through summer haze." },
    { id: "skymning", title: "Skymning", year: 2026, medium: "Oil on canvas", size: "110 × 144 cm", price: 64000, status: "available", img: "img/a5.jpg",
      text: "The blue hour, as violet gives way to peach. Painted in a single long session and left untouched after." },
    { id: "djup", title: "Djup", year: 2026, medium: "Oil and pigment on linen", size: "120 × 150 cm", price: 72000, status: "available", img: "img/a6.jpg",
      text: "Deep cerulean over titanium white. The surface holds small islands of raw pigment that shift as you walk past." },
    { id: "honung", title: "Honung", year: 2025, medium: "Oil on canvas", size: "150 × 122 cm", price: 59000, status: "sold", img: "img/a7.jpg",
      text: "Ochre and amber, thick and slow. Part of a private collection in Stockholm." },
    { id: "ros", title: "Ros", year: 2026, medium: "Acrylic on linen", size: "105 × 134 cm", price: 56000, status: "available", img: "img/a8.jpg",
      text: "Alizarin crimson poured and tilted, then interrupted by a pale field that breaks through from below." },
    { id: "mosse", title: "Mosse", year: 2026, medium: "Oil and cold wax on linen", size: "130 × 130 cm", price: 66000, status: "available", img: "img/a9.jpg",
      text: "Forest floor colours built in thin translucent layers, warm terracotta glowing up through moss green." }
  ]
};
