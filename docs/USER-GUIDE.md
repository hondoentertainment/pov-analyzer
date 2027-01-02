# User guide

## What POV Analyzer does

You give it prose and a **target point of view** (POV). It returns:

- A short **overview** of how well the draft matches that POV.
- A **line-by-line table**: original line, status (`ok` / `issue` / `suggestion`), notes, and sometimes a **suggested rewrite** for that line only.

Inference runs on your computer through **Ollama** (when available). If Ollama is down or errors, you still get a **heuristic** pass based on pronouns and simple patterns (less nuanced). If there is no server at all, the page runs that same pass itself and says **Browser mode**.

## Getting a review

1. Start **Ollama** and ensure your model is pulled (e.g. `ollama pull llama3.2`).
2. Run the app (`npm run dev`) and open **http://localhost:5173** (or `npm start` → **http://127.0.0.1:8787**).
3. **Paste** text or **upload** `.txt`, `.md`, or `.docx`.
4. Choose **Desired POV** from the dropdown.
5. Optionally add **Custom POV / house rules** (e.g. “single close third on Dana only”, “present tense”).
6. **Built-in rules: ignore words inside quoted dialogue** (on by default) — skips words inside straight, curly, **« guillemet »**, or **German „low“ / “high”** quoted spans in the **heuristic** layer only (when Ollama fails or is offline).
7. Click **Run line-by-line review**. Long works show **section progress**; use **Cancel** or **Esc** to stop an in-flight run.

Draft text, POV, guidelines, and some toggles are saved in **local storage** automatically. Use **Clear saved draft** to reset.

## POV presets

| Preset | Meaning (short) |
|--------|------------------|
| First person | Narrator as **I/we**; avoid unexplained others’ private thoughts |
| Second person | **You** as protagonist; keep “you/your” consistent |
| Third limited | One viewpoint per scene; no head-hopping |
| Third omniscient | Narrator may access multiple minds / wider knowledge |
| Third objective | Observable behavior and dialogue only; no unspoken thoughts |

The model uses richer definitions internally; your **custom guidelines** override or refine edge cases.

## Reading results

- **Flagged** (default table view): lines marked issue or suggestion.
- **Issues** / **Suggestions**: narrow the list.
- **Everything**: full manuscript table including OK lines.
- **OK lines** collapsible: when you are not on Everything, OK lines may be grouped below for faster scanning.

## Scene map and fixing lines

The **scene map** sits above the table. Each block is a line, coloured by person, and a bar underneath marks a flagged one. Tense comes from common verbs, so it can be wrong in a short scene.

Use **Edit this line** to change a line beside its note. The change goes into your draft, and **Save draft** downloads it. If you edit the draft itself, run the review again first.

## Export

**Export Markdown** and **Export CSV** default to the **full** review (all lines). Turn on **Exports use visible rows only** to export only what the current table filter shows (filenames `pov-review-filtered.*`).

**Suggested rewrites** exports a Markdown file with **original vs suggested** pairs for every line that has a model suggestion—handy for diffing in an editor.

## Keyboard shortcuts

| Shortcut | Action |
|----------|--------|
| **Ctrl+Enter** (in main text box) | Run review |
| **Alt+1** … **Alt+4** (when not typing in a field) | Filters: Flagged / Issues / Suggestions / Everything |
| **Alt+N** (when not typing in a field) | Jump to **next** issue or suggestion row in the current table (wraps to top) |
| **Esc** | Cancel in-flight review |

Open **First time here? Quick start** in the header for a short onboarding checklist.

## Tips for long drafts

- The **heuristic** layer only recognizes **English** pronouns (`I`, `she`, `they`, …). Quoted-dialogue stripping still works for **„German-style“** quote marks around any text; use **Ollama** for nuanced non-English POV checks.
- Very long works are reviewed in **sections** (see Overview for section count). If timeouts occur, lower `OLLAMA_CHUNK_LINES` or use a faster model.
- If JSON errors appear often, try a more instruction-following model or reduce chunk size.

## Privacy reminder

Text goes to your **local API** and **Ollama** only with the default stack. See [SECURITY-AND-PRIVACY.md](./SECURITY-AND-PRIVACY.md).
