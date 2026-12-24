import { theme } from "./theme";
const clamp = (n: number) => Math.min(1, Math.max(0, n));
function ease(value: number) {
  const x = clamp(value);
  return x * x * (3 - 2 * x);
}

// Read geometry only on layout changes. The welcome slot stays in flow
// while its jacket travels to the independent release placeholder.
export function connectMotion(
  root: HTMLElement,
  setWelcome: (value: boolean) => void,
) {
  const find = (selector: string) => root.querySelector<HTMLElement>(selector)!;
  const hero = find(".hero"),
    section = find("#new"),
    heading = find(".release-heading"),
    target = find(".display");
  const welcome = find(".welcome"),
    lead = find(".volume:nth-child(2)"),
    face = lead?.firstElementChild as HTMLElement;
  const sides = [find(".volume:first-child"), find(".volume:last-child")];
  const core = find(".core"),
    sea = find(".sea"),
    hint = find(".scroll"),
    shelf = find("#shelf"),
    mission = find(".mission-note"),
    card = find(".postcard");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let frame = 0;
  let lastWelcome: boolean | undefined;
  function layout() {
    if (target) target.inert = !!lead && !reduce.matches;
    root.classList.toggle("travel", !reduce.matches && !!target && !!lead);
    const start = lead?.getBoundingClientRect(),
      dest = target?.getBoundingClientRect();
    if (dest && lead) lead.style.setProperty("--full", dest.width + "px");
    const end = section.offsetTop + heading.offsetTop + heading.offsetHeight;
    return {
      start,
      dest,
      end,
      origin: scrollY,
      heroH: hero.offsetHeight,
      shelfY: shelf.offsetTop,
      missionY: mission.offsetTop,
      missionH: mission.offsetHeight,
    };
  }
  let path = layout();
  function draw() {
    frame = 0;
    const { start, dest, end, origin, heroH, shelfY, missionY, missionH } =
      path;
    const y = Math.max(scrollY, 0),
      still = reduce.matches;
    const phase = still ? 0 : y / heroH,
      t = ease(phase);
    if (start && dest) {
      const dx = dest.left + dest.width / 2 - start.left - start.width / 2;
      const dy = dest.top + dest.height / 2 - start.top - start.height / 2;
      const p = still ? 0 : clamp(y / Math.max(1, heroH - 64));
      if (lastWelcome !== p < 0.38) {
        lastWelcome = p < 0.38;
        setWelcome(lastWelcome);
      }
      const vertical = p * 0.54 + ease(p) * 0.46,
        horizontal = ease((p - 0.08) / 0.85),
        grow = ease((p - 0.1) / 0.88);
      const scale =
        start.width / dest.width + (1 - start.width / dest.width) * grow;
      face.style.transform = still
        ? ""
        : `translate(-50%,-50%) translate3d(${dx * horizontal}px,${dy * vertical}px,0) scale(${scale}) perspective(1100px) rotateY(${5 + 16 * grow}deg) rotateZ(${-3 * grow}deg)`;
      const top =
        origin +
        start.top +
        start.height / 2 +
        dy * vertical -
        (dest.height * scale) / 2;
      const lift = Math.min(0, top - end - 17 - grow * dest.width * 0.085);
      const appear =
        still || heading.matches(":focus-within") ? 1 : ease((p - 0.48) / 0.24);
      heading.style.transform = `translateY(${still ? 0 : lift}px)`;
      heading.style.opacity = String(appear);
      heading.style.visibility = appear ? "visible" : "hidden";
      target.style.setProperty(
        "--shadow",
        String(still ? 1 : ease((p - 0.7) / 0.3)),
      );
      welcome.style.setProperty("--shadow", String(1 - ease(p / 0.34)));
      const f = ease(phase / 0.32);
      sides.forEach((el, i) => {
        if (!el) return;
        el.style.opacity = String(1 - f);
        el.style.visibility = f >= 0.99 ? "hidden" : "visible";
        el.style.transform = `translate3d(${(i ? 1 : -1) * f * 17}%,${-f * 14}%,0) scale(${1 - f * 0.08})`;
      });
    }
    core.style.transform = `translateY(${t * heroH * 0.045}px) scale(${1 - t * 0.34})`;
    core.style.opacity = String(1 - ease(t * 2.05));
    sea.style.transform = `translateY(${t * heroH * 0.13}px)`;
    sea.style.opacity = String(1 - ease(t * 1.15));
    section.style.setProperty(
      "--blend",
      String(still || !lead ? 1 : ease(t * 1.95)),
    );
    hint.style.opacity = String(1 - ease(phase / 0.16));
    hint.style.visibility = phase >= 0.16 ? "hidden" : "visible";
    const v = still
      ? 1
      : ease((y + innerHeight - shelfY) / (0.7 * innerHeight));
    shelf.style.transform = `translateY(${(1 - v) * 19}px) scale(${1.012 - v * 0.012})`;
    shelf.style.opacity = String(0.65 + 0.35 * v);
    const remaining = still
      ? 0
      : 1 -
        ease(
          (y + innerHeight - missionY) /
            Math.min(innerHeight * 0.78, missionH + 70),
        );
    card.style.transform = remaining
      ? `translateY(${remaining * 38}px) rotateX(${remaining * 6}deg) rotateZ(${-1.8 * remaining}deg) scale(${1 - 0.035 * remaining})`
      : "none";
  }
  function measure() {
    path = layout();
    schedule();
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  const img = target?.querySelector("img");
  function sample() {
    if (img?.naturalWidth) theme(section, img);
  }
  img?.addEventListener("load", sample);
  sample();
  draw();
  const observer = new ResizeObserver(measure);
  for (const el of [root, hero, section, target, lead, mission])
    if (el) observer.observe(el);
  root.addEventListener("load", measure, true);
  reduce.addEventListener("change", measure);
  window.addEventListener("resize", measure);
  window.addEventListener("scroll", schedule, { passive: true });
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    img?.removeEventListener("load", sample);
    root.removeEventListener("load", measure, true);
    reduce.removeEventListener("change", measure);
    window.removeEventListener("resize", measure);
    window.removeEventListener("scroll", schedule);
    section.classList.remove("light");
    for (const prop of ["base", "lit", "text", "accent"])
      section.style.removeProperty("--" + prop);
  };
}
