function bindHero(root: HTMLElement) {
  if (root.dataset.bound === "true") return;
  root.dataset.bound = "true";

  const closeLabel = root.dataset.closeLabel ?? "";
  const lightbox = root.querySelector<HTMLElement>("[data-hero-lightbox]");
  const image = root.querySelector<HTMLImageElement>("[data-hero-lightbox-img]");
  const caption = root.querySelector<HTMLElement>("[data-hero-lightbox-caption]");

  const close = () => {
    if (!lightbox) return;
    lightbox.hidden = true;
    document.body.style.overflow = "";
  };

  root.querySelectorAll<HTMLElement>(".hero-wall-col").forEach((column) => {
    const sets = [...column.querySelectorAll<HTMLElement>(".hero-wall-set")];
    const primary = sets[0];
    if (!primary) return;
    const seeds = [...primary.children];
    if (seeds.length === 0) return;

    let guard = 0;
    while (primary.offsetHeight < column.clientHeight + 8 && guard < 24) {
      seeds.forEach((node) => {
        sets.forEach((set) => set.appendChild(node.cloneNode(true)));
      });
      guard += 1;
    }

    sets[1]
      ?.querySelectorAll<HTMLButtonElement>("button")
      .forEach((button) => {
        button.tabIndex = -1;
      });

    const track = column.querySelector<HTMLElement>(".hero-wall-track");
    const shift = Math.ceil(primary.getBoundingClientRect().height);
    if (track && shift > 0) {
      track.style.setProperty("--wall-shift", `${shift}px`);
    }
  });
  root.classList.add("is-ready");

  const counters = [...root.querySelectorAll<HTMLElement>("[data-count]")];
  if (counters.length > 0) {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const started = performance.now();
    const tick = (now: number) => {
      const progress = reduced ? 1 : Math.min(1, (now - started) / 1400);
      const eased = 1 - (1 - progress) ** 3;
      for (const node of counters) {
        const target = Number(node.dataset.count ?? 0);
        node.textContent = String(Math.round(target * eased));
      }
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  root.addEventListener("click", (event) => {
    const button = (event.target as Element | null)?.closest<HTMLButtonElement>(
      "[data-hero-tile]",
    );
    if (!button || !lightbox || !image || !caption) return;
    const full = button.dataset.full ?? "";
    const tile = button.dataset.src ?? "";
    const title = button.dataset.title ?? "";
    image.alt = title;
    image.src = full || tile;
    image.onerror = () => {
      image.onerror = null;
      if (tile) image.src = tile;
    };
    caption.textContent = title ? `${title} · ${closeLabel}` : closeLabel;
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
  });

  lightbox?.addEventListener("click", close);
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && lightbox && !lightbox.hidden) close();
  });
}

function bindCareer(root: HTMLElement) {
  if (root.dataset.bound === "true") return;
  root.dataset.bound = "true";

  const items = [...root.querySelectorAll<HTMLElement>("[data-career-item]")];
  if (items.length === 0) return;

  const sync = () => {
    const trigger = window.innerHeight * 0.42;
    let active = 0;

    items.forEach((item, index) => {
      if (item.getBoundingClientRect().top <= trigger) active = index;
    });

    items.forEach((item, index) => {
      const on = index === active;
      item.classList.toggle("is-active", on);
      if (on) item.setAttribute("data-active", "true");
      else item.removeAttribute("data-active");
    });
  };

  sync();
  window.addEventListener("scroll", sync, { passive: true });
  window.addEventListener("resize", sync);

  document.addEventListener(
    "astro:before-preparation",
    () => {
      window.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
      root.dataset.bound = "false";
    },
    { once: true },
  );
}

function bindCodingStats(root: HTMLElement) {
  if (root.dataset.bound === "true") return;
  root.dataset.bound = "true";

  const start = () => root.classList.add("is-inview");

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    start();
    return;
  }

  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting) return;
      start();
      observer.disconnect();
    },
    { threshold: 0, rootMargin: "0px 0px -20% 0px" },
  );

  observer.observe(root);

  document.addEventListener(
    "astro:before-preparation",
    () => {
      observer.disconnect();
      root.dataset.bound = "false";
    },
    { once: true },
  );
}

export function initHomePage() {
  document.querySelectorAll<HTMLElement>("[data-hero]").forEach(bindHero);
  document.querySelectorAll<HTMLElement>("[data-career]").forEach(bindCareer);
  document
    .querySelectorAll<HTMLElement>("#coding-stats")
    .forEach(bindCodingStats);
}
