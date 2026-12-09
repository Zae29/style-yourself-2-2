const TEXTURE_HINTS = {
  Straight: "straight hair texture",
  Wavy: "natural wavy hair texture (type 2)",
  Curly: "natural curly hair texture with defined curls (type 3)",
  Coily: "natural coily, tightly coiled hair texture (type 4)",
};

export function buildPreviewPrompt(hairstyle, texture) {
  const style = hairstyle.aiPrompt || `${hairstyle.name}${hairstyle.description ? `, ${hairstyle.description}` : ""}`;
  return [
    `Change only the person's hairstyle to: ${style}.`,
    `Render it with ${TEXTURE_HINTS[texture] || "their natural hair texture"}.`,
    "Keep the same person: identical face, facial features, skin tone, expression, natural hair color, clothing, lighting and background.",
    "Photorealistic salon result, sharp detail, natural hairline.",
  ].join(" ");
}

export const ANGLE_VIEWS = [
  { label: "Left side", prompt: "Show this exact same person and hairstyle from the left side profile view, camera rotated 90 degrees." },
  { label: "Back", prompt: "Show this exact same person and hairstyle from directly behind, back of the head view." },
  { label: "Right side", prompt: "Show this exact same person and hairstyle from the right side profile view, camera rotated 90 degrees." },
];

export const anglePrompt = (view) =>
  `${view.prompt} Keep the hairstyle, hair texture, hair color, any glasses or sunglasses, clothing and lighting identical. Photorealistic.`;

/** What Stability's search-and-replace should look for and replace with. */
export function buildStabilityPrompt(hairstyle, texture) {
  const style = hairstyle.aiPrompt || hairstyle.name;
  return `${style}, ${TEXTURE_HINTS[texture] || ""}, same natural hair color, photorealistic, natural hairline`;
}
