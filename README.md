# jameswright.dev

James Wright's portfolio. The landing page opens on a chessboard you can play against Apex, his C++ chess engine, compiled to WebAssembly and running in the tab. Scrolling runs a short film that ends in a working terminal, and the rest of the page is an ordinary, crawlable portfolio: projects, experience, skills and contact.

The name, the pitch and the links are in the HTML and visible on the first frame. Nothing is gated behind the intro.

## Stack

- Next.js 16 App Router
- React 19
- TypeScript
- Tailwind CSS v4
- three.js
- lucide-react

## Key surfaces

- `src/components/StaticSite.tsx` renders the page: the intro, then the server-rendered portfolio sections.
- `src/components/hero/DeskHero.tsx` is the intro's shell (name, pitch, links, terminal). `desk-scene.ts` holds the 3D scene and loads after first paint.
- `src/components/hero/ApexTerminal.tsx` is the terminal. Every command is also a button.
- `src/lib/apex.ts` loads the engine (`public/engine/apex.wasm`); `src/lib/chess-rules.ts` is the move generator the board uses.
- `/story` is a separate scroll-scrubbed chess film; `/projects` lists every project with a case study each.
- Metadata routes provide sitemap, robots, manifest, Open Graph, Twitter card, favicon, and JSON-LD support.

The intro has three forms: the scroll film; a single screen with the board and the terminal below it for visitors who prefer reduced motion; and the copy plus the terminal where WebGL is unavailable. Without JavaScript the copy renders as a plain block.

## Local development

```bash
npm run dev
```

Open `http://localhost:3000`.

## Validation

```bash
npm run lint
npm run build
```

## Credits

The chess pieces (`public/models/knight.glb`, `public/models/chess-set.glb`) are from "A Beautiful Game", a Khronos glTF sample asset: original model © 2020 ASWF (MaterialX Project), glTF conversion © 2022 Ed Mackey, licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The set file is reduced in detail for the web.
