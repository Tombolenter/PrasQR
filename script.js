if ("scrollRestoration" in history) {
  history.scrollRestoration = "manual";
}

const qrType = document.getElementById("qrType");
const dynamicFields = document.getElementById("dynamicFields");
const foreground = document.getElementById("foreground");
const background = document.getElementById("background");
const foregroundHex = document.getElementById("foregroundHex");if ("scrollRestoration" in history) {
  history.scrollRestoration = "manual";
}

const qrType = document.getElementById("qrType");
const dynamicFields = document.getElementById("dynamicFields");
const foreground = document.getElementById("foreground");
const background = document.getElementById("background");
const foregroundHex = document.getElementById("foregroundHex");
const backgroundHex = document.getElementById("backgroundHex");
const foregroundTrigger = document.getElementById("foregroundTrigger");
const backgroundTrigger = document.getElementById("backgroundTrigger");
const logoToggle = document.getElementById("logoToggle");
const logoControls = document.getElementById("logoControls");
const logoFile = document.getElementById("logoFile");
const removeLogo = document.getElementById("removeLogo");
const generateBtn = document.getElementById("generateBtn");
const downloadBtn = document.getElementById("downloadBtn");
const downloadFormat = document.getElementById("downloadFormat");
const downloadSize = document.getElementById("downloadSize");
const statusText = document.getElementById("status");
const qrPlaceholder = document.getElementById("qrPlaceholder");
const qrOutput = document.getElementById("qrOutput");
const previewTitle = document.getElementById("previewTitle");
const previewDescription = document.getElementById("previewDescription");

let logoImage = null;
let logoDataURL = null;
let generatedForeground = foreground.value;
let generatedBackground = background.value;
let generatedLogoImage = null;
let generatedLogoDataURL = null;
let finalCanvas = null;
let qrMatrix = null;

const fieldTemplates = {
  url: `
    <div class="field">
      <label for="content">Alamat website</label>
      <input id="content" type="url" placeholder="https://contoh.com">
      <p class="helper">Masukkan alamat website lengkap.</p>
    </div>`,

  text: `
    <div class="field">
      <label for="content">Teks</label>
      <textarea id="content" placeholder="Tulis pesan atau informasi di sini..."></textarea>
    </div>`,

  wifi: `
    <div class="field">
      <label for="ssid">Nama Wi-Fi (SSID)</label>
      <input id="ssid" type="text" placeholder="Nama jaringan Wi-Fi">
    </div>
    <div class="field">
      <label for="wifiPassword">Password Wi-Fi</label>
      <input id="wifiPassword" type="text" placeholder="Password jaringan">
    </div>
    <div class="field">
      <label for="wifiSecurity">Keamanan jaringan</label>
      <select id="wifiSecurity">
        <option value="WPA">WPA / WPA2</option>
        <option value="WEP">WEP</option>
        <option value="nopass">Tanpa password</option>
      </select>
    </div>`,

  whatsapp: `
    <div class="field">
      <label for="phone">Nomor WhatsApp</label>
      <input id="phone" type="tel" placeholder="6281234567890">
      <p class="helper">Gunakan kode negara, tanpa tanda + atau spasi.</p>
    </div>
    <div class="field">
      <label for="message">Pesan otomatis (opsional)</label>
      <textarea id="message" placeholder="Halo, saya ingin bertanya..."></textarea>
    </div>`
};

function setStatus(message, isError = false) {
  statusText.textContent = message;
  statusText.classList.toggle("error", isError);

  if (isError && message) {
    showErrorToast(message);
  }
}

function showErrorToast(message) {
  const container = document.getElementById("toastContainer");
  if (!container) return;

  const existingToasts = container.querySelectorAll(".toast");
  if (existingToasts.length >= 3) {
    existingToasts[0].remove();
  }

  const toast = document.createElement("div");
  toast.className = "toast";
  toast.setAttribute("role", "alert");
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => toast.remove(), 4000);
}

function renderFields() {
  dynamicFields.innerHTML = fieldTemplates[qrType.value] || "";
  setStatus("");
}

function animateScrambleTitle() {
  const title = document.getElementById("scrambleTitle");
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!title) {
    return;
  }

  const text = title.textContent;
  const characters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
  const duration = prefersReducedMotion ? 1000 : 1600;
  const scrambledText = Array.from(text, character => {
    if (character === " ") {
      return character;
    }

    return characters[Math.floor(Math.random() * characters.length)];
  });
  let startTime;

  const renderFrame = timestamp => {
    if (startTime === undefined) {
      startTime = timestamp;
    }

    const progress = Math.min((timestamp - startTime) / duration, 1);
    const lockedCharacters = Math.floor(progress * (text.length + 1));

    title.textContent = Array.from(text, (character, index) => {
      if (character === " " || index < lockedCharacters) {
        return character;
      }

      if (prefersReducedMotion) {
        return scrambledText[index];
      }

      return characters[Math.floor(Math.random() * characters.length)];
    }).join("");

    if (progress < 1) {
      requestAnimationFrame(renderFrame);
    } else {
      title.textContent = text;
    }
  };

  requestAnimationFrame(renderFrame);
}

function getPayload() {
  const type = qrType.value;

  if (type === "url") {
    const value = document.getElementById("content").value.trim();

    if (!value) {
      throw new Error("Masukkan alamat website terlebih dahulu.");
    }

    try {
      const parsed = new URL(value);

      if (!["http:", "https:"].includes(parsed.protocol)) {
        throw new Error();
      }

      return parsed.href;
    } catch {
      throw new Error("Alamat website harus diawali http:// atau https://.");
    }
  }

  if (type === "text") {
    const value = document.getElementById("content").value.trim();

    if (!value) {
      throw new Error("Masukkan teks terlebih dahulu.");
    }

    return value;
  }

  if (type === "wifi") {
    const ssid = document.getElementById("ssid").value.trim();
    const password = document.getElementById("wifiPassword").value;
    const security = document.getElementById("wifiSecurity").value;

    if (!ssid) {
      throw new Error("Masukkan nama jaringan Wi-Fi.");
    }

    if (security !== "nopass" && !password) {
      throw new Error("Masukkan password Wi-Fi.");
    }

    const escapedSSID = ssid.replace(/([\\;,:"'])/g, "\\$1");
    const escapedPassword = password.replace(/([\\;,:"'])/g, "\\$1");

    return `WIFI:T:${security};S:${escapedSSID};P:${security === "nopass" ? "" : escapedPassword};;`;
  }

  if (type === "whatsapp") {
    const phone = document.getElementById("phone").value.replace(/\D/g, "");
    const message = document.getElementById("message").value.trim();

    if (!phone) {
      throw new Error("Masukkan nomor WhatsApp.");
    }

    const url = `https://wa.me/${phone}`;
    return message ? `${url}?text=${encodeURIComponent(message)}` : url;
  }

  throw new Error("Jenis QR Code tidak dikenali.");
}

function isValidHex(value) {
  return /^#[0-9A-Fa-f]{6}$/.test(value);
}

function getRelativeLuminance(hex) {
  const channels = hex.slice(1).match(/../g).map(value => parseInt(value, 16) / 255);
  const linear = channels.map(value =>
    value <= 0.03928 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4)
  );

  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function getContrastRatio(firstHex, secondHex) {
  const first = getRelativeLuminance(firstHex);
  const second = getRelativeLuminance(secondHex);
  const lighter = Math.max(first, second);
  const darker = Math.min(first, second);

  return (lighter + 0.05) / (darker + 0.05);
}

function hasSafeQRContrast() {
  return getContrastRatio(foreground.value, background.value) >= 4.5;
}

function validateQRContrast(showMessage = true) {
  if (hasSafeQRContrast()) {
    if (showMessage) setStatus("");
    return true;
  }

  if (showMessage) {
    setStatus("Kontras warna QR terlalu rendah. Pilih warna dengan kontras yang lebih jelas.", true);
  }
  return false;
}

function clearPaletteSelection() {
  document.querySelectorAll(".swatch").forEach(button => {
    button.classList.remove("active");
  });
}

function preserveHexPrefix(input) {
  input.addEventListener("input", () => {
    const value = input.value;
    const normalized = `#${value.replace(/^#+/, "")}`;

    if (value !== normalized) {
      const caret = input.selectionStart || 0;
      input.value = normalized;
      const position = Math.max(1, caret + (value.startsWith("#") ? 0 : 1));
      input.setSelectionRange(position, position);
    }
  });
}

preserveHexPrefix(foregroundHex);
preserveHexPrefix(backgroundHex);

function syncColorInputs(colorInput, hexInput) {
  colorInput.addEventListener("change", () => {
    hexInput.value = colorInput.value.toUpperCase();
    document.getElementById(`${colorInput.id}Trigger`).style.backgroundColor = colorInput.value;
    clearPaletteSelection();
    validateQRContrast(true);
  });

  hexInput.addEventListener("change", () => {
    const value = hexInput.value.trim();

    if (isValidHex(value)) {
      colorInput.value = value;
      hexInput.value = value.toUpperCase();
      document.getElementById(`${colorInput.id}Trigger`).style.backgroundColor = colorInput.value;
      clearPaletteSelection();
      validateQRContrast(true);
    } else {
      hexInput.value = colorInput.value.toUpperCase();
    }
  });
}

syncColorInputs(foreground, foregroundHex);
syncColorInputs(background, backgroundHex);

function hexToHsv(hex) {
  const [red, green, blue] = hex.slice(1).match(/../g).map(value => parseInt(value, 16) / 255);
  const maximum = Math.max(red, green, blue);
  const minimum = Math.min(red, green, blue);
  const delta = maximum - minimum;
  let hue = 0;

  if (delta) {
    if (maximum === red) {
      hue = 60 * (((green - blue) / delta) % 6);
    } else if (maximum === green) {
      hue = 60 * ((blue - red) / delta + 2);
    } else {
      hue = 60 * ((red - green) / delta + 4);
    }
  }

  return {
    h: (hue + 360) % 360,
    s: maximum === 0 ? 0 : delta / maximum,
    v: maximum
  };
}

function hsvToHex({ h, s, v }) {
  const chroma = v * s;
  const second = chroma * (1 - Math.abs((h / 60) % 2 - 1));
  const offset = v - chroma;
  let rgb;

  if (h < 60) rgb = [chroma, second, 0];
  else if (h < 120) rgb = [second, chroma, 0];
  else if (h < 180) rgb = [0, chroma, second];
  else if (h < 240) rgb = [0, second, chroma];
  else if (h < 300) rgb = [second, 0, chroma];
  else rgb = [chroma, 0, second];

  return `#${rgb.map(channel => Math.round((channel + offset) * 255)
    .toString(16).padStart(2, "0")).join("")}`;
}

function setupColorPicker(colorInput) {
  const root = colorInput.closest(".color-control");
  const trigger = document.getElementById(`${colorInput.id}Trigger`);
  const popover = document.getElementById(`${colorInput.id}Picker`);
  const saturation = document.getElementById(`${colorInput.id}Saturation`);
  const hueSlider = document.getElementById(`${colorInput.id}Hue`);
  const draftHex = document.getElementById(`${colorInput.id}DraftHex`);
  const eyedropperButton = document.getElementById(`${colorInput.id}Eyedropper`);
  const confirmButton = document.getElementById(`${colorInput.id}Confirm`);
  const handle = saturation.querySelector(".saturation-handle");
  const colorPreview = popover.querySelector(".picker-color-preview");
  let hsv = hexToHsv(colorInput.value);

  function updatePicker() {
    const color = hsvToHex(hsv);
    const hueColor = `hsl(${hsv.h}, 100%, 50%)`;

    saturation.style.backgroundImage =
      `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, ${hueColor})`;
    handle.style.left = `${hsv.s * 100}%`;
    handle.style.top = `${(1 - hsv.v) * 100}%`;
    hueSlider.value = String(Math.round(hsv.h));
    draftHex.value = color.toUpperCase();
    colorPreview.style.backgroundColor = color;
    saturation.setAttribute("aria-valuenow", String(Math.round(hsv.s * 100)));
    saturation.setAttribute(
      "aria-valuetext",
      `Saturasi ${Math.round(hsv.s * 100)}%, kecerahan ${Math.round(hsv.v * 100)}%`
    );
  }

  function closePicker() {
    popover.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
  }

  function openPicker() {
    document.querySelectorAll(".color-picker-popover").forEach(otherPicker => {
      otherPicker.hidden = true;
    });
    document.querySelectorAll(".color-picker-trigger").forEach(otherTrigger => {
      otherTrigger.setAttribute("aria-expanded", "false");
    });

    hsv = hexToHsv(colorInput.value);
    updatePicker();
    popover.hidden = false;
    trigger.setAttribute("aria-expanded", "true");
  }

  function updateFromPointer(event) {
    const bounds = saturation.getBoundingClientRect();
    const clamp = value => Math.min(1, Math.max(0, value));

    hsv.s = clamp((event.clientX - bounds.left) / bounds.width);
    hsv.v = 1 - clamp((event.clientY - bounds.top) / bounds.height);
    updatePicker();
  }

  trigger.setAttribute("aria-haspopup", "dialog");
  trigger.setAttribute("aria-expanded", "false");
  trigger.style.backgroundColor = colorInput.value;
  trigger.addEventListener("click", () => {
    if (popover.hidden) openPicker();
    else closePicker();
  });

  saturation.addEventListener("pointerdown", event => {
    saturation.setPointerCapture(event.pointerId);
    updateFromPointer(event);
  });
  saturation.addEventListener("pointermove", event => {
    if (saturation.hasPointerCapture(event.pointerId)) {
      updateFromPointer(event);
    }
  });
  saturation.addEventListener("keydown", event => {
    const step = event.shiftKey ? 0.1 : 0.02;
    if (event.key === "ArrowLeft") hsv.s = Math.max(0, hsv.s - step);
    else if (event.key === "ArrowRight") hsv.s = Math.min(1, hsv.s + step);
    else if (event.key === "ArrowUp") hsv.v = Math.min(1, hsv.v + step);
    else if (event.key === "ArrowDown") hsv.v = Math.max(0, hsv.v - step);
    else return;

    event.preventDefault();
    updatePicker();
  });
  hueSlider.addEventListener("input", () => {
    hsv.h = Number(hueSlider.value);
    updatePicker();
  });
  preserveHexPrefix(draftHex);
  draftHex.addEventListener("change", () => {
    if (isValidHex(draftHex.value.trim())) {
      hsv = hexToHsv(draftHex.value.trim());
    }
    updatePicker();
  });
  eyedropperButton.addEventListener("click", async () => {
    if (!window.isSecureContext || typeof window.EyeDropper !== "function") {
      setStatus("Pemilih warna dari layar tidak didukung browser ini. Gunakan Chrome atau Edge melalui HTTPS.", true);
      return;
    }

    try {
      const eyeDropper = new window.EyeDropper();
      const result = await eyeDropper.open();
      hsv = hexToHsv(result.sRGBHex);
      updatePicker();
    } catch (error) {
      if (error && error.name === "AbortError") return;
      setStatus(
        error instanceof Error ? `Gagal mengambil warna dari layar: ${error.message}` : "Gagal mengambil warna dari layar.",
        true
      );
    }
  });
  confirmButton.addEventListener("click", () => {
    colorInput.value = hsvToHex(hsv);
    colorInput.dispatchEvent(new Event("change", { bubbles: true }));
    closePicker();
    trigger.focus();
  });
  document.addEventListener("pointerdown", event => {
    if (!root.contains(event.target)) closePicker();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !popover.hidden) {
      closePicker();
      trigger.focus();
    }
  });
}

setupColorPicker(foreground);
setupColorPicker(background);

document.querySelectorAll(".swatch").forEach(button => {
  button.addEventListener("click", () => {
    foreground.value = button.dataset.foreground;
    background.value = button.dataset.background;
    foregroundHex.value = foreground.value.toUpperCase();
    backgroundHex.value = background.value.toUpperCase();
    foregroundTrigger.style.backgroundColor = foreground.value;
    backgroundTrigger.style.backgroundColor = background.value;

    clearPaletteSelection();
    button.classList.add("active");
  });
});

logoToggle.addEventListener("change", () => {
  logoControls.classList.toggle("hidden", !logoToggle.checked);

  if (!logoToggle.checked) {
    logoImage = null;
    logoDataURL = null;
    logoFile.value = "";
  }
});

logoFile.addEventListener("change", () => {
  const file = logoFile.files[0];
  if (!file) return;

  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
    setStatus("Pilih file PNG, JPG, atau WEBP.", true);
    logoFile.value = "";
    return;
  }

  const reader = new FileReader();

  reader.onload = () => {
    const image = new Image();

    image.onload = () => {
      logoImage = image;
      logoDataURL = reader.result;
      setStatus("Logo berhasil dimuat. Buat QR Code untuk menerapkannya.");
    };

    image.onerror = () => setStatus("Logo tidak dapat dibaca.", true);
    image.src = reader.result;
  };

  reader.onerror = () => setStatus("File logo tidak dapat dibaca.", true);
  reader.readAsDataURL(file);
});

removeLogo.addEventListener("click", () => {
  logoImage = null;
  logoDataURL = null;
  logoFile.value = "";
  setStatus("Logo dihapus. Buat ulang QR Code untuk memperbarui preview.");
});

function drawFinalQR() {
  const sourceCanvas = qrOutput.querySelector("canvas");

  if (!sourceCanvas) {
    throw new Error("QR Code belum siap. Coba buat ulang.");
  }

  const scale = 3;
  const canvas = document.createElement("canvas");

  canvas.width = sourceCanvas.width * scale;
  canvas.height = sourceCanvas.height * scale;

  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = generatedBackground;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(sourceCanvas, 0, 0, canvas.width, canvas.height);

  if (generatedLogoImage) {
    const size = canvas.width * 0.22;
    const x = (canvas.width - size) / 2;
    const y = (canvas.height - size) / 2;
    const padding = size * 0.12;

    ctx.fillStyle = generatedBackground;
    ctx.beginPath();
    ctx.roundRect(
      x - padding,
      y - padding,
      size + padding * 2,
      size + padding * 2,
      size * 0.12
    );
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, size, size, size * 0.08);
    ctx.clip();
    ctx.drawImage(generatedLogoImage, x, y, size, size);
    ctx.restore();
  }

  finalCanvas = canvas;
  qrOutput.innerHTML = "";
  qrOutput.appendChild(canvas);

  canvas.style.width = "min(100%, 260px)";
  canvas.style.height = "auto";
}

function generateQR() {
  qrOutput.innerHTML = "";
  finalCanvas = null;
  qrMatrix = null;
  generatedLogoImage = null;
  generatedLogoDataURL = null;
  downloadBtn.disabled = true;
  qrPlaceholder.style.display = "block";
  qrOutput.style.display = "none";
  previewTitle.textContent = "QR Code kamu";
  previewDescription.textContent = "Masukkan konten, lalu tekan tombol buat QR Code.";

  try {
    if (!validateQRContrast(true)) {
      return;
    }

    const payload = getPayload();

    if (!window.QRCode) {
      throw new Error("Library QR Code gagal dimuat. Periksa koneksi internet.");
    }

    if (typeof window.qrcode !== "function") {
      throw new Error("Library QR vektor belum dimuat. Periksa script di index.html.");
    }

    generatedForeground = foreground.value;
    generatedBackground = background.value;
    generatedLogoImage = logoToggle.checked ? logoImage : null;
    generatedLogoDataURL = logoToggle.checked ? logoDataURL : null;

    const matrix = window.qrcode(0, "H");
    matrix.addData(payload);
    matrix.make();
    qrMatrix = matrix;

    new QRCode(qrOutput, {
      text: payload,
      width: 800,
      height: 800,
      colorDark: generatedForeground,
      colorLight: generatedBackground,
      correctLevel: QRCode.CorrectLevel.H
    });

    qrPlaceholder.style.display = "none";
    qrOutput.style.display = "block";
    previewTitle.textContent = "QR Code berhasil dibuat";
    previewDescription.textContent = "Pilih format dan ukuran, lalu unduh QR Code.";

    setTimeout(() => {
      try {
        drawFinalQR();
        downloadBtn.disabled = false;
        setStatus("QR Code berhasil dibuat.");
      } catch (error) {
        setStatus(error.message, true);
      }
    }, 150);

  } catch (error) {
    setStatus(error.message, true);
  }
}

generateBtn.addEventListener("click", generateQR);

function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function saveCanvasBlob(canvas, mimeType, filename, quality) {
  canvas.toBlob(blob => {
    if (!blob) {
      setStatus("QR Code gagal disimpan. Coba pilih ukuran yang lebih kecil.", true);
      return;
    }

    saveBlob(blob, filename);
  }, mimeType, quality);
}

function getWhiteMargin(size) {
  return Math.min(Math.round(96 / 2.54), Math.floor(size / 2));
}

function createSizedCanvas(size) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;

  const ctx = canvas.getContext("2d");
  const margin = getWhiteMargin(size);
  const qrSize = size - margin * 2;

  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(finalCanvas, margin, margin, qrSize, qrSize);

  return canvas;
}

function createSVG(size) {
  const count = qrMatrix.getModuleCount();
  const margin = getWhiteMargin(size);
  const qrSize = size - margin * 2;
  const moduleSize = qrSize / count;
  let paths = "";

  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (qrMatrix.isDark(row, col)) {
        const x = margin + col * moduleSize;
        const y = margin + row * moduleSize;

        paths += `M${x} ${y}h${moduleSize}v${moduleSize}h-${moduleSize}z`;
      }
    }
  }

  let logo = "";

  if (generatedLogoDataURL) {
    const logoSize = qrSize * 0.22;
    const padding = logoSize * 0.12;
    const boxSize = logoSize + padding * 2;
    const x = (size - boxSize) / 2;
    const y = x;
    const imageX = x + padding;
    const imageY = y + padding;

    logo = `
      <rect x="${x}" y="${y}" width="${boxSize}" height="${boxSize}"
            rx="${logoSize * 0.12}" fill="${generatedBackground}"/>
      <defs>
        <clipPath id="logoClip">
          <rect x="${imageX}" y="${imageY}" width="${logoSize}" height="${logoSize}"
                rx="${logoSize * 0.08}"/>
        </clipPath>
      </defs>
      <image href="${generatedLogoDataURL}" x="${imageX}" y="${imageY}"
             width="${logoSize}" height="${logoSize}"
             preserveAspectRatio="xMidYMid slice" clip-path="url(#logoClip)"/>`;
  }

  return `
    <svg xmlns="http://www.w3.org/2000/svg"
         width="${size}" height="${size}"
         viewBox="0 0 ${size} ${size}">
      <rect width="${size}" height="${size}" fill="#FFFFFF"/>
      <rect x="${margin}" y="${margin}" width="${qrSize}" height="${qrSize}" fill="${generatedBackground}"/>
      <path d="${paths}" fill="${generatedForeground}"/>
      ${logo}
    </svg>`;
}

function createEPS(size) {
  const count = qrMatrix.getModuleCount();
  const margin = getWhiteMargin(size);
  const qrSize = size - margin * 2;
  const moduleSize = qrSize / count;

  const toRGB = hex => hex.slice(1)
    .match(/../g)
    .map(value => (parseInt(value, 16) / 255).toFixed(4))
    .join(" ");

  let eps = `%!PS-Adobe-3.0 EPSF-3.0\n`;
  eps += `%%BoundingBox: 0 0 ${size} ${size}\n`;
  eps += `1 1 1 setrgbcolor\n0 0 ${size} ${size} rectfill\n`;
  eps += `${toRGB(generatedBackground)} setrgbcolor\n${margin} ${margin} ${qrSize} ${qrSize} rectfill\n`;
  eps += `${toRGB(generatedForeground)} setrgbcolor\n`;

  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (qrMatrix.isDark(row, col)) {
        const x = margin + col * moduleSize;
        const y = size - margin - (row + 1) * moduleSize;

        eps += `${x.toFixed(3)} ${y.toFixed(3)} ${moduleSize.toFixed(3)} ${moduleSize.toFixed(3)} rectfill\n`;
      }
    }
  }

  if (generatedLogoImage) {
    const logoCanvas = document.createElement("canvas");
    const rasterSize = 128;
    const logoSize = rasterSize / 1.24;
    const padding = (rasterSize - logoSize) / 2;
    const logoContext = logoCanvas.getContext("2d");

    logoCanvas.width = rasterSize;
    logoCanvas.height = rasterSize;
    logoContext.fillStyle = generatedBackground;
    logoContext.beginPath();
    logoContext.roundRect(0, 0, rasterSize, rasterSize, logoSize * 0.12);
    logoContext.fill();
    logoContext.save();
    logoContext.beginPath();
    logoContext.roundRect(padding, padding, logoSize, logoSize, logoSize * 0.08);
    logoContext.clip();
    logoContext.drawImage(generatedLogoImage, padding, padding, logoSize, logoSize);
    logoContext.restore();

    const pixels = logoContext.getImageData(0, 0, rasterSize, rasterSize).data;
    let imageData = "";

    for (let index = 0; index < pixels.length; index += 4) {
      imageData += [pixels[index], pixels[index + 1], pixels[index + 2]]
        .map(value => value.toString(16).padStart(2, "0"))
        .join("");
    }

    const boxSize = qrSize * 0.2728;
    const x = (size - boxSize) / 2;
    const y = x;
    const imageLines = imageData.match(/.{1,128}/g).join("\n");

    eps += `gsave\n${x.toFixed(3)} ${y.toFixed(3)} translate\n`;
    eps += `${boxSize.toFixed(3)} ${boxSize.toFixed(3)} scale\n`;
    eps += `${rasterSize} ${rasterSize} 8 [${rasterSize} 0 0 -${rasterSize} 0 ${rasterSize}] `;
    eps += `{<\n${imageLines}\n>} false 3 colorimage\ngrestore\n`;
  }

  eps += "showpage\n%%EOF";
  return eps;
}

downloadBtn.addEventListener("click", downloadQR);

function downloadQR() {
  try {
    if (!finalCanvas || !qrMatrix) {
      setStatus("Buat QR Code terlebih dahulu.", true);
      return;
    }

    const format = downloadFormat.value;
    const size = Number(downloadSize.value);
    const filename = `prasqr-${size}x${size}`;

    if (![200, 300, 400, 500, 600, 700, 800, 900, 1000, 2000, 4000, 6000].includes(size)) {
      setStatus("Pilih ukuran QR yang tersedia.", true);
      return;
    }

    if (format === "svg") {
      saveBlob(
        new Blob([createSVG(size)], { type: "image/svg+xml;charset=utf-8" }),
        `${filename}.svg`
      );
      return;
    }

    if (format === "eps") {
      saveBlob(
        new Blob([createEPS(size)], { type: "application/postscript" }),
        `${filename}.eps`
      );
      return;
    }

    const canvas = createSizedCanvas(size);

    if (format === "jpg") {
      saveCanvasBlob(canvas, "image/jpeg", `${filename}.jpg`, 0.95);
      return;
    }

    if (format === "pdf") {
      if (!window.jspdf || !window.jspdf.jsPDF) {
        setStatus("Library PDF belum dimuat. Periksa koneksi internet.", true);
        return;
      }

      const { jsPDF } = window.jspdf;
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "px",
        format: [size, size]
      });

      pdf.addImage(canvas.toDataURL("image/png"), "PNG", 0, 0, size, size);
      pdf.save(`${filename}.pdf`);
      return;
    }

    if (format === "png") {
      saveCanvasBlob(canvas, "image/png", `${filename}.png`);
    }
  } catch (error) {
    setStatus(error instanceof Error ? error.message : "QR Code gagal diunduh.", true);
  }
}

qrType.addEventListener("change", renderFields);
renderFields();
animateScrambleTitle();

const qrImageInput = document.getElementById("qrImageInput");
const cameraBtn = document.getElementById("cameraBtn");
const cameraStopBtn = document.getElementById("cameraStopBtn");
const qrCameraPreview = document.getElementById("qrCameraPreview");
const qrVideo = document.getElementById("qrVideo");
const torchBtn = document.getElementById("torchBtn");
const switchCameraBtn = document.getElementById("switchCameraBtn");
const qrReaderCanvas = document.getElementById("qrReaderCanvas");
const qrReaderResult = document.getElementById("qrReaderResult");
const qrReaderText = document.getElementById("qrReaderText");
const qrReaderLink = document.getElementById("qrReaderLink");
const copyResultBtn = document.getElementById("copyResultBtn");

let cameraStream = null;
let cameraFrame = null;
let lastDecodedValue = "";
let currentFacing = "user";
let torchEnabled = false;

function getSafeWebURL(value) {
  const trimmed = value.trim();
  const withProtocol = /^www\./i.test(trimmed)
    ? `https://${trimmed}`
    : trimmed;

  try {
    const url = new URL(withProtocol);
    return ["http:", "https:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

function showDecodedResult(value) {
  if (!value || value === lastDecodedValue) {
    return;
  }

  lastDecodedValue = value;
  if (cameraStream) {
    stopCamera();
  }
  qrReaderResult.classList.remove("hidden");
  qrReaderText.value = value;

  const webURL = getSafeWebURL(value);
  if (webURL) {
    qrReaderLink.href = webURL;
    qrReaderLink.textContent = `Buka link: ${webURL}`;
    qrReaderLink.classList.remove("hidden");
    qrReaderLink.hidden = false;

    setTimeout(() => {
      const openedWindow = window.open(webURL, "_blank", "noopener,noreferrer");

      if (!openedWindow) {
        window.location.assign(webURL);
      }
    }, 250);
  } else {
    qrReaderLink.href = "#";
    qrReaderLink.textContent = "Buka link";
    qrReaderLink.classList.add("hidden");
    qrReaderLink.hidden = true;
  }

  setStatus("Isi QR Code berhasil dibaca.");
}

function decodeImage(image) {
  if (!window.jsQR) {
    setStatus("Library pembaca QR belum dimuat.", true);
    return;
  }

  const canvas = qrReaderCanvas;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const maxSize = 1600;
  const scale = Math.min(1, maxSize / Math.max(image.naturalWidth || image.width, image.naturalHeight || image.height));

  canvas.width = Math.round((image.naturalWidth || image.width) * scale);
  canvas.height = Math.round((image.naturalHeight || image.height) * scale);
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);

  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const result = window.jsQR(imageData.data, canvas.width, canvas.height);

  if (result) {
    showDecodedResult(result.data);
  } else {
    qrReaderResult.classList.remove("hidden");
    qrReaderText.value = "";
    qrReaderLink.href = "#";
    qrReaderLink.textContent = "Buka link";
    qrReaderLink.classList.add("hidden");
    qrReaderLink.hidden = true;
    setStatus("QR Code tidak ditemukan pada gambar.", true);
  }
}

qrImageInput.addEventListener("change", () => {
  const file = qrImageInput.files[0];
  if (!file) return;

  lastDecodedValue = "";

  if (!file.type.startsWith("image/")) {
    setStatus("Pilih file gambar.", true);
    qrImageInput.value = "";
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    const image = new Image();
    image.onload = () => decodeImage(image);
    image.onerror = () => setStatus("Gambar tidak dapat dibaca.", true);
    image.src = reader.result;
  };
  reader.onerror = () => setStatus("File gambar tidak dapat dibaca.", true);
  reader.readAsDataURL(file);
});

function stopCamera() {
  if (cameraFrame) {
    cancelAnimationFrame(cameraFrame);
    cameraFrame = null;
  }

  if (cameraStream) {
    cameraStream.getTracks().forEach(track => track.stop());
    cameraStream = null;
  }

  qrVideo.pause();
  qrVideo.srcObject = null;
  qrCameraPreview.classList.add("hidden");
  cameraStopBtn.classList.add("hidden");
  torchBtn.classList.add("hidden");
  torchBtn.classList.remove("active");
  torchEnabled = false;
  cameraBtn.textContent = "Buka kamera";
}

async function updateTorchAvailability() {
  torchBtn.classList.add("hidden");
  torchBtn.classList.remove("active");
  torchEnabled = false;
  torchBtn.textContent = "Nyalakan senter";

  const track = cameraStream && cameraStream.getVideoTracks()[0];
  if (!track) return;

  const capabilities = track.getCapabilities ? track.getCapabilities() : {};
  if (capabilities.torch) {
    torchBtn.classList.remove("hidden");
  }
}

async function startCamera(facing) {
  if (cameraStream) {
    cameraStream.getTracks().forEach(track => track.stop());
    cameraStream = null;
  }

  if (cameraFrame) {
    cancelAnimationFrame(cameraFrame);
    cameraFrame = null;
  }

  try {
    try {
      cameraStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: facing } },
        audio: false
      });
    } catch {
      cameraStream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false
      });
    }

    currentFacing = facing;
    qrVideo.srcObject = cameraStream;
    qrVideo.style.transform = facing === "user" ? "scaleX(-1)" : "none";
    qrCameraPreview.classList.remove("hidden");
    cameraStopBtn.classList.remove("hidden");
    cameraBtn.textContent = "Kamera aktif";
    await qrVideo.play();
    await updateTorchAvailability();
    cameraFrame = requestAnimationFrame(scanCameraFrame);
  } catch {
    stopCamera();
    setStatus("Akses kamera ditolak atau tidak tersedia.", true);
  }
}

function scanCameraFrame() {
  if (!cameraStream || qrVideo.readyState < 2) {
    cameraFrame = requestAnimationFrame(scanCameraFrame);
    return;
  }

  const canvas = qrReaderCanvas;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  canvas.width = qrVideo.videoWidth;
  canvas.height = qrVideo.videoHeight;
  ctx.drawImage(qrVideo, 0, 0, canvas.width, canvas.height);

  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const result = window.jsQR ? window.jsQR(imageData.data, canvas.width, canvas.height) : null;

  if (result) {
    showDecodedResult(result.data);
    return;
  }

  cameraFrame = requestAnimationFrame(scanCameraFrame);
}

cameraBtn.addEventListener("click", async () => {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    setStatus("Kamera tidak didukung oleh browser ini.", true);
    return;
  }

  if (!window.jsQR) {
    setStatus("Library pembaca QR belum dimuat.", true);
    return;
  }

  try {
    lastDecodedValue = "";
    await startCamera(currentFacing);
  } catch {
    setStatus("Kamera tidak dapat dibuka.", true);
  }
});

switchCameraBtn.addEventListener("click", async () => {
  lastDecodedValue = "";
  await startCamera(currentFacing === "user" ? "environment" : "user");
  setStatus(currentFacing === "user" ? "Menggunakan kamera depan." : "Menggunakan kamera belakang.");
});

torchBtn.addEventListener("click", async () => {
  const track = cameraStream && cameraStream.getVideoTracks()[0];
  if (!track) return;

  try {
    torchEnabled = !torchEnabled;
    await track.applyConstraints({
      advanced: [{ torch: torchEnabled }]
    });
    torchBtn.classList.toggle("active", torchEnabled);
    torchBtn.textContent = torchEnabled ? "Matikan senter" : "Nyalakan senter";
  } catch {
    torchEnabled = false;
    torchBtn.classList.remove("active");
    torchBtn.textContent = "Nyalakan senter";
    setStatus("Senter tidak didukung oleh kamera ini.", true);
  }
});

cameraStopBtn.addEventListener("click", () => {
  stopCamera();
  setStatus("Kamera dimatikan.");
});

copyResultBtn.addEventListener("click", async () => {
  const value = qrReaderText.value;

  if (!value) {
    setStatus("Belum ada hasil untuk disalin.", true);
    return;
  }

  try {
    await navigator.clipboard.writeText(value);
    setStatus("Hasil berhasil disalin.");
  } catch {
    setStatus("Gagal menyalin. Pilih dan salin hasil secara manual.", true);
  }
});

function resetPageState() {
  stopCamera();

  document.querySelectorAll("input, textarea, select").forEach(control => {
    if (control.type === "file") {
      control.value = "";
    } else if (control.type === "checkbox") {
      control.checked = control.defaultChecked;
    } else if (control.tagName === "SELECT") {
      const defaultOption = Array.from(control.options).find(option => option.defaultSelected) || control.options[0];
      control.value = defaultOption.value;
    } else {
      control.value = control.defaultValue;
    }
  });

  logoImage = null;
  logoDataURL = null;
  generatedForeground = foreground.value;
  generatedBackground = background.value;
  foregroundTrigger.style.backgroundColor = foreground.value;
  backgroundTrigger.style.backgroundColor = background.value;
  generatedLogoImage = null;
  generatedLogoDataURL = null;
  finalCanvas = null;
  qrMatrix = null;
  qrOutput.innerHTML = "";
  qrOutput.style.display = "none";
  qrPlaceholder.style.display = "block";
  downloadBtn.disabled = true;
  previewTitle.textContent = "QR Code kamu";
  previewDescription.textContent = "Masukkan konten, lalu tekan tombol buat QR Code.";
  logoControls.classList.toggle("hidden", !logoToggle.checked);

  document.querySelectorAll(".swatch").forEach(button => {
    const isDefault = button.dataset.foreground === foreground.value
      && button.dataset.background === background.value;
    button.classList.toggle("active", isDefault);
  });

  document.querySelectorAll(".color-picker-popover").forEach(picker => {
    picker.hidden = true;
  });
  document.querySelectorAll(".color-picker-trigger").forEach(trigger => {
    trigger.setAttribute("aria-expanded", "false");
  });

  lastDecodedValue = "";
  currentFacing = "user";
  torchEnabled = false;
  qrReaderResult.classList.add("hidden");
  qrReaderText.value = "";
  qrReaderLink.href = "#";
  qrReaderLink.textContent = "Buka link";
  qrReaderLink.classList.add("hidden");
  qrReaderLink.hidden = true;
  document.getElementById("toastContainer").innerHTML = "";
  renderFields();
  setStatus("");
  window.scrollTo(0, 0);
}

window.addEventListener("pageshow", resetPageState);
const backgroundHex = document.getElementById("backgroundHex");
const foregroundTrigger = document.getElementById("foregroundTrigger");
const backgroundTrigger = document.getElementById("backgroundTrigger");
const logoToggle = document.getElementById("logoToggle");
const logoControls = document.getElementById("logoControls");
const logoFile = document.getElementById("logoFile");
const removeLogo = document.getElementById("removeLogo");
const generateBtn = document.getElementById("generateBtn");
const downloadBtn = document.getElementById("downloadBtn");
const downloadFormat = document.getElementById("downloadFormat");
const downloadSize = document.getElementById("downloadSize");
const statusText = document.getElementById("status");
const qrPlaceholder = document.getElementById("qrPlaceholder");
const qrOutput = document.getElementById("qrOutput");
const previewTitle = document.getElementById("previewTitle");
const previewDescription = document.getElementById("previewDescription");

let logoImage = null;
let logoDataURL = null;
let generatedForeground = foreground.value;
let generatedBackground = background.value;
let generatedLogoImage = null;
let generatedLogoDataURL = null;
let finalCanvas = null;
let qrMatrix = null;

const fieldTemplates = {
  url: `
    <div class="field">
      <label for="content">Alamat website</label>
      <input id="content" type="url" placeholder="https://contoh.com">
      <p class="helper">Masukkan alamat website lengkap.</p>
    </div>`,

  text: `
    <div class="field">
      <label for="content">Teks</label>
      <textarea id="content" placeholder="Tulis pesan atau informasi di sini..."></textarea>
    </div>`,

  wifi: `
    <div class="field">
      <label for="ssid">Nama Wi-Fi (SSID)</label>
      <input id="ssid" type="text" placeholder="Nama jaringan Wi-Fi">
    </div>
    <div class="field">
      <label for="wifiPassword">Password Wi-Fi</label>
      <input id="wifiPassword" type="text" placeholder="Password jaringan">
    </div>
    <div class="field">
      <label for="wifiSecurity">Keamanan jaringan</label>
      <select id="wifiSecurity">
        <option value="WPA">WPA / WPA2</option>
        <option value="WEP">WEP</option>
        <option value="nopass">Tanpa password</option>
      </select>
    </div>`,

  whatsapp: `
    <div class="field">
      <label for="phone">Nomor WhatsApp</label>
      <input id="phone" type="tel" placeholder="6281234567890">
      <p class="helper">Gunakan kode negara, tanpa tanda + atau spasi.</p>
    </div>
    <div class="field">
      <label for="message">Pesan otomatis (opsional)</label>
      <textarea id="message" placeholder="Halo, saya ingin bertanya..."></textarea>
    </div>`
};

function setStatus(message, isError = false) {
  statusText.textContent = message;
  statusText.classList.toggle("error", isError);

  if (isError && message) {
    showErrorToast(message);
  }
}

function showErrorToast(message) {
  const container = document.getElementById("toastContainer");
  if (!container) return;

  const existingToasts = container.querySelectorAll(".toast");
  if (existingToasts.length >= 3) {
    existingToasts[0].remove();
  }

  const toast = document.createElement("div");
  toast.className = "toast";
  toast.setAttribute("role", "alert");
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => toast.remove(), 4000);
}

function renderFields() {
  dynamicFields.innerHTML = fieldTemplates[qrType.value] || "";
  setStatus("");
}

function animateScrambleTitle() {
  const title = document.getElementById("scrambleTitle");
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!title) {
    return;
  }

  const text = title.textContent;
  const characters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
  const duration = prefersReducedMotion ? 1000 : 1600;
  const scrambledText = Array.from(text, character => {
    if (character === " ") {
      return character;
    }

    return characters[Math.floor(Math.random() * characters.length)];
  });
  let startTime;

  const renderFrame = timestamp => {
    if (startTime === undefined) {
      startTime = timestamp;
    }

    const progress = Math.min((timestamp - startTime) / duration, 1);
    const lockedCharacters = Math.floor(progress * (text.length + 1));

    title.textContent = Array.from(text, (character, index) => {
      if (character === " " || index < lockedCharacters) {
        return character;
      }

      if (prefersReducedMotion) {
        return scrambledText[index];
      }

      return characters[Math.floor(Math.random() * characters.length)];
    }).join("");

    if (progress < 1) {
      requestAnimationFrame(renderFrame);
    } else {
      title.textContent = text;
    }
  };

  requestAnimationFrame(renderFrame);
}

function getPayload() {
  const type = qrType.value;

  if (type === "url") {
    const value = document.getElementById("content").value.trim();

    if (!value) {
      throw new Error("Masukkan alamat website terlebih dahulu.");
    }

    try {
      const parsed = new URL(value);

      if (!["http:", "https:"].includes(parsed.protocol)) {
        throw new Error();
      }

      return parsed.href;
    } catch {
      throw new Error("Alamat website harus diawali http:// atau https://.");
    }
  }

  if (type === "text") {
    const value = document.getElementById("content").value.trim();

    if (!value) {
      throw new Error("Masukkan teks terlebih dahulu.");
    }

    return value;
  }

  if (type === "wifi") {
    const ssid = document.getElementById("ssid").value.trim();
    const password = document.getElementById("wifiPassword").value;
    const security = document.getElementById("wifiSecurity").value;

    if (!ssid) {
      throw new Error("Masukkan nama jaringan Wi-Fi.");
    }

    if (security !== "nopass" && !password) {
      throw new Error("Masukkan password Wi-Fi.");
    }

    const escapedSSID = ssid.replace(/([\\;,:"'])/g, "\\$1");
    const escapedPassword = password.replace(/([\\;,:"'])/g, "\\$1");

    return `WIFI:T:${security};S:${escapedSSID};P:${security === "nopass" ? "" : escapedPassword};;`;
  }

  if (type === "whatsapp") {
    const phone = document.getElementById("phone").value.replace(/\D/g, "");
    const message = document.getElementById("message").value.trim();

    if (!phone) {
      throw new Error("Masukkan nomor WhatsApp.");
    }

    const url = `https://wa.me/${phone}`;
    return message ? `${url}?text=${encodeURIComponent(message)}` : url;
  }

  throw new Error("Jenis QR Code tidak dikenali.");
}

function isValidHex(value) {
  return /^#[0-9A-Fa-f]{6}$/.test(value);
}

function getRelativeLuminance(hex) {
  const channels = hex.slice(1).match(/../g).map(value => parseInt(value, 16) / 255);
  const linear = channels.map(value =>
    value <= 0.03928 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4)
  );

  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function getContrastRatio(firstHex, secondHex) {
  const first = getRelativeLuminance(firstHex);
  const second = getRelativeLuminance(secondHex);
  const lighter = Math.max(first, second);
  const darker = Math.min(first, second);

  return (lighter + 0.05) / (darker + 0.05);
}

function hasSafeQRContrast() {
  return getContrastRatio(foreground.value, background.value) >= 4.5;
}

function validateQRContrast(showMessage = true) {
  if (hasSafeQRContrast()) {
    if (showMessage) setStatus("");
    return true;
  }

  if (showMessage) {
    setStatus("Kontras warna QR terlalu rendah. Pilih warna dengan kontras yang lebih jelas.", true);
  }
  return false;
}

function clearPaletteSelection() {
  document.querySelectorAll(".swatch").forEach(button => {
    button.classList.remove("active");
  });
}

function preserveHexPrefix(input) {
  input.addEventListener("input", () => {
    const value = input.value;
    const normalized = `#${value.replace(/^#+/, "")}`;

    if (value !== normalized) {
      const caret = input.selectionStart || 0;
      input.value = normalized;
      const position = Math.max(1, caret + (value.startsWith("#") ? 0 : 1));
      input.setSelectionRange(position, position);
    }
  });
}

preserveHexPrefix(foregroundHex);
preserveHexPrefix(backgroundHex);

function syncColorInputs(colorInput, hexInput) {
  colorInput.addEventListener("change", () => {
    hexInput.value = colorInput.value.toUpperCase();
    document.getElementById(`${colorInput.id}Trigger`).style.backgroundColor = colorInput.value;
    clearPaletteSelection();
    validateQRContrast(true);
  });

  hexInput.addEventListener("change", () => {
    const value = hexInput.value.trim();

    if (isValidHex(value)) {
      colorInput.value = value;
      hexInput.value = value.toUpperCase();
      document.getElementById(`${colorInput.id}Trigger`).style.backgroundColor = colorInput.value;
      clearPaletteSelection();
      validateQRContrast(true);
    } else {
      hexInput.value = colorInput.value.toUpperCase();
    }
  });
}

syncColorInputs(foreground, foregroundHex);
syncColorInputs(background, backgroundHex);

function hexToHsv(hex) {
  const [red, green, blue] = hex.slice(1).match(/../g).map(value => parseInt(value, 16) / 255);
  const maximum = Math.max(red, green, blue);
  const minimum = Math.min(red, green, blue);
  const delta = maximum - minimum;
  let hue = 0;

  if (delta) {
    if (maximum === red) {
      hue = 60 * (((green - blue) / delta) % 6);
    } else if (maximum === green) {
      hue = 60 * ((blue - red) / delta + 2);
    } else {
      hue = 60 * ((red - green) / delta + 4);
    }
  }

  return {
    h: (hue + 360) % 360,
    s: maximum === 0 ? 0 : delta / maximum,
    v: maximum
  };
}

function hsvToHex({ h, s, v }) {
  const chroma = v * s;
  const second = chroma * (1 - Math.abs((h / 60) % 2 - 1));
  const offset = v - chroma;
  let rgb;

  if (h < 60) rgb = [chroma, second, 0];
  else if (h < 120) rgb = [second, chroma, 0];
  else if (h < 180) rgb = [0, chroma, second];
  else if (h < 240) rgb = [0, second, chroma];
  else if (h < 300) rgb = [second, 0, chroma];
  else rgb = [chroma, 0, second];

  return `#${rgb.map(channel => Math.round((channel + offset) * 255)
    .toString(16).padStart(2, "0")).join("")}`;
}

function setupColorPicker(colorInput) {
  const root = colorInput.closest(".color-control");
  const trigger = document.getElementById(`${colorInput.id}Trigger`);
  const popover = document.getElementById(`${colorInput.id}Picker`);
  const saturation = document.getElementById(`${colorInput.id}Saturation`);
  const hueSlider = document.getElementById(`${colorInput.id}Hue`);
  const draftHex = document.getElementById(`${colorInput.id}DraftHex`);
  const eyedropperButton = document.getElementById(`${colorInput.id}Eyedropper`);
  const confirmButton = document.getElementById(`${colorInput.id}Confirm`);
  const handle = saturation.querySelector(".saturation-handle");
  const colorPreview = popover.querySelector(".picker-color-preview");
  let hsv = hexToHsv(colorInput.value);

  function updatePicker() {
    const color = hsvToHex(hsv);
    const hueColor = `hsl(${hsv.h}, 100%, 50%)`;

    saturation.style.backgroundImage =
      `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, ${hueColor})`;
    handle.style.left = `${hsv.s * 100}%`;
    handle.style.top = `${(1 - hsv.v) * 100}%`;
    hueSlider.value = String(Math.round(hsv.h));
    draftHex.value = color.toUpperCase();
    colorPreview.style.backgroundColor = color;
    saturation.setAttribute("aria-valuenow", String(Math.round(hsv.s * 100)));
    saturation.setAttribute(
      "aria-valuetext",
      `Saturasi ${Math.round(hsv.s * 100)}%, kecerahan ${Math.round(hsv.v * 100)}%`
    );
  }

  function closePicker() {
    popover.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
  }

  function openPicker() {
    document.querySelectorAll(".color-picker-popover").forEach(otherPicker => {
      otherPicker.hidden = true;
    });
    document.querySelectorAll(".color-picker-trigger").forEach(otherTrigger => {
      otherTrigger.setAttribute("aria-expanded", "false");
    });

    hsv = hexToHsv(colorInput.value);
    updatePicker();
    popover.hidden = false;
    trigger.setAttribute("aria-expanded", "true");
  }

  function updateFromPointer(event) {
    const bounds = saturation.getBoundingClientRect();
    const clamp = value => Math.min(1, Math.max(0, value));

    hsv.s = clamp((event.clientX - bounds.left) / bounds.width);
    hsv.v = 1 - clamp((event.clientY - bounds.top) / bounds.height);
    updatePicker();
  }

  trigger.setAttribute("aria-haspopup", "dialog");
  trigger.setAttribute("aria-expanded", "false");
  trigger.style.backgroundColor = colorInput.value;
  trigger.addEventListener("click", () => {
    if (popover.hidden) openPicker();
    else closePicker();
  });

  saturation.addEventListener("pointerdown", event => {
    saturation.setPointerCapture(event.pointerId);
    updateFromPointer(event);
  });
  saturation.addEventListener("pointermove", event => {
    if (saturation.hasPointerCapture(event.pointerId)) {
      updateFromPointer(event);
    }
  });
  saturation.addEventListener("keydown", event => {
    const step = event.shiftKey ? 0.1 : 0.02;
    if (event.key === "ArrowLeft") hsv.s = Math.max(0, hsv.s - step);
    else if (event.key === "ArrowRight") hsv.s = Math.min(1, hsv.s + step);
    else if (event.key === "ArrowUp") hsv.v = Math.min(1, hsv.v + step);
    else if (event.key === "ArrowDown") hsv.v = Math.max(0, hsv.v - step);
    else return;

    event.preventDefault();
    updatePicker();
  });
  hueSlider.addEventListener("input", () => {
    hsv.h = Number(hueSlider.value);
    updatePicker();
  });
  preserveHexPrefix(draftHex);
  draftHex.addEventListener("change", () => {
    if (isValidHex(draftHex.value.trim())) {
      hsv = hexToHsv(draftHex.value.trim());
    }
    updatePicker();
  });
  eyedropperButton.addEventListener("click", async () => {
    if (!window.isSecureContext || typeof window.EyeDropper !== "function") {
      setStatus("Pemilih warna dari layar tidak didukung browser ini. Gunakan Chrome atau Edge melalui HTTPS.", true);
      return;
    }

    try {
      const eyeDropper = new window.EyeDropper();
      const result = await eyeDropper.open();
      hsv = hexToHsv(result.sRGBHex);
      updatePicker();
    } catch (error) {
      if (error && error.name === "AbortError") return;
      setStatus(
        error instanceof Error ? `Gagal mengambil warna dari layar: ${error.message}` : "Gagal mengambil warna dari layar.",
        true
      );
    }
  });
  confirmButton.addEventListener("click", () => {
    colorInput.value = hsvToHex(hsv);
    colorInput.dispatchEvent(new Event("change", { bubbles: true }));
    closePicker();
    trigger.focus();
  });
  document.addEventListener("pointerdown", event => {
    if (!root.contains(event.target)) closePicker();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !popover.hidden) {
      closePicker();
      trigger.focus();
    }
  });
}

setupColorPicker(foreground);
setupColorPicker(background);

document.querySelectorAll(".swatch").forEach(button => {
  button.addEventListener("click", () => {
    foreground.value = button.dataset.foreground;
    background.value = button.dataset.background;
    foregroundHex.value = foreground.value.toUpperCase();
    backgroundHex.value = background.value.toUpperCase();
    foregroundTrigger.style.backgroundColor = foreground.value;
    backgroundTrigger.style.backgroundColor = background.value;

    clearPaletteSelection();
    button.classList.add("active");
  });
});

logoToggle.addEventListener("change", () => {
  logoControls.classList.toggle("hidden", !logoToggle.checked);

  if (!logoToggle.checked) {
    logoImage = null;
    logoDataURL = null;
    logoFile.value = "";
  }
});

logoFile.addEventListener("change", () => {
  const file = logoFile.files[0];
  if (!file) return;

  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
    setStatus("Pilih file PNG, JPG, atau WEBP.", true);
    logoFile.value = "";
    return;
  }

  const reader = new FileReader();

  reader.onload = () => {
    const image = new Image();

    image.onload = () => {
      logoImage = image;
      logoDataURL = reader.result;
      setStatus("Logo berhasil dimuat. Buat QR Code untuk menerapkannya.");
    };

    image.onerror = () => setStatus("Logo tidak dapat dibaca.", true);
    image.src = reader.result;
  };

  reader.onerror = () => setStatus("File logo tidak dapat dibaca.", true);
  reader.readAsDataURL(file);
});

removeLogo.addEventListener("click", () => {
  logoImage = null;
  logoDataURL = null;
  logoFile.value = "";
  setStatus("Logo dihapus. Buat ulang QR Code untuk memperbarui preview.");
});

function drawFinalQR() {
  const sourceCanvas = qrOutput.querySelector("canvas");

  if (!sourceCanvas) {
    throw new Error("QR Code belum siap. Coba buat ulang.");
  }

  const scale = 3;
  const canvas = document.createElement("canvas");

  canvas.width = sourceCanvas.width * scale;
  canvas.height = sourceCanvas.height * scale;

  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = generatedBackground;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(sourceCanvas, 0, 0, canvas.width, canvas.height);

  if (generatedLogoImage) {
    const size = canvas.width * 0.22;
    const x = (canvas.width - size) / 2;
    const y = (canvas.height - size) / 2;
    const padding = size * 0.12;

    ctx.fillStyle = generatedBackground;
    ctx.beginPath();
    ctx.roundRect(
      x - padding,
      y - padding,
      size + padding * 2,
      size + padding * 2,
      size * 0.12
    );
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, size, size, size * 0.08);
    ctx.clip();
    ctx.drawImage(generatedLogoImage, x, y, size, size);
    ctx.restore();
  }

  finalCanvas = canvas;
  qrOutput.innerHTML = "";
  qrOutput.appendChild(canvas);

  canvas.style.width = "min(100%, 260px)";
  canvas.style.height = "auto";
}

function generateQR() {
  qrOutput.innerHTML = "";
  finalCanvas = null;
  qrMatrix = null;
  generatedLogoImage = null;
  generatedLogoDataURL = null;
  downloadBtn.disabled = true;
  qrPlaceholder.style.display = "block";
  qrOutput.style.display = "none";
  previewTitle.textContent = "QR Code kamu";
  previewDescription.textContent = "Masukkan konten, lalu tekan tombol buat QR Code.";

  try {
    if (!validateQRContrast(true)) {
      return;
    }

    const payload = getPayload();

    if (!window.QRCode) {
      throw new Error("Library QR Code gagal dimuat. Periksa koneksi internet.");
    }

    if (typeof window.qrcode !== "function") {
      throw new Error("Library QR vektor belum dimuat. Periksa script di index.html.");
    }

    generatedForeground = foreground.value;
    generatedBackground = background.value;
    generatedLogoImage = logoToggle.checked ? logoImage : null;
    generatedLogoDataURL = logoToggle.checked ? logoDataURL : null;

    const matrix = window.qrcode(0, "H");
    matrix.addData(payload);
    matrix.make();
    qrMatrix = matrix;

    new QRCode(qrOutput, {
      text: payload,
      width: 800,
      height: 800,
      colorDark: generatedForeground,
      colorLight: generatedBackground,
      correctLevel: QRCode.CorrectLevel.H
    });

    qrPlaceholder.style.display = "none";
    qrOutput.style.display = "block";
    previewTitle.textContent = "QR Code berhasil dibuat";
    previewDescription.textContent = "Pilih format dan ukuran, lalu unduh QR Code.";

    setTimeout(() => {
      try {
        drawFinalQR();
        downloadBtn.disabled = false;
        setStatus("QR Code berhasil dibuat.");
      } catch (error) {
        setStatus(error.message, true);
      }
    }, 150);

  } catch (error) {
    setStatus(error.message, true);
  }
}

generateBtn.addEventListener("click", generateQR);

function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function saveCanvasBlob(canvas, mimeType, filename, quality) {
  canvas.toBlob(blob => {
    if (!blob) {
      setStatus("QR Code gagal disimpan. Coba pilih ukuran yang lebih kecil.", true);
      return;
    }

    saveBlob(blob, filename);
  }, mimeType, quality);
}

function getWhiteMargin(size) {
  return Math.min(Math.round(96 / 2.54), Math.floor(size / 2));
}

function createSizedCanvas(size) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;

  const ctx = canvas.getContext("2d");
  const margin = getWhiteMargin(size);
  const qrSize = size - margin * 2;

  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(finalCanvas, margin, margin, qrSize, qrSize);

  return canvas;
}

function createSVG(size) {
  const count = qrMatrix.getModuleCount();
  const margin = getWhiteMargin(size);
  const qrSize = size - margin * 2;
  const moduleSize = qrSize / count;
  let paths = "";

  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (qrMatrix.isDark(row, col)) {
        const x = margin + col * moduleSize;
        const y = margin + row * moduleSize;

        paths += `M${x} ${y}h${moduleSize}v${moduleSize}h-${moduleSize}z`;
      }
    }
  }

  let logo = "";

  if (generatedLogoDataURL) {
    const logoSize = qrSize * 0.22;
    const padding = logoSize * 0.12;
    const boxSize = logoSize + padding * 2;
    const x = (size - boxSize) / 2;
    const y = x;
    const imageX = x + padding;
    const imageY = y + padding;

    logo = `
      <rect x="${x}" y="${y}" width="${boxSize}" height="${boxSize}"
            rx="${logoSize * 0.12}" fill="${generatedBackground}"/>
      <defs>
        <clipPath id="logoClip">
          <rect x="${imageX}" y="${imageY}" width="${logoSize}" height="${logoSize}"
                rx="${logoSize * 0.08}"/>
        </clipPath>
      </defs>
      <image href="${generatedLogoDataURL}" x="${imageX}" y="${imageY}"
             width="${logoSize}" height="${logoSize}"
             preserveAspectRatio="xMidYMid slice" clip-path="url(#logoClip)"/>`;
  }

  return `
    <svg xmlns="http://www.w3.org/2000/svg"
         width="${size}" height="${size}"
         viewBox="0 0 ${size} ${size}">
      <rect width="${size}" height="${size}" fill="#FFFFFF"/>
      <rect x="${margin}" y="${margin}" width="${qrSize}" height="${qrSize}" fill="${generatedBackground}"/>
      <path d="${paths}" fill="${generatedForeground}"/>
      ${logo}
    </svg>`;
}

function createEPS(size) {
  const count = qrMatrix.getModuleCount();
  const margin = getWhiteMargin(size);
  const qrSize = size - margin * 2;
  const moduleSize = qrSize / count;

  const toRGB = hex => hex.slice(1)
    .match(/../g)
    .map(value => (parseInt(value, 16) / 255).toFixed(4))
    .join(" ");

  let eps = `%!PS-Adobe-3.0 EPSF-3.0\n`;
  eps += `%%BoundingBox: 0 0 ${size} ${size}\n`;
  eps += `1 1 1 setrgbcolor\n0 0 ${size} ${size} rectfill\n`;
  eps += `${toRGB(generatedBackground)} setrgbcolor\n${margin} ${margin} ${qrSize} ${qrSize} rectfill\n`;
  eps += `${toRGB(generatedForeground)} setrgbcolor\n`;

  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (qrMatrix.isDark(row, col)) {
        const x = margin + col * moduleSize;
        const y = size - margin - (row + 1) * moduleSize;

        eps += `${x.toFixed(3)} ${y.toFixed(3)} ${moduleSize.toFixed(3)} ${moduleSize.toFixed(3)} rectfill\n`;
      }
    }
  }

  if (generatedLogoImage) {
    const logoCanvas = document.createElement("canvas");
    const rasterSize = 128;
    const logoSize = rasterSize / 1.24;
    const padding = (rasterSize - logoSize) / 2;
    const logoContext = logoCanvas.getContext("2d");

    logoCanvas.width = rasterSize;
    logoCanvas.height = rasterSize;
    logoContext.fillStyle = generatedBackground;
    logoContext.beginPath();
    logoContext.roundRect(0, 0, rasterSize, rasterSize, logoSize * 0.12);
    logoContext.fill();
    logoContext.save();
    logoContext.beginPath();
    logoContext.roundRect(padding, padding, logoSize, logoSize, logoSize * 0.08);
    logoContext.clip();
    logoContext.drawImage(generatedLogoImage, padding, padding, logoSize, logoSize);
    logoContext.restore();

    const pixels = logoContext.getImageData(0, 0, rasterSize, rasterSize).data;
    let imageData = "";

    for (let index = 0; index < pixels.length; index += 4) {
      imageData += [pixels[index], pixels[index + 1], pixels[index + 2]]
        .map(value => value.toString(16).padStart(2, "0"))
        .join("");
    }

    const boxSize = qrSize * 0.2728;
    const x = (size - boxSize) / 2;
    const y = x;
    const imageLines = imageData.match(/.{1,128}/g).join("\n");

    eps += `gsave\n${x.toFixed(3)} ${y.toFixed(3)} translate\n`;
    eps += `${boxSize.toFixed(3)} ${boxSize.toFixed(3)} scale\n`;
    eps += `${rasterSize} ${rasterSize} 8 [${rasterSize} 0 0 -${rasterSize} 0 ${rasterSize}] `;
    eps += `{<\n${imageLines}\n>} false 3 colorimage\ngrestore\n`;
  }

  eps += "showpage\n%%EOF";
  return eps;
}

downloadBtn.addEventListener("click", downloadQR);

function downloadQR() {
  try {
    if (!finalCanvas || !qrMatrix) {
      setStatus("Buat QR Code terlebih dahulu.", true);
      return;
    }

    const format = downloadFormat.value;
    const size = Number(downloadSize.value);
    const filename = `prasqr-${size}x${size}`;

    if (![200, 300, 400, 500, 600, 700, 800, 900, 1000, 2000, 4000, 6000].includes(size)) {
      setStatus("Pilih ukuran QR yang tersedia.", true);
      return;
    }

    if (format === "svg") {
      saveBlob(
        new Blob([createSVG(size)], { type: "image/svg+xml;charset=utf-8" }),
        `${filename}.svg`
      );
      return;
    }

    if (format === "eps") {
      saveBlob(
        new Blob([createEPS(size)], { type: "application/postscript" }),
        `${filename}.eps`
      );
      return;
    }

    const canvas = createSizedCanvas(size);

    if (format === "jpg") {
      saveCanvasBlob(canvas, "image/jpeg", `${filename}.jpg`, 0.95);
      return;
    }

    if (format === "pdf") {
      if (!window.jspdf || !window.jspdf.jsPDF) {
        setStatus("Library PDF belum dimuat. Periksa koneksi internet.", true);
        return;
      }

      const { jsPDF } = window.jspdf;
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "px",
        format: [size, size]
      });

      pdf.addImage(canvas.toDataURL("image/png"), "PNG", 0, 0, size, size);
      pdf.save(`${filename}.pdf`);
      return;
    }

    if (format === "png") {
      saveCanvasBlob(canvas, "image/png", `${filename}.png`);
    }
  } catch (error) {
    setStatus(error instanceof Error ? error.message : "QR Code gagal diunduh.", true);
  }
}

qrType.addEventListener("change", renderFields);
renderFields();
animateScrambleTitle();

const qrImageInput = document.getElementById("qrImageInput");
const cameraBtn = document.getElementById("cameraBtn");
const cameraStopBtn = document.getElementById("cameraStopBtn");
const qrCameraPreview = document.getElementById("qrCameraPreview");
const qrVideo = document.getElementById("qrVideo");
const torchBtn = document.getElementById("torchBtn");
const switchCameraBtn = document.getElementById("switchCameraBtn");
const qrReaderCanvas = document.getElementById("qrReaderCanvas");
const qrReaderResult = document.getElementById("qrReaderResult");
const qrReaderText = document.getElementById("qrReaderText");
const qrReaderLink = document.getElementById("qrReaderLink");
const copyResultBtn = document.getElementById("copyResultBtn");

let cameraStream = null;
let cameraFrame = null;
let lastDecodedValue = "";
let currentFacing = "user";
let torchEnabled = false;

function getSafeWebURL(value) {
  const trimmed = value.trim();
  const withProtocol = /^www\./i.test(trimmed)
    ? `https://${trimmed}`
    : trimmed;

  try {
    const url = new URL(withProtocol);
    return ["http:", "https:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

function showDecodedResult(value) {
  if (!value || value === lastDecodedValue) {
    return;
  }

  lastDecodedValue = value;
  if (cameraStream) {
    stopCamera();
  }
  qrReaderResult.classList.remove("hidden");
  qrReaderText.value = value;

  const webURL = getSafeWebURL(value);
  if (webURL) {
    qrReaderLink.href = webURL;
    qrReaderLink.textContent = `Buka link: ${webURL}`;
    qrReaderLink.classList.remove("hidden");
    qrReaderLink.hidden = false;

    setTimeout(() => {
      const openedWindow = window.open(webURL, "_blank", "noopener,noreferrer");

      if (!openedWindow) {
        window.location.assign(webURL);
      }
    }, 250);
  } else {
    qrReaderLink.href = "#";
    qrReaderLink.textContent = "Buka link";
    qrReaderLink.classList.add("hidden");
    qrReaderLink.hidden = true;
  }

  setStatus("Isi QR Code berhasil dibaca.");
}

function decodeImage(image) {
  if (!window.jsQR) {
    setStatus("Library pembaca QR belum dimuat.", true);
    return;
  }

  const canvas = qrReaderCanvas;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const maxSize = 1600;
  const scale = Math.min(1, maxSize / Math.max(image.naturalWidth || image.width, image.naturalHeight || image.height));

  canvas.width = Math.round((image.naturalWidth || image.width) * scale);
  canvas.height = Math.round((image.naturalHeight || image.height) * scale);
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);

  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const result = window.jsQR(imageData.data, canvas.width, canvas.height);

  if (result) {
    showDecodedResult(result.data);
  } else {
    qrReaderResult.classList.remove("hidden");
    qrReaderText.value = "";
    qrReaderLink.href = "#";
    qrReaderLink.textContent = "Buka link";
    qrReaderLink.classList.add("hidden");
    qrReaderLink.hidden = true;
    setStatus("QR Code tidak ditemukan pada gambar.", true);
  }
}

qrImageInput.addEventListener("change", () => {
  const file = qrImageInput.files[0];
  if (!file) return;

  lastDecodedValue = "";

  if (!file.type.startsWith("image/")) {
    setStatus("Pilih file gambar.", true);
    qrImageInput.value = "";
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    const image = new Image();
    image.onload = () => decodeImage(image);
    image.onerror = () => setStatus("Gambar tidak dapat dibaca.", true);
    image.src = reader.result;
  };
  reader.onerror = () => setStatus("File gambar tidak dapat dibaca.", true);
  reader.readAsDataURL(file);
});

function stopCamera() {
  if (cameraFrame) {
    cancelAnimationFrame(cameraFrame);
    cameraFrame = null;
  }

  if (cameraStream) {
    cameraStream.getTracks().forEach(track => track.stop());
    cameraStream = null;
  }

  qrVideo.pause();
  qrVideo.srcObject = null;
  qrCameraPreview.classList.add("hidden");
  cameraStopBtn.classList.add("hidden");
  torchBtn.classList.add("hidden");
  torchBtn.classList.remove("active");
  torchEnabled = false;
  cameraBtn.textContent = "Buka kamera";
}

async function updateTorchAvailability() {
  torchBtn.classList.add("hidden");
  torchBtn.classList.remove("active");
  torchEnabled = false;
  torchBtn.textContent = "Nyalakan senter";

  const track = cameraStream && cameraStream.getVideoTracks()[0];
  if (!track) return;

  const capabilities = track.getCapabilities ? track.getCapabilities() : {};
  if (capabilities.torch) {
    torchBtn.classList.remove("hidden");
  }
}

async function startCamera(facing) {
  if (cameraStream) {
    cameraStream.getTracks().forEach(track => track.stop());
    cameraStream = null;
  }

  if (cameraFrame) {
    cancelAnimationFrame(cameraFrame);
    cameraFrame = null;
  }

  try {
    try {
      cameraStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: facing } },
        audio: false
      });
    } catch {
      cameraStream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false
      });
    }

    currentFacing = facing;
    qrVideo.srcObject = cameraStream;
    qrVideo.style.transform = facing === "user" ? "scaleX(-1)" : "none";
    qrCameraPreview.classList.remove("hidden");
    cameraStopBtn.classList.remove("hidden");
    cameraBtn.textContent = "Kamera aktif";
    await qrVideo.play();
    await updateTorchAvailability();
    cameraFrame = requestAnimationFrame(scanCameraFrame);
  } catch {
    stopCamera();
    setStatus("Akses kamera ditolak atau tidak tersedia.", true);
  }
}

function scanCameraFrame() {
  if (!cameraStream || qrVideo.readyState < 2) {
    cameraFrame = requestAnimationFrame(scanCameraFrame);
    return;
  }

  const canvas = qrReaderCanvas;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  canvas.width = qrVideo.videoWidth;
  canvas.height = qrVideo.videoHeight;
  ctx.drawImage(qrVideo, 0, 0, canvas.width, canvas.height);

  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const result = window.jsQR ? window.jsQR(imageData.data, canvas.width, canvas.height) : null;

  if (result) {
    showDecodedResult(result.data);
    return;
  }

  cameraFrame = requestAnimationFrame(scanCameraFrame);
}

cameraBtn.addEventListener("click", async () => {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    setStatus("Kamera tidak didukung oleh browser ini.", true);
    return;
  }

  if (!window.jsQR) {
    setStatus("Library pembaca QR belum dimuat.", true);
    return;
  }

  try {
    lastDecodedValue = "";
    await startCamera(currentFacing);
  } catch {
    setStatus("Kamera tidak dapat dibuka.", true);
  }
});

switchCameraBtn.addEventListener("click", async () => {
  lastDecodedValue = "";
  await startCamera(currentFacing === "user" ? "environment" : "user");
  setStatus(currentFacing === "user" ? "Menggunakan kamera depan." : "Menggunakan kamera belakang.");
});

torchBtn.addEventListener("click", async () => {
  const track = cameraStream && cameraStream.getVideoTracks()[0];
  if (!track) return;

  try {
    torchEnabled = !torchEnabled;
    await track.applyConstraints({
      advanced: [{ torch: torchEnabled }]
    });
    torchBtn.classList.toggle("active", torchEnabled);
    torchBtn.textContent = torchEnabled ? "Matikan senter" : "Nyalakan senter";
  } catch {
    torchEnabled = false;
    torchBtn.classList.remove("active");
    torchBtn.textContent = "Nyalakan senter";
    setStatus("Senter tidak didukung oleh kamera ini.", true);
  }
});

cameraStopBtn.addEventListener("click", () => {
  stopCamera();
  setStatus("Kamera dimatikan.");
});

copyResultBtn.addEventListener("click", async () => {
  const value = qrReaderText.value;

  if (!value) {
    setStatus("Belum ada hasil untuk disalin.", true);
    return;
  }

  try {
    await navigator.clipboard.writeText(value);
    setStatus("Hasil berhasil disalin.");
  } catch {
    setStatus("Gagal menyalin. Pilih dan salin hasil secara manual.", true);
  }
});

function resetPageState() {
  stopCamera();

  document.querySelectorAll("input, textarea, select").forEach(control => {
    if (control.type === "file") {
      control.value = "";
    } else if (control.type === "checkbox") {
      control.checked = control.defaultChecked;
    } else if (control.tagName === "SELECT") {
      const defaultOption = Array.from(control.options).find(option => option.defaultSelected) || control.options[0];
      control.value = defaultOption.value;
    } else {
      control.value = control.defaultValue;
    }
  });

  logoImage = null;
  logoDataURL = null;
  generatedForeground = foreground.value;
  generatedBackground = background.value;
  foregroundTrigger.style.backgroundColor = foreground.value;
  backgroundTrigger.style.backgroundColor = background.value;
  generatedLogoImage = null;
  generatedLogoDataURL = null;
  finalCanvas = null;
  qrMatrix = null;
  qrOutput.innerHTML = "";
  qrOutput.style.display = "none";
  qrPlaceholder.style.display = "block";
  downloadBtn.disabled = true;
  previewTitle.textContent = "QR Code kamu";
  previewDescription.textContent = "Masukkan konten, lalu tekan tombol buat QR Code.";
  logoControls.classList.toggle("hidden", !logoToggle.checked);

  document.querySelectorAll(".swatch").forEach(button => {
    const isDefault = button.dataset.foreground === foreground.value
      && button.dataset.background === background.value;
    button.classList.toggle("active", isDefault);
  });

  document.querySelectorAll(".color-picker-popover").forEach(picker => {
    picker.hidden = true;
  });
  document.querySelectorAll(".color-picker-trigger").forEach(trigger => {
    trigger.setAttribute("aria-expanded", "false");
  });

  lastDecodedValue = "";
  currentFacing = "user";
  torchEnabled = false;
  qrReaderResult.classList.add("hidden");
  qrReaderText.value = "";
  qrReaderLink.href = "#";
  qrReaderLink.textContent = "Buka link";
  qrReaderLink.classList.add("hidden");
  qrReaderLink.hidden = true;
  document.getElementById("toastContainer").innerHTML = "";
  renderFields();
  setStatus("");
  window.scrollTo(0, 0);
}

window.addEventListener("pageshow", resetPageState);
