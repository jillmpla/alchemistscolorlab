/* ==========================================================================
   ALCHEMIST'S COLOR LAB CLIENT

   01. DOM references
   02. Color and contrast utilities
   03. Contrast result rendering
   04. Contrast Cauldron interactions
   05. Palette Oracle state and controls
   06. Palette rendering and generation
   07. Generated palette actions
   08. Footer dialogs
   ========================================================================== */

'use strict';

/* ==========================================================================
   01. DOM REFERENCES
   ========================================================================== */

const $ = (selector) => document.querySelector(selector);
const foregroundInput = $('#foreground');
const backgroundInput = $('#background');
const foregroundPicker = $('#foreground-picker');
const backgroundPicker = $('#background-picker');
const ratioElement = $('#ratio');
const verdictElement = $('#verdict');
const verdictCopy = $('#verdict-copy');
const sampleCard = $('#sample-card');
const potion = $('#potion');
const checksElement = $('#checks');
const rankSeal = $('#rank-seal');
const repairButton = $('#repair-button');
const repairCopy = $('#repair-copy');
const toast = $('#toast');


/* ==========================================================================
   02. COLOR AND CONTRAST UTILITIES
   ========================================================================== */

// Normalize user-entered hexadecimal colors into a consistent format.
function normalizeHex(value) {
  const clean = value.trim().replace(/^#/, '');
  return /^[0-9a-fA-F]{6}$/.test(clean) ? `#${clean.toUpperCase()}` : null;
}

// Convert a hexadecimal color into RGB channel values.
function hexToRgb(hex) {
  const value = parseInt(hex.slice(1), 16);
  return { r: (value >> 16) & 255, g: (value >> 8) & 255, b: value & 255 };
}

// Convert an sRGB channel value into its linear-light equivalent.
function channelToLinear(channel) {
  const srgb = channel / 255;
  return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
}

// Calculate relative luminance using the WCAG channel weights.
function luminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  return 0.2126 * channelToLinear(r) + 0.7152 * channelToLinear(g) + 0.0722 * channelToLinear(b);
}

// Calculate the WCAG contrast ratio between two colors.
function contrastRatio(colorA, colorB) {
  const a = luminance(colorA);
  const b = luminance(colorB);
  const lighter = Math.max(a, b);
  const darker = Math.min(a, b);
  return (lighter + 0.05) / (darker + 0.05);
}

// Blend two colors by the supplied interpolation amount.
function mix(hexA, hexB, amount) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const blend = (key) => Math.round(a[key] + (b[key] - a[key]) * amount);
  return `#${[blend('r'), blend('g'), blend('b')].map((n) => n.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}

/* ==========================================================================
   03. CONTRAST RESULT RENDERING
   ========================================================================== */

// Convert a numeric contrast ratio into the themed result text and rank.
function getVerdict(ratio) {
  if (ratio >= 7) return ['Potion Master’s Elixir', 'Excellent contrast for normal text.', 'AAA'];
  if (ratio >= 4.5) return ['Clear-Sight Tonic', 'Passes WCAG AA for normal text.', 'AA'];
  if (ratio >= 3) return ['Large-Type Draught', 'Passes for large text and key graphics.', '3:1'];
  return ['Clouded Concoction', 'Too faint for accessible text.', 'FAIL'];
}

// Render each WCAG pass or fail check for the current color pair.
function renderChecks(ratio) {
  const checks = [
    { title: 'Normal text · AA', note: 'WCAG 1.4.3 requires 4.5:1', pass: ratio >= 4.5 },
    { title: 'Normal text · AAA', note: 'WCAG 1.4.6 requires 7:1', pass: ratio >= 7 },
    { title: 'Large text · AA', note: 'Requires 3:1', pass: ratio >= 3 },
    { title: 'Large text · AAA', note: 'Requires 4.5:1', pass: ratio >= 4.5 },
    { title: 'UI & graphics · AA', note: 'WCAG 1.4.11 requires 3:1', pass: ratio >= 3 }
  ];
  checksElement.innerHTML = checks.map((check) => `
    <article class="check ${check.pass ? 'pass' : 'fail'}">
      <span class="check__icon" aria-hidden="true">${check.pass ? '✓' : '×'}</span>
      <div><h3>${check.title}</h3><p>${check.note}</p></div>
      <strong>${check.pass ? 'PASS' : 'FAIL'}</strong>
    </article>`).join('');
}

// Find the closest foreground adjustment that reaches the target ratio.
function findRepair(fg, bg, target = 4.5) {
  if (contrastRatio(fg, bg) >= target) return fg;
  const black = '#000000';
  const white = '#FFFFFF';
  const toward = contrastRatio(black, bg) > contrastRatio(white, bg) ? black : white;
  let low = 0;
  let high = 1;
  let candidate = fg;
  for (let i = 0; i < 24; i += 1) {
    const mid = (low + high) / 2;
    candidate = mix(fg, toward, mid);
    if (contrastRatio(candidate, bg) >= target) high = mid;
    else low = mid;
  }
  return mix(fg, toward, high);
}

// Validate inputs and refresh the complete Contrast Cauldron display.
function update() {
  const fg = normalizeHex(foregroundInput.value);
  const bg = normalizeHex(backgroundInput.value);
  $('#foreground-error').textContent = fg ? '' : 'Enter six hexadecimal characters.';
  $('#background-error').textContent = bg ? '' : 'Enter six hexadecimal characters.';
  if (!fg || !bg) return;

  foregroundPicker.value = fg;
  backgroundPicker.value = bg;
  const ratio = contrastRatio(fg, bg);
  const [title, copy, rank] = getVerdict(ratio);
  ratioElement.innerHTML = `${ratio.toFixed(2)}<span>:1</span>`;
  verdictElement.textContent = title;
  verdictCopy.textContent = copy;
  rankSeal.textContent = rank;
  sampleCard.style.color = fg;
  sampleCard.style.backgroundColor = bg;
  potion.style.backgroundColor = fg;
  potion.style.color = fg;
  potion.style.boxShadow = `0 0 34px ${fg}`;
  renderChecks(ratio);

  if (ratio < 4.5) {
    const repaired = findRepair(fg, bg);
    repairButton.hidden = false;
    repairButton.dataset.color = repaired;
    repairCopy.textContent = `Shift the ink essence toward ${repaired} to reach normal-text AA while preserving the background.`;
  } else {
    repairButton.hidden = true;
    repairCopy.textContent = ratio >= 7 ? 'This recipe passes every contrast test shown, including enhanced AAA normal text.' : 'This recipe passes normal-text AA. Increase the contrast to 7:1 for enhanced AAA.';
  }
}

/* ==========================================================================
   04. CONTRAST CAULDRON INTERACTIONS
   ========================================================================== */

// Keep each hexadecimal field synchronized with its color picker.
function bindColorPair(textInput, picker) {
  textInput.addEventListener('input', update);
  picker.addEventListener('input', () => { textInput.value = picker.value.slice(1).toUpperCase(); update(); });
}

// Display a temporary status message for copy and action feedback.
function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove('show'), 1800);
}


// Connect the foreground and background controls.
bindColorPair(foregroundInput, foregroundPicker);
bindColorPair(backgroundInput, backgroundPicker);

// Reverse the foreground and background color values.
$('#swap-colors').addEventListener('click', () => {
  [foregroundInput.value, backgroundInput.value] = [backgroundInput.value, foregroundInput.value];
  update();
});

// Apply the suggested foreground repair.
repairButton.addEventListener('click', () => {
  foregroundInput.value = repairButton.dataset.color.slice(1);
  update();
  showToast('The ink essence has been repaired.');
});

// Handle color-copy buttons through a shared document listener.
document.addEventListener('click', async (event) => {
  const copyButton = event.target.closest('[data-copy]');
  if (copyButton) {
    const input = $(`#${copyButton.dataset.copy}`);
    try { await navigator.clipboard.writeText(`#${input.value.toUpperCase()}`); showToast('Color copied.'); }
    catch { showToast('Copy failed. Select the color manually.'); }
  }
});

// Render the initial Contrast Cauldron state.
update();

/* ==========================================================================
   05. PALETTE ORACLE STATE AND CONTROLS
   ========================================================================== */
update();

// Palette Oracle
const oracleForm = $('#oracle-form');
const oracleButton = $('#oracle-button');
const oracleStatus = $('#oracle-status');
const oracleResult = $('#oracle-result');
const anchorInput = $('#anchor-color');
const anchorPicker = $('#anchor-picker');
const useAnchor = $('#use-anchor');
const anchorPanel = $('#anchor-panel');
let currentOraclePalette = null;

// Validate typed anchor colors and synchronize the color picker.
anchorInput.addEventListener('input', () => {
  const color = normalizeHex(anchorInput.value);
  $('#anchor-error').textContent = color ? '' : 'Enter six hexadecimal characters.';
  if (color) anchorPicker.value = color;
});
// Synchronize the anchor text field when the color picker changes.
anchorPicker.addEventListener('input', () => {
  anchorInput.value = anchorPicker.value.slice(1).toUpperCase();
  $('#anchor-error').textContent = '';
});
// Enable or disable the optional anchor-color controls.
useAnchor.addEventListener('change', () => {
  anchorPanel.hidden = !useAnchor.checked;
  anchorInput.disabled = !useAnchor.checked;
  anchorPicker.disabled = !useAnchor.checked;

  if (useAnchor.checked) {
    anchorInput.focus();
    anchorInput.select();
  }
});
anchorInput.disabled = true;
anchorPicker.disabled = true;

// Update the Palette Oracle's visible status message.
function setOracleStatus(message, isError = false) {
  oracleStatus.textContent = message;
  oracleStatus.style.color = isError ? '#8A1F2D' : '';
}

/* ==========================================================================
   06. PALETTE RENDERING AND GENERATION
   ========================================================================== */

// Render the returned colors, preview, and verified contrast ratios.
function renderOraclePalette(data) {
  const { palette, ratios } = data;
  currentOraclePalette = palette;
  $('#oracle-result-title').textContent = palette.name;
  $('#oracle-story').textContent = palette.story;
  $('#palette-vials').innerHTML = [
    ['background', 'Base'], ['surface', 'Surface'], ['text', 'Ink'], ['accent', 'Accent'], ['buttonText', 'Button ink']
  ].map(([key, label]) => `<div class="palette-vial"><div class="palette-vial__color" style="background:${palette[key]}"></div><strong>${label}</strong><small>${palette[key]}</small></div>`).join('');

  const preview = $('#palette-preview');
  preview.style.background = palette.background;
  preview.style.color = palette.text;
  $('.palette-preview__nav').style.background = palette.surface;
  $('#preview-nav-button').style.background = palette.accent;
  $('#preview-nav-button').style.color = palette.buttonText;
  $('#preview-kicker').style.color = palette.accent;
  $('#preview-heading').style.color = palette.text;
  $('#preview-link').style.color = palette.accent;

  const ratioLabels = {
    textOnBackground: 'Text / background · AA 4.5:1',
    textOnSurface: 'Text / surface · AA 4.5:1',
    accentOnBackground: 'Accent / background · UI 3:1',
    buttonTextOnAccent: 'Button text / accent · AA 4.5:1'
  };
  $('#oracle-ratios').innerHTML = Object.entries(ratios).map(([key, value]) => `<div class="oracle-ratio"><strong>${Number(value).toFixed(2)}:1 ✓</strong><span>${ratioLabels[key]}</span></div>`).join('');
  oracleResult.hidden = false;
  oracleResult.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// Request a generated palette from the server.
oracleForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const anchor = useAnchor.checked ? normalizeHex(anchorInput.value) : null;
  $('#anchor-error').textContent = useAnchor.checked && !anchor ? 'Enter six hexadecimal characters.' : '';
  if (useAnchor.checked && !anchor) return;

  oracleButton.disabled = true;
  oracleButton.querySelector('span:last-child').textContent = 'Reading the vapors…';
  setOracleStatus('Brewing your palette…');

  try {
    const response = await fetch('/api/palette', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mood: $('#palette-mood').value.trim(),
        purpose: 'general web interface',
        anchorColor: anchor
      })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'The oracle could not complete this reading.');
    renderOraclePalette(data);
    setOracleStatus('Palette verified by local WCAG checks.');
  } catch (error) {
    setOracleStatus(error.message || 'The Oracle is unavailable. Please try again.', true);
  } finally {
    oracleButton.disabled = false;
    oracleButton.querySelector('span:last-child').textContent = 'Consult the Palette Oracle';
  }
});

/* ==========================================================================
   07. GENERATED PALETTE ACTIONS
   ========================================================================== */

// Send the generated text and background colors into the Contrast Cauldron.
$('#apply-oracle-palette').addEventListener('click', () => {
  if (!currentOraclePalette) return;
  foregroundInput.value = currentOraclePalette.text.slice(1);
  backgroundInput.value = currentOraclePalette.background.slice(1);
  update();
  $('#lab').scrollIntoView({ behavior: 'smooth' });
  showToast('The oracle’s ink and base entered the cauldron.');
});

// Copy the generated palette as reusable CSS custom properties.
$('#copy-oracle-palette').addEventListener('click', async () => {
  if (!currentOraclePalette) return;
  const css = `:root {\n  --color-background: ${currentOraclePalette.background};\n  --color-surface: ${currentOraclePalette.surface};\n  --color-text: ${currentOraclePalette.text};\n  --color-accent: ${currentOraclePalette.accent};\n  --color-button-text: ${currentOraclePalette.buttonText};\n}`;
  try { await navigator.clipboard.writeText(css); showToast('CSS variables copied.'); }
  catch { showToast('Copy failed. Try selecting the colors manually.'); }
});


/* ==========================================================================
   08. FOOTER DIALOGS
   ========================================================================== */

// Footer dialogs
$('#current-year').textContent = new Date().getFullYear();

// Open and close the About and Privacy dialogs.
document.addEventListener('click', (event) => {
  const openButton = event.target.closest('[data-dialog]');
  const closeButton = event.target.closest('[data-close-dialog]');

  if (openButton) {
    const dialog = document.getElementById(openButton.dataset.dialog);
    if (dialog && typeof dialog.showModal === 'function') dialog.showModal();
  }

  if (closeButton) closeButton.closest('dialog')?.close();
});

// Close an open dialog when its backdrop is selected.
document.querySelectorAll('.info-dialog').forEach((dialog) => {
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
});
