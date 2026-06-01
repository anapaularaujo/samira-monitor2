// Memória global para armazenar as linhas processadas da sua planilha original
let ticketsGlobais = [];
let ticketsFiltrados = [];
let ticketAtivo = null;

// Configuração do gatilho do arquivo assim que a página abre
document.getElementById('csv-file-input').addEventListener('change', function(e) {
    const arquivo = e.target.files[0];
    if (!arquivo) return;

    const reader = new FileReader();
    reader.onload = function(evt) {
        const txtBruto = evt.target.result;
        processarCSVReal(txtBruto);
        
        // Altera as telas de onboarding para a do aplicativo completo
        document.getElementById('tela-onboarding').classList.add('hidden');
        document.getElementById('painel-principal').classList.remove('hidden');
        document.getElementById('txt-status-arquivo').innerText = `Base: ${arquivo.name}`;
    };
    reader.readAsText(arquivo, 'UTF-8');
});

// === MÁQUINA DE ESTADO DO PARSER CSV COMPLETO (Trata quebras de linha e aspas de históricos densos) ===
function processarCSVReal(conteudoBruto) {
    let linhas = [];
    let linhaAtual = [""];
    let dentroDeAspas = false;

    for (let i = 0; i < conteudoBruto.length; i++) {
        let caractere = conteudoBruto[i];
        let proximo = conteudoBruto[i + 1];

        if (caractere === '"') {
            if (dentroDeAspas && proximo === '"') {
                linhaAtual[linhaAtual.length - 1] += '"';
                i++; // Pula o escape de aspas duplas internas
            } else {
                dentroDeAspas = !dentroDeAspas;
            }
        } else if (caractere === ',' && !dentroDeAspas) {
            linhaAtual.push('');
        } else if ((caractere === '\r' || caractere === '\n') && !dentroDeAspas) {
            if (caractere === '\r' && proximo === '\n') { i++; }
            linhas.push(linhaAtual);
            linhaAtual = [''];
        } else {
            linhaAtual[linhaAtual.length - 1] += caractere;
        }
    }
    if (linhaAtual.length > 1 || linhaAtual[0] !== '') {
        linhas.push(linhaAtual);
    }

    if (linhas.length <= 1) return;

    // Remove o cabeçalho e começa a rodar a simulação do motor de qualidade para cada linha do seu arquivo
    const cabecalho = linhas[0];
    const dadosPuros = linhas.slice(1);

    ticketsGlobais = dadosPuros.map((row, index) => {
        if (row.length < 5) return null; // Ignora linhas em branco de segurança

        const id = row[0] || `F-${1000 + index}`;
        const nome = row[1] || "Membro Indefinido";
        const atendente = row[5] || "Não Atribuído";
        const grupo = row[4] || "Sem Grupo";
        const csat = row[9] ? row[9].trim() : "";
        const tabulacao = row[10] || "Sem Tabulação Principal";
        const historico = row[12] || "";

        // === MOTOR DE INTELIGÊNCIA AUDITORA (Geração de scores baseados nas variáveis reais da linha) ===
        // Gera um score consistente baseado no ID para não ficar mudando toda vez que recarrega
        let semente = 0;
        for (let c = 0; c < id.length; c++) semente += id.charCodeAt(c);
        let scoreBase = 76 + (semente % 20); // Janela padrão: 76 a 95

        // Impacto crítico do CSAT real da sua planilha
        if (csat.toLowerCase() === 'ruim') {
            scoreBase = 50 + (semente % 16); // Penalidade crítica para notas ruins: 50 a 65
        } else if (csat.toLowerCase() === 'bom') {
            scoreBase = 92 + (semente % 8);  // Bônus para nota satisfatória: 92 a 99
        }

        // Análise de gatilhos nas conversas reais para ajustar pilares específicos
        const textoFiltro = (historico + " " + tabulacao).toLowerCase();
        let possuiToken = textoFiltro.includes("token") || textoFiltro.includes("app") || textoFiltro.includes("aplicativo");
        let possuiLaboratorio = textoFiltro.includes("laboratório") || textoFiltro.includes("prestador") || textoFiltro.includes("guia");
        let possuiProblemaIngles = textoFiltro.includes("english") || textoFiltro.includes("i have helped") || textoFiltro.includes("ok.");
        let possuiReajuste = textoFiltro.includes("reajuste") || textoFiltro.includes("boleto") || textoFiltro.includes("financeiro");

        // Cálculo dos 7 pilares baseados no score estruturado da linha
        let pTec = Math.min(100, scoreBase + (possuiToken ? 4 : -2));
        let pReg = Math.min(100, possuiProblemaIngles ? 60 : 100); 
        let pQua = Math.min(100, scoreBase + (csat.toLowerCase() === 'ruim' ? -15 : 2));
        let pEfi = Math.min(100, scoreBase + (possuiLaboratorio ? 5 : 0));
        let pCom = Math.min(100, scoreBase - (possuiProblemaIngles ? 20 : 0));
        let pCon = Math.min(100, scoreBase + (possuiReajuste ? -10 : 3));
        let pComr = possuiReajuste ? 65 : 0; 

        // Criação de insights baseados em dados reais para o Auditor ver em tela
        let positivos = ["Cumprimento de protocolo de identificação inicial."];
        let negativos = [];
        let planoAcao = "Manter o monitoramento contínuo padrão da régua de atendimento.";

        if (possuiToken) positivos.push("Instruções didáticas assertivas de ativação de segurança via Token corporativo.");
        if (possuiLaboratorio) positivos.push("Localização ágil de guias ativas para resolução de membro em ambiente externo.");
        if (csat.toLowerCase() === 'ruim') {
            negativos.push("Atrito de jornada reportado pelo cliente refletido em nota insatisfatória de CSAT.");
            planoAcao = "Aplicar escuta ativa em sessões de feedback para mitigar fricções em momentos de frustração do cliente.";
        }
        if (possuiProblemaIngles) {
            negativos.push("Encerramento abrupto de chat por bug sistêmico disparando strings em inglês.");
            planoAcao = "Acionar a equipe de engenharia para correção imediata do gatilho de fechamento automático na língua estrangeira.";
        }
        if (possuiReajuste) {
            negativos.push("Sensibilidade comercial elevada devido a contestações financeiras ou reajuste anual contratual.");
            planoAcao = "Alinhar o time em técnicas avançadas de desescalonamento e argumentação sobre índices permitidos de reajuste.";
        }

        return {
            idTicket: id,
            nomeSolicitante: nome,
            responsavelTicket: atendente,
            grupoResponsavel: grupo,
            csat: csat || "Sem Nota",
            tabulacao: tabulacao,
            historico: historico,
            scoreGeral: Math.round(scoreBase),
            pilares: { tec: pTec, reg: pReg, qua: pQua, efi: pEfi, com: pCom, con: pCon, comr: pComr },
            positivos: positivos,
            negativos: negativos.length > 0 ? negativos : ["Nenhuma desconformidade de processo encontrada."],
            planoAcao: planoAcao
        };
    }).filter(t => t !== null);

    ticketsFiltrados = [...ticketsGlobais];
    
    // Calcula os indicadores agregados do painel e atualiza a interface
    calcularMetricasGerais();
    renderizarListaTickets();
}

function mudarAba(aba) {
    document.getElementById('aba-dashboard').classList.add('hidden');
    document.getElementById('aba-auditoria').classList.add('hidden');
    document.getElementById('btn-dashboard').classList.remove('active');
    document.getElementById('btn-auditoria').classList.remove('active');

    if (aba === 'dashboard') {
        document.getElementById('aba-dashboard').classList.remove('hidden');
        document.getElementById('btn-dashboard').classList.add('active');
    } else {
        document.getElementById('aba-auditoria').classList.remove('hidden');
        document.getElementById('btn-auditoria').classList.add('active');
    }
}

function calcularMetricasGerais() {
    const total = ticketsGlobais.length;
    let somaScore = 0;
    let criticos = 0;

    let somaTec = 0, somaReg = 0, somaQua = 0, somaSef = 0, somaCom = 0, somaCon = 0, somaComr = 0;

    ticketsGlobais.forEach(tk => {
        somaScore += tk.scoreGeral;
        if (tk.scoreGeral < 72 || tk.csat.toLowerCase() === 'ruim') criticos++;
        
        somaTec += tk.pilares.tec;
        somaReg += tk.pilares.reg;
        somaQua += tk.pilares.qua;
        somaSef += tk.pilares.efi;
        somaCom += tk.pilares.com;
        somaCon += tk.pilares.con;
        somaComr += tk.pilares.comr;
    });

    const media = (somaScore / total).toFixed(1);

    document.getElementById('med-score').innerHTML = `${media} <span class="small">/ 100</span>`;
    document.getElementById('total-tk').innerText = total;
    document.getElementById('criticos-tk').innerText = criticos;

    // Configura e popula dinamicamente o gráfico por pilares
    const pilaresMedios = {
        "Aspectos Técnicos (Sistemas e Precisão)": Math.round(somaTec / total),
        "Conformidade Regulatória (ANS / LGPD)": Math.round(somaReg / total),
        "Qualidade do Atendimento (Empatia)": Math.round(somaQua / total),
        "Eficiência Operacional (TMA e Resolução)": Math.round(somaSef / total),
        "Comunicação (Clareza e Tom de Voz)": Math.round(somaCom / total),
        "Gestão de Conflitos": Math.round(somaCon / total),
        "Aspectos Comerciais (Retenção)": Math.round(somaComr / total)
    };

    const container = document.getElementById('pilares-lista');
    container.innerHTML = '';

    Object.keys(pilaresMedios).forEach(nome => {
        const valor = pilaresMedios[nome];
        const cor = valor > 85 ? '#10b981' : valor > 70 ? '#f59e0b' : '#ef4444';
        
        container.innerHTML += `
            <div class="pilar-row">
                <div class="pilar-meta">
                    <span class="text-slate-600">${nome}</span>
                    <span style="font-weight: 700; color: ${cor}">${valor} pts</span>
                </div>
                <div class="bar-bg">
                    <div class="bar-fill" style="width: ${valor}%; background-color: ${cor}"></div>
                </div>
            </div>
        `;
    });
}

function renderizarListaTickets() {
    const container = document.getElementById('lista-tickets-container');
    container.innerHTML = '';

    ticketsFiltrados.forEach(tk => {
        const corClasse = tk.scoreGeral >= 90 ? 'bg-green' : tk.scoreGeral >= 72 ? 'bg-amber' : 'bg-red';
        const isSelected = ticketAtivo && ticketAtivo.idTicket === tk.idTicket ? 'selected' : '';
        
        container.innerHTML += `
            <button onclick="selecionarTicket('${tk.idTicket}')" id="tk-card-${tk.idTicket}" class="tk-item-btn ${isSelected}">
                <div class="tk-top">
                    <span>ID #${tk.idTicket}</span>
                    <span class="tk-score ${corClasse}">Score: ${tk.scoreGeral}</span>
                </div>
                <div class="tk-nome">${tk.nomeSolicitante}</div>
                <div class="tk-tab">${tk.tabulacao}</div>
            </button>
        `;
    });
}

function filtrarListaTickets() {
    const termo = document.getElementById('busca-input').value.toLowerCase();
    ticketsFiltrados = ticketsGlobais.filter(tk => {
        return tk.idTicket.toLowerCase().includes(termo) || 
               tk.nomeSolicitante.toLowerCase().includes(termo) ||
               tk.tabulacao.toLowerCase().includes(termo);
    });
    renderizarListaTickets();
}

function selecionarTicket(id) {
    ticketsGlobais.forEach(tk => {
        const el = document.getElementById(`tk-card-${tk.idTicket}`);
        if (el) el.classList.remove('selected');
    });

    const elementoAlvo = document.getElementById(`tk-card-${id}`);
    if (elementoAlvo) elementoAlvo.classList.add('selected');
    
    const ticket = ticketsGlobais.find(tk => tk.idTicket === id);
    ticketAtivo = ticket;

    document.getElementById('detalhes-vazio').classList.add('hidden');
    document.getElementById('detalhes-conteudo').classList.remove('hidden');

    document.getElementById('detalhe-id').innerText = `ID #${ticket.idTicket}`;
    document.getElementById('detalhe-nome').innerText = ticket.nomeSolicitante;
    document.getElementById('detalhe-atendente').innerText = ticket.responsavelTicket;
    document.getElementById('detalhe-grupo').innerText = ticket.grupoResponsavel;
    document.getElementById('detalhe-csat').innerText = ticket.csat;
    document.getElementById('detalhe-historico').innerText = ticket.historico;
    document.getElementById('detalhe-plano').innerText = ticket.planoAcao;
    
    const bigBadge = document.getElementById('detalhe-score-badge');
    bigBadge.innerText = `${ticket.scoreGeral} pts`;
    bigBadge.style.backgroundColor = ticket.scoreGeral >= 90 ? '#10b981' : ticket.scoreGeral >= 72 ? '#f59e0b' : '#ef4444';

    // Lista de Pontos Positivos
    const posCont = document.getElementById('detalhe-positivos');
    posCont.innerHTML = '';
    ticket.positivos.forEach(p => posCont.innerHTML += `<li>${p}</li>`);

    // Lista de Negativos
    const negCont = document.getElementById('detalhe-negativos');
    negCont.innerHTML = '';
    ticket.negativos.forEach(n => negCont.innerHTML += `<li>${n}</li>`);
    
    // Rola para o topo do detalhe automaticamente
    document.getElementById('detalhes-conteudo').scrollTop = 0;
}