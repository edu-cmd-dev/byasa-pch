'use strict';

const express = require('express');
const cors = require('cors');
const path = require('path');
const store = require('./store');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// USERS
app.get('/api/users', (req, res) => {
  res.json(store.getUsers());
});

// DASHBOARD
app.get('/api/dashboard', (req, res) => {
  res.json(store.getDashboardStats());
});

// PROJECTS
app.get('/api/projects', (req, res) => {
  let projects = store.getAllProjects();
  const { q, estado, etapa } = req.query;
  if (q) {
    const lq = q.toLowerCase();
    projects = projects.filter(p =>
      p.codigo.toLowerCase().includes(lq) ||
      p.cliente.toLowerCase().includes(lq) ||
      p.nombre.toLowerCase().includes(lq) ||
      p.pm.toLowerCase().includes(lq)
    );
  }
  if (estado) projects = projects.filter(p => p.estado === estado);
  if (etapa) projects = projects.filter(p => String(p.etapaNum) === String(etapa));
  res.json(projects);
});

app.get('/api/projects/:id', (req, res) => {
  const p = store.getProject(req.params.id);
  if (!p) return res.status(404).json({ error: 'Not found' });
  res.json(p);
});

app.post('/api/projects', (req, res) => {
  try {
    const project = store.createProject(req.body);
    res.status(201).json(project);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

app.put('/api/projects/:id', (req, res) => {
  const updated = store.updateProject(req.params.id, req.body);
  if (!updated) return res.status(404).json({ error: 'Not found' });
  res.json(updated);
});

app.delete('/api/projects/:id', (req, res) => {
  const ok = store.deleteProject(req.params.id);
  if (!ok) return res.status(404).json({ error: 'Not found' });
  res.json({ ok: true });
});

// WORKFLOW
app.get('/api/projects/:id/workflow', (req, res) => {
  const wf = store.getWorkflow(req.params.id);
  if (!wf) return res.status(404).json({ error: 'Not found' });
  res.json(wf);
});

app.put('/api/projects/:id/workflow/:etapa/step', (req, res) => {
  const { stepId, completado } = req.body;
  if (!stepId) return res.status(400).json({ error: 'stepId required' });
  const result = store.updateWorkflowStep(req.params.id, req.params.etapa, stepId, completado);
  if (!result) return res.status(404).json({ error: 'Not found' });
  res.json(result);
});

app.put('/api/projects/:id/workflow/:etapa/doc', (req, res) => {
  const { docId, cargado } = req.body;
  if (!docId) return res.status(400).json({ error: 'docId required' });
  const result = store.updateWorkflowDoc(req.params.id, req.params.etapa, docId, cargado);
  if (!result) return res.status(404).json({ error: 'Not found' });
  res.json(result);
});

app.put('/api/projects/:id/workflow/:etapa/advance', (req, res) => {
  const result = store.advanceWorkflowStage(req.params.id, req.params.etapa);
  if (!result) return res.status(404).json({ error: 'Not found' });
  if (result.error) return res.status(400).json(result);
  res.json(result);
});


// GANTT
app.get('/api/projects/:id/gantt', (req, res) => {
  const g = store.getGantt(req.params.id);
  if (!g) return res.status(404).json({ error: 'Not found' });
  res.json(g);
});

app.put('/api/projects/:id/gantt/:taskId', (req, res) => {
  const { cascade, ...updates } = req.body;
  const result = store.updateGanttTask(req.params.id, req.params.taskId, updates, cascade);
  if (!result) return res.status(404).json({ error: 'Not found' });
  res.json(result);
});



// CASHFLOW
const multer = require('multer');
const fs = require('fs');
const DATA_DIR   = process.env.DATA_DIR || __dirname;
const uploadsDir = path.join(DATA_DIR, 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir);
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const safe = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, Date.now() + '-' + safe);
  }
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });
app.use('/uploads', express.static(uploadsDir));

app.get('/api/projects/:id/cashflow', (req, res) => {
  const cf = store.getCashflow(req.params.id);
  if (!cf) return res.status(404).json({ error: 'Not found' });
  res.json(cf);
});

app.post('/api/projects/:id/cashflow/transactions', (req, res) => {
  const tx = store.addTransaction(req.params.id, req.body);
  if (!tx) return res.status(404).json({ error: 'Not found' });
  res.status(201).json(tx);
});

app.put('/api/projects/:id/cashflow/transactions/:txId', (req, res) => {
  const tx = store.updateTransaction(req.params.id, req.params.txId, req.body);
  if (!tx) return res.status(404).json({ error: 'Not found' });
  res.json(tx);
});

app.delete('/api/projects/:id/cashflow/transactions/:txId', (req, res) => {
  const ok = store.deleteTransaction(req.params.id, req.params.txId);
  if (!ok) return res.status(404).json({ error: 'Not found' });
  res.json({ ok: true });
});

app.post('/api/projects/:id/cashflow/transactions/:txId/factura', upload.single('factura'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  const tx = store.attachFactura(req.params.id, req.params.txId, req.file.originalname, '/uploads/' + req.file.filename);
  if (!tx) { fs.unlinkSync(req.file.path); return res.status(404).json({ error: 'Not found' }); }
  res.json({ ok: true, archivoNombre: req.file.originalname, archivoPath: '/uploads/' + req.file.filename });
});


// RISKS
app.get('/api/projects/:id/risks', (req, res) => {
  const d = store.getRisks(req.params.id);
  if (!d) return res.status(404).json({ error: 'Not found' });
  res.json(d);
});
app.post('/api/projects/:id/risks', (req, res) => {
  const r = store.addRisk(req.params.id, req.body);
  if (!r) return res.status(404).json({ error: 'Not found' });
  res.status(201).json(r);
});
app.put('/api/projects/:id/risks/:riskId', (req, res) => {
  const r = store.updateRisk(req.params.id, req.params.riskId, req.body);
  if (!r) return res.status(404).json({ error: 'Not found' });
  res.json(r);
});
app.delete('/api/projects/:id/risks/:riskId', (req, res) => {
  const ok = store.deleteRisk(req.params.id, req.params.riskId);
  if (!ok) return res.status(404).json({ error: 'Not found' });
  res.json({ ok: true });
});


// CHARTER
app.get('/api/projects/:id/charter', (req, res) => {
  const d = store.getCharter(req.params.id);
  if (!d) return res.status(404).json({ error: 'Not found' });
  res.json(d);
});
app.put('/api/projects/:id/charter', (req, res) => {
  const d = store.updateCharter(req.params.id, req.body);
  if (!d) return res.status(404).json({ error: 'Not found' });
  res.json(d);
});


// KPIs
app.get('/api/projects/:id/kpis', (req, res) => {
  const d = store.getKPIs(req.params.id);
  if (!d) return res.status(404).json({ error: 'Not found' });
  res.json(d);
});


// DOCUMENTOS
const docUpload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadsDir),
    filename: (req, file, cb) => {
      const safe = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
      cb(null, Date.now() + '-' + safe);
    }
  }),
  limits: { fileSize: 25 * 1024 * 1024 }
});

app.get('/api/projects/:id/docs', (req, res) => {
  const d = store.getDocs(req.params.id);
  if (!d) return res.status(404).json({ error: 'Not found' });
  res.json(d);
});

app.post('/api/projects/:id/docs', docUpload.single('archivo'), (req, res) => {
  const { nombre, descripcion, categoria, etapa, subidoPor, tags } = req.body;
  const docData = {
    nombre: nombre || (req.file?.originalname || 'Sin nombre'),
    descripcion: descripcion || '',
    categoria: categoria || 'otro',
    etapa: etapa || '',
    subidoPor: subidoPor || '',
    tags: tags ? (Array.isArray(tags) ? tags : tags.split(',').map(t=>t.trim()).filter(Boolean)) : [],
    archivoNombre: req.file?.originalname || '',
    archivoPath: req.file ? '/uploads/' + req.file.filename : '',
    archivoTipo: req.file?.mimetype || '',
    archivoTamano: req.file?.size || 0,
    fecha: new Date().toISOString().split('T')[0],
  };
  const doc = store.addDoc(req.params.id, docData);
  if (!doc) { if (req.file) fs.unlinkSync(req.file.path); return res.status(404).json({ error: 'Not found' }); }
  res.status(201).json(doc);
});

app.put('/api/projects/:id/docs/:docId', (req, res) => {
  const doc = store.updateDoc(req.params.id, req.params.docId, req.body);
  if (!doc) return res.status(404).json({ error: 'Not found' });
  res.json(doc);
});

app.delete('/api/projects/:id/docs/:docId', (req, res) => {
  const doc = store.deleteDoc(req.params.id, req.params.docId);
  if (!doc) return res.status(404).json({ error: 'Not found' });
  if (doc.archivoPath) {
    const filePath = path.join(__dirname, doc.archivoPath);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  }
  res.json({ ok: true });
});



// EXPORT
app.get('/api/export/projects', function(req, res) {
  var projects = store.getAllProjects();
  var esc = function(v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; };
  var rows = [['Codigo','Nombre','Cliente','PM','Estado','Etapa','FechaInicio','FechaFin','MontoVenta','Presupuesto','CostoReal','MargenEsp%','AvanceFisico%']].concat(
    projects.map(function(p) { return [p.codigo,p.nombre,p.cliente,p.pm,p.estado,p.etapaNum,p.fechaInicio,p.fechaFin,p.montoVenta,p.presupuesto,p.costoReal||0,p.margenEsperado,p.avanceFisico||0]; })
  );
  var csv = rows.map(function(r){ return r.map(esc).join(','); }).join('\r\n');
  res.setHeader('Content-Type','text/csv; charset=utf-8');
  res.setHeader('Content-Disposition','attachment; filename="proyectos_byasa.csv"');
  res.send('\xef\xbb\xbf' + csv);
});

app.get('/api/export/financial/:id', function(req, res) {
  var fin = store.getFinancial(req.params.id);
  if (!fin) return res.status(404).json({ error: 'Not found' });
  var esc = function(v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; };
  var rows = [['Categoria','Presupuesto_USD','CostoReal_USD','Variacion_USD','Variacion%','Item','Proveedor','Moneda']];
  fin.categorias.forEach(function(c) {
    if (!c.items || !c.items.length) {
      rows.push([c.nombre, c.presupuesto, c.costoReal, c.variacion, c.variacionPct.toFixed(1)+'%','','','']);
    } else {
      c.items.forEach(function(i) { rows.push([c.nombre, c.presupuesto, c.costoReal, c.variacion, c.variacionPct.toFixed(1)+'%', i.descripcion, i.proveedor||'', i.moneda]); });
    }
  });
  var csv = rows.map(function(r){ return r.map(esc).join(','); }).join('\r\n');
  res.setHeader('Content-Type','text/csv; charset=utf-8');
  res.setHeader('Content-Disposition','attachment; filename="financiero_' + req.params.id + '.csv"');
  res.send('\xef\xbb\xbf' + csv);
});

app.get('/api/export/cashflow/:id', function(req, res) {
  var cf = store.getCashflow(req.params.id);
  if (!cf) return res.status(404).json({ error: 'Not found' });
  var esc = function(v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; };
  var rows = [['Tipo','Concepto','Monto','Moneda','Fecha','Estado','Categoria','N_Factura','RFC_Emisor','RFC_Receptor','Subtotal','IVA','Total']];
  cf.transactions.forEach(function(t) {
    var f = t.factura || {};
    rows.push([t.tipo,t.concepto,t.monto,t.moneda,t.fecha,t.estado,t.categoria,f.numero||'',f.rfcEmisor||'',f.rfcReceptor||'',f.subtotal||'',f.iva||'',f.total||t.monto]);
  });
  var csv = rows.map(function(r){ return r.map(esc).join(','); }).join('\r\n');
  res.setHeader('Content-Type','text/csv; charset=utf-8');
  res.setHeader('Content-Disposition','attachment; filename="cashflow_' + req.params.id + '.csv"');
  res.send('\xef\xbb\xbf' + csv);
});

app.get('/api/export/risks/:id', function(req, res) {
  var d = store.getRisks(req.params.id);
  if (!d) return res.status(404).json({ error: 'Not found' });
  var esc = function(v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; };
  var rows = [['Titulo','Categoria','Probabilidad','Impacto','Score','Nivel','Estado','Responsable','Avance_Mitigacion%','FechaIdentificacion']];
  d.risks.forEach(function(r) { rows.push([r.titulo,r.categoria,r.probabilidad,r.impacto,r.probabilidad*r.impacto,r.nivel,r.estado,r.responsable,r.avanceMitigacion,r.fechaIdentificacion]); });
  var csv = rows.map(function(r){ return r.map(esc).join(','); }).join('\r\n');
  res.setHeader('Content-Type','text/csv; charset=utf-8');
  res.setHeader('Content-Disposition','attachment; filename="riesgos_' + req.params.id + '.csv"');
  res.send('\xef\xbb\xbf' + csv);
});

app.get('/api/sap/preview/:id', function(req, res) {
  var project = store.getProject(req.params.id);
  if (!project) return res.status(404).json({ error: 'Not found' });
  var fin = store.getFinancial(req.params.id);
  var cf  = store.getCashflow(req.params.id);
  res.json({
    sapCompany: 'BYASA_PROD',
    timestamp: new Date().toISOString(),
    project: { DocNum: project.codigo, CardCode: project.clienteRFC||'CLI-001', CardName: project.cliente, DocDate: project.fechaInicio, DocDueDate: project.fechaFin, DocTotal: project.montoVenta, Comments: project.nombre, U_Avance: project.avanceFisico||0, U_PM: project.pm },
    lineas: (fin ? fin.categorias : []).map(function(c,i) { return { LineNum:i, ItemCode:'SRV-'+c.id.toUpperCase(), ItemDescription:c.nombre, Quantity:1, Price:c.presupuesto, LineTotalSC:c.costoReal }; }),
    pagos: (cf ? cf.transactions : []).filter(function(t){ return t.tipo==='ingreso' && t.estado==='pagado'; }).map(function(t){ return { DocDate:t.fecha, DocTotal:t.monto, Ref1:(t.factura&&t.factura.numero)||'', Memo:t.concepto }; }),
  });
});


// FINANCIAL
app.get('/api/projects/:id/financial', (req, res) => {
  const f = store.getFinancial(req.params.id);
  if (!f) return res.status(404).json({ error: 'Not found' });
  res.json(f);
});

app.post('/api/projects/:id/financial/costs', (req, res) => {
  const result = store.addFinancialCost(req.params.id, req.body);
  if (!result) return res.status(404).json({ error: 'Not found' });
  res.status(201).json(result);
});

app.put('/api/projects/:id/financial/tipocambio', (req, res) => {
  const result = store.updateTipoCambio(req.params.id, req.body.tipoCambioReal);
  if (!result) return res.status(404).json({ error: 'Not found' });
  res.json(result);
});

// FALLBACK
app.get('/*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('BYASA PCH running on http://localhost:' + PORT));
