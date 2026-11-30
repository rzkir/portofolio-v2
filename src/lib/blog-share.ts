function copyWithField(url: string): boolean {
  const field = document.createElement("textarea");
  field.value = url;
  field.setAttribute("readonly", "");
  field.style.position = "fixed";
  field.style.left = "-9999px";
  document.body.appendChild(field);
  field.select();
  const ok = document.execCommand("copy");
  field.remove();
  return ok;
}

export function bindBlogShare(root: ParentNode = document): void {
  const panel = root.querySelector<HTMLElement>("[data-blog-share]");
  if (!panel || panel.dataset.bound === "true") return;
  panel.dataset.bound = "true";

  const url = panel.dataset.shareUrl || window.location.href;
  const title = panel.dataset.shareTitle || document.title;
  const copiedLabel = panel.dataset.shareCopied || "Copied";

  const nativeButton = panel.querySelector<HTMLButtonElement>(
    "[data-share-native]",
  );
  if (nativeButton && typeof navigator.share === "function") {
    nativeButton.hidden = false;
    nativeButton.addEventListener("click", async () => {
      try {
        await navigator.share({ title, url, text: title });
      } catch {
        /* dismissed */
      }
    });
  }

  const copyButton = panel.querySelector<HTMLButtonElement>("[data-share-copy]");
  const copyLabel = panel.querySelector<HTMLElement>("[data-share-copy-label]");
  copyButton?.addEventListener("click", async () => {
    const previous = copyLabel?.textContent ?? "";
    let copied = false;

    try {
      await navigator.clipboard.writeText(url);
      copied = true;
    } catch {
      try {
        copied = copyWithField(url);
      } catch {
        copied = false;
      }
    }

    if (!copied || !copyLabel) return;
    copyLabel.textContent = copiedLabel;
    window.setTimeout(() => {
      copyLabel.textContent = previous;
    }, 1800);
  });
}
