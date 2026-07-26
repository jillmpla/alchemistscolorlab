/* ==========================================================================
   ALCHEMIST'S COLOR LAB SERVER

   01. Dependencies and server configuration
   02. Middleware
   03. Color and contrast utilities
   04. Palette normalization and validation
   05. OpenAI response parsing
   06. Palette API route
   07. Server startup
   ========================================================================== */

import 'dotenv/config';
import express from 'express';
import OpenAI from 'openai';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/* ==========================================================================
   01. DEPENDENCIES AND SERVER CONFIGURATION
   ========================================================================== */

const app = express();
const port = Number(process.env.PORT) || 3000;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

/* ==========================================================================
   02. MIDDLEWARE
   ========================================================================== */

app.use(express.json({ limit: '10kb' }));
app.use(
  express.static(path.join(__dirname, 'public'), {
    extensions: ['html']
  })
);

/* ==========================================================================
   03. COLOR AND CONTRAST UTILITIES
   ========================================================================== */

const HEX = /^#[0-9A-F]{6}$/i;

// Convert a six-digit hexadecimal color into RGB channel values.
function hexToRgb(hex) {
  const value = Number.parseInt(hex.slice(1), 16);
  return { r: (value >> 16) & 255, g: (value >> 8) & 255, b: value & 255 };
}

// Convert an sRGB channel value into its linear-light equivalent.
function linearize(channel) {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

// Calculate relative luminance using the WCAG channel weights.
function luminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
}

// Calculate the WCAG contrast ratio between two colors.
function contrastRatio(first, second) {
  const a = luminance(first);
  const b = luminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

// Convert RGB channel values back into a normalized hexadecimal color.
function rgbToHex({ r, g, b }) {
  return `#${[r, g, b]
    .map((value) => Math.max(0, Math.min(255, Math.round(value))).toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()}`;
}

// Blend two colors by the supplied interpolation amount.
function mixColors(start, end, amount) {
  const a = hexToRgb(start);
  const b = hexToRgb(end);
  return rgbToHex({
    r: a.r + (b.r - a.r) * amount,
    g: a.g + (b.g - a.g) * amount,
    b: a.b + (b.b - a.b) * amount
  });
}

// Shift a foreground color toward black or white until it reaches the target ratio.
function repairColor(foreground, background, target) {
  if (contrastRatio(foreground, background) >= target) return foreground;

  const black = '#000000';
  const white = '#FFFFFF';
  const destination = contrastRatio(black, background) >= contrastRatio(white, background)
    ? black
    : white;

  let low = 0;
  let high = 1;

  for (let index = 0; index < 28; index += 1) {
    const midpoint = (low + high) / 2;
    const candidate = mixColors(foreground, destination, midpoint);
    if (contrastRatio(candidate, background) >= target) high = midpoint;
    else low = midpoint;
  }

  return mixColors(foreground, destination, high);
}

/* ==========================================================================
   04. PALETTE NORMALIZATION AND VALIDATION
   ========================================================================== */

// Normalize generated values, apply fallbacks, and repair weak color pairings.
function normalizeOrRepairPalette(palette) {
  const fallback = {
    name: 'Potion Master’s Reserve',
    story: 'A polished alchemical palette brewed for clear, readable interfaces.',
    background: '#171023',
    surface: '#2B1B38',
    text: '#FFF4CF',
    accent: '#E2B857',
    buttonText: '#171023'
  };

  const candidate = { ...fallback, ...(palette || {}) };
  const keys = ['background', 'surface', 'text', 'accent', 'buttonText'];

  for (const key of keys) {
    if (!HEX.test(candidate[key] || '')) candidate[key] = fallback[key];
    candidate[key] = candidate[key].toUpperCase();
  }

  candidate.text = repairColor(candidate.text, candidate.background, 4.5);
  candidate.text = repairColor(candidate.text, candidate.surface, 4.5);
  candidate.accent = repairColor(candidate.accent, candidate.background, 3);
  candidate.buttonText = repairColor(candidate.buttonText, candidate.accent, 4.5);

  candidate.name = String(candidate.name || fallback.name).slice(0, 70);
  candidate.story = String(candidate.story || fallback.story).slice(0, 150);

  return candidate;
}

// Confirm that every required palette pairing meets its contrast threshold.
function validatePalette(palette) {
  const normalized = normalizeOrRepairPalette(palette);
  const ratios = {
    textOnBackground: contrastRatio(normalized.text, normalized.background),
    textOnSurface: contrastRatio(normalized.text, normalized.surface),
    accentOnBackground: contrastRatio(normalized.accent, normalized.background),
    buttonTextOnAccent: contrastRatio(normalized.buttonText, normalized.accent)
  };

  const passes = ratios.textOnBackground >= 4.5 &&
    ratios.textOnSurface >= 4.5 &&
    ratios.accentOnBackground >= 3 &&
    ratios.buttonTextOnAccent >= 4.5;

  return passes ? { palette: normalized, ratios } : null;
}

/* ==========================================================================
   05. OPENAI RESPONSE PARSING
   ========================================================================== */

// Remove optional Markdown fencing before parsing the model response as JSON.
function extractJson(text) {
  const cleaned = text.trim().replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  return JSON.parse(cleaned);
}

/* ==========================================================================
   06. PALETTE API ROUTE
   ========================================================================== */

app.post('/api/palette', async (req, res) => {
  if (!process.env.OPENAI_API_KEY) {
    return res.status(503).json({ error: 'OPENAI_API_KEY is missing from the server environment.' });
  }

  const mood = String(req.body?.mood || '').trim().slice(0, 220);
  const purpose = String(req.body?.purpose || 'general web interface').trim().slice(0, 80);
  const anchorColor = String(req.body?.anchorColor || '').trim().toUpperCase();
  if (!mood) return res.status(400).json({ error: 'Describe the palette mood first.' });
  if (anchorColor && !HEX.test(anchorColor)) {
    return res.status(400).json({ error: 'The anchor color must be a six-digit hex value.' });
  }

  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const instructions = `You are the Palette Oracle in a whimsical medieval alchemy laboratory. Create imaginative but practical web-interface palettes. Return JSON only—no markdown—with exactly these keys: name, story, background, surface, text, accent, buttonText. All colors must be six-digit hexadecimal strings beginning with #. The story must be one sentence under 150 characters. The palette must aim for: text/background >= 4.5:1; text/surface >= 4.5:1; accent/background >= 3:1; buttonText/accent >= 4.5:1. Do not claim compliance; the application validates the math independently.`;

  try {
    let lastFailure = null;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const response = await client.responses.create({
        model: process.env.OPENAI_MODEL || 'gpt-4.1-mini',
        instructions,
        input: `Mood: ${mood}\nPurpose: ${purpose}\nPreferred anchor ingredient: ${anchorColor || 'none'}\nAttempt ${attempt + 1}: make every required pairing comfortably exceed its threshold.`,
        max_output_tokens: 350
      });

      try {
        const parsed = extractJson(response.output_text);
        const valid = validatePalette(parsed);
        if (valid) return res.json(valid);
        lastFailure = 'The generated colors did not pass local contrast validation.';
      } catch {
        lastFailure = 'The model returned an unreadable recipe.';
      }
    }
    const fallback = validatePalette({
      name: 'Potion Master’s Reserve',
      story: `A dependable accessible palette inspired by ${mood}.`,
      background: '#171023',
      surface: '#2B1B38',
      text: '#FFF4CF',
      accent: anchorColor || '#E2B857',
      buttonText: '#171023'
    });
    return res.json(fallback);
  } catch (error) {
    console.error('OpenAI palette error:', error);
    const message = error?.status === 401 ? 'The OpenAI API key was rejected.' : 'The OpenAI request failed.';
    return res.status(502).json({ error: message });
  }
});

/* ==========================================================================
   07. SERVER STARTUP
   ========================================================================== */

app.listen(port, () => {
  console.log(`Alchemist's Color Lab is open at http://localhost:${port}`);
});
