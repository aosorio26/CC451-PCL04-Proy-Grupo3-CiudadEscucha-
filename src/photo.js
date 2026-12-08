// Decode locally and resize before transport: mobile photos often exceed 5 MB.
export async function preparePhoto(file) {
  if (!file || file.size > 25 * 1024 * 1024) throw Error("Elige una imagen de hasta 25 MB.");
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = () => reject(Error("Este dispositivo no puede leer la imagen. Si es HEIC/HEIF, expórtala como JPG o toma una foto en formato compatible."));
      img.src = url;
    });
    if (!img.naturalWidth || !img.naturalHeight) throw Error("La imagen está vacía.");
    const scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw Error("No se pudo preparar la imagen en este navegador.");
    ctx.fillStyle = "white"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", .85);
  } finally { URL.revokeObjectURL(url); }
}
