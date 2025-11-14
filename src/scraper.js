const fs = require('fs');
const path = require('path');
const mkdirp = require('mkdirp');
const { makeRequest } = require('./httpClient');
const { transformIssue } = require('./transformer');

class Scraper {
  constructor({ config, state, auth }) {
    this.config = config;
    this.state = state;
    this.auth = auth;
    this.baseUrl = 'https://issues.apache.org/jira/rest/api/2/search';
    this.max = Math.min(config.maxResultsPerRequest || 50, 100);
    mkdirp.sync(config.outputDir);
  }

  async scrapeProject(project) {
    const st = this.state.getProjectState(project) || { startAt: 0, done: false };
    if (st.done) return;
    let start = st.startAt || 0;
    const jql = `project = ${project}` + (this.config.jqlExtra ? ` AND ${this.config.jqlExtra}` : '') + ' ORDER BY created ASC';
    const out = fs.createWriteStream(path.join(this.config.outputDir, `${project}.jsonl`), { flags: start === 0 ? 'w' : 'a' });

    let total = null;

    while (true) {
      const params = {
        jql,
        startAt: start,
        maxResults: this.max,
        fields: 'summary,description,comment,labels,status,priority,assignee,reporter,created,updated,project'
      };

      const headers = {
        'User-Agent': this.config.userAgent,
        Accept: 'application/json'
      };

      const req = { url: this.baseUrl, method: 'GET', params, headers };
      if (this.auth) req.auth = { username: this.auth.username, password: this.auth.token };

      const res = await makeRequest(req, { retries: 6, timeoutMs: 60000 });
      if (!res || res.status >= 400) break;

      const body = res.data || {};
      if (total === null) total = body.total || 0;
      const issues = body.issues || [];
      if (issues.length === 0) {
        this.state.setProjectState(project, { startAt: start, done: true, total });
        break;
      }

      for (const raw of issues) {
        const obj = transformIssue(raw);
        if (obj) out.write(JSON.stringify(obj) + '\n');
      }

      start += issues.length;
      this.state.setProjectState(project, { startAt: start, done: false, total });

      if (start >= total) {
        this.state.setProjectState(project, { startAt: start, done: true, total });
        break;
      }

      await new Promise(r => setTimeout(r, 500));
    }

    out.end();
  }
}

module.exports = Scraper;
