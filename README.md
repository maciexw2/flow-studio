<div align="center">
  <img src="public/justflow-logo.png" alt="Just Flow logo" width="72">

  <h1>Just Flow</h1>
  <p>A visual editor for building and running local AI workflows with Ollama.</p>
  <p><a href="#quick-start">Quick start</a> · <a href="#screenshots">Screenshots</a> · <a href="https://discord.gg/JW6aVd8Tqy">Join our Discord</a></p>
</div>

## What you can build

Just Flow connects text or JSON input, data transformations, and configurable AI prompts on a visual canvas. Each AI step runs through a downloaded Ollama model and returns structured JSON.

The included **AI Support Triage** workflow turns a customer message into a category, priority, summary, and draft reply. Review and copy the draft or download the full JSON result. You can adapt the same workflow to summarize notes or extract fields by editing the AI step's instructions.

Workflows run on demand. Save them in your browser or move them between installations using JSON export and import.

## Screenshots

### Workflow editor

![Just Flow workspace with the sidebar, toolbar, and a three-step AI workflow](docs/screenshots/workflow-editor.jpg)

### Run panel

![Just Flow run dialog with an example customer support message](docs/screenshots/run-workflow.jpg)

## Quick start

Install Node.js 22.12 or newer, pnpm, and Ollama. With Ollama running, execute these commands from the project directory:

```bash
ollama pull qwen2.5:1.5b
pnpm install --frozen-lockfile
pnpm dev --host localhost
```

Open [localhost:8443](http://localhost:8443/).

1. Select **AI Support Triage** in the sidebar.
2. Select **Run**, paste a message, then choose **Run locally**.
3. Review the draft, select **Copy draft**, or download the output as JSON.

To use another downloaded model, select **AI Prompt** on the canvas and open its settings. Use **Export** to save the workflow definition and **Import workflow** to open it again later.

## Development

Just Flow uses React, TypeScript, Vite, and Tailwind CSS. Components live in `src/components/`, workflow execution in `src/json-workflow.ts`, and the Ollama client in `src/ollama.ts`.

```bash
pnpm exec tsc --noEmit
pnpm build
```

## Community

For questions, feedback, or help running the project, [join our Discord](https://discord.gg/JW6aVd8Tqy).

© 2026 [maciexw2](https://github.com/maciexw2) · Discord `maciexw2`
