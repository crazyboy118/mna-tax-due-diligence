const AuditLog = require('../models/AuditLog');
const Document = require('../models/Document');
const ChecklistItem = require('../models/ChecklistItem');
const Liability = require('../models/Liability');

const KIND = {
  documents: { model: Document, field: 'originalName', entity: 'Document' },
  checklist: { model: ChecklistItem, field: 'title', entity: 'Checklist item' },
  liabilities: { model: Liability, field: 'title', entity: 'Liability' },
};
const short = (v) => String(v ?? '').slice(0, 60);

// Logs every successful create / update / delete. It never blocks or breaks the request.
module.exports = async (req, res, next) => {
  if (!['POST', 'PUT', 'DELETE'].includes(req.method)) return next();
  const seg = req.originalUrl.split('?')[0].split('/').filter(Boolean); // api, deals, :id, kind, :itemId
  const kind = KIND[seg[3]];
  if (seg[5] === 'analyze') return next();
  // For deletes, remember the name before the item is gone
  let deletedName = null;
  try {
    if (req.method === 'DELETE' && kind && seg[4]) {
      const item = await kind.model.findById(seg[4]).select(kind.field); 
      deletedName = item ? item[kind.field] : null;
    }
  } catch { /* ignore */ }

  const send = res.json.bind(res);
  res.json = (body) => { res.locals.auditBody = body; return send(body); };

  res.on('finish', async () => {
    try {
      if (res.statusCode >= 400 || !req.user) return;
      const body = res.locals.auditBody || {};
      let verb = { POST: 'created', PUT: 'updated', DELETE: 'deleted' }[req.method];
      let entity, name, summary;
      let deal = req.deal?._id;
      let dealName = req.deal?.name;

      if (seg[1] === 'auth') {
        entity = 'User';
        name = body.name;
        verb = 'updated';
        summary = `Changed ${body.name || 'a user'}'s role to ${body.role}`;
      } else {
        entity = kind ? kind.entity : 'Deal';
        name = kind ? deletedName || body[kind.field] : body.name || req.deal?.name;
        if (kind && seg[3] === 'documents' && req.method === 'POST') verb = 'uploaded';
        if (!kind && req.method === 'POST') { deal = body._id; dealName = body.name; }
        let extra = '';
        if (verb === 'updated') {
          const changes = Object.entries(req.body || {}).map(([k, v]) => `${k}: ${short(v)}`).join(', ');
          if (changes) extra = ` (${changes})`;
        }
        if (seg[3] === 'liabilities' && req.method === 'POST') extra = ` (Rs. ${Number(body.amount || 0).toLocaleString('en-IN')})`;
        summary = `${verb[0].toUpperCase() + verb.slice(1)} ${entity.toLowerCase()}${name ? ` "${short(name)}"` : ''}${extra}`;
      }

      await AuditLog.create({
        user: req.user._id, userName: req.user.name, userRole: req.user.role,
        action: verb, entity, entityName: name ? short(name) : undefined, deal, dealName, summary,
      });
    } catch (e) { console.error('Audit log failed:', e.message); }
  });

  next();
};