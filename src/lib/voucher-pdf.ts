async function waitForImages(element: HTMLElement) {
  const images = Array.from(element.querySelectorAll("img"));
  await Promise.all(images.map(async (image) => {
    if (!image.complete) {
      await new Promise<void>((resolve) => {
        image.addEventListener("load", () => resolve(), { once: true });
        image.addEventListener("error", () => resolve(), { once: true });
      });
    }
    try { await image.decode(); } catch { /* A loaded image can still be rendered. */ }
  }));
}

/** Render the voucher at a fixed desktop width so phone exports retain the A4 layout. */
export async function createVoucherPdf(element: HTMLElement, reference: string): Promise<Blob> {
  await document.fonts.ready;
  await waitForImages(element);

  const clone = element.cloneNode(true) as HTMLElement;
  clone.id = "booking-voucher-pdf";
  clone.style.width = "794px";
  clone.style.maxWidth = "none";
  clone.style.margin = "0";
  clone.style.borderRadius = "0";
  clone.style.boxShadow = "none";

  const host = document.createElement("div");
  host.setAttribute("aria-hidden", "true");
  host.style.position = "fixed";
  host.style.top = "0";
  host.style.insetInlineStart = "-10000px";
  host.style.width = "794px";
  host.style.background = "#ffffff";
  host.style.pointerEvents = "none";
  host.appendChild(clone);
  document.body.appendChild(host);

  try {
    await waitForImages(clone);
    const { default: html2canvas } = await import("html2canvas-pro");
    const canvas = await html2canvas(clone, {
      backgroundColor: "#ffffff",
      scale: 2,
      useCORS: true,
      logging: false,
      width: 794,
      windowWidth: 1100,
      scrollX: 0,
      scrollY: 0,
    });
    const { jsPDF } = await import("jspdf");
    const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
    const scale = Math.min(190 / canvas.width, 277 / canvas.height);
    const width = canvas.width * scale;
    const height = canvas.height * scale;

    pdf.addImage(
      canvas.toDataURL("image/jpeg", 0.97),
      "JPEG",
      (210 - width) / 2,
      10,
      width,
      height,
      undefined,
      "FAST",
    );
    pdf.setProperties({
      title: `Rihlaty Booking Voucher ${reference}`,
      subject: "Booking and payment confirmation",
      author: "Rihlaty",
      creator: "Rihlaty",
    });
    return pdf.output("blob");
  } finally {
    host.remove();
  }
}

/** Call synchronously from a click after the PDF has been prepared. */
export function downloadVoucherPdf(blob: Blob, reference: string) {
  const safeReference = reference.replace(/[^a-zA-Z0-9_-]/g, "-");
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `Rihlaty-Voucher-${safeReference}.pdf`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
