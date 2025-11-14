function toPlainText(v) {
    if (!v) return '';
    if (typeof v === 'string') return stripHtml(v);
    if (typeof v === 'object') {
      if (v.content) return extractFromAjs(v);
      if (v.value) return stripHtml(v.value);
      return JSON.stringify(v);
    }
    return String(v);
  }
  
  function extractFromAjs(n) {
    if (!n) return '';
    if (typeof n === 'string') return n;
    if (Array.isArray(n)) return n.map(extractFromAjs).join('');
    let out = '';
    if (n.text) out += n.text;
    if (n.value) out += n.value;
    if (n.content) out += n.content.map(extractFromAjs).join('');
    return out;
  }
  
  function stripHtml(h) {
    return h.replace(/<\/?[^>]+>/g, '').replace(/\r\n|\r/g, '\n').trim();
  }
  
  module.exports = { toPlainText, extractFromAjs, stripHtml };
  