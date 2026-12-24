const cache = new Map<
  string,
  { light: boolean; colours: Record<string, number[]> }
>();
function apply(
  section: HTMLElement,
  { light, colours }: { light: boolean; colours: Record<string, number[]> },
) {
  section.classList.toggle("light", light);
  for (const [name, rgb] of Object.entries(colours))
    section.style.setProperty("--" + name, "rgb(" + rgb.join(",") + ")");
}
// Sample the biggest colour cluster, then check both ends of the gradient.
export function theme(section: HTMLElement, img: HTMLImageElement) {
  const key = img.currentSrc || img.src;
  const saved = cache.get(key);
  if (saved) return apply(section, saved);
  const c = document.createElement("canvas");
  c.width = 48;
  c.height = 64;
  const ctx = c.getContext("2d");
  if (!ctx) return;
  ctx.drawImage(img, 0, 0, 48, 64);
  let data;
  try {
    data = ctx.getImageData(0, 0, 48, 64).data;
  } catch {
    return;
  }
  const bins = new Map<string, number[]>();
  for (let i = 0; i < data.length; i += 4) {
    const rgb = [data[i], data[i + 1], data[i + 2]],
      key = rgb.map((x) => x >> 6).join("");
    const bucket = bins.get(key) || [0, 0, 0, 0];
    bucket[3]++;
    rgb.forEach((x, j) => (bucket[j] += x));
    bins.set(key, bucket);
  }
  const ranked = [...bins.values()]
    .sort((a, b) => b[3] - a[3])
    .map((b) => b.slice(0, 3).map((x) => x / b[3]));
  const tint = ranked[0],
    mix = (a: number[], b: number[], t: number) =>
      a.map((x, j) => Math.round(x * (1 - t) + t * b[j]));
  const lum = (rgb: number[]) =>
    rgb
      .map((x) => (x <= 10 ? x / 3294 : ((x / 255 + 0.055) / 1.055) ** 2.4))
      .reduce((v, x, i) => v + x * [0.2126, 0.7152, 0.0722][i], 0);
  const light = lum(tint) > 0.34,
    ink = [0, 10, 32],
    white = [255, 254, 248];
  const text = light ? [5, 22, 45] : white,
    accent = light ? [16, 53, 74] : [255, 218, 136];
  const base = mix(tint, light ? white : ink, light ? 0.52 : 0.45);
  const lit = mix(tint, light ? white : [65, 122, 172], 0.18);
  const contrast = (a: number[], b: number[]) =>
    (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
  for (const rgb of [base, lit]) {
    for (
      let i = 0;
      i < 15 && Math.min(contrast(rgb, text), contrast(rgb, accent)) < 4.8;
      i++
    )
      rgb.splice(0, 3, ...mix(rgb, light ? white : ink, 0.12));
  }
  const palette = { light, colours: { base, lit, text, accent } };
  if (cache.size >= 128) cache.clear();
  cache.set(key, palette);
  apply(section, palette);
}
