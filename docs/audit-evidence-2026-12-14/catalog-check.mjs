import { readFileSync } from "node:fs";

const freeze = JSON.parse(readFileSync("backend/data/export/navigator.json", "utf8"));
const graph = JSON.parse(readFileSync("backend/data/navigator_full_graph.json", "utf8"));
const ids = (arr, key) => new Set((arr || []).map((row) => row[key]));
const prof = ids(freeze.professions, "profession_id");
const prog = ids(freeze.education_programs, "program_id");
const org = ids(freeze.organizations, "organization_id");
const trial = ids(freeze.trials, "trial_id");
const skill = ids(freeze.skills, "skill_id");
const stepIds = ids(freeze.self_guided_steps, "step_id");

function missing(rows, aKey, aSet, bKey, bSet) {
  let broken = 0;
  for (const row of rows || []) {
    if (!aSet.has(row[aKey]) || !bSet.has(row[bKey])) broken += 1;
  }
  return { rows: (rows || []).length, broken };
}

const industry = ids(freeze.industries, "industry_id");
let skillLinks = 0;
let skillBroken = 0;
let programLinks = 0;
let programBroken = 0;
let trialLinks = 0;
let trialBroken = 0;
let industryBroken = 0;
const trialOrgBroken = (freeze.trials || []).filter((row) => row.organization_id && !org.has(row.organization_id)).length;
for (const profession of freeze.professions || []) {
  if (profession.industry_id && !industry.has(profession.industry_id)) industryBroken += 1;
  for (const skillRow of profession.skills || []) {
    skillLinks += 1;
    if (!skill.has(skillRow.skill_id)) skillBroken += 1;
  }
  for (const program of profession.programs || []) {
    programLinks += 1;
    if (!prog.has(program.program_id) || (program.organization_id && !org.has(program.organization_id))) programBroken += 1;
  }
  for (const linkedTrial of profession.trials || []) {
    trialLinks += 1;
    if (!trial.has(linkedTrial.trial_id)) trialBroken += 1;
  }
}

let stepBroken = 0;
for (const row of freeze.profession_first_steps || []) {
  if (!prof.has(row.profession_id) || !stepIds.has(row.step_id)) stepBroken += 1;
}
const programsMissingOrg = (freeze.education_programs || []).filter(
  (program) => program.organization_id && !org.has(program.organization_id),
).length;

const demoSrc = readFileSync("lib/demo-profiles.ts", "utf8");
const names = [...demoSrc.matchAll(/"name": "([^"]+)"/g)].map((match) => match[1]);
const grades = [...demoSrc.matchAll(/"grade": (\d+)/g)].map((match) => Number(match[1]));
const demoIds = [...demoSrc.matchAll(/"id": (\d+)/g)].map((match) => Number(match[1]));
const mock = JSON.parse(readFileSync("backend/data/mock_students_data.json", "utf8"));
const students = Array.isArray(mock) ? mock : mock.students || [];

const graphArrays = {};
for (const [key, value] of Object.entries(graph)) {
  if (Array.isArray(value)) graphArrays[key] = value.length;
}

console.log(JSON.stringify({
  freeze: {
    professions: prof.size,
    programs: prog.size,
    orgs: org.size,
    trials: trial.size,
    skills: skill.size,
    steps: stepIds.size,
  },
  graphArrays,
  links: {
    profession_skill: { rows: skillLinks, broken: skillBroken, expected: freeze.meta.counts.profession_skill },
    program_profession: { rows: programLinks, broken: programBroken, expected: freeze.meta.counts.program_profession },
    trial_profession: { rows: trialLinks, broken: trialBroken, expected: freeze.meta.counts.trial_profession },
    industry: { broken: industryBroken },
    first_steps: { rows: (freeze.profession_first_steps || []).length, broken: stepBroken },
    programsMissingOrg,
    trialOrgBroken,
  },
  demo: {
    count: demoIds.length,
    uniqueIds: new Set(demoIds).size,
    uniqueNames: new Set(names).size,
    grades,
    names,
  },
  mock: {
    type: Array.isArray(mock) ? "array" : Object.keys(mock),
    length: students.length,
    grades: students.slice(0, 20).map((student) => student.grade ?? student.school_grade ?? student.class),
    names: students.slice(0, 20).map((student) => student.name ?? student.student_name),
  },
}, null, 2));
