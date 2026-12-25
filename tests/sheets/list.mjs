// The list that goes with the pictures: every sheet, its states and its component.
import { ELSEWHERE } from "./covered.mjs";

export function list(sheets, pages) {
  const states = sheets.reduce((n, s) => n + s.states.length, 0);
  const cell = (text) => text.replaceAll("|", "\\|");
  return `# Every sheet and its buttons

${sheets.length} sheets, dialogs, wizards and forms in ${states} states, on a phone 390 px wide, with sample data only.
Made by \`tests/e2e/sheets.mjs\`, which also checks the button rules (ADR 0192) on each of them.

${pages.map((p) => `![Sheets](${p})`).join("\n\n")}

## The list

| Sheet | States | Component (\`ui/src/lib/\`) |
| --- | --- | --- |
${sheets.map((s) => `| ${cell(s.name)} | ${cell(s.states.map(({ state }) => state).join("; "))} | \`${s.of.split(", ").join("`, `")}\` |`).join("\n")}

## Components without a picture of their own

| Component | Why |
| --- | --- |
${Object.entries(ELSEWHERE)
  .map(([file, why]) => `| \`${file}\` | ${cell(why)} |`)
  .join("\n")}
`;
}
