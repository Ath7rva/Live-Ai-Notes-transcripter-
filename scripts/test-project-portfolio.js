const fs = require('fs');
const path = require('path');
const mammoth = require('mammoth');
const portfolio = require('../src/shared/project-portfolio');

async function readNotes(filePath) {
  if (!filePath) {
    throw new Error('Pass a .docx or text notes path to test the project portfolio.');
  }
  if (path.extname(filePath).toLowerCase() === '.docx') {
    return (await mammoth.extractRawText({ path: filePath })).value;
  }
  return fs.readFileSync(filePath, 'utf8');
}

async function run() {
  const filePath = process.argv[2];
  const notes = await readNotes(filePath);
  const projects = portfolio.parseProjectPortfolio(notes);
  assert(projects.length >= 2, `Expected multiple projects, found ${projects.length}.`);

  const all = portfolio.planProjectQuestion('Tell me about your projects', projects);
  assert(all?.type === 'all', 'Plural project question did not select all projects.');
  assert(all.projects.length === projects.length, 'Plural project question lost projects.');

  const strongest = portfolio.planProjectQuestion('Tell me about your project', projects);
  assert(strongest?.type === 'strongest', 'Singular project question did not select one project.');
  assert(strongest.projects[0].strongest, 'Singular project question did not select the strongest project.');

  const react = portfolio.planProjectQuestion('Where did you use React?', projects);
  assert(react?.type === 'technology-usage', 'React usage question was not detected.');
  assert(react.projects.length >= 2, 'React usage did not search across projects.');

  const meta = portfolio.planProjectQuestion('Explain project architecture', projects);
  assert(meta === null, 'Project architecture was incorrectly treated as a portfolio overview.');

  for (const project of projects) {
    const words = portfolio.countWords(portfolio.buildProjectOverviewSection(project));
    assert(words >= 40 && words <= 60, `${project.name} overview has ${words} words.`);
  }

  console.log(`Project portfolio test passed for ${projects.length} projects.`);
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

run().catch((error) => {
  console.error(error?.stack || error);
  process.exit(1);
});
