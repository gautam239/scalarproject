const fs = require('fs');

class State {
  constructor(path) {
    this.path = path;
    this.data = {};
    this._load();
  }

  _load() {
    try {
      if (fs.existsSync(this.path)) {
        this.data = JSON.parse(fs.readFileSync(this.path, 'utf8'));
      }
    } catch (e) {
      this.data = {};
    }
  }

  getProjectState(project) {
    return this.data[project] || null;
  }

  setProjectState(project, state) {
    this.data[project] = state;
    fs.writeFileSync(this.path, JSON.stringify(this.data, null, 2));
  }
}

module.exports = State;
