import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const data = JSON.parse(await readFile(new URL("../data/candidate_error_data.json", import.meta.url), "utf8"));
const cohort = await readFile(new URL("../data/candidate_error_cohort.csv", import.meta.url), "utf8");

for (const asset of ["shared/submission-evidence.js", "data/candidate-error-data.js", "src/main.js"]) {
  if (!html.includes(asset)) throw new Error(`Missing browser asset reference: ${asset}`);
}
if (data.summary.candidateRows !== 1978 || data.candidates.length !== 1978) {
  throw new Error("Expected the complete 1,978-row Candidate cohort.");
}
if (cohort.trim().split("\n").length !== 1979) throw new Error("Candidate CSV row count drifted.");
if (data.summary.candidateCorrect + data.summary.candidateErrors !== data.summary.candidateRows) {
  throw new Error("Candidate outcome counts do not reconcile.");
}

console.log("Candidate evidence verified: 1,978 held-out Candidate rows.");
