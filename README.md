# My Engineering World

An interactive software engineering portfolio for **Mahi**, presented as an original 3D developer studio. Visitors can explore the room and click its physical objects to discover projects, technical skills, professional experience, engineering demonstrations, system architectures, developer profiles, and contact information.

**Portfolio:** https://mahi-engineering-portfolio.vercel.app

**LinkedIn:** https://www.linkedin.com/in/mahi-sharma-01110a372/

I am a third-year B.Tech Computer Science and Engineering student at South Asian University, an aspiring software engineer and AI/ML enthusiast, and a former summer intern at IIT Delhi (June–July 2026).

## Interaction guide

- Click the desktop computer to explore the six project case studies.
- Click the bookshelf to view technical skills.
- Click the framed certificates to discover experience, including the IIT Delhi CRDT internship (June–July 2026).
- Click the globe for interactive engineering demonstrations.
- Click the laptop for coding information and terminal commands.
- Click the whiteboard for system architecture.
- Click the rotary telephone on its own round side table to find professional profiles.
- Drag to orbit, scroll or use the camera controls to zoom, and use the lighting toggle to change ambiance.
- Choose Quick Portfolio for a compact, text-first recruiter-friendly view.

The virtual room has original procedural 3D models, perspective camera controls, soft shadow mapping, natural walnut, warm plaster and brushed metal materials, mathematically generated foliage, projected sunlight, subtle violet accent lighting, and direct-object picking. The studio uses no background image, rendered photograph, or downloaded texture. No floating section labels obstruct the environment.

## Technology

- HTML5, CSS3, JavaScript
- Native WebGL (GLSL shaders)
- Responsive design, keyboard access, reduced-motion support
- Dependency-free static deployment

## Run locally

Open a terminal in the folder containing `index.html`, then run:

```sh
python -m http.server 8000
```

Open http://localhost:8000. The repository is a static website and requires no installation or build step.

The source is compatible with GitHub Pages, Vercel, Netlify, or any static host. For GitHub Pages choose the root of the main branch as the publishing source.

## Projects

- Smart Dhalao Driver App
- SUDS Administration Portal
- SAU Research & Development Portal
- MediKiosk
- University Appeal Management App (200+ users)
- PremiseGuard

The project descriptions summarize Mahi’s projects and system designs; the interactive examples use fictional data and do not perform production operations. Institutional source code and private credentials are not included.

## Files

- `index.html`: application structure
- `style.css`: responsive visual styling
- `scene.js`: WebGL rendering, original geometry, materials, lighting, cameras, and click picking
- `portfolio.js`: portfolio data, navigation, case studies and demonstrations
