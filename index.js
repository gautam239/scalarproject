const fs = require('fs');
const minimist = require('minimist');
const mkdirp = require('mkdirp');
const Scraper = require('./src/scraper');
const State = require('./src/state');

async function main() {
  const argv = minimist(process.argv.slice(2));
  const cfgPath = argv.config || 'config.json';
  if (!fs.existsSync(cfgPath)) process.exit(1);
  const config = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
  mkdirp.sync(config.outputDir || './output');

  if (argv.projects) config.projects = argv.projects.split(',').map(s => s.trim());

  if (!Array.isArray(config.projects) || config.projects.length === 0) process.exit(1);

  const auth = process.env.JIRA_USERNAME && process.env.JIRA_API_TOKEN
    ? { username: process.env.JIRA_USERNAME, token: process.env.JIRA_API_TOKEN }
    : null;

  const state = new State(config.stateFile || './state.json');
  const scraper = new Scraper({ config, state, auth });

  for (const project of config.projects.slice(0, 3)) {
    try {
      await scraper.scrapeProject(project);
    } catch (err) {}
  }
}

main();
