/**
 * Bistrô NeoGourmet — Sistema de Gestão do Restaurante
 * Frontend com HTML5 e Tailwind CSS
 * Implementação estrita do spec.md (APENAS 2 TELAS: Resumo e Gestão de Clientes)
 * Integração completa de clientes.json e pedidos.json
 */

// Estado Global da Aplicação
const state = {
  telaAtiva: 'resumo', // 'resumo' ou 'clientes'
  clientes: [],
  pedidos: [],
  isApiOnline: false,
  apiBaseUrl: window.location.origin.includes('http') ? window.location.origin : 'http://localhost:8000',
  
  // Filtros da tela de Gestão de Clientes
  filtrosClientes: {
    busca: '', // busca por nome, telefone ou cpf
    bairro: 'todos',
    promocoes: 'todos',
    origem: 'todos',
    ordenacao: 'recentes',
    itensPorPagina: 15,
    paginaAtual: 1
  },

  // Filtro da tabela de pedidos da tela de Resumo
  buscaPedidosResumo: '',

  clienteEmEdicao: null,
  clienteParaExcluir: null
};

// Cores temáticas para os avatares (DESIGN.md - Paleta Theo Wilder + Finexy)
const AVATAR_CORES = [
  { bg: 'bg-[#EFF6FF]', text: 'text-[#0030D6]' },
  { bg: 'bg-[#FFF0EB]', text: 'text-[#F65E35]' },
  { bg: 'bg-[#FEF3C7]', text: 'text-[#B45309]' },
  { bg: 'bg-[#ECFDF5]', text: 'text-[#065F46]' },
  { bg: 'bg-[#F5F3FF]', text: 'text-[#7C3AED]' }
];

// ==========================================================================
// 1. NAVEGAÇÃO ENTRE AS 2 TELAS (spec.md Requisito 1)
// ==========================================================================

function navegarTela(nomeTela) {
  state.telaAtiva = nomeTela;

  const viewResumo = document.getElementById('viewResumo');
  const viewClientes = document.getElementById('viewClientes');
  const tabResumoBtn = document.getElementById('tabResumoBtn');
  const tabClientesBtn = document.getElementById('tabClientesBtn');
  const sideBtnResumo = document.getElementById('sideBtnResumo');
  const sideBtnClientes = document.getElementById('sideBtnClientes');

  if (nomeTela === 'resumo') {
    // Exibe Tela de Resumo
    if (viewResumo) viewResumo.classList.remove('hidden');
    if (viewClientes) viewClientes.classList.add('hidden');

    // Estilo dos botões da Topbar
    if (tabResumoBtn) {
      tabResumoBtn.className = 'flex items-center gap-1.5 px-3.5 sm:px-5 py-2 rounded-full text-xs font-bold transition-all bg-primary text-white shadow-pill';
    }
    if (tabClientesBtn) {
      tabClientesBtn.className = 'flex items-center gap-1.5 px-3.5 sm:px-5 py-2 rounded-full text-xs font-semibold text-[#6B7280] hover:text-[#111827] transition-all';
    }

    // Estilo dos botões da Mini-Sidebar
    if (sideBtnResumo) {
      sideBtnResumo.className = 'w-11 h-11 rounded-2xl bg-primary text-white flex items-center justify-center shadow-sm relative group transition-all';
    }
    if (sideBtnClientes) {
      sideBtnClientes.className = 'w-11 h-11 rounded-2xl text-[#6B7280] hover:bg-[#F0F1F3] hover:text-[#111827] flex items-center justify-center transition-all relative';
    }

    renderizarTelaResumo();
    redimensionarGraficosPlotly();
  } else {
    // Exibe Tela de Gestão de Clientes
    if (viewResumo) viewResumo.classList.add('hidden');
    if (viewClientes) viewClientes.classList.remove('hidden');

    // Estilo dos botões da Topbar
    if (tabResumoBtn) {
      tabResumoBtn.className = 'flex items-center gap-1.5 px-3.5 sm:px-5 py-2 rounded-full text-xs font-semibold text-[#6B7280] hover:text-[#111827] transition-all';
    }
    if (tabClientesBtn) {
      tabClientesBtn.className = 'flex items-center gap-1.5 px-3.5 sm:px-5 py-2 rounded-full text-xs font-bold transition-all bg-primary text-white shadow-pill';
    }

    // Estilo dos botões da Mini-Sidebar
    if (sideBtnResumo) {
      sideBtnResumo.className = 'w-11 h-11 rounded-2xl text-[#6B7280] hover:bg-[#F0F1F3] hover:text-[#111827] flex items-center justify-center transition-all relative';
    }
    if (sideBtnClientes) {
      sideBtnClientes.className = 'w-11 h-11 rounded-2xl bg-primary text-white flex items-center justify-center shadow-sm relative group transition-all';
    }

    renderizarTabelaClientes();
  }
}

// ==========================================================================
// 2. VALIDAÇÃO MATEMÁTICA DE CPF & UTILITÁRIOS (metodos.py e validarCPF.py)
// ==========================================================================

function validarCPF(cpf) {
  if (!cpf) return null;
  const numeros = cpf.toString().replace(/\D/g, '');

  if (numeros.length !== 11) return null;
  if (/^(\d)\1{10}$/.test(numeros)) return null;

  for (let posicao = 9; posicao <= 10; posicao++) {
    let soma = 0;
    for (let i = 0; i < posicao; i++) {
      soma += parseInt(numeros.charAt(i), 10) * (posicao + 1 - i);
    }
    const digito = ((soma * 10) % 11) % 10;
    if (digito !== parseInt(numeros.charAt(posicao), 10)) {
      return null;
    }
  }

  return numeros;
}

function formatarCPF(cpf) {
  if (!cpf) return '';
  const limpo = cpf.toString().replace(/\D/g, '').slice(0, 11);
  return limpo.replace(/(\d{3})(\d{3})?(\d{3})?(\d{2})?/, (match, p1, p2, p3, p4) => {
    let res = p1;
    if (p2) res += `.${p2}`;
    if (p3) res += `.${p3}`;
    if (p4) res += `-${p4}`;
    return res;
  });
}

function formatarTelefone(telefone) {
  if (!telefone) return '';
  const limpo = telefone.toString().replace(/\D/g, '').slice(0, 11);
  if (limpo.length <= 10) {
    return limpo.replace(/(\d{2})(\d{4})?(\d{4})?/, (match, p1, p2, p3) => {
      let res = `(${p1}`;
      if (p2) res += `) ${p2}`;
      if (p3) res += `-${p3}`;
      return res;
    });
  } else {
    return limpo.replace(/(\d{2})(\d{5})?(\d{4})?/, (match, p1, p2, p3) => {
      let res = `(${p1}`;
      if (p2) res += `) ${p2}`;
      if (p3) res += `-${p3}`;
      return res;
    });
  }
}

function formatarMoeda(valor) {
  return (Number(valor) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function obterIniciais(nome) {
  if (!nome) return 'CL';
  const partes = nome.trim().split(/\s+/);
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
}

function obterDataHoraAtualFormatada() {
  const agora = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const dia = pad(agora.getDate());
  const mes = pad(agora.getMonth() + 1);
  const ano = agora.getFullYear();
  const hora = pad(agora.getHours());
  const min = pad(agora.getMinutes());
  const seg = pad(agora.getSeconds());
  return `${dia}/${mes}/${ano} ${hora}:${min}:${seg}`;
}

function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// ==========================================================================
// 3. CARREGAMENTO E SINCRONIZAÇÃO DE DADOS (clientes.json & pedidos.json)
// ==========================================================================

async function verificarConexaoAPI(manual = false) {
  // Lista de portas e origens candidatas do servidor FastAPI (server.py)
  const candidatos = [
    'http://localhost:8000',
    'http://127.0.0.1:8000',
    window.location.origin
  ];

  for (const url of candidatos) {
    if (!url || url === 'null' || url.startsWith('file')) continue;
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 1500);

      const res = await fetch(`${url}/api/estatisticas`, { signal: controller.signal });
      clearTimeout(timeoutId);

      if (res.ok) {
        const estavaOffline = !state.isApiOnline;
        state.apiBaseUrl = url;
        state.isApiOnline = true;
        atualizarPillConexao(true);

        if (manual) {
          mostrarToast('Servidor Conectado! As alterações serão gravadas em clientes.json.', 'success');
        }

        // Se reconectou e tinha alterações locais pendentes, sincroniza com o arquivo clientes.json
        if (estavaOffline && state.clientes.length > 0) {
          sincronizarBaseComDiscoSilencioso();
        }
        return true;
      }
    } catch (err) {
      // tenta o próximo candidato
    }
  }

  state.isApiOnline = false;
  atualizarPillConexao(false);
  if (manual) {
    mostrarToast('Servidor desconectado! Inicie "python server.py" no terminal do VS Code.', 'warning');
  }
  return false;
}

function atualizarPillConexao(online) {
  const pill = document.getElementById('connectionPill');
  const dot = document.getElementById('statusDot');
  const text = document.getElementById('statusText');
  const banner = document.getElementById('offlineWarningBanner');

  if (!pill || !dot || !text) return;

  if (online) {
    pill.className = 'flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#ECFDF5] text-[#065F46] border border-[#A7F3D0] shadow-sm select-none cursor-pointer';
    dot.className = 'w-2 h-2 rounded-full bg-[#10B981] animate-pulse';
    text.textContent = '• Conectado ao clientes.json';
    if (banner) banner.classList.add('hidden');
  } else {
    pill.className = 'flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A] shadow-sm select-none cursor-pointer';
    dot.className = 'w-2 h-2 rounded-full bg-[#F59E0B]';
    text.textContent = '⚠️ Offline (inicie: python server.py)';
    if (banner) banner.classList.remove('hidden');
  }
}

async function sincronizarBaseComDiscoSilencioso() {
  if (!state.isApiOnline || state.clientes.length === 0) return;
  try {
    await fetch(`${state.apiBaseUrl}/api/clientes/sincronizar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state.clientes)
    });
  } catch (e) {
    console.warn('Erro ao sincronizar base silenciosamente:', e);
  }
}

async function carregarDadosCompletos() {
  const online = await verificarConexaoAPI();

  if (online) {
    try {
      const [resClientes, resPedidos] = await Promise.all([
        fetch(`${state.apiBaseUrl}/api/clientes`),
        fetch(`${state.apiBaseUrl}/api/pedidos`)
      ]);

      if (resClientes.ok && resPedidos.ok) {
        state.clientes = await resClientes.json();
        state.pedidos = await resPedidos.json();
        
        // Cache no LocalStorage para redundância
        localStorage.setItem('neogourmet_clientes_v2', JSON.stringify(state.clientes));
        localStorage.setItem('neogourmet_pedidos_v2', JSON.stringify(state.pedidos));
        
        atualizarInterface();
        return;
      }
    } catch (e) {
      console.warn('Erro ao carregar dados da API, tentando arquivos locais JSON...');
    }
  }

  // Tentativa de carregar diretamente os arquivos clientes.json e pedidos.json
  try {
    const [resClientes, resPedidos] = await Promise.all([
      fetch('clientes.json'),
      fetch('pedidos.json')
    ]);

    if (resClientes.ok && resPedidos.ok) {
      state.clientes = await resClientes.json();
      state.pedidos = await resPedidos.json();

      localStorage.setItem('neogourmet_clientes_v2', JSON.stringify(state.clientes));
      localStorage.setItem('neogourmet_pedidos_v2', JSON.stringify(state.pedidos));

      atualizarInterface();
      return;
    }
  } catch (e) {
    console.warn('Fetch direto de JSON não disponível, buscando do LocalStorage...');
  }

  // Fallback LocalStorage
  const localClientes = localStorage.getItem('neogourmet_clientes_v2');
  const localPedidos = localStorage.getItem('neogourmet_pedidos_v2');

  if (localClientes && localPedidos) {
    try {
      state.clientes = JSON.parse(localClientes);
      state.pedidos = JSON.parse(localPedidos);
    } catch (e) {
      console.error('Falha ao processar dados do LocalStorage.');
    }
  }

  atualizarInterface();
}

function atualizarInterface() {
  atualizarBadgesHeader();
  atualizarFiltrosBairros();
  renderizarTelaResumo();
  carregarResumoVendas();
  carregarTaxasEntrega();
  carregarRankingClientes();
  renderizarTabelaClientes();
  carregarGraficosPlotly();
}

function formatarMoedaBRL(valor) {
  if (valor === null || valor === undefined || Number.isNaN(Number(valor))) {
    return '—';
  }
  return Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function renderizarCardsResumoVendas(dados) {
  const mapa = {
    'stat-ticket-medio': dados ? dados.ticket_medio : null,
    'stat-mediana': dados ? dados.mediana : null,
    'stat-p90': dados ? dados.p90 : null,
    'stat-desvio-padrao': dados ? dados.desvio_padrao : null
  };

  Object.entries(mapa).forEach(([id, valor]) => {
    const el = document.getElementById(id);
    if (el) el.textContent = formatarMoedaBRL(valor);
  });
}

async function carregarResumoVendas() {
  try {
    const res = await fetch(`${state.apiBaseUrl}/api/vendas/resumo`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const dados = await res.json();
    renderizarCardsResumoVendas(dados);
  } catch (err) {
    console.warn('Não foi possível carregar /api/vendas/resumo:', err);
    renderizarCardsResumoVendas(null);
  }
}

function renderizarCardsTaxas(dados) {
  const elEntrega = document.getElementById('kpi-taxa-entrega');
  const elServico = document.getElementById('kpi-taxa-servico');
  const elGratis = document.getElementById('kpi-entrega-gratis');
  const elGratisDesc = document.getElementById('kpi-entrega-gratis-desc');

  if (!dados) {
    if (elEntrega) elEntrega.textContent = '—';
    if (elServico) elServico.textContent = '—';
    if (elGratis) elGratis.textContent = '—';
    if (elGratisDesc) elGratisDesc.textContent = 'Dados disponíveis com o servidor ligado (python server.py).';
    return;
  }

  if (elEntrega) elEntrega.textContent = formatarMoedaBRL(dados.taxa_entrega_total);
  if (elServico) elServico.textContent = formatarMoedaBRL(dados.taxa_servico_total);
  if (elGratis) elGratis.textContent = `${Number(dados.entrega_gratis) || 0}`;
  if (elGratisDesc) elGratisDesc.textContent = `De ${Number(dados.pedidos_delivery) || 0} pedidos delivery no total.`;
}

async function carregarTaxasEntrega() {
  try {
    const res = await fetch(`${state.apiBaseUrl}/api/vendas/taxas`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const dados = await res.json();
    renderizarCardsTaxas(dados);
  } catch (err) {
    console.warn('Não foi possível carregar /api/vendas/taxas:', err);
    renderizarCardsTaxas(null);
  }
}

function renderizarRankingClientes(lista) {
  const tbody = document.getElementById('ranking-clientes-body');
  if (!tbody) return;

  if (!Array.isArray(lista) || lista.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="py-6 px-4 text-center text-slate-400 dark:text-slate-300">Nenhum cliente encontrado no ranking.</td></tr>';
    return;
  }

  tbody.innerHTML = lista.map((item, idx) => {
    const nivelTexto = escapeHtml(item.nivel || 'Regular');
    const isVip = String(item.nivel || '').toUpperCase() === 'VIP';
    const badgeClasse = isVip
      ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300 border border-amber-300/60 dark:border-amber-500/30'
      : 'bg-slate-100 text-slate-600 dark:bg-slate-700/60 dark:text-slate-300 border border-slate-200 dark:border-slate-600/40';

    return `
      <tr class="hover:bg-slate-50/70 dark:hover:bg-[#1e2438] transition-colors">
        <td class="py-2.5 px-4 font-bold text-slate-500 dark:text-slate-300">#${idx + 1}</td>
        <td class="py-2.5 px-4 font-semibold text-slate-900 dark:text-white">${escapeHtml(item.nome)}</td>
        <td class="py-2.5 px-4 text-slate-500 dark:text-slate-300">${escapeHtml(item.bairro)}</td>
        <td class="py-2.5 px-4 font-mono">${Number(item.pedidos) || 0}</td>
        <td class="py-2.5 px-4 font-bold text-slate-900 dark:text-white">${formatarMoedaBRL(item.gasto_total)}</td>
        <td class="py-2.5 px-4 text-right">
          <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold ${badgeClasse}">${nivelTexto}</span>
        </td>
      </tr>
    `;
  }).join('');
}

async function carregarRankingClientes() {
  const tbody = document.getElementById('ranking-clientes-body');
  try {
    const res = await fetch(`${state.apiBaseUrl}/api/vendas/ranking`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const dados = await res.json();
    renderizarRankingClientes(dados);
  } catch (err) {
    console.warn('Não foi possível carregar /api/vendas/ranking:', err);
    if (tbody) {
      tbody.innerHTML = '<tr><td colspan="6" class="py-6 px-4 text-center text-slate-400 dark:text-slate-300">Ranking disponível quando o servidor estiver ligado (python server.py).</td></tr>';
    }
  }
}

// ==========================================================================
// GRÁFICOS PLOTLY (gerados em Python por graficos.py com Pandas + NumPy)
// A API devolve {data, layout}; o plotly.js só desenha.
// ==========================================================================

const GRAFICOS_PLOTLY = [
  { nome: 'faturamento-unidade', elementoId: 'graficoFaturamentoUnidade' },
  { nome: 'faturamento-diario', elementoId: 'graficoFaturamentoDiario' },
  { nome: 'unidade-tipo', elementoId: 'graficoUnidadeTipo' },
  { nome: 'taxas', elementoId: 'graficoTaxasArrecadadas' }
];

function mensagemGrafico(elemento, texto) {
  elemento.innerHTML = `<div class="h-full flex items-center justify-center text-xs text-[#9CA3AF] text-center px-4">${texto}</div>`;
}

async function carregarGraficosPlotly() {
  await Promise.all(GRAFICOS_PLOTLY.map(async ({ nome, elementoId }) => {
    const elemento = document.getElementById(elementoId);
    if (!elemento) return;

    // Sem servidor (modo offline) ou sem a biblioteca: avisa em vez de quebrar
    if (!state.isApiOnline || typeof Plotly === 'undefined') {
      mensagemGrafico(elemento, 'Gráfico disponível com o servidor ligado (python server.py).');
      return;
    }

    try {
      const res = await fetch(`${state.apiBaseUrl}/api/graficos/${nome}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const fig = await res.json();
      if (!elemento.data) elemento.innerHTML = ''; // remove o "Carregando..." antes do 1º desenho
      // react() cria o gráfico na 1ª vez e só atualiza nas próximas (sem piscar)
      Plotly.react(elemento, fig.data, fig.layout, { responsive: true, displayModeBar: false });
    } catch (erro) {
      console.warn(`Erro ao carregar o gráfico ${nome}:`, erro);
      mensagemGrafico(elemento, 'Não foi possível carregar este gráfico.');
    }
  }));
}

// Gráficos desenhados com a tela escondida ficam com tamanho errado: reajusta ao voltar ao Resumo
function redimensionarGraficosPlotly() {
  if (typeof Plotly === 'undefined') return;
  GRAFICOS_PLOTLY.forEach(({ elementoId }) => {
    const elemento = document.getElementById(elementoId);
    if (elemento && elemento.data) Plotly.Plots.resize(elemento);
  });
}

function atualizarBadgesHeader() {
  const badgeHeader = document.getElementById('tabClientesCountBadge');
  const badgeSidebar = document.getElementById('sidebarClientBadge');
  const subheaderBadge = document.getElementById('clientesSubheaderBadge');

  const count = state.clientes.length;
  if (badgeHeader) badgeHeader.textContent = count;
  if (badgeSidebar) badgeSidebar.textContent = count;
  if (subheaderBadge) subheaderBadge.textContent = `${count} Clientes Ativos`;
}

// ==========================================================================
// 4. TELA 1: RESUMO DO RESTAURANTE (spec.md Requisito 1)
// ==========================================================================

function renderizarTelaResumo() {
  const totalPedidos = state.pedidos.length;
  const totalClientes = state.clientes.length;
  const faturamentoTotal = state.pedidos.reduce((acc, p) => acc + (Number(p.total) || 0), 0);
  const ticketMedio = totalPedidos > 0 ? faturamentoTotal / totalPedidos : 0;

  const promocoesCount = state.clientes.filter(c => c.aceita_promocoes).length;
  const taxaPromo = totalClientes > 0 ? ((promocoesCount / totalClientes) * 100).toFixed(1) : 0;

  // Atualiza Cards Hero
  const elPedidos = document.getElementById('resumoTotalPedidos');
  const elFaturamento = document.getElementById('resumoFaturamentoTotal');
  const elTicket = document.getElementById('resumoTicketMedio');
  const elClientes = document.getElementById('resumoTotalClientes');
  const elTaxaPromo = document.getElementById('resumoTaxaPromo');

  if (elPedidos) elPedidos.textContent = totalPedidos;
  if (elFaturamento) elFaturamento.textContent = formatarMoeda(faturamentoTotal);
  if (elTicket) elTicket.textContent = formatarMoeda(ticketMedio);
  if (elClientes) elClientes.textContent = totalClientes;
  if (elTaxaPromo) elTaxaPromo.textContent = `${taxaPromo}%`;

  // Contagem por Tipo de Pedido (mesa, delivery, balcão)
  let mesaCount = 0, deliveryCount = 0, balcaoCount = 0;
  state.pedidos.forEach(p => {
    const t = (p.tipo || '').toLowerCase();
    if (t.includes('mesa') || t.includes('salao') || t.includes('salão')) mesaCount++;
    else if (t.includes('delivery')) deliveryCount++;
    else if (t.includes('balcão') || t.includes('balcao')) balcaoCount++;
  });

  const elPMesa = document.getElementById('resumoPedidosMesa');
  const elPDelivery = document.getElementById('resumoPedidosDelivery');
  const elPBalcao = document.getElementById('resumoPedidosBalcao');
  if (elPMesa) elPMesa.textContent = `${mesaCount} mesa`;
  if (elPDelivery) elPDelivery.textContent = `${deliveryCount} delivery`;
  if (elPBalcao) elPBalcao.textContent = `${balcaoCount} balcão`;

  // Renderiza Gráfico/Barras de Tipos de Atendimento
  const containerTipos = document.getElementById('containerTiposPedidos');
  if (containerTipos && totalPedidos > 0) {
    const pMesa = Math.round((mesaCount / totalPedidos) * 100);
    const pDelivery = Math.round((deliveryCount / totalPedidos) * 100);
    const pBalcao = Math.round((balcaoCount / totalPedidos) * 100);

    containerTipos.innerHTML = `
      <div>
        <div class="flex items-center justify-between text-xs mb-1">
          <span class="font-medium text-[#111827] flex items-center gap-1.5">
            <span class="w-2.5 h-2.5 rounded-full bg-chart-blue"></span> Mesa / Salão
          </span>
          <span class="font-bold text-[#111827] tabular-nums">${mesaCount} pedidos (${pMesa}%)</span>
        </div>
        <div class="w-full h-2.5 bg-[#F0F1F3] rounded-full overflow-hidden">
          <div class="h-full bg-chart-blue rounded-full transition-all duration-500" style="width: ${pMesa}%;"></div>
        </div>
      </div>

      <div>
        <div class="flex items-center justify-between text-xs mb-1">
          <span class="font-medium text-[#111827] flex items-center gap-1.5">
            <span class="w-2.5 h-2.5 rounded-full bg-accent-orange"></span> Delivery
          </span>
          <span class="font-bold text-[#111827] tabular-nums">${deliveryCount} pedidos (${pDelivery}%)</span>
        </div>
        <div class="w-full h-2.5 bg-[#F0F1F3] rounded-full overflow-hidden">
          <div class="h-full striped-bar-orange rounded-full transition-all duration-500" style="width: ${pDelivery}%;"></div>
        </div>
      </div>

      <div>
        <div class="flex items-center justify-between text-xs mb-1">
          <span class="font-medium text-[#111827] flex items-center gap-1.5">
            <span class="w-2.5 h-2.5 rounded-full bg-[#18181B]"></span> Retirada no Balcão
          </span>
          <span class="font-bold text-[#111827] tabular-nums">${balcaoCount} pedidos (${pBalcao}%)</span>
        </div>
        <div class="w-full h-2.5 bg-[#F0F1F3] rounded-full overflow-hidden">
          <div class="h-full bg-[#18181B] rounded-full transition-all duration-500" style="width: ${pBalcao}%;"></div>
        </div>
      </div>
    `;

    const elCanalPred = document.getElementById('resumoCanalPredominante');
    if (elCanalPred) {
      if (mesaCount >= deliveryCount && mesaCount >= balcaoCount) elCanalPred.textContent = 'Mesa / Salão';
      else if (deliveryCount >= mesaCount && deliveryCount >= balcaoCount) elCanalPred.textContent = 'Delivery';
      else elCanalPred.textContent = 'Balcão';
    }
  }

  // Renderiza Desempenho por Unidade
  const containerUnidades = document.getElementById('containerUnidades');
  if (containerUnidades && totalPedidos > 0) {
    const unidadesCount = {};
    state.pedidos.forEach(p => {
      const u = p.unidade || 'Outros';
      unidadesCount[u] = (unidadesCount[u] || 0) + 1;
    });

    const ordenadas = Object.entries(unidadesCount).sort((a, b) => b[1] - a[1]);
    const maxUnidade = ordenadas[0] ? ordenadas[0][1] : 1;

    containerUnidades.innerHTML = ordenadas.map(([unidade, qtd], idx) => {
      const p = Math.round((qtd / totalPedidos) * 100);
      const isLider = idx === 0;
      const barClass = isLider ? 'bg-accent-orange' : 'bg-primary';

      return `
        <div>
          <div class="flex items-center justify-between text-xs mb-1">
            <span class="font-medium text-[#111827]">${unidade}</span>
            <span class="font-bold text-[#111827] tabular-nums">${qtd} pedidos (${p}%)</span>
          </div>
          <div class="w-full h-2.5 bg-[#F0F1F3] rounded-full overflow-hidden">
            <div class="h-full ${barClass} rounded-full transition-all duration-500" style="width: ${Math.round((qtd / maxUnidade) * 100)}%;"></div>
          </div>
        </div>
      `;
    }).join('');

    const elUnidadeLider = document.getElementById('resumoUnidadeLider');
    if (elUnidadeLider && ordenadas[0]) {
      elUnidadeLider.textContent = ordenadas[0][0];
    }
  }

  // Renderiza Top 5 Itens do Cardápio
  const containerTopItens = document.getElementById('containerTopItens');
  if (containerTopItens) {
    const itensCount = {};
    const itensFaturamento = {};

    state.pedidos.forEach(p => {
      (p.itens || []).forEach(it => {
        const nome = it.item || 'Item';
        const qtd = Number(it.quantidade) || 1;
        const pu = Number(it.preco_unitario) || 0;
        itensCount[nome] = (itensCount[nome] || 0) + qtd;
        itensFaturamento[nome] = (itensFaturamento[nome] || 0) + (qtd * pu);
      });
    });

    const topItens = Object.entries(itensCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    if (topItens.length > 0) {
      containerTopItens.innerHTML = topItens.map(([item, qtd], idx) => {
        const fat = itensFaturamento[item] || 0;
        return `
          <div class="py-2.5 flex items-center justify-between">
            <div class="flex items-center gap-2">
              <span class="w-5 h-5 rounded-full bg-[#F0F1F3] text-[#111827] font-bold text-[10px] flex items-center justify-center">${idx + 1}</span>
              <div>
                <div class="font-bold text-[#111827]">${item}</div>
                <div class="text-[10px] text-[#6B7280]">${qtd} saídas</div>
              </div>
            </div>
            <div class="font-extrabold text-accent-orange tabular-nums">${formatarMoeda(fat)}</div>
          </div>
        `;
      }).join('');

      const elCampeao = document.getElementById('resumoItemCampeao');
      if (elCampeao && topItens[0]) elCampeao.textContent = topItens[0][0];
    }
  }

  // Renderiza Tabela de Pedidos Recentes
  renderizarTabelaPedidosRecentes();
}

function renderizarTabelaPedidosRecentes() {
  const tbody = document.getElementById('tabelaPedidosResumoBody');
  const info = document.getElementById('pedidosResumoInfo');
  if (!tbody) return;

  const termoBusca = (state.buscaPedidosResumo || '').toLowerCase().trim();

  // Mapeia CPF para Nome do Cliente
  const mapaClientes = {};
  state.clientes.forEach(c => {
    mapaClientes[c.cpf] = c.nome;
  });

  let pedidosFiltrados = [...state.pedidos];

  if (termoBusca) {
    pedidosFiltrados = pedidosFiltrados.filter(p => {
      const idMatch = String(p.id).includes(termoBusca);
      const cpfMatch = String(p.cpf_cliente || '').includes(termoBusca.replace(/\D/g, ''));
      const unidadeMatch = (p.unidade || '').toLowerCase().includes(termoBusca);
      const tipoMatch = (p.tipo || '').toLowerCase().includes(termoBusca);
      const nomeCliente = (mapaClientes[p.cpf_cliente] || '').toLowerCase();
      const nomeMatch = nomeCliente.includes(termoBusca);
      return idMatch || cpfMatch || unidadeMatch || tipoMatch || nomeMatch;
    });
  }

  const exibidos = pedidosFiltrados.slice(0, 10); // Exibe os 10 primeiros mais relevantes

  if (info) {
    info.textContent = `Exibindo ${exibidos.length} de ${pedidosFiltrados.length} pedidos encontrados`;
  }

  if (exibidos.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="py-6 text-center text-[#9CA3AF]">Nenhum pedido encontrado.</td></tr>`;
    return;
  }

  tbody.innerHTML = exibidos.map(p => {
    const nomeCliente = mapaClientes[p.cpf_cliente] || 'Cliente Cadastrado';
    const cpfFormatado = formatarCPF(p.cpf_cliente);
    
    // Resumo dos itens
    const itensResumo = (p.itens || []).map(i => `${i.quantidade}x ${i.item}`).join(', ');

    // Badges de tipo
    const tipo = (p.tipo || '').toLowerCase();
    let badgeTipo = 'bg-[#F0F1F3] text-[#374151]';
    if (tipo.includes('mesa')) badgeTipo = 'bg-[#EFF6FF] text-chart-blue';
    else if (tipo.includes('delivery')) badgeTipo = 'bg-accent-orange-light text-accent-orange';
    else if (tipo.includes('balcão') || tipo.includes('balcao')) badgeTipo = 'bg-[#FEF3C7] text-[#92400E]';

    return `
      <tr class="hover:bg-[#F9FAFB] transition-colors">
        <td class="py-2.5 px-4 font-mono font-bold text-[#111827]">#${p.id}</td>
        <td class="py-2.5 px-4">
          <div class="font-bold text-[#111827]">${escapeHtml(nomeCliente)}</div>
          <div class="text-[10px] text-[#6B7280] font-mono tabular-nums">${cpfFormatado}</div>
        </td>
        <td class="py-2.5 px-4 text-[#4B5563]">${escapeHtml(p.unidade || 'Centro')}</td>
        <td class="py-2.5 px-4">
          <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${badgeTipo}">
            ${escapeHtml(p.tipo || 'balcão')}
          </span>
        </td>
        <td class="py-2.5 px-4 text-[#6B7280] max-w-xs truncate" title="${escapeHtml(itensResumo)}">${escapeHtml(itensResumo)}</td>
        <td class="py-2.5 px-4 font-extrabold text-[#111827] tabular-nums">${formatarMoeda(p.total)}</td>
        <td class="py-2.5 px-4 text-right text-[11px] text-[#6B7280] tabular-nums">${p.data_hora || '-'}</td>
      </tr>
    `;
  }).join('');
}

// ==========================================================================
// 5. TELA 2: GESTÃO DE CLIENTES (spec.md Requisito 1 & Filtros Explícitos)
// ==========================================================================

function atualizarFiltrosBairros() {
  const select = document.getElementById('filterBairro');
  if (!select) return;

  const bairroAtual = state.filtrosClientes.bairro;
  const bairros = Array.from(new Set(state.clientes.map(c => c.bairro?.trim()).filter(Boolean))).sort();

  const optionsHtml = ['<option value="todos">Todos os Bairros</option>']
    .concat(bairros.map(b => `<option value="${b}" ${b === bairroAtual ? 'selected' : ''}>${b}</option>`))
    .join('');

  select.innerHTML = optionsHtml;

  // Datalist do formulário de cadastro/edição
  const datalist = document.getElementById('bairrosDatalist');
  if (datalist) {
    datalist.innerHTML = bairros.map(b => `<option value="${b}">`).join('');
  }
}

function filtrarClientes() {
  const { busca, bairro, promocoes, origem, ordenacao } = state.filtrosClientes;
  const buscaLower = busca.toLowerCase().trim();
  const buscaDigitos = busca.replace(/\D/g, '');

  // Mapa de pedidos por CPF para ordenação por pedidos
  const contagemPedidos = {};
  state.pedidos.forEach(p => {
    const cpf = p.cpf_cliente;
    contagemPedidos[cpf] = (contagemPedidos[cpf] || 0) + 1;
  });

  let filtrados = state.clientes.filter(cliente => {
    // FILTROS EXPLÍCITOS DO spec.md: Busca por NOME, TELEFONE ou CPF
    if (buscaLower) {
      const nomeMatch = cliente.nome?.toLowerCase().includes(buscaLower);
      const cpfMatch = buscaDigitos ? cliente.cpf?.includes(buscaDigitos) : false;
      const telMatch = buscaDigitos ? cliente.telefone?.replace(/\D/g, '').includes(buscaDigitos) : false;
      if (!nomeMatch && !cpfMatch && !telMatch) return false;
    }

    // Filtro Bairro
    if (bairro !== 'todos') {
      if (cliente.bairro?.trim().toLowerCase() !== bairro.toLowerCase()) return false;
    }

    // Filtro Promoções
    if (promocoes === 'sim' && !cliente.aceita_promocoes) return false;
    if (promocoes === 'nao' && cliente.aceita_promocoes) return false;

    // Filtro Origem
    if (origem !== 'todos') {
      if ((cliente.fonte || '').toLowerCase() !== origem.toLowerCase()) return false;
    }

    return true;
  });

  // Ordenação
  if (ordenacao === 'nome') {
    filtrados.sort((a, b) => (a.nome || '').localeCompare(b.nome || ''));
  } else if (ordenacao === 'bairro') {
    filtrados.sort((a, b) => (a.bairro || '').localeCompare(b.bairro || ''));
  } else if (ordenacao === 'pedidos') {
    filtrados.sort((a, b) => (contagemPedidos[b.cpf] || 0) - (contagemPedidos[a.cpf] || 0));
  }

  return filtrados;
}

function renderizarTabelaClientes() {
  const tbody = document.getElementById('clientesTableBody');
  const emptyState = document.getElementById('clientesEmptyState');
  const countInfo = document.getElementById('clientesCountInfo');
  const pageIndicator = document.getElementById('pageIndicator');
  const btnPrev = document.getElementById('btnPrevPage');
  const btnNext = document.getElementById('btnNextPage');

  if (!tbody) return;

  const clientesFiltrados = filtrarClientes();
  const total = clientesFiltrados.length;

  // Lógica de Paginação (Alta Densidade)
  const itensPorPagina = state.filtrosClientes.itensPorPagina === 'todos' 
    ? total 
    : Number(state.filtrosClientes.itensPorPagina) || 15;

  const totalPaginas = Math.max(1, Math.ceil(total / itensPorPagina));
  if (state.filtrosClientes.paginaAtual > totalPaginas) {
    state.filtrosClientes.paginaAtual = totalPaginas;
  }
  const paginaAtual = state.filtrosClientes.paginaAtual;

  const inicio = (paginaAtual - 1) * itensPorPagina;
  const fim = Math.min(inicio + itensPorPagina, total);
  const clientesPaginados = clientesFiltrados.slice(inicio, fim);

  // Atualiza indicadores de paginação
  if (countInfo) {
    countInfo.textContent = total > 0 
      ? `Exibindo ${inicio + 1}–${fim} de ${total} clientes filtrados (${state.clientes.length} no total)`
      : `0 clientes encontrados`;
  }
  if (pageIndicator) pageIndicator.textContent = `Página ${paginaAtual} de ${totalPaginas}`;
  if (btnPrev) btnPrev.disabled = paginaAtual <= 1;
  if (btnNext) btnNext.disabled = paginaAtual >= totalPaginas;

  if (total === 0) {
    tbody.innerHTML = '';
    if (emptyState) emptyState.classList.remove('hidden');
    return;
  }

  if (emptyState) emptyState.classList.add('hidden');

  // Mapeia histórico de pedidos por CPF
  const pedidosPorCpf = {};
  const gastoPorCpf = {};
  state.pedidos.forEach(p => {
    const cpf = p.cpf_cliente;
    pedidosPorCpf[cpf] = (pedidosPorCpf[cpf] || 0) + 1;
    gastoPorCpf[cpf] = (gastoPorCpf[cpf] || 0) + (Number(p.total) || 0);
  });

  tbody.innerHTML = clientesPaginados.map((cliente, idx) => {
    const iniciais = obterIniciais(cliente.nome);
    const cpfFormatado = formatarCPF(cliente.cpf);
    const telFormatado = formatarTelefone(cliente.telefone);
    const telNumeros = cliente.telefone ? cliente.telefone.replace(/\D/g, '') : '';
    const whatsappLink = telNumeros.length >= 10 ? `https://wa.me/55${telNumeros}` : null;

    const qtdPedidos = pedidosPorCpf[cliente.cpf] || 0;
    const totalGasto = gastoPorCpf[cliente.cpf] || 0;

    const corAvatar = AVATAR_CORES[(inicio + idx) % AVATAR_CORES.length];

    // Cor da Badge de Origem
    const fLower = (cliente.fonte || 'salão').toLowerCase();
    let fonteBadgeClass = 'bg-[#F0F1F3] text-[#4B5563]';
    if (fLower.includes('delivery')) fonteBadgeClass = 'bg-accent-orange-light text-accent-orange';
    else if (fLower.includes('salão') || fLower.includes('salao') || fLower.includes('mesa')) fonteBadgeClass = 'bg-[#EFF6FF] text-chart-blue';
    else if (fLower.includes('whatsapp') || fLower.includes('zap')) fonteBadgeClass = 'bg-[#ECFDF5] text-status-success';
    else if (fLower.includes('balcão') || fLower.includes('balcao')) fonteBadgeClass = 'bg-[#FEF3C7] text-[#92400E]';

    return `
      <tr class="hover:bg-[#F9FAFB] transition-colors border-b border-[#F3F4F6] group">
        <!-- Checkbox de Seleção -->
        <td class="py-3 px-4 text-center">
          <input type="checkbox" class="client-checkbox rounded text-primary focus:ring-primary h-3.5 w-3.5">
        </td>

        <!-- Cliente (Avatar + Nome + Data) -->
        <td class="py-3 px-4">
          <div class="flex items-center gap-3">
            <div class="w-8 h-8 rounded-xl ${corAvatar.bg} ${corAvatar.text} flex items-center justify-center font-bold text-xs shrink-0 shadow-sm">
              ${iniciais}
            </div>
            <div>
              <div class="font-bold text-[#111827] text-xs">${escapeHtml(cliente.nome)}</div>
              <div class="text-[10px] text-[#9CA3AF]">Cadastrado: ${cliente.cadastrado_em || 'N/D'}</div>
            </div>
          </div>
        </td>

        <!-- CPF -->
        <td class="py-3 px-4">
          <span class="font-mono text-xs text-[#374151] tabular-nums bg-[#F0F1F3] px-2 py-0.5 rounded-md">
            ${cpfFormatado}
          </span>
        </td>

        <!-- Telefone & WhatsApp -->
        <td class="py-3 px-4">
          <div class="flex items-center gap-1.5">
            <span class="font-medium text-[#374151] tabular-nums text-xs">${telFormatado}</span>
            ${whatsappLink ? `
              <a 
                href="${whatsappLink}" 
                target="_blank" 
                rel="noopener noreferrer" 
                class="p-1 rounded-full text-status-success hover:bg-[#ECFDF5] transition-all"
                title="Abrir WhatsApp com ${escapeHtml(cliente.nome)}"
              >
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>
                </svg>
              </a>
            ` : ''}
          </div>
        </td>

        <!-- Bairro -->
        <td class="py-3 px-4">
          <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#F0F1F3] text-[#374151]">
            ${escapeHtml(cliente.bairro || 'Centro')}
          </span>
        </td>

        <!-- Promoções -->
        <td class="py-3 px-4">
          ${cliente.aceita_promocoes ? `
            <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-status-success-bg text-[#065F46] border border-[#A7F3D0]/60">
              <span class="w-1.5 h-1.5 rounded-full bg-status-success animate-pulse"></span>
              Aceita Ofertas
            </span>
          ` : `
            <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#F3F4F6] text-[#6B7280]">
              <span class="w-1.5 h-1.5 rounded-full bg-[#9CA3AF]"></span>
              Sem Ofertas
            </span>
          `}
        </td>

        <!-- Origem -->
        <td class="py-3 px-4">
          <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${fonteBadgeClass}">
            ${escapeHtml(cliente.fonte || 'salão')}
          </span>
        </td>

        <!-- Histórico de Pedidos (Cruzamento com pedidos.json) -->
        <td class="py-3 px-4">
          ${qtdPedidos > 0 ? `
            <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-semibold bg-[#ECFDF5] text-[#065F46] border border-[#A7F3D0]/50" title="${qtdPedidos} pedidos totalizando ${formatarMoeda(totalGasto)}">
              <span>${qtdPedidos} ped.</span>
              <span class="font-extrabold text-accent-orange tabular-nums">(${formatarMoeda(totalGasto)})</span>
            </span>
          ` : `
            <span class="text-[11px] text-[#9CA3AF]">Sem pedidos</span>
          `}
        </td>

        <!-- Ações do Cliente (Visualizar, Editar, Excluir) -->
        <td class="py-3 px-4 text-right">
          <div class="inline-flex items-center gap-1">
            <!-- Visualizar (Ficha + Pedidos) -->
            <button 
              onclick="abrirModalDetalhes('${cliente.cpf}')"
              class="p-1.5 rounded-full text-[#6B7280] hover:text-[#111827] hover:bg-[#F0F1F3] transition-all"
              title="Visualizar Ficha e Histórico de Pedidos"
            >
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                <circle cx="12" cy="12" r="3"></circle>
              </svg>
            </button>

            <!-- Editar -->
            <button 
              onclick="abrirModalEdicao('${cliente.cpf}')"
              class="p-1.5 rounded-full text-[#6B7280] hover:text-[#111827] hover:bg-[#F0F1F3] transition-all"
              title="Editar Dados do Cliente"
            >
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
              </svg>
            </button>

            <!-- Excluir -->
            <button 
              onclick="abrirModalExclusao('${cliente.cpf}')"
              class="p-1.5 rounded-full text-[#6B7280] hover:text-chart-red hover:bg-[#FEF2F2] transition-all"
              title="Excluir Cliente"
            >
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="3 6 5 6 21 6"></polyline>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
              </svg>
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function mudarPagina(delta) {
  state.filtrosClientes.paginaAtual += delta;
  renderizarTabelaClientes();
}

function limparFiltrosClientes() {
  state.filtrosClientes.busca = '';
  state.filtrosClientes.bairro = 'todos';
  state.filtrosClientes.promocoes = 'todos';
  state.filtrosClientes.origem = 'todos';
  state.filtrosClientes.ordenacao = 'recentes';
  state.filtrosClientes.paginaAtual = 1;

  const inputBusca = document.getElementById('clientesSearchInput');
  const selBairro = document.getElementById('filterBairro');
  const selPromo = document.getElementById('filterPromocoes');
  const selOrigem = document.getElementById('filterOrigem');
  const selOrdem = document.getElementById('filterOrdenacao');

  if (inputBusca) inputBusca.value = '';
  if (selBairro) selBairro.value = 'todos';
  if (selPromo) selPromo.value = 'todos';
  if (selOrigem) selOrigem.value = 'todos';
  if (selOrdem) selOrdem.value = 'recentes';

  renderizarTabelaClientes();
}

// ==========================================================================
// 6. MODAIS (CADASTRO, EDIÇÃO, EXCLUSÃO E FICHA COM PEDIDOS DO CLIENTE)
// ==========================================================================

function abrirModalNovoCliente() {
  state.clienteEmEdicao = null;
  document.getElementById('modalClienteTitle').textContent = 'Cadastrar Novo Cliente';
  document.getElementById('formCliente').reset();

  const cpfInput = document.getElementById('inputCpf');
  cpfInput.disabled = false;
  cpfInput.classList.remove('border-status-success', 'border-status-danger');

  const iconContainer = document.getElementById('cpfStatusIcon');
  if (iconContainer) iconContainer.classList.add('hidden');

  const cpfHelper = document.getElementById('cpfHelperText');
  cpfHelper.textContent = 'Algoritmo oficial com cálculo de dígitos verificadores (metodos.py)';
  cpfHelper.className = 'text-[11px] text-[#6B7280] mt-1';

  document.getElementById('inputPromocoes').checked = true;
  document.getElementById('inputFonte').value = 'salão';

  abrirOverlay('modalCliente');
}

function abrirModalEdicao(cpf) {
  const cliente = state.clientes.find(c => c.cpf === cpf);
  if (!cliente) return;

  state.clienteEmEdicao = cliente;
  document.getElementById('modalClienteTitle').textContent = 'Editar Dados do Cliente';

  document.getElementById('inputNome').value = cliente.nome || '';
  
  const cpfInput = document.getElementById('inputCpf');
  cpfInput.value = formatarCPF(cliente.cpf);
  cpfInput.disabled = true; // Chave primária protegida
  cpfInput.classList.remove('border-status-danger');
  cpfInput.classList.add('border-status-success');

  const iconContainer = document.getElementById('cpfStatusIcon');
  if (iconContainer) {
    iconContainer.classList.remove('hidden');
    iconContainer.innerHTML = `<svg class="w-4 h-4 text-status-success" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
  }

  const cpfHelper = document.getElementById('cpfHelperText');
  cpfHelper.textContent = 'CPF validado no cadastro';
  cpfHelper.className = 'text-[11px] text-status-success mt-1';

  document.getElementById('inputTelefone').value = formatarTelefone(cliente.telefone || '');
  document.getElementById('inputBairro').value = cliente.bairro || '';
  document.getElementById('inputFonte').value = cliente.fonte || 'salão';
  document.getElementById('inputPromocoes').checked = Boolean(cliente.aceita_promocoes);

  abrirOverlay('modalCliente');
}

function abrirModalExclusao(cpf) {
  const cliente = state.clientes.find(c => c.cpf === cpf);
  if (!cliente) return;

  state.clienteParaExcluir = cliente;
  document.getElementById('deleteClientName').textContent = cliente.nome;
  document.getElementById('deleteClientCpf').textContent = formatarCPF(cliente.cpf);

  abrirOverlay('modalExclusao');
}

function abrirModalDetalhes(cpf) {
  const cliente = state.clientes.find(c => c.cpf === cpf);
  if (!cliente) return;

  document.getElementById('detailNome').textContent = cliente.nome;
  document.getElementById('detailIniciais').textContent = obterIniciais(cliente.nome);
  document.getElementById('detailCpf').textContent = formatarCPF(cliente.cpf);
  document.getElementById('detailTelefone').textContent = formatarTelefone(cliente.telefone);
  document.getElementById('detailBairro').textContent = cliente.bairro || 'Centro';
  document.getElementById('detailCadastro').textContent = cliente.cadastrado_em || 'N/D';

  const fBadge = document.getElementById('detailFonteBadge');
  if (fBadge) fBadge.textContent = cliente.fonte || 'salão';

  const promoEl = document.getElementById('detailPromocoes');
  if (cliente.aceita_promocoes) {
    promoEl.innerHTML = `<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-status-success-bg text-[#065F46]"><span class="w-1.5 h-1.5 rounded-full bg-status-success"></span> Aceita Ofertas</span>`;
  } else {
    promoEl.innerHTML = `<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-[#F3F4F6] text-[#6B7280]"><span class="w-1.5 h-1.5 rounded-full bg-[#9CA3AF]"></span> Não Deseja Ofertas</span>`;
  }

  // Link WhatsApp direto
  const telNumeros = cliente.telefone ? cliente.telefone.replace(/\D/g, '') : '';
  const wppBtn = document.getElementById('detailWppBtn');
  if (telNumeros.length >= 10) {
    const msg = encodeURIComponent(`Olá ${cliente.nome}, tudo bem? Aqui é do Bistrô NeoGourmet!`);
    wppBtn.href = `https://wa.me/55${telNumeros}?text=${msg}`;
    wppBtn.style.display = 'inline-flex';
  } else {
    wppBtn.style.display = 'none';
  }

  // CRUZA COM pedidos.json: Busca os pedidos deste cliente específico
  const pedidosDoCliente = state.pedidos.filter(p => p.cpf_cliente === cliente.cpf);
  const totalGasto = pedidosDoCliente.reduce((acc, p) => acc + (Number(p.total) || 0), 0);

  const badgeCount = document.getElementById('detailPedidosCountBadge');
  const labelGasto = document.getElementById('detailGastoTotalAcumulado');
  const tbodyPedidos = document.getElementById('detailPedidosTableBody');

  if (badgeCount) badgeCount.textContent = `${pedidosDoCliente.length} pedidos`;
  if (labelGasto) labelGasto.textContent = `Total acumulado: ${formatarMoeda(totalGasto)}`;

  if (tbodyPedidos) {
    if (pedidosDoCliente.length === 0) {
      tbodyPedidos.innerHTML = `<tr><td colspan="6" class="py-5 text-center text-[#9CA3AF]">Nenhum pedido registrado ainda para este cliente.</td></tr>`;
    } else {
      tbodyPedidos.innerHTML = pedidosDoCliente.map(p => {
        const itensText = (p.itens || []).map(i => `${i.quantidade}x ${i.item}`).join(', ');
        return `
          <tr class="hover:bg-[#F9FAFB] transition-colors">
            <td class="py-2 px-3 font-mono font-bold text-[#111827]">#${p.id}</td>
            <td class="py-2 px-3 text-[11px] text-[#6B7280] tabular-nums">${p.data_hora || '-'}</td>
            <td class="py-2 px-3">
              <span class="inline-flex px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-[#F0F1F3] text-[#374151]">${p.tipo || 'balcão'}</span>
            </td>
            <td class="py-2 px-3 text-[#4B5563]">${escapeHtml(p.unidade || 'Centro')}</td>
            <td class="py-2 px-3 text-[#6B7280] max-w-xs truncate" title="${escapeHtml(itensText)}">${escapeHtml(itensText)}</td>
            <td class="py-2 px-3 text-right font-extrabold text-[#111827] tabular-nums">${formatarMoeda(p.total)}</td>
          </tr>
        `;
      }).join('');
    }
  }

  abrirOverlay('modalDetalhes');
}

function abrirOverlay(id) {
  const modal = document.getElementById(id);
  if (!modal) return;
  modal.classList.remove('opacity-0', 'pointer-events-none');
  modal.classList.add('opacity-100', 'pointer-events-auto');

  const box = modal.querySelector('div[id$="Box"]');
  if (box) {
    box.classList.remove('scale-95');
    box.classList.add('scale-100');
  }
}

function fecharModal(id) {
  const modal = document.getElementById(id);
  if (!modal) return;
  modal.classList.remove('opacity-100', 'pointer-events-auto');
  modal.classList.add('opacity-0', 'pointer-events-none');

  const box = modal.querySelector('div[id$="Box"]');
  if (box) {
    box.classList.remove('scale-100');
    box.classList.add('scale-95');
  }
}

// Fechamento de modais com tecla ESC ou clique no backdrop
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    ['modalCliente', 'modalExclusao', 'modalDetalhes'].forEach(fecharModal);
  }
});

['modalCliente', 'modalExclusao', 'modalDetalhes'].forEach(id => {
  const modal = document.getElementById(id);
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) fecharModal(id);
    });
  }
});

// ==========================================================================
// 7. OPERAÇÕES CRUD DE CLIENTES (INTEGRADAS COM SERVER.PY & LOCALSTORAGE)
// ==========================================================================

async function salvarNovoCliente(dados) {
  if (state.isApiOnline) {
    const res = await fetch(`${state.apiBaseUrl}/api/clientes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dados)
    });

    if (!res.ok) {
      const erro = await res.json();
      throw new Error(erro.detail || 'Erro ao cadastrar cliente');
    }

    const clienteCriado = await res.json();
    await carregarDadosCompletos();
    return clienteCriado;
  } else {
    // Modo Local
    const cpfLimpo = validarCPF(dados.cpf);
    if (!cpfLimpo) throw new Error('CPF Inválido segundo a regra de cálculo oficial.');

    if (state.clientes.some(c => c.cpf === cpfLimpo)) {
      throw new Error('Já existe um cliente cadastrado com este CPF.');
    }

    const novoCliente = {
      nome: dados.nome.trim(),
      telefone: dados.telefone.trim(),
      bairro: dados.bairro.trim(),
      cpf: cpfLimpo,
      fonte: dados.fonte || 'salão',
      aceita_promocoes: Boolean(dados.aceita_promocoes),
      cadastrado_em: obterDataHoraAtualFormatada()
    };

    state.clientes.unshift(novoCliente);
    localStorage.setItem('neogourmet_clientes_v2', JSON.stringify(state.clientes));
    atualizarInterface();
    return novoCliente;
  }
}

async function atualizarClienteExistente(cpf, dados) {
  if (state.isApiOnline) {
    const res = await fetch(`${state.apiBaseUrl}/api/clientes/${cpf}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dados)
    });

    if (!res.ok) {
      const erro = await res.json();
      throw new Error(erro.detail || 'Erro ao atualizar cliente');
    }

    const clienteAtualizado = await res.json();
    await carregarDadosCompletos();
    return clienteAtualizado;
  } else {
    // Modo Local
    const idx = state.clientes.findIndex(c => c.cpf === cpf);
    if (idx === -1) throw new Error('Cliente não encontrado.');

    const cliente = state.clientes[idx];
    if (dados.nome) cliente.nome = dados.nome.trim();
    if (dados.telefone) cliente.telefone = dados.telefone.trim();
    if (dados.bairro) cliente.bairro = dados.bairro.trim();
    if (dados.fonte) cliente.fonte = dados.fonte.trim();
    if (dados.aceita_promocoes !== undefined) cliente.aceita_promocoes = Boolean(dados.aceita_promocoes);

    state.clientes[idx] = cliente;
    localStorage.setItem('neogourmet_clientes_v2', JSON.stringify(state.clientes));
    atualizarInterface();
    return cliente;
  }
}

async function excluirClienteConfirmado(cpf) {
  if (state.isApiOnline) {
    const res = await fetch(`${state.apiBaseUrl}/api/clientes/${cpf}`, {
      method: 'DELETE'
    });

    if (!res.ok) {
      const erro = await res.json();
      throw new Error(erro.detail || 'Erro ao excluir cliente');
    }

    await carregarDadosCompletos();
  } else {
    // Modo Local
    state.clientes = state.clientes.filter(c => c.cpf !== cpf);
    localStorage.setItem('neogourmet_clientes_v2', JSON.stringify(state.clientes));
    atualizarInterface();
  }
}

// ==========================================================================
// 8. EXPORTAÇÃO DE DADOS (JSON)
// ==========================================================================

function exportarClientesJSON() {
  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state.clientes, null, 2));
  const a = document.createElement('a');
  a.setAttribute("href", dataStr);
  a.setAttribute("download", "clientes.json");
  document.body.appendChild(a);
  a.click();
  a.remove();
  mostrarToast('Base clientes.json baixada com sucesso!', 'success');
}

function exportarPedidosJSON() {
  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state.pedidos, null, 2));
  const a = document.createElement('a');
  a.setAttribute("href", dataStr);
  a.setAttribute("download", "pedidos.json");
  document.body.appendChild(a);
  a.click();
  a.remove();
  mostrarToast('Base pedidos.json baixada com sucesso!', 'success');
}

// ==========================================================================
// 9. EVENT LISTENERS E MÁSCARAS INTERATIVAS
// ==========================================================================

function inicializarEventos() {
  // Busca da tela de Gestão de Clientes (NOME, TELEFONE ou CPF)
  const inputBuscaClientes = document.getElementById('clientesSearchInput');
  if (inputBuscaClientes) {
    inputBuscaClientes.addEventListener('input', (e) => {
      state.filtrosClientes.busca = e.target.value;
      state.filtrosClientes.paginaAtual = 1; // Reseta para primeira página ao buscar
      renderizarTabelaClientes();
    });
  }

  // Busca de pedidos da tela de Resumo
  const inputBuscaPedidos = document.getElementById('searchPedidosResumo');
  if (inputBuscaPedidos) {
    inputBuscaPedidos.addEventListener('input', (e) => {
      state.buscaPedidosResumo = e.target.value;
      renderizarTabelaPedidosRecentes();
    });
  }

  // Filtros dropdown da Gestão de Clientes
  const selBairro = document.getElementById('filterBairro');
  if (selBairro) {
    selBairro.addEventListener('change', (e) => {
      state.filtrosClientes.bairro = e.target.value;
      state.filtrosClientes.paginaAtual = 1;
      renderizarTabelaClientes();
    });
  }

  const selPromo = document.getElementById('filterPromocoes');
  if (selPromo) {
    selPromo.addEventListener('change', (e) => {
      state.filtrosClientes.promocoes = e.target.value;
      state.filtrosClientes.paginaAtual = 1;
      renderizarTabelaClientes();
    });
  }

  const selOrigem = document.getElementById('filterOrigem');
  if (selOrigem) {
    selOrigem.addEventListener('change', (e) => {
      state.filtrosClientes.origem = e.target.value;
      state.filtrosClientes.paginaAtual = 1;
      renderizarTabelaClientes();
    });
  }

  const selOrdem = document.getElementById('filterOrdenacao');
  if (selOrdem) {
    selOrdem.addEventListener('change', (e) => {
      state.filtrosClientes.ordenacao = e.target.value;
      renderizarTabelaClientes();
    });
  }

  const selItensPagina = document.getElementById('filterItensPorPagina');
  if (selItensPagina) {
    selItensPagina.addEventListener('change', (e) => {
      state.filtrosClientes.itensPorPagina = e.target.value;
      state.filtrosClientes.paginaAtual = 1;
      renderizarTabelaClientes();
    });
  }

  // Checkbox master
  const selectAll = document.getElementById('selectAllClientesCheckbox');
  if (selectAll) {
    selectAll.addEventListener('change', (e) => {
      document.querySelectorAll('.client-checkbox').forEach(cb => cb.checked = e.target.checked);
    });
  }

  // Botão Recarregar
  const reloadBtn = document.getElementById('btnRecarregar');
  if (reloadBtn) {
    reloadBtn.addEventListener('click', async () => {
      reloadBtn.disabled = true;
      reloadBtn.classList.add('opacity-50');
      await carregarDadosCompletos();
      mostrarToast('Dados recarregados de clientes.json e pedidos.json!', 'info');
      setTimeout(() => {
        reloadBtn.disabled = false;
        reloadBtn.classList.remove('opacity-50');
      }, 500);
    });
  }

  // Validação e máscara de CPF em tempo real (validarCPF.py)
  const inputCpf = document.getElementById('inputCpf');
  const cpfHelper = document.getElementById('cpfHelperText');
  const iconContainer = document.getElementById('cpfStatusIcon');

  if (inputCpf) {
    inputCpf.addEventListener('input', (e) => {
      const valor = e.target.value;
      const formatado = formatarCPF(valor);
      e.target.value = formatado;

      const digitos = valor.replace(/\D/g, '');
      if (digitos.length === 11) {
        const cpfValido = validarCPF(digitos);
        if (cpfValido) {
          if (!state.clienteEmEdicao && state.clientes.some(c => c.cpf === cpfValido)) {
            inputCpf.classList.remove('border-status-success');
            inputCpf.classList.add('border-status-danger');
            if (iconContainer) {
              iconContainer.classList.remove('hidden');
              iconContainer.innerHTML = `<svg class="w-4 h-4 text-status-danger" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>`;
            }
            cpfHelper.textContent = 'Este CPF já está cadastrado no sistema.';
            cpfHelper.className = 'text-[11px] text-status-danger mt-1';
          } else {
            inputCpf.classList.remove('border-status-danger');
            inputCpf.classList.add('border-status-success');
            if (iconContainer) {
              iconContainer.classList.remove('hidden');
              iconContainer.innerHTML = `<svg class="w-4 h-4 text-status-success" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
            }
            cpfHelper.textContent = 'CPF válido e verificado pelo algoritmo oficial!';
            cpfHelper.className = 'text-[11px] text-status-success mt-1';
          }
        } else {
          inputCpf.classList.remove('border-status-success');
          inputCpf.classList.add('border-status-danger');
          if (iconContainer) {
            iconContainer.classList.remove('hidden');
            iconContainer.innerHTML = `<svg class="w-4 h-4 text-status-danger" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`;
          }
          cpfHelper.textContent = 'CPF Inválido (dígitos verificadores incorretos).';
          cpfHelper.className = 'text-[11px] text-status-danger mt-1';
        }
      } else if (digitos.length > 0) {
        inputCpf.classList.remove('border-status-success', 'border-status-danger');
        if (iconContainer) iconContainer.classList.add('hidden');
        cpfHelper.textContent = `Informe 11 dígitos (${digitos.length}/11)`;
        cpfHelper.className = 'text-[11px] text-[#6B7280] mt-1';
      } else {
        inputCpf.classList.remove('border-status-success', 'border-status-danger');
        if (iconContainer) iconContainer.classList.add('hidden');
        cpfHelper.textContent = 'Algoritmo oficial com cálculo de dígitos verificadores (metodos.py)';
        cpfHelper.className = 'text-[11px] text-[#6B7280] mt-1';
      }
    });
  }

  // Máscara de Telefone
  const inputTelefone = document.getElementById('inputTelefone');
  if (inputTelefone) {
    inputTelefone.addEventListener('input', (e) => {
      e.target.value = formatarTelefone(e.target.value);
    });
  }

  // Submissão do Formulário de Cliente
  const formCliente = document.getElementById('formCliente');
  if (formCliente) {
    formCliente.addEventListener('submit', async (e) => {
      e.preventDefault();

      const nome = document.getElementById('inputNome').value.trim();
      const telefone = document.getElementById('inputTelefone').value.trim();
      const bairro = document.getElementById('inputBairro').value.trim();
      const fonte = document.getElementById('inputFonte').value;
      const aceitaPromocoes = document.getElementById('inputPromocoes').checked;

      if (!nome) {
        mostrarToast('Por favor, informe o nome do cliente.', 'warning');
        return;
      }

      if (state.clienteEmEdicao) {
        // Atualização
        try {
          await atualizarClienteExistente(state.clienteEmEdicao.cpf, {
            nome,
            telefone,
            bairro,
            fonte,
            aceita_promocoes: aceitaPromocoes
          });
          if (state.isApiOnline) {
            mostrarToast(`Cliente ${nome} atualizado diretamente no arquivo clientes.json!`, 'success');
          } else {
            mostrarToast(`⚠️ Cliente atualizado apenas no navegador! Inicie "python server.py" no terminal para gravar no arquivo clientes.json.`, 'warning');
          }
          fecharModal('modalCliente');
        } catch (err) {
          mostrarToast(err.message, 'error');
        }
      } else {
        // Novo Cadastro
        const cpfRaw = document.getElementById('inputCpf').value;
        const cpfValido = validarCPF(cpfRaw);

        if (!cpfValido) {
          mostrarToast('CPF inválido segundo a regra de cálculo do módulo 11.', 'error');
          return;
        }

        try {
          await salvarNovoCliente({
            nome,
            cpf: cpfValido,
            telefone,
            bairro,
            fonte,
            aceita_promocoes: aceitaPromocoes
          });
          if (state.isApiOnline) {
            mostrarToast(`Cliente ${nome} gravado com sucesso no arquivo clientes.json!`, 'success');
          } else {
            mostrarToast(`⚠️ Cliente cadastrado apenas no navegador! Inicie "python server.py" no terminal para gravar no arquivo clientes.json.`, 'warning');
          }
          fecharModal('modalCliente');
        } catch (err) {
          mostrarToast(err.message, 'error');
        }
      }
    });
  }

  // Confirmar Exclusão
  const btnConfirmDelete = document.getElementById('btnConfirmDelete');
  if (btnConfirmDelete) {
    btnConfirmDelete.addEventListener('click', async () => {
      if (!state.clienteParaExcluir) return;

      const nome = state.clienteParaExcluir.nome;
      const cpf = state.clienteParaExcluir.cpf;

      try {
        await excluirClienteConfirmado(cpf);
        if (state.isApiOnline) {
          mostrarToast(`Cliente ${nome} removido com sucesso de clientes.json!`, 'info');
        } else {
          mostrarToast(`⚠️ Cliente removido apenas do navegador! Inicie "python server.py" para refletir em clientes.json.`, 'warning');
        }
        fecharModal('modalExclusao');
      } catch (err) {
        mostrarToast(err.message, 'error');
      }
    });
  }
}

// ==========================================================================
// 10. SISTEMA DE TOASTS FLUTUANTES (DESIGN.md: Neo-SaaS Toasts)
// ==========================================================================

function mostrarToast(mensagem, tipo = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast-enter pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-full shadow-lg border text-xs font-semibold select-none`;

  let estilo = '';
  let iconeSvg = '';

  if (tipo === 'success') {
    estilo = 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]';
    iconeSvg = `<svg class="w-4 h-4 text-status-success shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
  } else if (tipo === 'error') {
    estilo = 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]';
    iconeSvg = `<svg class="w-4 h-4 text-status-danger shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>`;
  } else if (tipo === 'warning') {
    estilo = 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]';
    iconeSvg = `<svg class="w-4 h-4 text-status-warning shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>`;
  } else {
    estilo = 'bg-primary text-white border-primary/20 shadow-pill';
    iconeSvg = `<svg class="w-4 h-4 text-accent-orange shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`;
  }

  toast.className += ` ${estilo}`;
  toast.innerHTML = `
    ${iconeSvg}
    <span class="flex-1">${mensagem}</span>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.remove('toast-enter');
    toast.classList.add('toast-exit');
    setTimeout(() => toast.remove(), 250);
  }, 3800);
}

// Inicialização da Aplicação
document.addEventListener('DOMContentLoaded', () => {
  inicializarEventos();
  carregarDadosCompletos();

  // Monitora a conexão com o server.py a cada 2.5 segundos em segundo plano
  setInterval(() => {
    verificarConexaoAPI(false);
  }, 2500);
});
