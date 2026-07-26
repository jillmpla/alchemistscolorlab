# 🧪 Alchemist's Color Lab

**Color Alchemy for Everyone**

A WCAG 2.2 color contrast checker and AI-assisted palette generator that helps designers and developers create clearer, more accessible color combinations.

---

## 🌐 Check It Out Live

Visit **[alchemistscolorlab.xyz](https://alchemistscolorlab.xyz)**

---

## ✨ What It Does

### 🔮 The Contrast Cauldron

- Tests foreground and background colors in real time
- Accepts color-picker and hexadecimal input
- Calculates the WCAG contrast ratio
- Shows AA and AAA pass/fail results for text, interface controls, and graphics
- Displays the selected colors in a live interface preview
- Suggests a repaired foreground color when contrast is too low

### 🌙 The Palette Oracle

- Generates interface palettes from a written mood or design idea
- Supports an optional anchor color
- Creates background, surface, text, accent, and button-text colors
- Validates generated colors with local WCAG contrast calculations
- Repairs weak color pairings before displaying the palette
- Provides a live interface preview
- Copies the palette as CSS variables
- Sends selected colors directly to the Contrast Cauldron for additional testing

### 📖 The Codex

- Summarizes important WCAG color and contrast guidance
- Covers normal text, large text, controls, graphics, focus visibility, and non-color communication
- Displays the WCAG contrast-ratio formula
- Links to the official W3C WCAG overview

---

## 🪄 How to Use It

### Check a Color Combination

1. Open **The Contrast Cauldron**.
2. Choose an ink color and a background color with the color pickers, or enter six-digit hexadecimal values.
3. Review the live contrast ratio and WCAG results.
4. Use **Swap ingredients** to reverse the foreground and background.
5. Select **Repair this brew** when a suggested contrast adjustment is available.

### Generate an Accessible Palette

1. Open **The Palette Oracle**.
2. Describe the mood or visual style you want.
3. Optionally enable **Use an anchor color** and enter a preferred color.
4. Select **Consult the Palette Oracle**.
5. Review the generated colors, live preview, and verified contrast ratios.
6. Copy the CSS variables or pour the palette into the Contrast Cauldron for further testing.

### Review WCAG Guidance

Open **The Codex** for a quick reference to common WCAG color and contrast requirements.

---

## 💻 Use the Repository

### Requirements

- Node.js 20 or newer
- npm
- An OpenAI API key for the Palette Oracle

### Local Setup

1. Clone the repository:

   ```bash
   git clone https://github.com/jillmpla/alchemistscolorlab.git
   cd alchemistscolorlab
   ```

2. Install the dependencies:

   ```bash
   npm install
   ```

3. Copy the example environment file:

   ```bash
   cp .env.example .env
   ```

   On Windows PowerShell:

   ```powershell
   Copy-Item .env.example .env
   ```

4. Add your OpenAI API key to `.env`:

   ```env
   OPENAI_API_KEY=your_key_here
   ```

   You may also set an optional model or port:

   ```env
   OPENAI_MODEL=gpt-5.4-mini
   PORT=3000
   ```

5. Start the development server:

   ```bash
   npm run dev
   ```

6. Open `http://localhost:3000` in your browser.

---

### Main Project Files

```text
public/
├── index.html      Main page structure
├── styles.css      Responsive layout, theme, and animations
├── app.js          Contrast checker and Palette Oracle interface logic
server.js           Express server, OpenAI request, and palette validation
.env.example        Environment-variable template
```

---

## 🎨 UI/UX

The interface combines a fantasy alchemy theme with a clear, practical workflow.

- Distinct navigation for the Cauldron, Oracle, and Codex
- Immediate visual feedback when colors change
- Clear labels and plain-language explanations
- Live previews that show colors in a realistic interface
- Consistent spacing and visual hierarchy
- Responsive layouts for desktop, tablet, and mobile
- Decorative SVG illustrations, parchment panels, glowing accents, and medieval dividers

---

## ♿ Accessibility

Accessibility is built into both the tool's purpose and its interface.

- WCAG 2.2 contrast calculations and guidance
- Semantic HTML landmarks and heading structure
- Keyboard-accessible navigation and controls
- Skip link for direct access to the main content
- Visible keyboard focus indicators
- Properly associated form labels and instructions
- ARIA live regions for validation, results, and status messages
- Text and symbols that support color-based feedback
- Reduced-motion support
- Responsive content that remains usable on narrow screens
- Noninteractive preview elements that don't behave like clickable controls
- Server-side validation that checks and repairs AI-generated palette pairings

---

## 🛠️ Built With

- HTML5
- CSS3
- JavaScript
- Node.js
- Express
- OpenAI API
- SVG illustrations and animation
- WCAG 2.2 contrast calculations

---

## 🔒 Privacy

Manual contrast checks happen in the browser and do not collect personal information.

When the Palette Oracle is used, the palette description and optional anchor color are sent to the server and an AI service to generate the palette. The server independently validates and repairs the generated colors using WCAG contrast calculations before returning the palette to the browser.

---

## 📄 License

See [`LICENSE.txt`](./LICENSE.txt) for the full license terms.

---

## ⭐ Support the Project

If you find **Alchemist's Color Lab** useful, consider giving the repository a star.
