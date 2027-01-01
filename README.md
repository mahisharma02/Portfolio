# My Engineering World

An interactive, original 3D engineering portfolio for Mahi.

**Portfolio:** https://mahi-engineering-portfolio.vercel.app

## Explore the studio

- Desktop workstation: projects and case studies
- Bookshelf: technical skills
- Framed certificates: experience and education
- Globe: interactive engineering simulations
- Laptop table: coding and developer terminal
- Whiteboard: system architecture
- Rotary telephone and round side table: contact and professional profiles

Use the camera controls to rotate or zoom. The lighting toggle offers dark studio and daylight modes. Quick Portfolio gives a compact, recruiter-friendly text view. The room is rendered in real time using original procedural 3D geometry, native WebGL and GLSL, with no room images or external model assets.

## File structure

```text
Portfolio/
├── index.html         # Page structure
├── style.css          # Layout, typography, themes and responsive design
├── scene.js           # 3D geometry, materials, lighting, camera and picking
├── portfolio.js       # Section rendering, navigation, project filters
├── data-loader.js     # Fetches and validates the JSON files
├── demos.js           # Interactive demonstration behavior
├── data/
│   ├── profile.json   # Name, headline, About and recruiter introduction
│   ├── projects.json  # Projects, case studies, tech stacks, system workflows
│   ├── skills.json    # Technical skill groups
│   ├── experience.json# Internships, institutional work and project references
│   ├── education.json # Education entries
│   ├── contact.json   # Professional links
│   └── demos.json     # Demonstration labels, thresholds and routing data
└── README.md          # Documentation
```

## Updating content

Edit the corresponding file in `data/`. The browser fetches the JSON files when the page opens. Projects, category filters, project detail panels, the Quick Portfolio and system architecture are generated from the same project data. No HTML, JavaScript or CSS edits are required for normal content changes.

### Add a project

Open [data/projects.json](data/projects.json). Add an object to the existing array, separated from the previous object by a comma. Example (replace the sample text with actual project information):

```json
{
  "id": "my-new-project",
  "name": "My New Project",
  "category": "Full-stack",
  "tech": ["JavaScript", "PostgreSQL"],
  "summary": "A short description of the project.",
  "problem": "The problem this project solves.",
  "solution": "How the solution works.",
  "flow": ["Input", "Processing", "Output"],
  "repo": "my-new-project",
  "tone": "teal"
}
```

- Required: a unique `id` (letters, numbers, hyphens or underscores), `name`, `category`, `tech` and `summary`.
- Optional: `problem`, `solution`, `flow`, `repo`, `demo` (live HTTPS URL), `tone`, `sim` (existing demo ID) and `private` (true for institutional source code).
- `repo` can be the repository name on the GitHub account in contact.json, or a complete HTTP(S) repository URL.
- `category` automatically appears as a project filter; `flow` also populates the whiteboard's system architecture.
- Available tones: emerald, cyan, blue, indigo, rose, teal, amber, green, orange, slate. If omitted, the default tone is cyan.

### Other content

| File | What to edit |
|---|---|
| [profile.json](data/profile.json) | Name, studio headline, quick-view headline/meta, About paragraphs, About subtitle and terminal username |
| [skills.json](data/skills.json) | Add an object with a `name` and an `items` array |
| [experience.json](data/experience.json) | Add a `period`, `title`, `paragraphs` array, optional `tech`, `highlight`, and `projectId` referencing a project |
| [education.json](data/education.json) | Add an `institution`, `degree` and optional `detail` |
| [contact.json](data/contact.json) | Add a unique `id`, `label`, HTTP(S) `url`, optional `detail` and `header: true` to display in the header/Quick Portfolio |
| [demos.json](data/demos.json) | Configure existing simulation types: bin-assignment, appeal-routing, premise-validation |

New projects do not need a demo. A new simulation **type** requires implementation in demos.js; new configurations of existing types can be added in demos.json. The simulated workflows use fictional data and do not connect to production systems.

Keep valid JSON: use double quotes, put commas between objects, and avoid trailing commas and comments. Never include passwords, private credentials, confidential records or sensitive institutional data in these public files. Missing or malformed files show a section-level loading/error message and do not prevent the remaining sections from loading.

## Run locally

From the repository root:

```sh
python -m http.server 8000
```

Open http://localhost:8000. Use a local HTTP server rather than double-clicking index.html, because the browser must fetch the JSON files.

This is a dependency-free static website: HTML, CSS, JavaScript, native WebGL and GLSL. No npm installation, build step or backend is required. Push changes to the connected main branch and Vercel will deploy the updated content.

## Accessibility

Keyboard navigation, reduced-motion support, camera controls and a text-only Quick Portfolio are available.
