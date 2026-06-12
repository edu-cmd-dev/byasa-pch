'use strict';

const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const DATA_DIR  = process.env.DATA_DIR || __dirname;
const DATA_FILE = path.join(DATA_DIR, 'data.json');

const SEED = {
  projects: [
    {
      id: 'BYA-003', codigo: 'BYA-003', cliente: 'Agroindustrial Norte',
      nombre: 'Ensacadora y Emplayadora', pm: 'Sandra Ramirez', director: 'Carlos Mendoza',
      fechaInicio: '2025-11-01', fechaCierre: '2026-06-30',
      etapa: 'Instalacion y SAT', etapaNum: 5,
      avanceFisico: 88, avanceFinanciero: 90,
      presupuesto: 117000, costoReal: 104500, margenEsperado: 35, margenReal: 34,
      moneda: 'USD', tipoCambio: 17.5, condicionesPago: '40/30/20/10',
      proveedores: 'SIS GmbH, Siemens MX', estado: 'verde',
      montoVenta: 180000, cashIn: 162000, cashOut: 104500,
      riesgoPrincipal: 'Aceptacion del cliente',
      createdAt: '2025-11-01T00:00:00.000Z', updatedAt: '2026-06-01T00:00:00.000Z',
    },
    {
      id: 'BYA-002', codigo: 'BYA-002', cliente: 'Quimica Nacional',
      nombre: 'Sistema de Pesaje Dinamico', pm: 'Sandra Ramirez', director: 'Carlos Mendoza',
      fechaInicio: '2026-02-01', fechaCierre: '2026-07-15',
      etapa: 'FAT', etapaNum: 3,
      avanceFisico: 55, avanceFinanciero: 48,
      presupuesto: 86400, costoReal: 54200, margenEsperado: 28, margenReal: 19,
      moneda: 'USD', tipoCambio: 17.5, condicionesPago: '40/30/20/10',
      proveedores: 'Proveedor Europa GmbH', estado: 'rojo',
      montoVenta: 120000, cashIn: 48000, cashOut: 54200,
      riesgoPrincipal: 'Retraso proveedor',
      createdAt: '2026-02-01T00:00:00.000Z', updatedAt: '2026-06-01T00:00:00.000Z',
    },
    {
      id: 'BYA-001', codigo: 'BYA-001', cliente: 'Alimentos del Bajio',
      nombre: 'Linea de Paletizado', pm: 'Sandra Ramirez', director: 'Carlos Mendoza',
      fechaInicio: '2026-01-15', fechaCierre: '2026-08-30',
      etapa: 'Importacion y Logistica', etapaNum: 4,
      avanceFisico: 65, avanceFinanciero: 70,
      presupuesto: 170000, costoReal: 122500, margenEsperado: 32, margenReal: 28,
      moneda: 'USD', tipoCambio: 17.5, condicionesPago: '40/30/20/10',
      proveedores: 'Agencia Aduanal MTY', estado: 'amarillo',
      montoVenta: 250000, cashIn: 175000, cashOut: 122500,
      riesgoPrincipal: 'Impuesto alto / clasificacion arancelaria',
      createdAt: '2026-01-15T00:00:00.000Z', updatedAt: '2026-06-01T00:00:00.000Z',
    },
  ],
  cashFlowMonthly: [
    { month: 'Nov 25', cashIn: 72000, cashOut: 0 },
    { month: 'Dic 25', cashIn: 108000, cashOut: 45000 },
    { month: 'Ene 26', cashIn: 0, cashOut: 72000 },
    { month: 'Feb 26', cashIn: 48000, cashOut: 88000 },
    { month: 'Mar 26', cashIn: 54000, cashOut: 32000 },
    { month: 'Abr 26', cashIn: 36000, cashOut: 65000 },
    { month: 'May 26', cashIn: 7000, cashOut: 18000 },
    { month: 'Jun 26', cashIn: 0, cashOut: 36000 },
  ],
  users: [
    { id: 'u1', nombre: 'Carlos Mendoza', rol: 'director', titulo: 'Director General' },
    { id: 'u2', nombre: 'Jesus Morales', rol: 'finanzas', titulo: 'Director de Finanzas' },
    { id: 'u3', nombre: 'Sandra Ramirez', rol: 'pm', titulo: 'Project Manager' },
  ],
  workflows: {},
  gantt: {},
};

class Store {
  constructor() {
    if (!fs.existsSync(DATA_FILE)) {
      fs.writeFileSync(DATA_FILE, JSON.stringify(SEED, null, 2));
    }
    this._data = null;
  }

  _load() {
    try {
      this._data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
      if (!this._data.workflows) this._data.workflows = {};
      if (!this._data.gantt) this._data.gantt = {};
    } catch (e) {
      this._data = JSON.parse(JSON.stringify(SEED));
    }
  }

  _save() { fs.writeFileSync(DATA_FILE, JSON.stringify(this._data, null, 2)); }

  _get() { this._load(); return this._data; }

  _addDays(dateStr, days) {
    const d = new Date(dateStr);
    d.setDate(d.getDate() + days);
    return d.toISOString().split('T')[0];
  }

  // PROJECTS
  getAllProjects() { return this._get().projects; }
  getProject(id) { return this._get().projects.find(p => p.id === id) || null; }

  createProject(data) {
    const db = this._get();
    const nums = db.projects.map(p => parseInt(p.codigo.replace('BYA-', ''), 10)).filter(n => !isNaN(n));
    const next = nums.length ? Math.max(...nums) + 1 : 1;
    const codigo = data.codigo || ('BYA-' + String(next).padStart(3, '0'));
    const now = new Date().toISOString();
    const project = {
      id: codigo, codigo,
      cliente: data.cliente || '', nombre: data.nombre || '',
      pm: data.pm || '', director: data.director || 'Carlos Mendoza',
      fechaInicio: data.fechaInicio || '', fechaCierre: data.fechaCierre || '',
      etapa: 'Cierre y Anticipo', etapaNum: 1,
      avanceFisico: 0, avanceFinanciero: 0,
      presupuesto: parseFloat(data.montoVenta || 0) * (1 - parseFloat(data.margenEsperado || 30) / 100),
      costoReal: 0,
      margenEsperado: parseFloat(data.margenEsperado || 30),
      margenReal: parseFloat(data.margenEsperado || 30),
      moneda: data.moneda || 'USD', tipoCambio: parseFloat(data.tipoCambio || 17.5),
      condicionesPago: data.condicionesPago || '40/30/20/10',
      proveedores: data.proveedores || '', estado: 'verde',
      montoVenta: parseFloat(data.montoVenta || 0),
      cashIn: 0, cashOut: 0, riesgoPrincipal: '',
      createdAt: now, updatedAt: now,
    };
    db.projects.unshift(project);
    this._save();
    return project;
  }

  updateProject(id, data) {
    const db = this._get();
    const idx = db.projects.findIndex(p => p.id === id);
    if (idx === -1) return null;
    db.projects[idx] = { ...db.projects[idx], ...data, updatedAt: new Date().toISOString() };
    this._save();
    return db.projects[idx];
  }

  deleteProject(id) {
    const db = this._get();
    const idx = db.projects.findIndex(p => p.id === id);
    if (idx === -1) return false;
    db.projects.splice(idx, 1);
    this._save();
    return true;
  }

  // DASHBOARD
  getDashboardStats() {
    const projects = this.getAllProjects();
    const totalCashIn = projects.reduce((s, p) => s + p.cashIn, 0);
    const totalCashOut = projects.reduce((s, p) => s + p.cashOut, 0);
    const avgMargenEsperado = projects.reduce((s, p) => s + p.margenEsperado, 0) / (projects.length || 1);
    const avgMargenReal = projects.reduce((s, p) => s + p.margenReal, 0) / (projects.length || 1);
    const enRiesgo = projects.filter(p => p.estado === 'rojo' || p.estado === 'amarillo').length;
    const atrasados = projects.filter(p => p.estado !== 'verde').length;
    const costosNoPres = projects.reduce((s, p) => { const x = p.costoReal - p.presupuesto; return s + (x > 0 ? x : 0); }, 0);
    const budgetVsReal = projects.map(p => ({ codigo: p.codigo, presupuesto: p.presupuesto, costoReal: p.costoReal }));
    const rankingDesviacion = [...projects].map(p => ({
      codigo: p.codigo, cliente: p.cliente, nombre: p.nombre,
      presupuesto: p.presupuesto, costoReal: p.costoReal,
      variacion: p.costoReal - p.presupuesto,
      variacionPct: p.presupuesto ? ((p.costoReal - p.presupuesto) / p.presupuesto * 100) : 0,
      margenEsperado: p.margenEsperado, margenReal: p.margenReal, estado: p.estado,
    })).sort((a, b) => b.variacionPct - a.variacionPct);
    const porEtapa = [1,2,3,4,5].map(n => ({ etapaNum: n, count: projects.filter(p => p.etapaNum === n).length }));
    const cashFlowMonthly = this._get().cashFlowMonthly;
    return {
      proyectosAbiertos: projects.length, enRiesgo, atrasados,
      margenEsperadoProm: Math.round(avgMargenEsperado * 10) / 10,
      margenRealEstimado: Math.round(avgMargenReal * 10) / 10,
      variacionTotalCostos: totalCashOut - totalCashIn,
      cashInAcumulado: totalCashIn, cashOutAcumulado: totalCashOut,
      balanceFlujo: totalCashIn - totalCashOut, costosNoPres,
      budgetVsReal, cashFlowMonthly, rankingDesviacion, porEtapa,
      semaforo: projects.map(p => ({
        codigo: p.codigo, nombre: p.nombre, cliente: p.cliente, etapa: p.etapa,
        avanceFisico: p.avanceFisico,
        desviacionPct: p.presupuesto ? ((p.costoReal - p.presupuesto) / p.presupuesto * 100) : 0,
        margenEsperado: p.margenEsperado, margenReal: p.margenReal,
        estado: p.estado, riesgoPrincipal: p.riesgoPrincipal,
      })),
    };
  }

  // USERS
  getUsers() { return this._get().users; }

  // WORKFLOW
  _wfTemplate() {
    return [
      {
        num: 1, nombre: 'Cierre y Anticipo', responsable: 'Director General',
        criterio: 'Contrato firmado y anticipo recibido en cuenta', duracionDias: 15,
        pasos: [
          { id:'p1', nombre:'Firma de contrato con cliente', obligatorio:true },
          { id:'p2', nombre:'Emision de factura de anticipo', obligatorio:true },
          { id:'p3', nombre:'Anticipo recibido y validado con Finanzas', obligatorio:true },
          { id:'p4', nombre:'Kickoff interno realizado', obligatorio:false },
          { id:'p5', nombre:'Orden de compra a proveedor emitida', obligatorio:true },
        ],
        documentos: [
          { id:'d1', nombre:'Contrato firmado por cliente', obligatorio:true },
          { id:'d2', nombre:'Factura de anticipo', obligatorio:true },
          { id:'d3', nombre:'Comprobante de pago anticipo', obligatorio:true },
          { id:'d4', nombre:'Orden de compra proveedor', obligatorio:false },
        ],
      },
      {
        num: 2, nombre: 'Fabricacion', responsable: 'Project Manager',
        criterio: 'Fabricacion 100% completa y pre-FAT aprobado', duracionDias: 60,
        pasos: [
          { id:'p1', nombre:'Materiales recibidos en fabrica del proveedor', obligatorio:true },
          { id:'p2', nombre:'Fabricacion iniciada', obligatorio:true },
          { id:'p3', nombre:'Inspeccion de calidad intermedia (50%)', obligatorio:false },
          { id:'p4', nombre:'Fabricacion completada al 100%', obligatorio:true },
          { id:'p5', nombre:'Pre-FAT interno realizado y aprobado', obligatorio:true },
        ],
        documentos: [
          { id:'d1', nombre:'Reporte de recepcion de materiales', obligatorio:true },
          { id:'d2', nombre:'Reporte de inspeccion de calidad', obligatorio:false },
          { id:'d3', nombre:'Fotografias de avance de fabricacion', obligatorio:false },
          { id:'d4', nombre:'Reporte de pre-FAT interno', obligatorio:true },
        ],
      },
      {
        num: 3, nombre: 'FAT', responsable: 'Project Manager',
        criterio: 'FAT firmado por el cliente sin observaciones criticas', duracionDias: 10,
        pasos: [
          { id:'p1', nombre:'Invitacion a cliente para FAT enviada', obligatorio:true },
          { id:'p2', nombre:'FAT realizado con presencia del cliente', obligatorio:true },
          { id:'p3', nombre:'Observaciones del cliente documentadas', obligatorio:false },
          { id:'p4', nombre:'Correcciones implementadas (punch list)', obligatorio:false },
          { id:'p5', nombre:'FAT aprobado y acta firmada', obligatorio:true },
        ],
        documentos: [
          { id:'d1', nombre:'Protocolo de FAT firmado por cliente', obligatorio:true },
          { id:'d2', nombre:'Lista de punch items cerrada', obligatorio:false },
          { id:'d3', nombre:'Fotografias del FAT', obligatorio:false },
        ],
      },
      {
        num: 4, nombre: 'Importacion y Logistica', responsable: 'Project Manager',
        criterio: 'Equipo recibido y verificado en planta del cliente', duracionDias: 21,
        pasos: [
          { id:'p1', nombre:'Documentos de exportacion preparados', obligatorio:true },
          { id:'p2', nombre:'Agencia aduanal coordinada para embarque', obligatorio:true },
          { id:'p3', nombre:'Aviso de embarque enviado al cliente', obligatorio:true },
          { id:'p4', nombre:'Equipo despachado y en transito', obligatorio:true },
          { id:'p5', nombre:'Equipo recibido y verificado en destino', obligatorio:true },
        ],
        documentos: [
          { id:'d1', nombre:'BL / Guia de transporte', obligatorio:true },
          { id:'d2', nombre:'Pedimento de importacion', obligatorio:true },
          { id:'d3', nombre:'Factura comercial', obligatorio:true },
          { id:'d4', nombre:'Packing list', obligatorio:false },
        ],
      },
      {
        num: 5, nombre: 'Instalacion y SAT', responsable: 'Project Manager',
        criterio: 'SAT firmado por cliente y factura final emitida', duracionDias: 14,
        pasos: [
          { id:'p1', nombre:'Instalacion mecanica completada', obligatorio:true },
          { id:'p2', nombre:'Instalacion electrica y conexiones completadas', obligatorio:true },
          { id:'p3', nombre:'Pruebas funcionales realizadas', obligatorio:true },
          { id:'p4', nombre:'SAT realizado con cliente y validado', obligatorio:true },
          { id:'p5', nombre:'Capacitacion al usuario final completada', obligatorio:false },
        ],
        documentos: [
          { id:'d1', nombre:'Acta de entrega y SAT firmada por cliente', obligatorio:true },
          { id:'d2', nombre:'Manual de operacion entregado', obligatorio:true },
          { id:'d3', nombre:'Factura final emitida y enviada', obligatorio:true },
          { id:'d4', nombre:'Constancia de capacitacion firmada', obligatorio:false },
        ],
      },
    ];
  }

  _generateWorkflow(project) {
    const tpl = this._wfTemplate();
    const etapaActual = project.etapaNum || 1;
    let cursor = project.fechaInicio || new Date().toISOString().split('T')[0];
    const hoy = new Date().toISOString().split('T')[0];
    return tpl.map(t => {
      const fechaInicio = cursor;
      const fechaFin = this._addDays(cursor, t.duracionDias);
      cursor = this._addDays(fechaFin, 1);
      const completada = t.num < etapaActual;
      const activa = t.num === etapaActual;
      const estado = completada ? 'verde' : activa ? (fechaFin < hoy ? 'rojo' : 'verde') : 'pendiente';
      return {
        num: t.num, nombre: t.nombre, responsable: t.responsable, criterio: t.criterio,
        fechaInicio, fechaFin, completada, activa, estado,
        pasos: t.pasos.map(p => ({ ...p, completado: completada })),
        documentos: t.documentos.map(d => ({
          ...d, cargado: completada, url: completada ? '#' : null,
          fechaCarga: completada ? project.updatedAt : null,
        })),
      };
    });
  }

  getWorkflow(projectId) {
    const db = this._get();
    const project = db.projects.find(p => p.id === projectId);
    if (!project) return null;
    if (!db.workflows[projectId]) {
      db.workflows[projectId] = this._generateWorkflow(project);
      this._save();
    }
    return { projectId, project, stages: db.workflows[projectId] };
  }

  updateWorkflowStep(projectId, etapaNum, stepId, completado) {
    const db = this._get();
    if (!db.workflows[projectId]) {
      const p = db.projects.find(x => x.id === projectId);
      if (!p) return null;
      db.workflows[projectId] = this._generateWorkflow(p);
    }
    const wf = db.workflows[projectId];
    const stage = wf.find(s => s.num === parseInt(etapaNum));
    if (!stage) return null;
    const paso = stage.pasos.find(p => p.id === stepId);
    if (!paso) return null;
    paso.completado = (completado !== undefined) ? completado : !paso.completado;
    const totalPasos = wf.reduce((s, st) => s + st.pasos.length, 0);
    const doneP = wf.reduce((s, st) => s + st.pasos.filter(p => p.completado).length, 0);
    const project = db.projects.find(p => p.id === projectId);
    if (project) { project.avanceFisico = Math.round(doneP / totalPasos * 100); project.updatedAt = new Date().toISOString(); }
    this._save();
    return { stage, paso, avanceFisico: project ? project.avanceFisico : null };
  }

  updateWorkflowDoc(projectId, etapaNum, docId, cargado) {
    const db = this._get();
    if (!db.workflows[projectId]) {
      const p = db.projects.find(x => x.id === projectId);
      if (!p) return null;
      db.workflows[projectId] = this._generateWorkflow(p);
    }
    const wf = db.workflows[projectId];
    const stage = wf.find(s => s.num === parseInt(etapaNum));
    if (!stage) return null;
    const doc = stage.documentos.find(d => d.id === docId);
    if (!doc) return null;
    doc.cargado = (cargado !== undefined) ? cargado : true;
    doc.url = '#';
    doc.fechaCarga = new Date().toISOString();
    this._save();
    return { stage, doc };
  }

  advanceWorkflowStage(projectId, etapaNum) {
    const db = this._get();
    if (!db.workflows[projectId]) {
      const p = db.projects.find(x => x.id === projectId);
      if (!p) return null;
      db.workflows[projectId] = this._generateWorkflow(p);
    }
    const wf = db.workflows[projectId];
    const stageIdx = wf.findIndex(s => s.num === parseInt(etapaNum));
    if (stageIdx === -1) return null;
    const stage = wf[stageIdx];
    const missingDocs = stage.documentos.filter(d => d.obligatorio && !d.cargado);
    if (missingDocs.length > 0) {
      return { error: 'Faltan documentos: ' + missingDocs.map(d => d.nombre).join(', ') };
    }
    stage.completada = true; stage.activa = false; stage.estado = 'verde';
    stage.pasos.forEach(p => { p.completado = true; });
    stage.documentos.forEach(d => { d.cargado = true; if (!d.url) d.url = '#'; });
    if (stageIdx + 1 < wf.length) {
      wf[stageIdx + 1].activa = true;
      const nextNum = wf[stageIdx + 1].num;
      const project = db.projects.find(p => p.id === projectId);
      if (project) { project.etapaNum = nextNum; project.etapa = wf[stageIdx + 1].nombre; project.updatedAt = new Date().toISOString(); }
    }
    this._save();
    return { stages: wf, projectId };
  }

  // GANTT
  _ganttTemplate(project) {
    const start = project.fechaInicio || '2026-01-01';
    const etapaActual = project.etapaNum || 1;
    const tasks = [];
    const etapas = [
      { num:1, nombre:'Cierre y Anticipo', color:'#7C3AED', duracionDias:15,
        subs:[
          { id:'g1-1', nombre:'Negociacion y firma de contrato', dias:5, responsable:'Director General' },
          { id:'g1-2', nombre:'Emision de factura y gestion de anticipo', dias:5, responsable:'Director Finanzas' },
          { id:'g1-3', nombre:'Kickoff interno y planificacion', dias:3, responsable:'Project Manager' },
          { id:'g1-4', nombre:'Orden de compra a proveedor', dias:2, responsable:'Project Manager' },
        ]},
      { num:2, nombre:'Fabricacion', color:'#0369A1', duracionDias:60,
        subs:[
          { id:'g2-1', nombre:'Recepcion de materiales en fabrica', dias:5, responsable:'Project Manager' },
          { id:'g2-2', nombre:'Fabricacion mecanica fase 1', dias:25, responsable:'Project Manager' },
          { id:'g2-3', nombre:'Fabricacion electrica y de control', dias:20, responsable:'Project Manager' },
          { id:'g2-4', nombre:'Pre-FAT interno y ajustes finales', dias:10, responsable:'Project Manager' },
        ]},
      { num:3, nombre:'FAT', color:'#B45309', duracionDias:10,
        subs:[
          { id:'g3-1', nombre:'Preparacion del protocolo FAT', dias:2, responsable:'Project Manager' },
          { id:'g3-2', nombre:'Ejecucion del FAT con el cliente', dias:3, responsable:'Project Manager' },
          { id:'g3-3', nombre:'Cierre de punch list y observaciones', dias:3, responsable:'Project Manager' },
          { id:'g3-4', nombre:'Aprobacion final y firma de acta FAT', dias:2, responsable:'Director General' },
        ]},
      { num:4, nombre:'Importacion y Logistica', color:'#BE185D', duracionDias:21,
        subs:[
          { id:'g4-1', nombre:'Preparacion documentos de exportacion', dias:3, responsable:'Project Manager' },
          { id:'g4-2', nombre:'Embarque y transito internacional', dias:10, responsable:'Project Manager' },
          { id:'g4-3', nombre:'Proceso aduanal de importacion', dias:5, responsable:'Project Manager' },
          { id:'g4-4', nombre:'Recepcion y verificacion en planta cliente', dias:3, responsable:'Project Manager' },
        ]},
      { num:5, nombre:'Instalacion y SAT', color:'#166534', duracionDias:14,
        subs:[
          { id:'g5-1', nombre:'Instalacion mecanica y electrica', dias:5, responsable:'Project Manager' },
          { id:'g5-2', nombre:'Pruebas funcionales y calibracion', dias:4, responsable:'Project Manager' },
          { id:'g5-3', nombre:'SAT con cliente y validacion', dias:3, responsable:'Project Manager' },
          { id:'g5-4', nombre:'Capacitacion y cierre documental', dias:2, responsable:'Project Manager' },
        ]},
    ];
    let cursor = start;
    etapas.forEach(etapa => {
      let sub = cursor;
      etapa.subs.forEach(s => {
        const fi = sub;
        const ff = this._addDays(fi, s.dias - 1);
        sub = this._addDays(ff, 1);
        const completada = etapa.num < etapaActual;
        tasks.push({
          id: s.id, etapaNum: etapa.num, etapa: etapa.nombre, color: etapa.color,
          nombre: s.nombre, responsable: s.responsable,
          fechaInicio: fi, fechaFin: ff,
          avance: completada ? 100 : (etapa.num === etapaActual ? 40 : 0),
          completada,
        });
      });
      cursor = this._addDays(cursor, etapa.duracionDias + 1);
    });
    return tasks;
  }

  getGantt(projectId) {
    const db = this._get();
    const project = db.projects.find(p => p.id === projectId);
    if (!project) return null;
    if (!db.gantt[projectId]) {
      db.gantt[projectId] = this._ganttTemplate(project);
      this._save();
    }
    return { projectId, project, tasks: db.gantt[projectId] };
  }

  updateGanttTask(projectId, taskId, updates, cascade) {
    const db = this._get();
    if (!db.gantt[projectId]) {
      const p = db.projects.find(x => x.id === projectId);
      if (!p) return null;
      db.gantt[projectId] = this._ganttTemplate(p);
    }
    const tasks = db.gantt[projectId];
    const idx = tasks.findIndex(t => t.id === taskId);
    if (idx === -1) return null;
    const task = tasks[idx];
    const oldFechaFin = task.fechaFin;
    if (updates.avance !== undefined) task.avance = Math.max(0, Math.min(100, updates.avance));
    if (updates.fechaInicio) task.fechaInicio = updates.fechaInicio;
    if (updates.fechaFin) task.fechaFin = updates.fechaFin;
    if (task.avance === 100) task.completada = true;
    let affectedCount = 0;
    if (cascade && updates.fechaFin && updates.fechaFin !== oldFechaFin) {
      const deltaDays = Math.round((new Date(updates.fechaFin) - new Date(oldFechaFin)) / 86400000);
      if (deltaDays !== 0) {
        for (let i = idx + 1; i < tasks.length; i++) {
          tasks[i].fechaInicio = this._addDays(tasks[i].fechaInicio, deltaDays);
          tasks[i].fechaFin = this._addDays(tasks[i].fechaFin, deltaDays);
          affectedCount++;
        }
      }
    }
    const totalAvance = tasks.reduce((s, t) => s + t.avance, 0);
    const project = db.projects.find(p => p.id === projectId);
    if (project) {
      project.avanceFisico = Math.round(totalAvance / tasks.length);
      project.updatedAt = new Date().toISOString();
    }
    this._save();
    return { task, tasks, affectedCount, avanceFisico: project ? project.avanceFisico : null };
  }

  // CASHFLOW
  _cashflowTemplate(project) {
    const hoy = new Date();
    const fmt = d => d.toISOString().split('T')[0];
    const mo = (d, n) => { const x = new Date(d); x.setMonth(x.getMonth()+n); return x; };
    const start = project.fechaInicio ? new Date(project.fechaInicio) : new Date();
    return {
      transactions: [
        { id:'cf-001', tipo:'ingreso', concepto:'Anticipo contrato (30%)', monto: Math.round(project.montoVenta*0.30), moneda:'USD', fecha: fmt(start), estado:'pagado', categoria:'venta', factura:{ numero:'FAC-'+(new Date().getFullYear())+'-001', fechaFactura: fmt(start), rfcEmisor: project.clienteRFC||'XAXX010101000', rfcReceptor:'BYAS840101XXX', subtotal: Math.round(project.montoVenta*0.30/1.16), iva: Math.round(project.montoVenta*0.30*0.16/1.16), total: Math.round(project.montoVenta*0.30), archivo: null, archivoNombre: null }, notas:'Primer anticipo según contrato' },
        { id:'cf-002', tipo:'egreso', concepto:'Compra equipo principal', monto: Math.round(project.presupuesto*0.50), moneda:'USD', fecha: fmt(mo(start,1)), estado:'pagado', categoria:'compra', factura:{ numero:'PROV-2024-0541', fechaFactura: fmt(mo(start,1)), rfcEmisor:'EQUI901231ABC', rfcReceptor:'BYAS840101XXX', subtotal: Math.round(project.presupuesto*0.50/1.16), iva: Math.round(project.presupuesto*0.50*0.16/1.16), total: Math.round(project.presupuesto*0.50), archivo: null, archivoNombre: null }, notas:'Variadores y PLC principal' },
        { id:'cf-003', tipo:'ingreso', concepto:'Segunda estimación (20%)', monto: Math.round(project.montoVenta*0.20), moneda:'USD', fecha: fmt(mo(start,2)), estado:'pagado', categoria:'venta', factura:{ numero:'FAC-'+(new Date().getFullYear())+'-002', fechaFactura: fmt(mo(start,2)), rfcEmisor: project.clienteRFC||'XAXX010101000', rfcReceptor:'BYAS840101XXX', subtotal: Math.round(project.montoVenta*0.20/1.16), iva: Math.round(project.montoVenta*0.20*0.16/1.16), total: Math.round(project.montoVenta*0.20), archivo: null, archivoNombre: null }, notas:'' },
        { id:'cf-004', tipo:'egreso', concepto:'Servicios de instalación', monto: Math.round(project.presupuesto*0.12), moneda:'USD', fecha: fmt(mo(start,2)), estado:'pagado', categoria:'gasto', factura:{ numero:'INST-2024-089', fechaFactura: fmt(mo(start,2)), rfcEmisor:'SERV760512XYZ', rfcReceptor:'BYAS840101XXX', subtotal: Math.round(project.presupuesto*0.12/1.16), iva: Math.round(project.presupuesto*0.12*0.16/1.16), total: Math.round(project.presupuesto*0.12), archivo: null, archivoNombre: null }, notas:'' },
        { id:'cf-005', tipo:'ingreso', concepto:'Tercera estimación (30%)', monto: Math.round(project.montoVenta*0.30), moneda:'USD', fecha: fmt(mo(start,4)), estado:'pendiente', categoria:'venta', factura:{ numero:'FAC-'+(new Date().getFullYear())+'-003', fechaFactura: fmt(mo(start,4)), rfcEmisor: project.clienteRFC||'XAXX010101000', rfcReceptor:'BYAS840101XXX', subtotal: Math.round(project.montoVenta*0.30/1.16), iva: Math.round(project.montoVenta*0.30*0.16/1.16), total: Math.round(project.montoVenta*0.30), archivo: null, archivoNombre: null }, notas:'Pendiente de aprobación cliente' },
        { id:'cf-006', tipo:'egreso', concepto:'Agencia aduanal y logística', monto: Math.round(project.presupuesto*0.08), moneda:'USD', fecha: fmt(mo(start,3)), estado:'pagado', categoria:'gasto', factura:{ numero:'ADUA-2024-112', fechaFactura: fmt(mo(start,3)), rfcEmisor:'ADUA850320PQR', rfcReceptor:'BYAS840101XXX', subtotal: Math.round(project.presupuesto*0.08/1.16), iva: Math.round(project.presupuesto*0.08*0.16/1.16), total: Math.round(project.presupuesto*0.08), archivo: null, archivoNombre: null }, notas:'' },
      ]
    };
  }

  getCashflow(projectId) {
    const db = this._get();
    const project = db.projects.find(p => p.id === projectId);
    if (!project) return null;
    if (!db.cashflow) db.cashflow = {};
    if (!db.cashflow[projectId]) {
      db.cashflow[projectId] = this._cashflowTemplate(project);
      this._save();
    }
    const txs = db.cashflow[projectId].transactions || [];
    const ingresos = txs.filter(t=>t.tipo==='ingreso'&&t.estado==='pagado').reduce((s,t)=>s+t.monto,0);
    const egresos  = txs.filter(t=>t.tipo==='egreso' &&t.estado==='pagado').reduce((s,t)=>s+t.monto,0);
    const porCobrar= txs.filter(t=>t.tipo==='ingreso'&&t.estado!=='pagado').reduce((s,t)=>s+t.monto,0);
    const porPagar = txs.filter(t=>t.tipo==='egreso' &&t.estado!=='pagado').reduce((s,t)=>s+t.monto,0);
    return { projectId, project, transactions: txs, resumen: { ingresos, egresos, saldo: ingresos-egresos, porCobrar, porPagar } };
  }

  addTransaction(projectId, data) {
    const db = this._get();
    if (!db.cashflow) db.cashflow = {};
    if (!db.cashflow[projectId]) {
      const p = db.projects.find(x=>x.id===projectId);
      if (!p) return null;
      db.cashflow[projectId] = this._cashflowTemplate(p);
    }
    const tx = {
      id: 'cf-' + Date.now(),
      tipo: data.tipo || 'ingreso',
      concepto: data.concepto || '',
      monto: parseFloat(data.monto || 0),
      moneda: data.moneda || 'USD',
      fecha: data.fecha || new Date().toISOString().split('T')[0],
      estado: data.estado || 'pendiente',
      categoria: data.categoria || 'otro',
      factura: {
        numero: data.facturaNumero || '',
        fechaFactura: data.facturaFecha || data.fecha || '',
        rfcEmisor: data.rfcEmisor || '',
        rfcReceptor: data.rfcReceptor || 'BYAS840101XXX',
        subtotal: parseFloat(data.subtotal || 0),
        iva: parseFloat(data.iva || 0),
        total: parseFloat(data.total || data.monto || 0),
        archivo: null,
        archivoNombre: null,
      },
      notas: data.notas || '',
    };
    db.cashflow[projectId].transactions.push(tx);
    this._save();
    return tx;
  }

  updateTransaction(projectId, txId, data) {
    const db = this._get();
    if (!db.cashflow?.[projectId]) return null;
    const tx = db.cashflow[projectId].transactions.find(t=>t.id===txId);
    if (!tx) return null;
    const fields = ['tipo','concepto','monto','moneda','fecha','estado','categoria','notas'];
    fields.forEach(f=>{ if(data[f]!==undefined) tx[f]=data[f]; });
    if (!tx.factura) tx.factura = {};
    const fFields = { facturaNumero:'numero', facturaFecha:'fechaFactura', rfcEmisor:'rfcEmisor', rfcReceptor:'rfcReceptor', subtotal:'subtotal', iva:'iva', total:'total' };
    Object.entries(fFields).forEach(([k,v])=>{ if(data[k]!==undefined) tx.factura[v]=data[k]; });
    if (data.archivoNombre) tx.factura.archivoNombre = data.archivoNombre;
    if (data.archivo) tx.factura.archivo = data.archivo;
    this._save();
    return tx;
  }

  deleteTransaction(projectId, txId) {
    const db = this._get();
    if (!db.cashflow?.[projectId]) return false;
    const before = db.cashflow[projectId].transactions.length;
    db.cashflow[projectId].transactions = db.cashflow[projectId].transactions.filter(t=>t.id!==txId);
    if (db.cashflow[projectId].transactions.length === before) return false;
    this._save();
    return true;
  }

  attachFactura(projectId, txId, archivoNombre, archivoPath) {
    const db = this._get();
    if (!db.cashflow?.[projectId]) return null;
    const tx = db.cashflow[projectId].transactions.find(t=>t.id===txId);
    if (!tx) return null;
    if (!tx.factura) tx.factura = {};
    tx.factura.archivoNombre = archivoNombre;
    tx.factura.archivoPath = archivoPath;
    this._save();
    return tx;
  }

  // RISKS
  _risksTemplate(project) {
    return {
      risks: [
        { id:'r-001', titulo:'Retraso en importación de equipos', descripcion:'Posible demora en aduana por documentación incompleta o inspección adicional', categoria:'logistica', probabilidad:3, impacto:4, nivel:'alto', estado:'activo', responsable: project.pm || 'PM', fechaIdentificacion: project.fechaInicio || new Date().toISOString().split('T')[0], fechaRevision: null, mitigacion:'Gestionar pedimentos con 30 días de anticipación y tener proveedor alternativo identificado', contingencia:'Solicitar equipo de renta temporal para no detener instalación', avanceMitigacion:40, notas:'' },
        { id:'r-002', titulo:'Cambio de alcance por cliente', descripcion:'El cliente solicita modificaciones al diseño original después de aprobación', categoria:'alcance', probabilidad:2, impacto:3, nivel:'medio', estado:'activo', responsable: project.pm || 'PM', fechaIdentificacion: project.fechaInicio || new Date().toISOString().split('T')[0], fechaRevision: null, mitigacion:'Control de cambios formal con firma de aceptación de costos adicionales', contingencia:'Congelar alcance en contrato y documentar todas las solicitudes', avanceMitigacion:80, notas:'Cliente ya firmó control de cambios v1' },
        { id:'r-003', titulo:'Fluctuación tipo de cambio USD/MXN', descripcion:'Variación mayor al 5% en el tipo de cambio afecta presupuesto de importaciones', categoria:'financiero', probabilidad:3, impacto:3, nivel:'medio', estado:'activo', responsable:'Director de Finanzas', fechaIdentificacion: project.fechaInicio || new Date().toISOString().split('T')[0], fechaRevision: null, mitigacion:'Contratar cobertura cambiaria (forward) para el 70% del valor de importaciones', contingencia:'Renegociar margen con cliente si variación supera 8%', avanceMitigacion:60, notas:'' },
        { id:'r-004', titulo:'Falla técnica en equipo principal', descripcion:'PLC o variadores de frecuencia con defecto de fábrica detectado en arranque', categoria:'tecnico', probabilidad:1, impacto:5, nivel:'medio', estado:'cerrado', responsable: project.pm || 'PM', fechaIdentificacion: project.fechaInicio || new Date().toISOString().split('T')[0], fechaRevision: project.fechaInicio || new Date().toISOString().split('T')[0], mitigacion:'Solicitar certificado de pruebas FAT al proveedor antes de embarque', contingencia:'Póliza de garantía extendida y stock de refacciones críticas en sitio', avanceMitigacion:100, notas:'Riesgo cerrado - FAT completado satisfactoriamente' },
      ]
    };
  }

  getRisks(projectId) {
    const db = this._get();
    const project = db.projects.find(p => p.id === projectId);
    if (!project) return null;
    if (!db.risks) db.risks = {};
    if (!db.risks[projectId]) {
      db.risks[projectId] = this._risksTemplate(project);
      this._save();
    }
    const risks = db.risks[projectId].risks || [];
    const activos = risks.filter(r => r.estado === 'activo');
    const altos   = activos.filter(r => r.nivel === 'alto').length;
    const medios  = activos.filter(r => r.nivel === 'medio').length;
    const bajos   = activos.filter(r => r.nivel === 'bajo').length;
    const cerrados = risks.filter(r => r.estado === 'cerrado').length;
    return { projectId, project, risks, resumen: { total: risks.length, activos: activos.length, altos, medios, bajos, cerrados } };
  }

  addRisk(projectId, data) {
    const db = this._get();
    if (!db.risks) db.risks = {};
    if (!db.risks[projectId]) {
      const p = db.projects.find(x => x.id === projectId);
      if (!p) return null;
      db.risks[projectId] = this._risksTemplate(p);
    }
    const prob = parseInt(data.probabilidad) || 1;
    const imp  = parseInt(data.impacto) || 1;
    const score = prob * imp;
    const nivel = score >= 12 ? 'alto' : score >= 6 ? 'medio' : score >= 3 ? 'medio' : 'bajo';
    const risk = {
      id: 'r-' + Date.now(),
      titulo: data.titulo || '',
      descripcion: data.descripcion || '',
      categoria: data.categoria || 'otro',
      probabilidad: prob,
      impacto: imp,
      nivel,
      estado: data.estado || 'activo',
      responsable: data.responsable || '',
      fechaIdentificacion: data.fechaIdentificacion || new Date().toISOString().split('T')[0],
      fechaRevision: data.fechaRevision || null,
      mitigacion: data.mitigacion || '',
      contingencia: data.contingencia || '',
      avanceMitigacion: parseInt(data.avanceMitigacion) || 0,
      notas: data.notas || '',
    };
    db.risks[projectId].risks.push(risk);
    this._save();
    return risk;
  }

  updateRisk(projectId, riskId, data) {
    const db = this._get();
    if (!db.risks?.[projectId]) return null;
    const risk = db.risks[projectId].risks.find(r => r.id === riskId);
    if (!risk) return null;
    const fields = ['titulo','descripcion','categoria','probabilidad','impacto','estado','responsable','fechaIdentificacion','fechaRevision','mitigacion','contingencia','avanceMitigacion','notas'];
    fields.forEach(f => { if (data[f] !== undefined) risk[f] = data[f]; });
    const prob = parseInt(risk.probabilidad);
    const imp  = parseInt(risk.impacto);
    const score = prob * imp;
    risk.nivel = score >= 12 ? 'alto' : score >= 4 ? 'medio' : 'bajo';
    this._save();
    return risk;
  }

  deleteRisk(projectId, riskId) {
    const db = this._get();
    if (!db.risks?.[projectId]) return false;
    const before = db.risks[projectId].risks.length;
    db.risks[projectId].risks = db.risks[projectId].risks.filter(r => r.id !== riskId);
    if (db.risks[projectId].risks.length === before) return false;
    this._save();
    return true;
  }

  // CHARTER
  _charterTemplate(project) {
    return {
      version: '1.0',
      fechaEmision: project.fechaInicio || new Date().toISOString().split('T')[0],
      fechaAprobacion: null,
      objetivo: `Diseño, suministro, instalación y puesta en marcha del sistema de automatización industrial para ${project.cliente}, cumpliendo las especificaciones técnicas acordadas en tiempo, costo y calidad.`,
      alcance: `El proyecto incluye:\n• Ingeniería de detalle y diseño del sistema de control\n• Suministro de tableros eléctricos, PLC, variadores y sensores\n• Instalación mecánica y eléctrica en planta del cliente\n• Programación y configuración del sistema SCADA/HMI\n• Pruebas FAT en taller y SAT en sitio\n• Capacitación al personal operativo (8 horas)\n• Entrega de manuales técnicos y planos As-Built`,
      noAlcance: `• Obra civil ni adecuaciones estructurales\n• Suministro de energía eléctrica del cliente\n• Mantenimiento post-garantía\n• Integración con sistemas ERP existentes`,
      entregables: [
        { id:'e1', nombre:'Ingeniería de Detalle', descripcion:'Planos eléctricos, diagramas P&ID y especificaciones técnicas', fecha: project.fechaInicio || '', estado:'entregado' },
        { id:'e2', nombre:'Equipos y Tableros',    descripcion:'Suministro completo de hardware según BOM aprobada', fecha:'', estado:'en_proceso' },
        { id:'e3', nombre:'Instalación Completa',  descripcion:'Montaje mecánico y eléctrico en sitio terminado', fecha:'', estado:'pendiente' },
        { id:'e4', nombre:'Software y Programación','descripcion':'PLC, HMI y SCADA configurados y probados', fecha:'', estado:'pendiente' },
        { id:'e5', nombre:'Pruebas y Comisionado', descripcion:'FAT y SAT aprobados con acta firmada por cliente', fecha: project.fechaFin || '', estado:'pendiente' },
        { id:'e6', nombre:'Documentación Final',   descripcion:'Manuales, planos As-Built y dossier de calidad', fecha: project.fechaFin || '', estado:'pendiente' },
      ],
      stakeholders: [
        { id:'s1', nombre:'Director General', empresa:'BYASA', rol:'Sponsor del Proyecto', responsabilidad:'Aprobación de recursos y decisiones estratégicas', contacto:'' },
        { id:'s2', nombre: project.pm || 'Project Manager', empresa:'BYASA', rol:'Project Manager', responsabilidad:'Gestión integral del proyecto, reportes y coordinación', contacto:'' },
        { id:'s3', nombre:'Gerente de Planta', empresa: project.cliente, rol:'Contraparte Cliente', responsabilidad:'Facilitar acceso a planta, aprobación de entregables y pagos', contacto:'' },
        { id:'s4', nombre:'Ingeniería', empresa:'BYASA', rol:'Equipo Técnico', responsabilidad:'Diseño, programación y puesta en marcha', contacto:'' },
      ],
      restricciones: `• Presupuesto fijo de $${(project.presupuesto||0).toLocaleString()} USD sin contingencia adicional\n• Fechas de entrega inamovibles por contrato con penalización del 1% semanal\n• Acceso a planta limitado a turnos de 7:00-17:00 hrs de lunes a viernes\n• Personal del cliente no disponible durante paro de planta programado`,
      supuestos: `• El cliente proveerá energía eléctrica (480V/60Hz) disponible en tablero general\n• Las condiciones de instalación corresponden a lo indicado en levantamiento previo\n• No habrá cambios de alcance después de la firma del presente documento\n• Los equipos importados llegarán sin demoras aduanales significativas`,
      criteriosExito: `• Sistema operando al 100% de capacidad nominal en prueba SAT\n• Tiempo de paro no programado inferior al 0.5% en primer mes de operación\n• Entrega de documentación completa y aprobada por cliente\n• Satisfacción del cliente ≥ 8/10 en encuesta de cierre`,
      presupuestoResumen: `Monto contrato: $${(project.montoVenta||0).toLocaleString()} USD\nPresupuesto interno: $${(project.presupuesto||0).toLocaleString()} USD\nMargen esperado: ${project.margenEsperado||0}%\nTipo de cambio referencia: ${project.tipoCambio||17.5} MXN/USD`,
      firmas: [
        { id:'f1', rol:'Director General BYASA',     nombre:'', fecha:'', firmado:false },
        { id:'f2', rol:'Project Manager BYASA',      nombre: project.pm||'', fecha:'', firmado:false },
        { id:'f3', rol:'Representante del Cliente',  nombre:'', fecha:'', firmado:false },
      ],
      notas: '',
    };
  }

  getCharter(projectId) {
    const db = this._get();
    const project = db.projects.find(p => p.id === projectId);
    if (!project) return null;
    if (!db.charter) db.charter = {};
    if (!db.charter[projectId]) {
      db.charter[projectId] = this._charterTemplate(project);
      this._save();
    }
    return { projectId, project, charter: db.charter[projectId] };
  }

  updateCharter(projectId, data) {
    const db = this._get();
    if (!db.charter) db.charter = {};
    if (!db.charter[projectId]) {
      const p = db.projects.find(x => x.id === projectId);
      if (!p) return null;
      db.charter[projectId] = this._charterTemplate(p);
    }
    const ch = db.charter[projectId];
    const textFields = ['objetivo','alcance','noAlcance','restricciones','supuestos','criteriosExito','presupuestoResumen','notas','version','fechaEmision','fechaAprobacion'];
    textFields.forEach(f => { if (data[f] !== undefined) ch[f] = data[f]; });
    if (data.entregables) ch.entregables = data.entregables;
    if (data.stakeholders) ch.stakeholders = data.stakeholders;
    if (data.firmas) ch.firmas = data.firmas;
    this._save();
    return { projectId, project: db.projects.find(p=>p.id===projectId), charter: ch };
  }

  // KPIs
  getKPIs(projectId) {
    const db = this._get();
    const project = db.projects.find(p => p.id === projectId);
    if (!project) return null;

    // Gather data from other modules
    const wf   = db.workflows?.[projectId];
    const gantt= db.gantt?.[projectId];
    const fin  = db.financial?.[projectId];
    const cf   = db.cashflow?.[projectId];
    const risks= db.risks?.[projectId];

    const hoy = new Date();
    const fechaInicio = project.fechaInicio ? new Date(project.fechaInicio) : null;
    const fechaFin    = project.fechaFin    ? new Date(project.fechaFin)    : null;

    // ── Tiempo ──────────────────────────────────────────────────────────
    let diasTotales = 0, diasTranscurridos = 0, diasRestantes = 0, pctTiempo = 0;
    if (fechaInicio && fechaFin) {
      diasTotales       = Math.max(1, Math.round((fechaFin - fechaInicio) / 86400000));
      diasTranscurridos = Math.max(0, Math.round((hoy - fechaInicio) / 86400000));
      diasRestantes     = Math.max(0, diasTotales - diasTranscurridos);
      pctTiempo         = Math.min(100, Math.round(diasTranscurridos / diasTotales * 100));
    }

    // ── Avance físico ────────────────────────────────────────────────────
    const avanceFisico = project.avanceFisico || 0;
    const spi = pctTiempo > 0 ? Math.round((avanceFisico / pctTiempo) * 100) / 100 : 1;

    // ── Avance workflow ──────────────────────────────────────────────────
    let wfPct = 0;
    if (wf) {
      const etapas = wf.etapas || [];
      const completadas = etapas.filter(e => e.completada).length;
      wfPct = etapas.length ? Math.round(completadas / etapas.length * 100) : 0;
    }

    // ── Financiero ───────────────────────────────────────────────────────
    const presupuesto  = project.presupuesto  || 0;
    const costoReal    = project.costoReal    || 0;
    const montoVenta   = project.montoVenta   || 0;
    const margenEsp    = project.margenEsperado || 0;
    const margenReal   = montoVenta && costoReal ? Math.round((montoVenta - costoReal) / montoVenta * 1000) / 10 : margenEsp;
    const cpi = avanceFisico > 0 && presupuesto > 0
      ? Math.round(((avanceFisico / 100 * presupuesto) / Math.max(1, costoReal)) * 100) / 100
      : 1;

    // ── Cashflow ─────────────────────────────────────────────────────────
    const txs = cf?.transactions || [];
    const cobrado  = txs.filter(t=>t.tipo==='ingreso'&&t.estado==='pagado').reduce((s,t)=>s+t.monto,0);
    const porCobrar= txs.filter(t=>t.tipo==='ingreso'&&t.estado!=='pagado').reduce((s,t)=>s+t.monto,0);
    const pctCobro = montoVenta ? Math.round(cobrado / montoVenta * 100) : 0;

    // ── Riesgos ──────────────────────────────────────────────────────────
    const riskList = risks?.risks || [];
    const riesgoAltos = riskList.filter(r=>r.nivel==='alto'&&r.estado==='activo').length;
    const riesgoTotal = riskList.filter(r=>r.estado==='activo').length;
    const riesgoScore = riesgoAltos > 2 ? 'rojo' : riesgoAltos > 0 ? 'amarillo' : 'verde';

    // ── Gantt ────────────────────────────────────────────────────────────
    const tasks = gantt?.tasks || [];
    const tareaVencidas = tasks.filter(t => t.fechaFin < hoy.toISOString().split('T')[0] && t.avance < 100).length;

    // ── SPI/CPI semáforo ─────────────────────────────────────────────────
    const spiColor = spi >= 0.9 ? 'verde' : spi >= 0.75 ? 'amarillo' : 'rojo';
    const cpiColor = cpi >= 0.9 ? 'verde' : cpi >= 0.75 ? 'amarillo' : 'rojo';
    const avanceColor = avanceFisico >= pctTiempo ? 'verde' : avanceFisico >= pctTiempo * 0.85 ? 'amarillo' : 'rojo';

    // ── Historial mensual (simulated trend) ─────────────────────────────
    const trend = [];
    if (fechaInicio) {
      for (let m = 0; m < 6; m++) {
        const d = new Date(fechaInicio);
        d.setMonth(d.getMonth() + m);
        if (d > hoy) break;
        const pct = Math.min(avanceFisico, Math.round(avanceFisico * (m + 1) / 6));
        trend.push({ mes: ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'][d.getMonth()] + ' ' + String(d.getFullYear()).slice(2), avance: pct, costo: Math.round(costoReal * (m+1) / 6) });
      }
    }

    return {
      projectId, project,
      kpis: {
        // Tiempo
        diasTotales, diasTranscurridos, diasRestantes, pctTiempo,
        // Avance
        avanceFisico, avanceColor, wfPct,
        // Índices
        spi, spiColor, cpi, cpiColor,
        // Financiero
        presupuesto, costoReal, montoVenta, margenEsp, margenReal,
        cobrado, porCobrar, pctCobro,
        // Riesgos
        riesgoAltos, riesgoTotal, riesgoScore,
        // Gantt
        tareaVencidas,
      },
      trend,
    };
  }

  // DOCUMENTOS
  getDocs(projectId) {
    const db = this._get();
    const project = db.projects.find(p => p.id === projectId);
    if (!project) return null;
    if (!db.docs) db.docs = {};
    if (!db.docs[projectId]) { db.docs[projectId] = { documents: [] }; this._save(); }
    const docs = db.docs[projectId].documents || [];
    const byCategoria = {};
    docs.forEach(d => { byCategoria[d.categoria] = (byCategoria[d.categoria]||0)+1; });
    return { projectId, project, documents: docs, resumen: { total: docs.length, byCategoria } };
  }

  addDoc(projectId, data) {
    const db = this._get();
    if (!db.docs) db.docs = {};
    if (!db.docs[projectId]) db.docs[projectId] = { documents: [] };
    const doc = {
      id: 'doc-' + Date.now(),
      nombre: data.nombre || '',
      descripcion: data.descripcion || '',
      categoria: data.categoria || 'otro',
      etapa: data.etapa || '',
      archivoNombre: data.archivoNombre || '',
      archivoPath: data.archivoPath || '',
      archivoTipo: data.archivoTipo || '',
      archivoTamano: data.archivoTamano || 0,
      subidoPor: data.subidoPor || '',
      fecha: data.fecha || new Date().toISOString().split('T')[0],
      createdAt: new Date().toISOString(),
      tags: data.tags || [],
    };
    db.docs[projectId].documents.push(doc);
    this._save();
    return doc;
  }

  updateDoc(projectId, docId, data) {
    const db = this._get();
    if (!db.docs?.[projectId]) return null;
    const doc = db.docs[projectId].documents.find(d => d.id === docId);
    if (!doc) return null;
    ['nombre','descripcion','categoria','etapa','subidoPor','tags'].forEach(f => {
      if (data[f] !== undefined) doc[f] = data[f];
    });
    this._save();
    return doc;
  }

  deleteDoc(projectId, docId) {
    const db = this._get();
    if (!db.docs?.[projectId]) return null;
    const doc = db.docs[projectId].documents.find(d => d.id === docId);
    if (!doc) return null;
    db.docs[projectId].documents = db.docs[projectId].documents.filter(d => d.id !== docId);
    this._save();
    return doc; // return so server can delete file from disk
  }

  // FINANCIAL
  _financialTemplate(project) {
    const pres = project.presupuesto || 0;
    const real = project.costoReal || 0;
    const distPres = [0.65, 0.12, 0.10, 0.08, 0.05];
    const distReal = [0.63, 0.14, 0.11, 0.08, 0.04];
    const cats = [
      { id:'f1', nombre:'Equipo y Maquinaria', icon:'box' },
      { id:'f2', nombre:'Logistica e Importacion', icon:'truck' },
      { id:'f3', nombre:'Instalacion y Servicios', icon:'tool' },
      { id:'f4', nombre:'Ingenieria y Gestion', icon:'clipboard' },
      { id:'f5', nombre:'Contingencias y Otros', icon:'alert' },
    ];
    return {
      tipoCambioEstimado: project.tipoCambio || 17.5,
      tipoCambioReal: project.tipoCambio || 17.5,
      categorias: cats.map((c, i) => {
        const cPres = Math.round(pres * distPres[i]);
        const cReal = Math.round(real * distReal[i]);
        return {
          id: c.id, nombre: c.nombre, icon: c.icon,
          presupuesto: cPres, costoReal: cReal,
          items: [],
        };
      }),
    };
  }

  getFinancial(projectId) {
    const db = this._get();
    const project = db.projects.find(p => p.id === projectId);
    if (!project) return null;
    if (!db.financial) db.financial = {};
    if (!db.financial[projectId]) {
      db.financial[projectId] = this._financialTemplate(project);
      this._save();
    }
    const fin = db.financial[projectId];
    const presTotal = fin.categorias.reduce((s, c) => s + c.presupuesto, 0);
    const realTotal = fin.categorias.reduce((s, c) => s + c.costoReal, 0);
    const variacion = realTotal - presTotal;
    const variacionPct = presTotal ? (variacion / presTotal * 100) : 0;
    const margenReal = project.montoVenta ? ((project.montoVenta - realTotal) / project.montoVenta * 100) : 0;
    return {
      projectId, project,
      categorias: fin.categorias.map(c => ({
        ...c,
        variacion: c.costoReal - c.presupuesto,
        variacionPct: c.presupuesto ? ((c.costoReal - c.presupuesto) / c.presupuesto * 100) : 0,
      })),
      resumen: {
        montoVenta: project.montoVenta,
        presupuestoTotal: presTotal,
        costoRealTotal: realTotal,
        margenEsperado: project.margenEsperado,
        margenReal: Math.round(margenReal * 10) / 10,
        variacion,
        variacionPct: Math.round(variacionPct * 10) / 10,
        tipoCambioEstimado: fin.tipoCambioEstimado,
        tipoCambioReal: fin.tipoCambioReal,
      },
    };
  }

  addFinancialCost(projectId, data) {
    const db = this._get();
    if (!db.financial) db.financial = {};
    if (!db.financial[projectId]) {
      const p = db.projects.find(x => x.id === projectId);
      if (!p) return null;
      db.financial[projectId] = this._financialTemplate(p);
    }
    const fin = db.financial[projectId];
    const cat = fin.categorias.find(c => c.id === data.categoriaId);
    if (!cat) return null;
    const item = {
      id: 'fi-' + Date.now(),
      descripcion: data.descripcion || '',
      proveedor: data.proveedor || '',
      presupuesto: parseFloat(data.presupuesto || 0),
      costoReal: parseFloat(data.costoReal || 0),
      moneda: data.moneda || 'USD',
      fecha: data.fecha || new Date().toISOString().split('T')[0],
      nota: data.nota || '',
    };
    cat.items.push(item);
    cat.presupuesto += item.presupuesto;
    cat.costoReal += item.costoReal;
    // Update project totals
    const project = db.projects.find(p => p.id === projectId);
    if (project) {
      const totalReal = fin.categorias.reduce((s, c) => s + c.costoReal, 0);
      project.costoReal = totalReal;
      project.avanceFinanciero = project.presupuesto ? Math.min(100, Math.round(totalReal / project.presupuesto * 100)) : 0;
      const margenR = project.montoVenta ? ((project.montoVenta - totalReal) / project.montoVenta * 100) : 0;
      project.margenReal = Math.round(margenR * 10) / 10;
      project.updatedAt = new Date().toISOString();
    }
    this._save();
    return { item, cat };
  }

  updateTipoCambio(projectId, tipoCambioReal) {
    const db = this._get();
    if (!db.financial) db.financial = {};
    if (!db.financial[projectId]) {
      const p = db.projects.find(x => x.id === projectId);
      if (!p) return null;
      db.financial[projectId] = this._financialTemplate(p);
    }
    db.financial[projectId].tipoCambioReal = parseFloat(tipoCambioReal);
    this._save();
    return { tipoCambioReal: db.financial[projectId].tipoCambioReal };
  }
}

module.exports = new Store();
