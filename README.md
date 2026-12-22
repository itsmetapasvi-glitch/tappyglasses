# Tappy

A one-page site for a pair of AI glasses you tap. React, Vite, Tailwind and shadcn, built around a set of paintings.

## Run it

```
npm install
npm run dev
```

`npm run build` writes the finished site to `dist/`.

## Where things are

| To change | Open |
| --- | --- |
| The paintings | `public/art/` (each has a full and a `-small` version) |
| Which painting goes where | `src/lib/pictures.ts` |
| Camera moves in the opening story, questions and answers | `src/components/story.tsx` |
| Water movement and ripples | `src/lib/painting.ts` |
| Frame colours in the picker | `src/lib/finishes.ts` |
| Type, colours, spacing | `src/index.css` (tokens at the top) |
| Words in a section | the matching file in `src/components/` |

## Before you publish

- **Reserve form:** `reserve()` in `src/components/build.tsx` only pretends to send. Connect it to your own list.
- **Product facts:** the name, prices, answers and claims are invented for this concept.
- **Paintings:** made with an AI image tool from reference art. Check that you may use them commercially.

## How the motion fits together

GSAP's ticker is the clock for scrolling and the paintings. It drives Lenis, and Lenis updates ScrollTrigger. One painting stays on screen for the first three sections while the view moves in and out. StringTune reads the scroll position but never controls it. It runs the magnetic button, the privacy text that lights up as you scroll, and the footer shift.

With Reduce Motion on, the water, ripples and camera moves stop. Without WebGL, the same paintings show as plain images.

## StringTune DevTools

The access token is in `.env.local`, which git ignores. Open `http://localhost:5173/?devtools` while developing. Neither the tools nor the token go into the build.

## Credits

- Paintings: supplied by the site owner
- Ripple maths: adapted from the Ripple component in Canvas UI
- Glass: Aurel Liquid Glass Kit (HorizonX), in `src/vendor/`
- Fonts and reveal timing: Dusk Website Kit (HorizonX). Newsreader and Hanken Grotesk are under the SIL Open Font License; the licence texts are in `src/fonts/`
- 17px body, pill buttons and press behaviour: your `apple.design.md`
- Privacy text effect: after "Text w/ Progress" in the StringTune Skill Hub
- Frame picker structure: [Animated Color Selector](https://21st.dev/@starc007/components/color-selector) on 21st.dev
- Studied on Arche for pacing and layout: Truffle, Plasma, Sunflower
- Libraries: GSAP, Lenis, StringTune, Base UI, Lucide
