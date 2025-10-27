// Data Store - Using in-memory JavaScript objects (NOT localStorage due to sandbox restrictions)
let appData = {
  flujos_mensuales: [],
  categorias_gastos: [],
  calendario_fiscal: [],
  parametros: {},
  kpis: {},
  escenarios: {
    base: {},
    optimista: {},
    pesimista: {},
    conservador: {}
  },
  escenario_actual: 'base'
};

// Initialize scenarios
function initializeEscenarios() {
  // Base scenario (current parameters)
  appData.escenarios.base = { ...appData.parametros };

  // Optimistic scenario (+20% income)
  appData.escenarios.optimista = {
    ...appData.parametros,
    ingresos_base: appData.parametros.ingresos_base * 1.2
  };

  // Pessimistic scenario (-15% income)
  appData.escenarios.pesimista = {
    ...appData.parametros,
    ingresos_base: appData.parametros.ingresos_base * 0.85
  };

  // Conservative scenario (-10% expenses)
  appData.escenarios.conservador = {
    ...appData.parametros,
    alquiler_base: appData.parametros.alquiler_base * 0.9,
    marketing_base: appData.parametros.marketing_base * 0.9,
    otros_gastos_base: appData.parametros.otros_gastos_base * 0.9
  };
}

// Apply scenario
function aplicarEscenario() {
  const escenarioSelect = document.getElementById('escenario-select');
  const escenario = escenarioSelect.value;

  if (appData.escenarios[escenario]) {
    appData.parametros = { ...appData.escenarios[escenario] };
    appData.escenario_actual = escenario;
    recalcularProyeccion();
    showNotification(`Escenario "${escenario}" aplicado correctamente`, 'success');
  }
}

// Compare scenarios
function compararEscenarios() {
  const escenarios = ['base', 'optimista', 'pesimista', 'conservador'];
  const comparacion = escenarios.map(esc => {
    const params = appData.escenarios[esc];
    const ingresosAnuales = params.ingresos_base * (1 + params.iva_ingresos / 100) * 12;
    const gastosAnuales = calcularGastosAnuales(params);
    const flujoNeto = ingresosAnuales - gastosAnuales;

    return {
      nombre: esc,
      ingresos: ingresosAnuales,
      gastos: gastosAnuales,
      flujoNeto: flujoNeto
    };
  });

  // Show comparison modal
  showScenarioComparison(comparacion);
}

// Calculate annual expenses for a scenario
function calcularGastosAnuales(params) {
  const alquilerPago = params.alquiler_base * (1 + params.alquiler_iva / 100) - params.alquiler_base * (params.alquiler_retencion / 100);
  const marketingPago = params.marketing_base * (1 + params.marketing_iva / 100);
  const nominaPago = params.salario_bruto + params.ss_empresa;
  const financiacionPago = calculateLoanPayment(params.financiacion_principal, params.financiacion_tae, params.financiacion_meses);
  const otrosPago = params.otros_gastos_base * (1 + params.otros_gastos_iva / 100);

  return (alquilerPago + marketingPago + nominaPago + financiacionPago + otrosPago) * 12;
}

// Show scenario comparison modal
function showScenarioComparison(comparacion) {
  let modal = document.getElementById('scenario-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'scenario-modal';
    modal.className = 'modal-overlay';
    modal.innerHTML = `
      <div class="modal-content" style="max-width: 800px;">
        <div class="modal-header">
          <h3>Comparación de Escenarios</h3>
          <button class="modal-close">&times;</button>
        </div>
        <div class="modal-body">
          <div class="scenario-comparison">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Escenario</th>
                  <th>Ingresos Anuales</th>
                  <th>Gastos Anuales</th>
                  <th>Flujo Neto Anual</th>
                  <th>vs Base</th>
                </tr>
              </thead>
              <tbody id="scenario-tbody">
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    modal.querySelector('.modal-close').addEventListener('click', () => {
      modal.style.display = 'none';
    });
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modal.style.display = 'none';
      }
    });
  }

  const tbody = modal.querySelector('#scenario-tbody');
  const baseFlujo = comparacion.find(c => c.nombre === 'base').flujoNeto;

  tbody.innerHTML = comparacion.map(esc => {
    const diferencia = esc.flujoNeto - baseFlujo;
    const diferenciaStr = esc.nombre === 'base' ? '-' : (diferencia >= 0 ? '+' : '') + formatCurrency(diferencia);
    const diferenciaClass = esc.nombre === 'base' ? '' : (diferencia >= 0 ? 'positive' : 'negative');

    return `
      <tr>
        <td><strong>${esc.nombre.charAt(0).toUpperCase() + esc.nombre.slice(1)}</strong></td>
        <td class="text-right">${formatCurrency(esc.ingresos)}</td>
        <td class="text-right">${formatCurrency(esc.gastos)}</td>
        <td class="text-right ${esc.flujoNeto >= 0 ? 'text-positive' : 'text-negative'}">${formatCurrency(esc.flujoNeto)}</td>
        <td class="text-right ${diferenciaClass}">${diferenciaStr}</td>
      </tr>
    `;
  }).join('');

  modal.style.display = 'flex';
}

// Load saved parameters
function loadSavedParameters() {
  const saved = localStorage.getItem('parametros');
  if (saved) {
    const savedParams = JSON.parse(saved);
    appData.parametros = { ...appData.parametros, ...savedParams };
  }
}

// Initialize data from provided JSON
function initializeData() {
  loadSavedParameters();
  initializeEscenarios();
  appData.flujos_mensuales = [
    { mes: "Enero 2026", mes_num: 1, ingresos: 4840.00, gastos_operativos: -2546.67, flujo_operativo: 2293.33, iva_303: -1543.50, irpf_115: -199.50, irpf_111: -450.00, seguridad_social: 0, total_impuestos: -2193.00, flujo_neto: 100.33, tesoreria_acumulada: 100.33 },
    { mes: "Febrero 2026", mes_num: 2, ingresos: 4840.00, gastos_operativos: -2546.67, flujo_operativo: 2293.33, iva_303: 0, irpf_115: 0, irpf_111: 0, seguridad_social: -200.00, total_impuestos: -200.00, flujo_neto: 2093.33, tesoreria_acumulada: 2193.66 },
    { mes: "Marzo 2026", mes_num: 3, ingresos: 4840.00, gastos_operativos: -2546.67, flujo_operativo: 2293.33, iva_303: 0, irpf_115: 0, irpf_111: 0, seguridad_social: -200.00, total_impuestos: -200.00, flujo_neto: 2093.33, tesoreria_acumulada: 4286.99 },
    { mes: "Abril 2026", mes_num: 4, ingresos: 4840.00, gastos_operativos: -2546.67, flujo_operativo: 2293.33, iva_303: -1543.50, irpf_115: -199.50, irpf_111: -450.00, seguridad_social: -200.00, total_impuestos: -2393.00, flujo_neto: -99.67, tesoreria_acumulada: 4187.32 },
    { mes: "Mayo 2026", mes_num: 5, ingresos: 4840.00, gastos_operativos: -2546.67, flujo_operativo: 2293.33, iva_303: 0, irpf_115: 0, irpf_111: 0, seguridad_social: -200.00, total_impuestos: -200.00, flujo_neto: 2093.33, tesoreria_acumulada: 6280.65 },
    { mes: "Junio 2026", mes_num: 6, ingresos: 4840.00, gastos_operativos: -2546.67, flujo_operativo: 2293.33, iva_303: 0, irpf_115: 0, irpf_111: 0, seguridad_social: -200.00, total_impuestos: -200.00, flujo_neto: 2093.33, tesoreria_acumulada: 8373.98 },
    { mes: "Julio 2026", mes_num: 7, ingresos: 4840.00, gastos_operativos: -2546.67, flujo_operativo: 2293.33, iva_303: -1543.50, irpf_115: -199.50, irpf_111: -450.00, seguridad_social: -200.00, total_impuestos: -2393.00, flujo_neto: -99.67, tesoreria_acumulada: 8274.31 },
    { mes: "Agosto 2026", mes_num: 8, ingresos: 4840.00, gastos_operativos: -2546.67, flujo_operativo: 2293.33, iva_303: 0, irpf_115: 0, irpf_111: 0, seguridad_social: -200.00, total_impuestos: -200.00, flujo_neto: 2093.33, tesoreria_acumulada: 10367.64 },
    { mes: "Septiembre 2026", mes_num: 9, ingresos: 4840.00, gastos_operativos: -2546.67, flujo_operativo: 2293.33, iva_303: 0, irpf_115: 0, irpf_111: 0, seguridad_social: -200.00, total_impuestos: -200.00, flujo_neto: 2093.33, tesoreria_acumulada: 12460.97 },
    { mes: "Octubre 2026", mes_num: 10, ingresos: 4840.00, gastos_operativos: -2546.67, flujo_operativo: 2293.33, iva_303: -1543.50, irpf_115: -199.50, irpf_111: -450.00, seguridad_social: -200.00, total_impuestos: -2393.00, flujo_neto: -99.67, tesoreria_acumulada: 12361.30 },
    { mes: "Noviembre 2026", mes_num: 11, ingresos: 4840.00, gastos_operativos: -2546.67, flujo_operativo: 2293.33, iva_303: 0, irpf_115: 0, irpf_111: 0, seguridad_social: -200.00, total_impuestos: -200.00, flujo_neto: 2093.33, tesoreria_acumulada: 14454.63 },
    { mes: "Diciembre 2026", mes_num: 12, ingresos: 4840.00, gastos_operativos: -2546.67, flujo_operativo: 2293.33, iva_303: 0, irpf_115: 0, irpf_111: 0, seguridad_social: -200.00, total_impuestos: -200.00, flujo_neto: 2093.33, tesoreria_acumulada: 16547.96 }
  ];

  appData.categorias_gastos = [
    { categoria: "Alquiler", tipo: "Operativo", frecuencia: "Mensual", pago_mensual: 357.00, descripcion: "Alquiler local comercial + IVA - Retención" },
    { categoria: "Marketing", tipo: "Operativo", frecuencia: "Mensual", pago_mensual: 1060.00, descripcion: "Servicios marketing profesional" },
    { categoria: "Nóminas", tipo: "Operativo", frecuencia: "Mensual", pago_mensual: 754.70, descripcion: "Salario + Seg. Social empresa" },
    { categoria: "Financiación", tipo: "Operativo", frecuencia: "Mensual", pago_mensual: 132.96, descripcion: "Cuota equipos informáticos" },
    { categoria: "Otros gastos", tipo: "Operativo", frecuencia: "Mensual", pago_mensual: 242.00, descripcion: "Seguros, software, material" },
    { categoria: "IVA", tipo: "Fiscal", frecuencia: "Trimestral", pago_trimestral: 1543.50, descripcion: "Liquidación IVA trimestral" },
    { categoria: "IRPF Alquiler", tipo: "Fiscal", frecuencia: "Trimestral", pago_trimestral: 199.50, descripcion: "Retenciones Modelo 115" },
    { categoria: "IRPF Marketing", tipo: "Fiscal", frecuencia: "Trimestral", pago_trimestral: 450.00, descripcion: "Retenciones Modelo 111" },
    { categoria: "Seguridad Social", tipo: "Laboral", frecuencia: "Mensual", pago_mensual: 200.00, descripcion: "Cuotas SS (mes vencido)" }
  ];

  appData.calendario_fiscal = [
    { fecha: "20/01/2026", obligacion: "Mod 111, 115 - Retenciones 4T 2025", tipo: "Retenciones", importe: 649.50 },
    { fecha: "30/01/2026", obligacion: "Mod 303 - IVA 4T 2025", tipo: "IVA", importe: 1543.50 },
    { fecha: "31/01/2026", obligacion: "Seguridad Social Dic 2025", tipo: "SS", importe: 200.00 },
    { fecha: "27/02/2026", obligacion: "Seguridad Social Ene 2026", tipo: "SS", importe: 200.00 },
    { fecha: "20/04/2026", obligacion: "Mod 111, 115 - Retenciones 1T 2026", tipo: "Retenciones", importe: 649.50 },
    { fecha: "20/04/2026", obligacion: "Mod 303 - IVA 1T 2026", tipo: "IVA", importe: 1543.50 },
    { fecha: "30/04/2026", obligacion: "Seguridad Social Feb 2026", tipo: "SS", importe: 200.00 },
    { fecha: "30/05/2026", obligacion: "Seguridad Social Mar 2026", tipo: "SS", importe: 200.00 },
    { fecha: "20/07/2026", obligacion: "Mod 111, 115 - Retenciones 2T 2026", tipo: "Retenciones", importe: 649.50 },
    { fecha: "20/07/2026", obligacion: "Mod 303 - IVA 2T 2026", tipo: "IVA", importe: 1543.50 },
    { fecha: "31/07/2026", obligacion: "Seguridad Social May 2026", tipo: "SS", importe: 200.00 },
    { fecha: "31/08/2026", obligacion: "Seguridad Social Jun 2026", tipo: "SS", importe: 200.00 },
    { fecha: "20/10/2026", obligacion: "Mod 111, 115 - Retenciones 3T 2026", tipo: "Retenciones", importe: 649.50 },
    { fecha: "20/10/2026", obligacion: "Mod 303 - IVA 3T 2026", tipo: "IVA", importe: 1543.50 },
    { fecha: "31/10/2026", obligacion: "Seguridad Social Ago 2026", tipo: "SS", importe: 200.00 },
    { fecha: "30/11/2026", obligacion: "Seguridad Social Sep 2026", tipo: "SS", importe: 200.00 }
  ];

  appData.parametros = {
    ingresos_base: 4000,
    iva_ingresos: 21,
    alquiler_base: 350,
    alquiler_iva: 21,
    alquiler_retencion: 19,
    marketing_base: 1000,
    marketing_iva: 21,
    marketing_retencion: 15,
    salario_bruto: 592,
    jornada_porcentaje: 50,
    ss_empresa: 200,
    ss_trabajador: 6.35,
    financiacion_principal: 3000,
    financiacion_tae: 6,
    financiacion_meses: 24,
    otros_gastos_base: 200,
    otros_gastos_iva: 21
  };

  appData.kpis = {
    flujo_operativo_mensual_promedio: 2293.33,
    flujo_neto_anual: 16547.96,
    tesoreria_final: 16547.96,
    total_ingresos_anuales: 58080.00,
    total_gastos_anuales: 30560.04,
    total_impuestos_anuales: 10972.00
  };
}

// Format currency
function formatCurrency(value) {
  return new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2
  }).format(value);
}

// Calculate loan payment using French amortization
function calculateLoanPayment(principal, tae, months) {
  if (months === 0 || tae === 0) return 0;
  const monthlyRate = tae / 100 / 12;
  const payment = principal * (monthlyRate * Math.pow(1 + monthlyRate, months)) / (Math.pow(1 + monthlyRate, months) - 1);
  return payment;
}

// Navigation
function initNavigation() {
  const navItems = document.querySelectorAll('.nav-item');
  const views = document.querySelectorAll('.view');

  navItems.forEach(item => {
    item.addEventListener('click', () => {
      const targetView = item.dataset.view;
      
      // Update active nav item
      navItems.forEach(nav => nav.classList.remove('active'));
      item.classList.add('active');
      
      // Update active view
      views.forEach(view => view.classList.remove('active'));
      document.getElementById(`view-${targetView}`).classList.add('active');
    });
  });
}

// Global filter state
let currentFilters = {
  periodo: 'all',
  vista: 'all',
  search: ''
};

// Apply filters to dashboard
function applyDashboardFilters() {
  const periodoFilter = document.getElementById('periodo-filter');
  const vistaFilter = document.getElementById('vista-filter');
  const searchFilter = document.getElementById('search-filter');

  if (periodoFilter) {
    periodoFilter.value = currentFilters.periodo;
    periodoFilter.addEventListener('change', (e) => {
      currentFilters.periodo = e.target.value;
      renderDashboard();
    });
  }

  if (vistaFilter) {
    vistaFilter.value = currentFilters.vista;
    vistaFilter.addEventListener('change', (e) => {
      currentFilters.vista = e.target.value;
      renderDashboard();
    });
  }

  if (searchFilter) {
    searchFilter.value = currentFilters.search;
    searchFilter.addEventListener('input', (e) => {
      currentFilters.search = e.target.value.toLowerCase();
      renderDashboard();
    });
  }
}

// Filter data based on current filters
function getFilteredData() {
  let filteredData = [...appData.flujos_mensuales];

  // Period filter
  if (currentFilters.periodo !== 'all') {
    const periodMap = {
      'q1': [1, 2, 3],
      'q2': [4, 5, 6],
      'q3': [7, 8, 9],
      'q4': [10, 11, 12]
    };
    filteredData = filteredData.filter(m => periodMap[currentFilters.periodo].includes(m.mes_num));
  }

  // Search filter
  if (currentFilters.search) {
    filteredData = filteredData.filter(m =>
      m.mes.toLowerCase().includes(currentFilters.search) ||
      formatCurrency(m.ingresos).includes(currentFilters.search) ||
      formatCurrency(m.flujo_operativo).includes(currentFilters.search) ||
      formatCurrency(m.flujo_neto).includes(currentFilters.search)
    );
  }

  return filteredData;
}

// Render Dashboard
function renderDashboard() {
  const filteredData = getFilteredData();

  // Update KPIs based on filtered data
  if (filteredData.length > 0) {
    const avgFlujoOperativo = filteredData.reduce((sum, m) => sum + m.flujo_operativo, 0) / filteredData.length;
    const totalImpuestos = filteredData.reduce((sum, m) => sum + m.total_impuestos, 0);
    const totalFlujoNeto = filteredData.reduce((sum, m) => sum + m.flujo_neto, 0);
    const tesoreriaFinal = filteredData.length > 0 ? filteredData[filteredData.length - 1].tesoreria_acumulada : 0;

    document.getElementById('kpi-flujo-operativo').textContent = formatCurrency(avgFlujoOperativo);
    document.getElementById('kpi-impuestos').textContent = formatCurrency(totalImpuestos / Math.max(filteredData.length, 1));
    document.getElementById('kpi-flujo-neto').textContent = formatCurrency(totalFlujoNeto);
    document.getElementById('kpi-tesoreria-final').textContent = formatCurrency(tesoreriaFinal);
  }

  // Apply filters
  applyDashboardFilters();

  // Check for alerts
  checkAlertasInteligentes();

  // Main Chart - Flujo Operativo vs Flujo Neto
  const ctxFlujos = document.getElementById('chart-flujos').getContext('2d');
  if (window.chartFlujos) window.chartFlujos.destroy();

  // Filter datasets based on vista filter
  let datasets = [];
  if (currentFilters.vista === 'all' || currentFilters.vista === 'operativo') {
    datasets.push({
      label: 'Flujo Operativo',
      data: filteredData.map(m => m.flujo_operativo),
      borderColor: '#10b981',
      backgroundColor: 'rgba(16, 185, 129, 0.1)',
      borderWidth: 3,
      fill: true,
      tension: 0.4,
      pointRadius: 6,
      pointHoverRadius: 8
    });
  }
  if (currentFilters.vista === 'all' || currentFilters.vista === 'neto') {
    datasets.push({
      label: 'Flujo Neto',
      data: filteredData.map(m => m.flujo_neto),
      borderColor: '#3b82f6',
      backgroundColor: 'rgba(59, 130, 246, 0.1)',
      borderWidth: 3,
      fill: true,
      tension: 0.4,
      pointRadius: 6,
      pointHoverRadius: 8,
      pointBackgroundColor: filteredData.map(m => [1, 4, 7, 10].includes(m.mes_num) ? '#ef4444' : '#3b82f6')
    });
  }

  window.chartFlujos = new Chart(ctxFlujos, {
    type: 'line',
    data: {
      labels: filteredData.map(m => m.mes.split(' ')[0]),
      datasets: datasets
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false
      },
      plugins: {
        legend: {
          display: true,
          position: 'top'
        },
        tooltip: {
          enabled: false,
          external: function(context) {
            // Custom tooltip
            let tooltipEl = document.getElementById('chart-tooltip');
            if (!tooltipEl) {
              tooltipEl = document.createElement('div');
              tooltipEl.id = 'chart-tooltip';
              tooltipEl.className = 'chart-tooltip';
              document.body.appendChild(tooltipEl);
            }

            const tooltipModel = context.tooltip;
            if (tooltipModel.opacity === 0) {
              tooltipEl.style.opacity = 0;
              return;
            }

            if (tooltipModel.body) {
              const titleLines = tooltipModel.title || [];
              const bodyLines = tooltipModel.body.map(bodyItem => bodyItem.lines);

              let innerHtml = '<div class="chart-tooltip-title">' + titleLines[0] + '</div>';

              bodyLines.forEach(function(body, i) {
                const colors = tooltipModel.labelColors[i];
                let style = 'background:' + colors.backgroundColor;
                style += '; border-color:' + colors.borderColor;
                style += '; border-width: 2px';
                const span = '<span style="' + style + '"></span>';
                innerHtml += '<div class="chart-tooltip-value">' + span + body + '</div>';
              });

              // Add drill-down info
              const dataIndex = tooltipModel.dataPoints[0].dataIndex;
              const mesData = appData.flujos_mensuales[dataIndex];
              innerHtml += '<hr style="margin: 8px 0; border: none; border-top: 1px solid #ddd;">';
              innerHtml += '<div class="chart-tooltip-value"><strong>Detalle:</strong></div>';
              innerHtml += '<div class="chart-tooltip-value">Ingresos: ' + formatCurrency(mesData.ingresos) + '</div>';
              innerHtml += '<div class="chart-tooltip-value">Gastos: ' + formatCurrency(mesData.gastos_operativos) + '</div>';
              if ([1, 4, 7, 10].includes(mesData.mes_num)) {
                innerHtml += '<div class="chart-tooltip-value">IVA: ' + formatCurrency(mesData.iva_303) + '</div>';
                innerHtml += '<div class="chart-tooltip-value">IRPF 115: ' + formatCurrency(mesData.irpf_115) + '</div>';
                innerHtml += '<div class="chart-tooltip-value">IRPF 111: ' + formatCurrency(mesData.irpf_111) + '</div>';
              }
              innerHtml += '<div class="chart-tooltip-value">SS: ' + formatCurrency(mesData.seguridad_social) + '</div>';

              tooltipEl.innerHTML = innerHtml;
            }

            const position = context.chart.canvas.getBoundingClientRect();
            tooltipEl.style.opacity = 1;
            tooltipEl.style.position = 'absolute';
            tooltipEl.style.left = position.left + window.pageXOffset + tooltipModel.caretX + 'px';
            tooltipEl.style.top = position.top + window.pageYOffset + tooltipModel.caretY + 'px';
            tooltipEl.style.pointerEvents = 'none';
          }
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            callback: function(value) {
              return formatCurrency(value);
            }
          }
        }
      },
      onClick: function(event, elements) {
        if (elements.length > 0) {
          const dataIndex = elements[0].index;
          const mesData = filteredData[dataIndex];
          // Drill-down: mostrar modal con detalles del mes
          showMonthDrillDown(mesData);
        }
      }
    }
  });

  // Tesorería Acumulada Chart
  const ctxTesoreria = document.getElementById('chart-tesoreria').getContext('2d');
  if (window.chartTesoreria) window.chartTesoreria.destroy();

  window.chartTesoreria = new Chart(ctxTesoreria, {
    type: 'line',
    data: {
      labels: appData.flujos_mensuales.map(m => m.mes.split(' ')[0]),
      datasets: [
        {
          label: 'Tesorería Acumulada',
          data: appData.flujos_mensuales.map(m => m.tesoreria_acumulada),
          borderColor: '#06b6d4',
          backgroundColor: 'rgba(6, 182, 212, 0.2)',
          borderWidth: 3,
          fill: true,
          tension: 0.4,
          pointRadius: 6,
          pointHoverRadius: 8
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false
      },
      plugins: {
        legend: {
          display: true,
          position: 'top'
        },
        tooltip: {
          enabled: false,
          external: function(context) {
            let tooltipEl = document.getElementById('chart-tooltip-tesoreria');
            if (!tooltipEl) {
              tooltipEl = document.createElement('div');
              tooltipEl.id = 'chart-tooltip-tesoreria';
              tooltipEl.className = 'chart-tooltip';
              document.body.appendChild(tooltipEl);
            }

            const tooltipModel = context.tooltip;
            if (tooltipModel.opacity === 0) {
              tooltipEl.style.opacity = 0;
              return;
            }

            if (tooltipModel.body) {
              const titleLines = tooltipModel.title || [];
              const bodyLines = tooltipModel.body.map(bodyItem => bodyItem.lines);

              let innerHtml = '<div class="chart-tooltip-title">' + titleLines[0] + '</div>';

              bodyLines.forEach(function(body, i) {
                const colors = tooltipModel.labelColors[i];
                let style = 'background:' + colors.backgroundColor;
                style += '; border-color:' + colors.borderColor;
                style += '; border-width: 2px';
                const span = '<span style="' + style + '"></span>';
                innerHtml += '<div class="chart-tooltip-value">' + span + body + '</div>';
              });

              // Add trend info
              const dataIndex = tooltipModel.dataPoints[0].dataIndex;
              const currentValue = appData.flujos_mensuales[dataIndex].tesoreria_acumulada;
              const previousValue = dataIndex > 0 ? appData.flujos_mensuales[dataIndex - 1].tesoreria_acumulada : 0;
              const trend = currentValue - previousValue;
              const trendSymbol = trend >= 0 ? '↗️' : '↘️';
              const trendColor = trend >= 0 ? '#10b981' : '#ef4444';

              innerHtml += '<hr style="margin: 8px 0; border: none; border-top: 1px solid #ddd;">';
              innerHtml += '<div class="chart-tooltip-value"><strong>Tendencia:</strong> <span style="color: ' + trendColor + '">' + trendSymbol + ' ' + formatCurrency(Math.abs(trend)) + '</span></div>';

              tooltipEl.innerHTML = innerHtml;
            }

            const position = context.chart.canvas.getBoundingClientRect();
            tooltipEl.style.opacity = 1;
            tooltipEl.style.position = 'absolute';
            tooltipEl.style.left = position.left + window.pageXOffset + tooltipModel.caretX + 'px';
            tooltipEl.style.top = position.top + window.pageYOffset + tooltipModel.caretY + 'px';
            tooltipEl.style.pointerEvents = 'none';
          }
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            callback: function(value) {
              return formatCurrency(value);
            }
          }
        }
      }
    }
  });
}

// Render Detalle Mensual Table (Horizontal Layout)
function renderDetalleMensual() {
   const table = document.getElementById('table-mensual');
   const thead = table.querySelector('thead');
   const tbody = document.getElementById('tbody-mensual');
   const tfoot = table.querySelector('tfoot');

   // Update header with months as columns
   thead.innerHTML = `
     <tr>
       <th>Categoría</th>
       ${appData.flujos_mensuales.map(m => `<th class="text-center">${m.mes.split(' ')[0]}</th>`).join('')}
       <th class="text-center"><strong>TOTAL ANUAL</strong></th>
     </tr>
   `;

   // Define categories
   const categories = [
     { key: 'ingresos', label: 'Ingresos', format: 'currency' },
     { key: 'gastos_operativos', label: 'Gastos Operativos', format: 'currency' },
     { key: 'flujo_operativo', label: 'Flujo Operativo', format: 'currency' },
     { key: 'iva_303', label: 'IVA 303', format: 'currency' },
     { key: 'irpf_115', label: 'IRPF 115', format: 'currency' },
     { key: 'irpf_111', label: 'IRPF 111', format: 'currency' },
     { key: 'seguridad_social', label: 'Seguridad Social', format: 'currency' },
     { key: 'total_impuestos', label: 'Total Impuestos', format: 'currency' },
     { key: 'flujo_neto', label: 'Flujo Neto', format: 'currency' },
     { key: 'tesoreria_acumulada', label: 'Tesorería Acumulada', format: 'currency' }
   ];

   tbody.innerHTML = categories.map(cat => {
     const values = appData.flujos_mensuales.map(m => {
       let value = m[cat.key];
       let className = 'text-right';
       if (cat.key === 'flujo_neto' || cat.key === 'flujo_operativo') {
         className += value < 0 ? ' text-negative' : ' text-positive';
       }
       return `<td class="${className}">${cat.format === 'currency' ? formatCurrency(value) : value}</td>`;
     }).join('');

     const total = appData.flujos_mensuales.reduce((sum, m) => sum + m[cat.key], 0);
     const totalClass = (cat.key === 'flujo_neto' || cat.key === 'flujo_operativo') ?
       (total < 0 ? 'text-negative' : 'text-positive') : 'text-positive';

     return `
       <tr>
         <td><strong>${cat.label}</strong></td>
         ${values}
         <td class="text-right ${totalClass}"><strong>${cat.format === 'currency' ? formatCurrency(total) : total}</strong></td>
       </tr>
     `;
   }).join('');

   // Update footer with totals (remove duplicate row)
   tfoot.innerHTML = '';
}

// Render Categorías
function renderCategorias() {
  const colors = ['#1FB8CD', '#FFC185', '#B4413C', '#ECEBD5', '#5D878F', '#DB4545', '#D2BA4C', '#964325', '#944454'];
  
  // Calculate totals
  const categoriesData = appData.categorias_gastos.map((cat, idx) => {
    const anual = cat.pago_mensual ? cat.pago_mensual * 12 : (cat.pago_trimestral || 0) * 4;
    return {
      ...cat,
      anual,
      color: colors[idx % colors.length]
    };
  });

  const totalAnual = categoriesData.reduce((sum, cat) => sum + cat.anual, 0);

  // Donut Chart
  const ctxCategorias = document.getElementById('chart-categorias').getContext('2d');
  if (window.chartCategorias) window.chartCategorias.destroy();
  
  window.chartCategorias = new Chart(ctxCategorias, {
    type: 'doughnut',
    data: {
      labels: categoriesData.map(c => c.categoria),
      datasets: [{
        data: categoriesData.map(c => c.anual),
        backgroundColor: categoriesData.map(c => c.color),
        borderWidth: 2,
        borderColor: '#fff'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom'
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              const value = context.parsed;
              const percent = ((value / totalAnual) * 100).toFixed(1);
              return context.label + ': ' + formatCurrency(value) + ' (' + percent + '%)';
            }
          }
        }
      }
    }
  });

  // Summary list
  const categoriasList = document.getElementById('categorias-list');
  categoriasList.innerHTML = categoriesData.map(cat => {
    const icon = cat.tipo === 'Fiscal' ? '💰' : cat.tipo === 'Laboral' ? '👥' : '💼';
    return `
      <div class="categoria-item">
        <div class="categoria-name">
          <span class="categoria-icon">${icon}</span>
          <span>${cat.categoria}</span>
        </div>
        <span class="categoria-value">${formatCurrency(cat.anual)}</span>
      </div>
    `;
  }).join('');

  // Detailed table
  const tbodyCategorias = document.getElementById('tbody-categorias');
  tbodyCategorias.innerHTML = categoriesData.map(cat => {
    const mensual = cat.pago_mensual || (cat.pago_trimestral || 0) / 3;
    const percent = ((cat.anual / totalAnual) * 100).toFixed(1);
    return `
      <tr>
        <td><strong>${cat.categoria}</strong></td>
        <td>${cat.tipo}</td>
        <td>${cat.frecuencia}</td>
        <td class="text-right">${formatCurrency(mensual)}</td>
        <td class="text-right"><strong>${formatCurrency(cat.anual)}</strong></td>
        <td class="text-right">${percent}%</td>
      </tr>
    `;
  }).join('');
}

// Render Calendario Fiscal
function renderCalendarioFiscal() {
  const timeline = document.getElementById('calendario-timeline');
  timeline.innerHTML = '';

  appData.calendario_fiscal.forEach(item => {
    const [day, month] = item.fecha.split('/');
    const monthNames = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    const monthName = monthNames[parseInt(month) - 1];

    const typeClass = item.tipo === 'IVA' ? 'iva' : item.tipo === 'Retenciones' ? 'retenciones' : 'ss';

    const timelineItem = document.createElement('div');
    timelineItem.className = `timeline-item`;
    timelineItem.dataset.tipo = item.tipo;
    timelineItem.innerHTML = `
      <div class="timeline-date">
        <div class="timeline-date-day">${day}</div>
        <div class="timeline-date-month">${monthName}</div>
      </div>
      <div class="timeline-content">
        <div class="timeline-type ${typeClass}">${item.tipo}</div>
        <h4 class="timeline-title">${item.obligacion}</h4>
        <div class="timeline-amount">${formatCurrency(item.importe)}</div>
      </div>
    `;
    timeline.appendChild(timelineItem);
  });

  // Filter functionality
  const filterButtons = document.querySelectorAll('.filter-btn');
  filterButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      filterButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const filter = btn.dataset.filter;
      const items = document.querySelectorAll('.timeline-item');
      
      items.forEach(item => {
        if (filter === 'all' || item.dataset.tipo === filter) {
          item.style.display = 'flex';
        } else {
          item.style.display = 'none';
        }
      });
    });
  });
}

// Render Configuration Form
function renderConfiguracion() {
  const form = document.getElementById('form-config');
  
  // Populate form with current parameters
  Object.keys(appData.parametros).forEach(key => {
    const input = form.querySelector(`[name="${key}"]`);
    if (input) {
      input.value = appData.parametros[key];
    }
  });

  // Update calculated loan payment
  updateLoanPayment();

  // Toggle sections
  const sectionHeaders = document.querySelectorAll('.section-header');
  sectionHeaders.forEach(header => {
    header.addEventListener('click', () => {
      const sectionId = header.dataset.toggle;
      const content = document.getElementById(`section-${sectionId}`);
      
      header.classList.toggle('collapsed');
      content.classList.toggle('collapsed');
    });
  });

  // Form submission
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    recalcularProyeccion();
  });

  // Restore button
  document.getElementById('btn-restaurar').addEventListener('click', () => {
    if (confirm('¿Estás seguro de que quieres restaurar los valores originales?')) {
      // Clear saved parameters
      localStorage.removeItem('parametros');
      // Reinitialize with original data
      appData.parametros = {
        ingresos_base: 4000,
        iva_ingresos: 21,
        alquiler_base: 350,
        alquiler_iva: 21,
        alquiler_retencion: 19,
        marketing_base: 1000,
        marketing_iva: 21,
        marketing_retencion: 15,
        salario_bruto: 592,
        jornada_porcentaje: 50,
        ss_empresa: 200,
        ss_trabajador: 6.35,
        financiacion_principal: 3000,
        financiacion_tae: 6,
        financiacion_meses: 24,
        otros_gastos_base: 200,
        otros_gastos_iva: 21
      };
      renderConfiguracion();
      recalcularProyeccion();
      showNotification('Valores restaurados a originales', 'info');
    }
  });

  // Update loan calculation on input change
  ['financiacion_principal', 'financiacion_tae', 'financiacion_meses'].forEach(field => {
    const input = form.querySelector(`[name="${field}"]`);
    if (input) {
      input.addEventListener('input', updateLoanPayment);
    }
  });
}

function updateLoanPayment() {
  const form = document.getElementById('form-config');
  const principal = parseFloat(form.querySelector('[name="financiacion_principal"]').value) || 0;
  const tae = parseFloat(form.querySelector('[name="financiacion_tae"]').value) || 0;
  const months = parseFloat(form.querySelector('[name="financiacion_meses"]').value) || 0;
  
  const payment = calculateLoanPayment(principal, tae, months);
  document.getElementById('cuota-calculada').value = formatCurrency(payment);
}

function recalcularProyeccion() {
  const form = document.getElementById('form-config');
  const formData = new FormData(form);
  
  // Update parameters
  formData.forEach((value, key) => {
    appData.parametros[key] = parseFloat(value);
  });

  // Save parameters to localStorage
  localStorage.setItem('parametros', JSON.stringify(appData.parametros));

  // Recalculate all flows
  const p = appData.parametros;
  
  // Monthly income with VAT
  const ingresosMensuales = p.ingresos_base * (1 + p.iva_ingresos / 100);
  
  // Monthly expenses
  const alquilerPago = p.alquiler_base * (1 + p.alquiler_iva / 100) - p.alquiler_base * (p.alquiler_retencion / 100);
  const marketingPago = p.marketing_base * (1 + p.marketing_iva / 100);
  const nominaPago = p.salario_bruto + p.ss_empresa;
  const financiacionPago = calculateLoanPayment(p.financiacion_principal, p.financiacion_tae, p.financiacion_meses);
  const otrosPago = p.otros_gastos_base * (1 + p.otros_gastos_iva / 100);
  
  const gastosMensuales = alquilerPago + marketingPago + nominaPago + financiacionPago + otrosPago;
  const flujoOperativoMes = ingresosMensuales - gastosMensuales;

  // Tax calculations
  const ivaMensual = (p.ingresos_base * p.iva_ingresos / 100) - 
                     (p.alquiler_base * p.alquiler_iva / 100) - 
                     (p.marketing_base * p.marketing_iva / 100) - 
                     (p.otros_gastos_base * p.otros_gastos_iva / 100);
  const ivaTrimestral = ivaMensual * 3;
  
  const retencionAlquilerMes = p.alquiler_base * (p.alquiler_retencion / 100);
  const retencionAlquilerTrim = retencionAlquilerMes * 3;
  
  const retencionMarketingMes = p.marketing_base * (p.marketing_retencion / 100);
  const retencionMarketingTrim = retencionMarketingMes * 3;

  // Recalculate monthly flows
  let tesoreraAcumulada = 0;
  const mesesNombres = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  
  appData.flujos_mensuales = mesesNombres.map((nombre, idx) => {
    const mesNum = idx + 1;
    const esTrimestral = [1, 4, 7, 10].includes(mesNum);
    
    const iva = esTrimestral ? -ivaTrimestral : 0;
    const irpf115 = esTrimestral ? -retencionAlquilerTrim : 0;
    const irpf111 = esTrimestral ? -retencionMarketingTrim : 0;
    const ss = mesNum === 1 ? 0 : -p.ss_empresa;
    
    const totalImpuestos = iva + irpf115 + irpf111 + ss;
    const flujoNeto = flujoOperativoMes + totalImpuestos;
    tesoreraAcumulada += flujoNeto;

    return {
      mes: `${nombre} 2026`,
      mes_num: mesNum,
      ingresos: ingresosMensuales,
      gastos_operativos: -gastosMensuales,
      flujo_operativo: flujoOperativoMes,
      iva_303: iva,
      irpf_115: irpf115,
      irpf_111: irpf111,
      seguridad_social: ss,
      total_impuestos: totalImpuestos,
      flujo_neto: flujoNeto,
      tesoreria_acumulada: tesoreraAcumulada
    };
  });

  // Update KPIs
  const totalImpuestos = appData.flujos_mensuales.reduce((sum, m) => sum + m.total_impuestos, 0);
  appData.kpis = {
    flujo_operativo_mensual_promedio: flujoOperativoMes,
    flujo_neto_anual: tesoreraAcumulada,
    tesoreria_final: tesoreraAcumulada,
    total_ingresos_anuales: ingresosMensuales * 12,
    total_gastos_anuales: gastosMensuales * 12,
    total_impuestos_anuales: totalImpuestos
  };

  // Update categories
  appData.categorias_gastos[0].pago_mensual = alquilerPago;
  appData.categorias_gastos[1].pago_mensual = marketingPago;
  appData.categorias_gastos[2].pago_mensual = nominaPago;
  appData.categorias_gastos[3].pago_mensual = financiacionPago;
  appData.categorias_gastos[4].pago_mensual = otrosPago;
  appData.categorias_gastos[5].pago_trimestral = Math.abs(ivaTrimestral);
  appData.categorias_gastos[6].pago_trimestral = retencionAlquilerTrim;
  appData.categorias_gastos[7].pago_trimestral = retencionMarketingTrim;
  appData.categorias_gastos[8].pago_mensual = p.ss_empresa;

  // Re-render all views
  renderDashboard();
  renderDetalleMensual();
  renderCategorias();
  renderExportar();

  showNotification('✅ Proyección recalculada correctamente', 'success');
}

// Render Exportar preview
function renderExportar() {
  document.getElementById('preview-flujo-op').textContent = formatCurrency(appData.kpis.flujo_operativo_mensual_promedio * 12);
  document.getElementById('preview-impuestos').textContent = formatCurrency(appData.kpis.total_impuestos_anuales);
  document.getElementById('preview-flujo-neto').textContent = formatCurrency(appData.kpis.flujo_neto_anual);
  document.getElementById('preview-tesoreria').textContent = formatCurrency(appData.kpis.tesoreria_final);
}

// Export functions
function exportarResumen() {
   const { jsPDF } = window.jspdf;
   const doc = new jsPDF('l', 'mm', 'a4'); // Landscape orientation

   // Title
   doc.setFontSize(20);
   doc.text('Polska Grupa Konsultingowa', 20, 30);
   doc.setFontSize(16);
   doc.text('Informe Ejecutivo de Tesorería 2026', 20, 45);

   // KPIs
   doc.setFontSize(12);
   let y = 70;
   doc.text('Indicadores Principales:', 20, y);
   y += 15;

   const kpis = [
     ['Flujo Operativo Mensual Promedio:', formatCurrency(appData.kpis.flujo_operativo_mensual_promedio)],
     ['Total Impuestos Anuales:', formatCurrency(appData.kpis.total_impuestos_anuales)],
     ['Flujo Neto Anual:', formatCurrency(appData.kpis.flujo_neto_anual)],
     ['Tesorería Final Proyectada:', formatCurrency(appData.kpis.tesoreria_final)]
   ];

   kpis.forEach(([label, value]) => {
     doc.text(label, 30, y);
     doc.text(value, 150, y);
     y += 10;
   });

   // Detailed table (horizontal layout)
   y += 20;
   doc.text('Detalle Mensual Completo:', 20, y);
   y += 15;

   const headers = ['Categoría', ...appData.flujos_mensuales.map(m => m.mes.split(' ')[0]), 'Total Anual'];
   const categories = [
     { key: 'ingresos', label: 'Ingresos' },
     { key: 'gastos_operativos', label: 'Gastos Operativos' },
     { key: 'flujo_operativo', label: 'Flujo Operativo' },
     { key: 'iva_303', label: 'IVA 303' },
     { key: 'irpf_115', label: 'IRPF 115' },
     { key: 'irpf_111', label: 'IRPF 111' },
     { key: 'seguridad_social', label: 'Seguridad Social' },
     { key: 'total_impuestos', label: 'Total Impuestos' },
     { key: 'flujo_neto', label: 'Flujo Neto' },
     { key: 'tesoreria_acumulada', label: 'Tesorería Acumulada' }
   ];

   const data = categories.map(cat => {
     const row = [cat.label];
     appData.flujos_mensuales.forEach(m => {
       row.push(formatCurrency(m[cat.key]));
     });
     const total = appData.flujos_mensuales.reduce((sum, m) => sum + m[cat.key], 0);
     row.push(formatCurrency(total));
     return row;
   });

   doc.autoTable({
     head: [headers],
     body: data,
     startY: y,
     styles: { fontSize: 6 },
     columnStyles: {
       0: { cellWidth: 30 },
       ...Array.from({length: 12}, (_, i) => ({ [i+1]: { cellWidth: 15, halign: 'right' } })).reduce((acc, obj) => ({...acc, ...obj}), {}),
       13: { cellWidth: 20, halign: 'right' }
     },
     margin: { left: 10, right: 10 }
   });

   // Save PDF
   doc.save('informe_ejecutivo_2026.pdf');
   showNotification('PDF generado correctamente', 'success');
}

function exportarCSV() {
  let csv = 'Mes,Ingresos,Gastos Operativos,Flujo Operativo,IVA 303,IRPF 115,IRPF 111,Seguridad Social,Total Impuestos,Flujo Neto,Tesorería Acumulada\n';

  appData.flujos_mensuales.forEach(m => {
    csv += `${m.mes},${m.ingresos},${m.gastos_operativos},${m.flujo_operativo},${m.iva_303},${m.irpf_115},${m.irpf_111},${m.seguridad_social},${m.total_impuestos},${m.flujo_neto},${m.tesoreria_acumulada}\n`;
  });

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'flujos_tesoreria_2026.csv';
  a.click();
  window.URL.revokeObjectURL(url);
  showNotification('CSV exportado correctamente', 'success');
}

function exportarExcel() {
  const data = appData.flujos_mensuales.map(m => ({
    Mes: m.mes,
    Ingresos: m.ingresos,
    'Gastos Operativos': m.gastos_operativos,
    'Flujo Operativo': m.flujo_operativo,
    'IVA 303': m.iva_303,
    'IRPF 115': m.irpf_115,
    'IRPF 111': m.irpf_111,
    'Seguridad Social': m.seguridad_social,
    'Total Impuestos': m.total_impuestos,
    'Flujo Neto': m.flujo_neto,
    'Tesorería Acumulada': m.tesoreria_acumulada
  }));

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Flujos 2026');

  // Add summary sheet
  const summaryData = [
    { KPI: 'Flujo Operativo Mensual Promedio', Valor: appData.kpis.flujo_operativo_mensual_promedio },
    { KPI: 'Total Impuestos Anuales', Valor: appData.kpis.total_impuestos_anuales },
    { KPI: 'Flujo Neto Anual', Valor: appData.kpis.flujo_neto_anual },
    { KPI: 'Tesorería Final', Valor: appData.kpis.tesoreria_final }
  ];
  const wsSummary = XLSX.utils.json_to_sheet(summaryData);
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Resumen');

  XLSX.writeFile(wb, 'tesoreria_2026.xlsx');
  showNotification('Excel exportado correctamente', 'success');
}

function exportarCalendario() {
  let content = 'CALENDARIO FISCAL 2026 - POLSKA GRUPA KONSULTINGOWA\n\n';
  
  appData.calendario_fiscal.forEach(item => {
    content += `${item.fecha} - ${item.obligacion} (${item.tipo}): ${formatCurrency(item.importe)}\n`;
  });

  const blob = new Blob([content], { type: 'text/plain' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'calendario_fiscal_2026.txt';
  a.click();
  window.URL.revokeObjectURL(url);
}

// Check for intelligent alerts
function checkAlertasInteligentes() {
  const alertas = [];

  // Alert for negative cash flow months
  const mesesNegativos = appData.flujos_mensuales.filter(m => m.flujo_neto < 0);
  if (mesesNegativos.length > 0) {
    alertas.push({
      tipo: 'warning',
      titulo: 'Flujo negativo detectado',
      mensaje: `Se detectaron ${mesesNegativos.length} meses con flujo neto negativo`,
      icono: '⚠️'
    });
  }

  // Alert for low treasury
  const tesoreriaMinima = Math.min(...appData.flujos_mensuales.map(m => m.tesoreria_acumulada));
  if (tesoreriaMinima < 1000) {
    alertas.push({
      tipo: 'error',
      titulo: 'Tesorería baja',
      mensaje: `La tesorería mínima proyectada es de ${formatCurrency(tesoreriaMinima)}`,
      icono: '🚨'
    });
  }

  // Alert for high tax burden
  const porcentajeImpuestos = (appData.kpis.total_impuestos_anuales / appData.kpis.flujo_neto_anual) * 100;
  if (porcentajeImpuestos > 40) {
    alertas.push({
      tipo: 'info',
      titulo: 'Alta carga fiscal',
      mensaje: `Los impuestos representan el ${porcentajeImpuestos.toFixed(1)}% del flujo neto`,
      icono: '💰'
    });
  }

  // Alert for upcoming tax deadlines
  const hoy = new Date();
  const proximasFechas = appData.calendario_fiscal.filter(item => {
    const [dia, mes, anio] = item.fecha.split('/');
    const fechaItem = new Date(2026, parseInt(mes) - 1, parseInt(dia));
    const diffTime = fechaItem - hoy;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays >= 0 && diffDays <= 30;
  });

  if (proximasFechas.length > 0) {
    alertas.push({
      tipo: 'info',
      titulo: 'Próximas obligaciones fiscales',
      mensaje: `${proximasFechas.length} obligaciones fiscales en los próximos 30 días`,
      icono: '📅'
    });
  }

  // Show alerts
  mostrarAlertas(alertas);

  // Show notifications for critical alerts
  const alertasCriticas = alertas.filter(a => a.tipo === 'error');
  if (alertasCriticas.length > 0) {
    alertasCriticas.forEach(alerta => {
      showNotification(`${alerta.icono} ${alerta.titulo}: ${alerta.mensaje}`, 'error');
    });
  }
}

// Show alerts in dashboard
function mostrarAlertas(alertas) {
  const alertasContainer = document.getElementById('alertas-container');
  if (!alertasContainer) {
    // Create alerts container
    const dashboard = document.getElementById('view-dashboard');
    const filterBar = dashboard.querySelector('.filter-bar-dashboard');
    const container = document.createElement('div');
    container.id = 'alertas-container';
    container.className = 'alertas-container';
    filterBar.insertAdjacentElement('afterend', container);
  }

  const container = document.getElementById('alertas-container');
  container.innerHTML = '';

  if (alertas.length > 0) {
    container.innerHTML = '<h4 style="margin-bottom: 12px; color: var(--color-text);">🚨 Alertas Inteligentes</h4>' +
      alertas.map(alerta => `
        <div class="alerta-item alerta-${alerta.tipo}">
          <span class="alerta-icono">${alerta.icono}</span>
          <div class="alerta-content">
            <div class="alerta-titulo">${alerta.titulo}</div>
            <div class="alerta-mensaje">${alerta.mensaje}</div>
          </div>
        </div>
      `).join('');
  }
}

// Show notification
function showNotification(message, type = 'info') {
  // Create notification element
  const notification = document.createElement('div');
  notification.className = `notification notification--${type}`;
  notification.innerHTML = `
    <span class="notification-icon">${type === 'success' ? '✅' : type === 'error' ? '❌' : 'ℹ️'}</span>
    <span class="notification-message">${message}</span>
    <button class="notification-close">&times;</button>
  `;

  // Add to page
  document.body.appendChild(notification);

  // Auto remove after 3 seconds
  setTimeout(() => {
    if (notification.parentElement) {
      notification.remove();
    }
  }, 3000);

  // Close on click
  notification.querySelector('.notification-close').addEventListener('click', () => {
    notification.remove();
  });
}

// Show drill-down modal for month details
function showMonthDrillDown(mesData) {
  // Create modal if it doesn't exist
  let modal = document.getElementById('drilldown-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'drilldown-modal';
    modal.className = 'modal-overlay';
    modal.innerHTML = `
      <div class="modal-content">
        <div class="modal-header">
          <h3>Detalle del Mes: ${mesData.mes}</h3>
          <button class="modal-close">&times;</button>
        </div>
        <div class="modal-body">
          <div class="drilldown-grid">
            <div class="drilldown-section">
              <h4>Ingresos y Gastos</h4>
              <div class="drilldown-item">
                <span>Ingresos:</span>
                <span class="value positive">${formatCurrency(mesData.ingresos)}</span>
              </div>
              <div class="drilldown-item">
                <span>Gastos Operativos:</span>
                <span class="value negative">${formatCurrency(mesData.gastos_operativos)}</span>
              </div>
              <div class="drilldown-item total">
                <span>Flujo Operativo:</span>
                <span class="value ${mesData.flujo_operativo >= 0 ? 'positive' : 'negative'}">${formatCurrency(mesData.flujo_operativo)}</span>
              </div>
            </div>
            <div class="drilldown-section">
              <h4>Impuestos</h4>
              <div class="drilldown-item">
                <span>IVA 303:</span>
                <span class="value negative">${formatCurrency(mesData.iva_303)}</span>
              </div>
              <div class="drilldown-item">
                <span>IRPF 115:</span>
                <span class="value negative">${formatCurrency(mesData.irpf_115)}</span>
              </div>
              <div class="drilldown-item">
                <span>IRPF 111:</span>
                <span class="value negative">${formatCurrency(mesData.irpf_111)}</span>
              </div>
              <div class="drilldown-item">
                <span>Seguridad Social:</span>
                <span class="value negative">${formatCurrency(mesData.seguridad_social)}</span>
              </div>
              <div class="drilldown-item total">
                <span>Total Impuestos:</span>
                <span class="value negative">${formatCurrency(mesData.total_impuestos)}</span>
              </div>
            </div>
            <div class="drilldown-section">
              <h4>Resultados</h4>
              <div class="drilldown-item">
                <span>Flujo Neto:</span>
                <span class="value ${mesData.flujo_neto >= 0 ? 'positive' : 'negative'}">${formatCurrency(mesData.flujo_neto)}</span>
              </div>
              <div class="drilldown-item">
                <span>Tesorería Acumulada:</span>
                <span class="value ${mesData.tesoreria_acumulada >= 0 ? 'positive' : 'negative'}">${formatCurrency(mesData.tesoreria_acumulada)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    // Close modal events
    modal.querySelector('.modal-close').addEventListener('click', () => {
      modal.style.display = 'none';
    });
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modal.style.display = 'none';
      }
    });
  }

  modal.style.display = 'flex';
}

// Initialize drag and drop for dashboard widgets
function initDragAndDrop() {
  const kpiGrid = document.getElementById('kpi-grid');
  const chartContainers = document.querySelectorAll('.chart-container');

  if (kpiGrid) {
    new Sortable(kpiGrid, {
      animation: 150,
      ghostClass: 'sortable-ghost',
      chosenClass: 'sortable-chosen',
      dragClass: 'sortable-drag',
      handle: '.kpi-card',
      onEnd: function(evt) {
        // Save new order to localStorage
        saveDashboardLayout();
        showNotification('Orden de KPIs actualizado', 'success');
      }
    });
  }

  chartContainers.forEach(container => {
    new Sortable(container.parentElement, {
      animation: 150,
      ghostClass: 'sortable-ghost',
      chosenClass: 'sortable-chosen',
      dragClass: 'sortable-drag',
      handle: '.chart-container',
      onEnd: function(evt) {
        // Save new order to localStorage
        saveDashboardLayout();
        showNotification('Orden de gráficos actualizado', 'success');
      }
    });
  });
}

// Save dashboard layout to localStorage
function saveDashboardLayout() {
  const layout = {
    kpiOrder: Array.from(document.querySelectorAll('.kpi-card')).map(card => card.dataset.kpi),
    chartOrder: Array.from(document.querySelectorAll('.chart-widget')).map(chart => chart.dataset.chart)
  };
  localStorage.setItem('dashboardLayout', JSON.stringify(layout));
}

// Load dashboard layout from localStorage
function loadDashboardLayout() {
  const layout = JSON.parse(localStorage.getItem('dashboardLayout'));
  if (layout) {
    // Reorder KPIs
    const kpiGrid = document.getElementById('kpi-grid');
    if (kpiGrid && layout.kpiOrder) {
      const kpiCards = Array.from(kpiGrid.children);
      layout.kpiOrder.forEach(kpiType => {
        const card = kpiCards.find(c => c.dataset.kpi === kpiType);
        if (card) kpiGrid.appendChild(card);
      });
    }

    // Reorder charts
    const dashboardView = document.getElementById('view-dashboard');
    if (dashboardView && layout.chartOrder) {
      const charts = Array.from(dashboardView.querySelectorAll('.chart-widget'));
      layout.chartOrder.forEach(chartType => {
        const chart = charts.find(c => c.dataset.chart === chartType);
        if (chart) {
          // Find the position after KPIs
          const kpiGrid = dashboardView.querySelector('.kpi-grid');
          if (kpiGrid) {
            kpiGrid.insertAdjacentElement('afterend', chart);
          }
        }
      });
    }
  }
}

// Initialize theme toggle
function initThemeToggle() {
  const themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) {
    // Load saved theme
    const savedTheme = localStorage.getItem('theme') || 'auto';
    setTheme(savedTheme);

    themeToggle.addEventListener('click', () => {
      const currentTheme = document.documentElement.getAttribute('data-color-scheme') || 'light';
      let newTheme;

      if (currentTheme === 'light') {
        newTheme = 'dark';
      } else if (currentTheme === 'dark') {
        newTheme = 'auto';
      } else {
        newTheme = 'light';
      }

      setTheme(newTheme);
      showNotification(`Tema cambiado a ${newTheme === 'auto' ? 'automático' : newTheme}`, 'info');
    });
  }
}

// Set theme
function setTheme(theme) {
  const themeToggle = document.getElementById('theme-toggle');
  const themeIcon = themeToggle.querySelector('.theme-icon');
  const themeText = themeToggle.querySelector('.theme-text');

  if (theme === 'auto') {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    document.documentElement.setAttribute('data-color-scheme', prefersDark ? 'dark' : 'light');
    themeIcon.textContent = '🌙';
    themeText.textContent = 'Modo Automático';
  } else {
    document.documentElement.setAttribute('data-color-scheme', theme);
    themeIcon.textContent = theme === 'dark' ? '☀️' : '🌙';
    themeText.textContent = theme === 'dark' ? 'Modo Claro' : 'Modo Oscuro';
  }

  localStorage.setItem('theme', theme);

  // Listen for system theme changes when in auto mode
  if (theme === 'auto') {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
      if (localStorage.getItem('theme') === 'auto') {
        document.documentElement.setAttribute('data-color-scheme', e.matches ? 'dark' : 'light');
      }
    });
  }
}

// Initialize app
function init() {
  initializeData();
  initNavigation();
  initThemeToggle();
  renderDashboard();
  renderDetalleMensual();
  renderCategorias();
  renderCalendarioFiscal();
  renderConfiguracion();
  renderExportar();
  initDragAndDrop();
  loadDashboardLayout();
}

// Start app when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}