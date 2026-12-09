// Glasses, sunglasses and outfits customers can add to a hairstyle preview.
// `prompt` is what the AI model is told to add. Edit this list to change what the app offers.

export const EYEWEAR = [
  { id: "round-glasses", group: "Glasses", label: "Round frames", prompt: "thin round metal-frame prescription glasses with clear lenses" },
  { id: "rectangle-glasses", group: "Glasses", label: "Rectangle frames", prompt: "black rectangular acetate prescription glasses with clear lenses" },
  { id: "browline-glasses", group: "Glasses", label: "Browline", prompt: "classic browline glasses with a dark top rim and clear lenses" },
  { id: "cat-eye-glasses", group: "Glasses", label: "Cat-eye", prompt: "tortoiseshell cat-eye prescription glasses with clear lenses" },
  { id: "rimless-glasses", group: "Glasses", label: "Rimless", prompt: "minimal rimless glasses with clear lenses" },
  { id: "aviator-shades", group: "Shades", label: "Aviators", prompt: "gold-frame aviator sunglasses with dark green lenses" },
  { id: "wayfarer-shades", group: "Shades", label: "Wayfarers", prompt: "black wayfarer-style sunglasses with dark lenses" },
  { id: "round-shades", group: "Shades", label: "Round shades", prompt: "small round sunglasses with dark tinted lenses" },
  { id: "oversized-shades", group: "Shades", label: "Oversized", prompt: "oversized black sunglasses with gradient lenses" },
  { id: "sport-shades", group: "Shades", label: "Sport wrap", prompt: "sporty wraparound sunglasses with mirrored lenses" },
];

// kids: true = offered for Kids hairstyles, false = offered for every other category.
export const OUTFITS = [
  { id: "casual-tee", kids: false, label: "Casual tee", prompt: "a plain crew-neck t-shirt" },
  { id: "denim-jacket", kids: false, label: "Denim jacket", prompt: "a light-wash denim jacket over a white t-shirt" },
  { id: "hoodie", kids: false, label: "Streetwear hoodie", prompt: "an oversized black streetwear hoodie" },
  { id: "leather-jacket", kids: false, label: "Leather jacket", prompt: "a black leather moto jacket over a dark t-shirt" },
  { id: "button-down", kids: false, label: "Button-down shirt", prompt: "a crisp light-blue button-down collared shirt" },
  { id: "smart-blazer", kids: false, label: "Smart-casual blazer", prompt: "a navy unstructured blazer over a white t-shirt" },
  { id: "business-suit", kids: false, label: "Business suit", prompt: "a tailored charcoal business suit with a white shirt and tie" },
  { id: "turtleneck", kids: false, label: "Turtleneck", prompt: "a fitted black turtleneck sweater" },
  { id: "athleisure", kids: false, label: "Athleisure", prompt: "a fitted zip-up athletic track jacket" },
  { id: "sundress", kids: false, label: "Summer dress", prompt: "a light floral summer dress with thin straps" },
  { id: "evening-dress", kids: false, label: "Evening dress", prompt: "an elegant black evening dress" },
  { id: "kids-tee", kids: true, label: "Graphic tee", prompt: "a colorful kids' graphic t-shirt" },
  { id: "kids-hoodie", kids: true, label: "Zip hoodie", prompt: "a bright kids' zip-up hoodie" },
  { id: "kids-polo", kids: true, label: "Polo shirt", prompt: "a neat kids' polo shirt" },
  { id: "kids-formal", kids: true, label: "Dress-up outfit", prompt: "a smart kids' formal outfit with a collared shirt and vest" },
];

export const EYEWEAR_IDS = EYEWEAR.map((e) => e.id);
export const OUTFIT_IDS = OUTFITS.map((o) => o.id);
export const findEyewear = (id) => EYEWEAR.find((e) => e.id === id) || null;
export const findOutfit = (id) => OUTFITS.find((o) => o.id === id) || null;

export function buildLookPrompt(eyewear, outfit) {
  const parts = [];
  if (eyewear) parts.push(`Add ${eyewear.prompt} worn naturally on the person's face, sitting correctly on the nose and ears.`);
  if (outfit) parts.push(`Change only the person's clothing to ${outfit.prompt}, fitted naturally to their body and pose.`);
  parts.push(
    "Keep everything else exactly the same: the same person, face, facial features, skin tone, expression, hairstyle, hair texture, hair color, lighting and background.",
    "Photorealistic."
  );
  return parts.join(" ");
}

export const lookLabel = (eyewearId, outfitId) =>
  [findEyewear(eyewearId)?.label, findOutfit(outfitId)?.label].filter(Boolean).join(" + ");
