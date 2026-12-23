// Edit this file to change the works on the wall.
// Replace each image in /img with a photo of the real piece (any size; JPG or PNG).
// The wall has three spotlights per repeat, so keep the number of works a multiple of 3.
// status: "available", "reserved" or "sold"
// { sign: true } hangs her signature with links to her socials (last spot before the wall repeats)
// { soon: true, size, img } hangs a canvas with "Coming Soon" and a Notify me button on it (no product page)
// frame: "wood" hangs the work in a wood frame; leave it out for a bare canvas
window.SITE = {
  artist: "Alva Rosenqvist",
  email: "studio@alvarosenqvist.com",
  tiktok: "https://www.tiktok.com/@alvarosenqvist.art",   // the TikTok button on the signature canvas
  currency: "EUR",
  // Card payments with Stripe's own payment page. Leave endpoint empty and checkout stays a "request" (no payment taken).
  // endpoint: the address of your Cloudflare worker (see STRIPE_INTEGRATION_TODO.md), e.g. "https://alva-checkout.yourname.workers.dev".
  stripe: { endpoint: "" },
  works: [
    { id: "untitled-hand", title: "Saudade", year: 2026, medium: "Oil on canvas", size: "80 × 80 cm", price: 1100, status: "available", img: "img/untitled-hand-2.jpg", frame: "wood",
      text: "A face half hidden behind a hand, painted close and life-like in soft greys, from the curve of the ear to the smile left showing beneath the fingers." },
    { decor: "record-stand", music: true },
    { id: "caught-in-the-moment", title: "Caught in the moment", year: 2026, medium: "Oil on canvas", size: "89 × 116 cm", price: 830, status: "available", img: "img/caught-in-the-moment.jpg", frame: "wood",
      text: "A woman caught mid-laugh, head thrown back and hair sweeping across the canvas, painted in soft blacks and whites." },
    // 6 000 SEK ≈ €550
    { id: "let-go-with-love", title: "Let go with love", year: 2026, medium: "Oil on canvas", size: "80 × 100 cm", price: 550, status: "available", img: "img/let-go-with-love.jpg", frame: "wood",
      text: "Two faces meeting in a kiss, a single tear on his cheek, painted in warm, blurred strokes as if the moment were already slipping away." },
    // Wallflower, sold; size and year still to come from Alva. scale only sets how big it hangs (not shown); replace with size when known
    { id: "gaze", title: "Wallflower", medium: "Oil on canvas", size: "", scale: "88 × 110 cm", status: "sold", img: "img/gaze-sold.jpg", frame: "wood",
      text: "A woman holding her face in both hands, loose strands of hair falling across a steady, searching gaze, painted in warm sepia tones." },
    { soon: true, size: "110 × 144 cm", img: "img/a5.jpg", frame: "wood" },
    { soon: true, size: "120 × 150 cm", img: "img/a6.jpg", frame: "wood" },
    { decor: "cream-stand-4" },
    { soon: true, size: "150 × 122 cm", img: "img/a7.jpg", frame: "wood" },
    { soon: true, size: "100 × 130 cm", img: "img/a8.jpg", frame: "wood" },
    { sign: true, img: "img/signature.png" }
  ]
};
