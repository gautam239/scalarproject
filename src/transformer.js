const { toPlainText } = require('./utils');

function transformIssue(raw) {
  try {
    const f = raw.fields || {};
    const title = f.summary || '';
    const desc = toPlainText(f.description) || '';
    const comments = (f.comment && f.comment.comments || []).map(c => ({
      id: c.id,
      author: (c.author && (c.author.displayName || c.author.name)) || 'unknown',
      body: toPlainText(c.body) || '',
      created: c.created
    }));
    const labels = f.labels || [];
    const reporter = f.reporter ? (f.reporter.displayName || f.reporter.name) : null;
    const assignee = f.assignee ? (f.assignee.displayName || f.assignee.name) : null;

    const summary = `${title} — ${desc.slice(0, 300)}${desc.length > 300 ? '...' : ''}`;
    const classification = deriveClassification(labels, f.priority && f.priority.name);
    const qna = generateQnA(title, desc, comments);

    return {
      id: raw.id,
      key: raw.key,
      project: f.project && f.project.key,
      title,
      status: f.status && f.status.name,
      priority: f.priority && f.priority.name,
      reporter,
      assignee,
      labels,
      created: f.created,
      updated: f.updated,
      description: desc,
      comments,
      derived: { summary, classification, qna }
    };
  } catch (_) {
    return null;
  }
}

function deriveClassification(labels = [], priority = null) {
  const l = labels.map(s => s.toLowerCase());
  if (l.includes('bug') || l.includes('defect') || (priority && priority.toLowerCase() === 'blocker')) return 'bug';
  if (l.includes('feature') || l.includes('enhancement')) return 'feature';
  if (l.includes('docs') || l.includes('documentation')) return 'documentation';
  return 'other';
}

function generateQnA(title, desc, comments) {
  const q = [];
  if (desc) {
    const first = desc.split('\n').find(Boolean) || desc.slice(0, 120);
    q.push({ q: 'What is the goal of this issue?', a: first });
    if (/repro/i.test(desc)) q.push({ q: 'How to reproduce the issue?', a: desc.slice(0, 300) });
  }
  if (comments && comments.length > 0) {
    q.push({ q: `What did ${comments[0].author} add?`, a: comments[0].body.slice(0, 300) });
  }
  return q;
}

module.exports = { transformIssue };
