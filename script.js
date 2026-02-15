const meses = ["Janeiro","Fevereiro","Março","Abril","Maio","Junho",
"Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];

let escolaSelecionada = null;
let turmaSelecionada = null;
let anoSelecionado = 2026;
let dataSelecionada = null;
let dadosEscolas = {};
let diasCalendario = {}; // Calendário global compartilhado
let componentesGlobais = {}; // Componentes da rede
let changeHistory = []; // pilha de alterações para desfazer

// Inicializar
document.addEventListener("DOMContentLoaded", function(){
    carregarComponentesGlobais();
    carregarEscolas();
    carregarCalendarioGlobal();
    gerarCalendario();
    atualizarEscolasLinks();
});

document.getElementById("tipoDia").addEventListener("change", function(){
    document.getElementById("sabadoOpcao").style.display =
    this.value === "sabado" ? "block" : "none";
});

// ===== CALENDÁRIO GLOBAL =====
function trocaAnoCalendario(){
    anoSelecionado = document.getElementById("ano").value;
    carregarCalendarioGlobal();
    gerarCalendario();
}

function carregarCalendarioGlobal(){
    const salvo = localStorage.getItem("calendario_global_" + anoSelecionado);
    diasCalendario = salvo ? JSON.parse(salvo) : {};
}

function salvarCalendarioGlobal(){
    localStorage.setItem("calendario_global_" + anoSelecionado, JSON.stringify(diasCalendario));
}

// ===== COMPONENTES GLOBAIS DA REDE =====
function carregarComponentesGlobais(){
    const salvo = localStorage.getItem("componentes_rede");
    componentesGlobais = salvo ? JSON.parse(salvo) : {};
    atualizarListaComponentesGlobais();
    atualizarSelectComponentes();
}

function salvarComponentesGlobais(){
    localStorage.setItem("componentes_rede", JSON.stringify(componentesGlobais));
}

function adicionarComponenteGlobal(){
    const comp = {
        nome: document.getElementById("nomeCompGlobal").value.trim(),
        aulas: [
            +document.getElementById("segGlobal").value||0,
            +document.getElementById("terGlobal").value||0,
            +document.getElementById("quaGlobal").value||0,
            +document.getElementById("quiGlobal").value||0,
            +document.getElementById("sexGlobal").value||0
        ]
    };
    
    if(!comp.nome) return alert("Digite o nome do componente");
    
    if(componentesGlobais[comp.nome]){
        return alert("Componente já existe");
    }
    
    componentesGlobais[comp.nome] = comp;
    salvarComponentesGlobais();
    
    document.getElementById("nomeCompGlobal").value = "";
    document.getElementById("segGlobal").value = "";
    document.getElementById("terGlobal").value = "";
    document.getElementById("quaGlobal").value = "";
    document.getElementById("quiGlobal").value = "";
    document.getElementById("sexGlobal").value = "";
    
    atualizarListaComponentesGlobais();
    atualizarSelectComponentes();
}

function editarComponenteGlobal(nome){
    const comp = componentesGlobais[nome];
    const novoNome = prompt("Nome:", nome);
    if(!novoNome) return;
    
    const seg = prompt("Segunda:", comp.aulas[0]);
    if(seg === null) return;
    
    const ter = prompt("Terça:", comp.aulas[1]);
    const qua = prompt("Quarta:", comp.aulas[2]);
    const qui = prompt("Quinta:", comp.aulas[3]);
    const sex = prompt("Sexta:", comp.aulas[4]);
    
    delete componentesGlobais[nome];
    componentesGlobais[novoNome] = {
        nome: novoNome,
        aulas: [+seg||0, +ter||0, +qua||0, +qui||0, +sex||0]
    };
    
    salvarComponentesGlobais();
    atualizarListaComponentesGlobais();
    atualizarSelectComponentes();
}

function deletarComponenteGlobal(nome){
    if(confirm(`Deletar componente "${nome}" da rede?`)){
        delete componentesGlobais[nome];
        salvarComponentesGlobais();
        atualizarListaComponentesGlobais();
        atualizarSelectComponentes();
    }
}

function atualizarListaComponentesGlobais(){
    const lista = document.getElementById("listaComponentesGlobais");
    lista.innerHTML="";

    Object.keys(componentesGlobais).forEach(nome => {
        const comp = componentesGlobais[nome];
        const total = comp.aulas.reduce((a,b)=>a+b, 0);
        lista.innerHTML+=`
            <div class="componente-item">
                <span><strong>${nome}</strong> - ${comp.aulas[0]}h seg, ${comp.aulas[1]}h ter, ${comp.aulas[2]}h qua, ${comp.aulas[3]}h qui, ${comp.aulas[4]}h sex - Total: ${total}h</span>
                <button onclick="editarComponenteGlobal('${nome}')">Editar</button>
                <button onclick="deletarComponenteGlobal('${nome}')">Deletar</button>
            </div>
        `;
    });
}

function atualizarSelectComponentes(){
    const select = document.getElementById("selecionarComponente");
    select.innerHTML = '<option value="">-- Selecionar Componente --</option>';
    
    Object.keys(componentesGlobais).forEach(nome => {
        const opt = document.createElement("option");
        opt.value = nome;
        opt.text = nome;
        select.appendChild(opt);
    });
}

// ===== ESCOLAS =====
function carregarEscolas(){
    const salvo = localStorage.getItem("escolas");
    dadosEscolas = salvo ? JSON.parse(salvo) : {};
    atualizarListaEscolas();
    atualizarSelectEscolas();
}

function salvarEscolas(){
    localStorage.setItem("escolas", JSON.stringify(dadosEscolas));
}

function adicionarEscola(){
    const nomeEscola = document.getElementById("novaEscola").value.trim();
    if(!nomeEscola) return alert("Digite o nome da escola");
    
    if(dadosEscolas[nomeEscola]){
        return alert("Escola já existe");
    }
    
    dadosEscolas[nomeEscola] = { turmas: {} };
    salvarEscolas();
    document.getElementById("novaEscola").value = "";
    atualizarListaEscolas();
    atualizarSelectEscolas();
    atualizarEscolasLinks();
}

function deletarEscola(nome){
    if(confirm(`Deletar escola "${nome}"?`)){
        delete dadosEscolas[nome];
        salvarEscolas();
        atualizarListaEscolas();
        atualizarSelectEscolas();
        atualizarEscolasLinks();
        if(escolaSelecionada === nome){
            escolaSelecionada = null;
            turmaSelecionada = null;
            document.getElementById("escolaSelecionada").value = "";
            document.getElementById("turmaSelecionada").innerHTML = '<option value="">Selecionar Turma</option>';
        }
    }
}

function atualizarListaEscolas(){
    const lista = document.getElementById("listaEscolas");
    lista.innerHTML = "";
    
    Object.keys(dadosEscolas).forEach(escola => {
        const div = document.createElement("div");
        div.className = "escola-item";
        
        const nomesDiv = document.createElement("div");
        nomesDiv.className = "turmas-list";
        nomesDiv.innerHTML = `<strong>${escola}</strong>`;
        
        const turmas = Object.keys(dadosEscolas[escola].turmas);
        if(turmas.length > 0){
            nomesDiv.innerHTML += ` (${turmas.join(", ")})`;
        }
        
        const btnDiv = document.createElement("div");
        btnDiv.innerHTML = `
            <button onclick="abrirAdicionarTurma('${escola}')">+ Turma</button>
            <button onclick="deletarEscola('${escola}')">Deletar</button>
        `;
        
        div.appendChild(nomesDiv);
        div.appendChild(btnDiv);
        lista.appendChild(div);
    });
}

function atualizarSelectEscolas(){
    const select = document.getElementById("escolaSelecionada");
    const valor = select.value;
    select.innerHTML = '<option value="">Selecionar Escola</option>';
    
    Object.keys(dadosEscolas).forEach(escola => {
        const opt = document.createElement("option");
        opt.value = escola;
        opt.text = escola;
        select.appendChild(opt);
    });
    
    select.value = valor || "";
}

// ===== ESCOLAS LINKS (DASHBOARD) =====
function atualizarEscolasLinks(){
    const container = document.getElementById("listaEscolasLinks");
    container.innerHTML = "";
    
    const escolas = Object.keys(dadosEscolas);
    
    if(escolas.length === 0){
        container.innerHTML = '<div class="sem-dados">Nenhuma escola cadastrada. Adicione uma na seção abaixo.</div>';
        return;
    }
    
    escolas.forEach(escola => {
        const turmas = Object.keys(dadosEscolas[escola].turmas);
        
        const linkContainer = document.createElement("div");
        linkContainer.className = "escola-link-container";
        
        const link = document.createElement("button");
        link.className = "escola-link";
        link.innerHTML = `${escola}
            <div class="escola-link-turmas">
                ${turmas.length} turma${turmas.length !== 1 ? 's' : ''}
            </div>`;
        
        link.onclick = () => abrirEscola(escola);
        
        const acoes = document.createElement("div");
        acoes.className = "escola-link-acoes";
        
        const btnEditar = document.createElement("button");
        btnEditar.className = "btn-small btn-editar";
        btnEditar.textContent = "✏️";
        btnEditar.title = "Editar";
        btnEditar.onclick = (e) => {
            e.stopPropagation();
            editarNomeEscola(escola);
        };
        
        const btnDeletar = document.createElement("button");
        btnDeletar.className = "btn-small btn-deletar";
        btnDeletar.textContent = "🗑️";
        btnDeletar.title = "Deletar";
        btnDeletar.onclick = (e) => {
            e.stopPropagation();
            deletarEscolaConfirm(escola);
        };
        
        acoes.appendChild(btnEditar);
        acoes.appendChild(btnDeletar);
        
        linkContainer.appendChild(link);
        linkContainer.appendChild(acoes);
        
        container.appendChild(linkContainer);
    });
}

function abrirEscola(nomeEscola){
    const escola = dadosEscolas[nomeEscola];
    if(!escola) return;
    
    const detalhesDiv = document.getElementById("detalhesEscola");
    const turmas = Object.keys(escola.turmas);
    
    let html = `<h2>📚 ${nomeEscola}</h2>`;
    
    // Formulário para adicionar nova turma
    html += `
        <div class="form-adicionar-turma">
            <h3>➕ Adicionar Nova Turma</h3>
            <input type="text" id="inputNovaTurma_${nomeEscola}" placeholder="Nome da turma">
            <button onclick="adicionarTurmaModal('${nomeEscola}')">Adicionar Turma</button>
        </div>
    `;
    
    if(turmas.length === 0){
        html += '<div class="sem-dados">Esta escola não possui turmas cadastradas.</div>';
    } else {
        turmas.forEach(nomeTurma => {
            const turma = escola.turmas[nomeTurma];
            const componentes = Object.keys(turma.componentes);
            
            html += `<div class="turma-container">
                <div class="turma-header">
                    <h3>👥 ${nomeTurma}</h3>
                    <div class="turma-acoes">
                        <button class="btn-small btn-editar" onclick="editarNomeTurma('${nomeEscola}', '${nomeTurma}')">✏️ Editar</button>
                        <button class="btn-small btn-deletar" onclick="deletarTurmaModal('${nomeEscola}', '${nomeTurma}')">🗑️ Remover</button>
                    </div>
                </div>`;
            
            // Formulário para adicionar componente à turma
            html += `
                <div class="form-adicionar-componente">
                    <h4>Adicionar Componente</h4>
                    <select id="selectComp_${nomeEscola}_${nomeTurma}">
                        <option value="">-- Selecionar Componente --</option>
            `;
            
            Object.keys(componentesGlobais).forEach(nomeComp => {
                if(!turma.componentes[nomeComp]){
                    html += `<option value="${nomeComp}">${nomeComp}</option>`;
                }
            });
            
            html += `
                    </select>
                    <button onclick="adicionarComponenteTurmaModal('${nomeEscola}', '${nomeTurma}')">Adicionar</button>
                </div>
            `;
            
            if(componentes.length === 0){
                html += '<div class="sem-dados">Esta turma não possui componentes.</div>';
            } else {
                html += '<div class="componentes-turma"><strong>Componentes:</strong>';
                
                componentes.forEach(nomeComponente => {
                    const comp = turma.componentes[nomeComponente];
                    const horas = comp.aulas || [0,0,0,0,0];
                    const total = horas.reduce((a,b) => a+b, 0);
                    
                    html += `
                        <div class="componente-turma-item">
                            <div class="componente-turma-info">
                                <strong>${nomeComponente}</strong>
                                <small>
                                    Seg: ${horas[0]}h | Ter: ${horas[1]}h | Qua: ${horas[2]}h | Qui: ${horas[3]}h | Sex: ${horas[4]}h
                                    <br>Total: ${total}h
                                </small>
                            </div>
                            <div class="componente-acoes">
                                <button class="btn-small btn-editar" onclick="editarComponenteTurmaModal('${nomeEscola}', '${nomeTurma}', '${nomeComponente}')">✏️</button>
                                <button class="btn-small btn-deletar" onclick="deletarComponenteTurmaModal('${nomeEscola}', '${nomeTurma}', '${nomeComponente}')">🗑️</button>
                            </div>
                        </div>
                    `;
                });
                
                html += '</div>';
                
                // RESUMO DE HORAS
                html += gerarResumoHorasTurma(nomeTurma, turma);
            }
            
            html += '</div>';
        });
    }
    
    detalhesDiv.innerHTML = html;
    document.getElementById("modalEscola").style.display = "flex";
}

function gerarResumoHorasTurma(nomeTurma, turma){
    const componentes = Object.keys(turma.componentes);
    if(componentes.length === 0) return '';
    
    // Calcular dias letivos por dia da semana por mês
    const diasPorSemanaPerMes = Array(12).fill(null).map(() => Array(5).fill(0));
    
    for(let mes=0; mes<12; mes++){
        const primeiroDia = new Date(anoSelecionado, mes, 1).getDay();
        const diasNoMes = new Date(anoSelecionado, mes+1, 0).getDate();
        
        for(let dia=1; dia<=diasNoMes; dia++){
            const dataKey = `${anoSelecionado}-${mes}-${dia}`;
            const info = diasCalendario[dataKey];
            const diaSemana = new Date(anoSelecionado, mes, dia).getDay();
            
            // diaSemana: 0=dom, 1=seg, 2=ter, 3=qua, 4=qui, 5=sex, 6=sab
            // Converter para índice 0-4 (seg-sex)
            if(info){
                if(info.tipo === "letivo"){
                    if(diaSemana >= 1 && diaSemana <= 5){
                        diasPorSemanaPerMes[mes][diaSemana - 1]++;
                    }
                } else if(info.tipo === "sabado"){
                    // sábado letivo deve contar para o dia correspondente escolhido (1=Seg ... 5=Sex)
                    const corr = info.correspondente ? parseInt(info.correspondente, 10) : null;
                    if(corr >= 1 && corr <= 5){
                        diasPorSemanaPerMes[mes][corr - 1]++;
                    }
                }
            }
        }
    }
    
    let html = '<div class="resumo-horas"><h4>📊 Resumo de Horas</h4><table class="tabela-resumo-horas"><tr><th>Componente</th>';
    
    // Cabeçalho com meses
    for(let mes=0; mes<12; mes++){
        html += `<th>${meses[mes].substring(0, 3)}</th>`;
    }
    html += '<th>ANUAL</th></tr>';
    
    // Linhas dos componentes
    componentes.forEach(nomeComp => {
        const comp = turma.componentes[nomeComp];
        const horas = comp.aulas || [0,0,0,0,0]; // seg, ter, qua, qui, sex
        
        html += `<tr><td><strong>${nomeComp}</strong></td>`;
        
        let totalAnual = 0;
        for(let mes=0; mes<12; mes++){
            let horasMes = 0;
            // seg=0, ter=1, qua=2, qui=3, sex=4
            for(let diaSemana=0; diaSemana<5; diaSemana++){
                horasMes += diasPorSemanaPerMes[mes][diaSemana] * horas[diaSemana];
            }
            totalAnual += horasMes;
            html += `<td>${horasMes}</td>`;
        }
        
        html += `<td><strong>${totalAnual}</strong></td></tr>`;
    });
    
    html += '</table></div>';
    return html;
}

// ===== FUNÇÕES DO MODAL ESCOLA =====
function adicionarTurmaModal(nomeEscola){
    const input = document.getElementById(`inputNovaTurma_${nomeEscola}`);
    const nomeTurma = input.value.trim();
    
    if(!nomeTurma) return alert("Digite o nome da turma");
    
    if(dadosEscolas[nomeEscola].turmas[nomeTurma]){
        return alert("Turma já existe");
    }
    
    dadosEscolas[nomeEscola].turmas[nomeTurma] = { componentes: {} };
    salvarEscolas();
    abrirEscola(nomeEscola);
    atualizarEscolasLinks();
}

function deletarTurmaModal(nomeEscola, nomeTurma){
    if(confirm(`Deletar turma "${nomeTurma}"?`)){
        delete dadosEscolas[nomeEscola].turmas[nomeTurma];
        salvarEscolas();
        abrirEscola(nomeEscola);
        atualizarEscolasLinks();
    }
}

function editarNomeTurma(nomeEscola, nomeTurmaAtigo){
    const novoNome = prompt("Novo nome da turma:", nomeTurmaAtigo);
    if(!novoNome || novoNome === nomeTurmaAtigo) return;
    
    if(dadosEscolas[nomeEscola].turmas[novoNome]){
        return alert("Turma com este nome já existe");
    }
    
    const turmaData = dadosEscolas[nomeEscola].turmas[nomeTurmaAtigo];
    delete dadosEscolas[nomeEscola].turmas[nomeTurmaAtigo];
    dadosEscolas[nomeEscola].turmas[novoNome] = turmaData;
    
    salvarEscolas();
    abrirEscola(nomeEscola);
    atualizarEscolasLinks();
}

function adicionarComponenteTurmaModal(nomeEscola, nomeTurma){
    const select = document.getElementById(`selectComp_${nomeEscola}_${nomeTurma}`);
    const nomeComponente = select.value;
    
    if(!nomeComponente) return alert("Selecione um componente");
    
    dadosEscolas[nomeEscola].turmas[nomeTurma].componentes[nomeComponente] = 
        JSON.parse(JSON.stringify(componentesGlobais[nomeComponente]));
    
    salvarEscolas();
    abrirEscola(nomeEscola);
}

function editarComponenteTurmaModal(nomeEscola, nomeTurma, nomeComponente){
    const comp = dadosEscolas[nomeEscola].turmas[nomeTurma].componentes[nomeComponente];
    
    const seg = prompt("Segunda (horas):", comp.aulas[0]);
    if(seg === null) return;
    
    const ter = prompt("Terça (horas):", comp.aulas[1]);
    if(ter === null) return;
    
    const qua = prompt("Quarta (horas):", comp.aulas[2]);
    if(qua === null) return;
    
    const qui = prompt("Quinta (horas):", comp.aulas[3]);
    if(qui === null) return;
    
    const sex = prompt("Sexta (horas):", comp.aulas[4]);
    if(sex === null) return;
    
    dadosEscolas[nomeEscola].turmas[nomeTurma].componentes[nomeComponente].aulas = 
        [+seg||0, +ter||0, +qua||0, +qui||0, +sex||0];
    
    salvarEscolas();
    abrirEscola(nomeEscola);
}

function deletarComponenteTurmaModal(nomeEscola, nomeTurma, nomeComponente){
    if(confirm(`Remover componente "${nomeComponente}"?`)){
        delete dadosEscolas[nomeEscola].turmas[nomeTurma].componentes[nomeComponente];
        salvarEscolas();
        abrirEscola(nomeEscola);
    }
}

function fecharModalEscola(){
    document.getElementById("modalEscola").style.display = "none";
}

function editarNomeEscola(nomeEscolaAntigo){
    const novoNome = prompt("Novo nome da escola:", nomeEscolaAntigo);
    if(!novoNome || novoNome === nomeEscolaAntigo) return;
    
    if(dadosEscolas[novoNome]){
        return alert("Escola com este nome já existe");
    }
    
    const escolaData = dadosEscolas[nomeEscolaAntigo];
    delete dadosEscolas[nomeEscolaAntigo];
    dadosEscolas[novoNome] = escolaData;
    
    salvarEscolas();
    atualizarListaEscolas();
    atualizarSelectEscolas();
    atualizarEscolasLinks();
}

function deletarEscolaConfirm(nomeEscola){
    if(confirm(`Deletar escola "${nomeEscola}" e todas as suas turmas?`)){
        delete dadosEscolas[nomeEscola];
        salvarEscolas();
        atualizarListaEscolas();
        atualizarSelectEscolas();
        atualizarEscolasLinks();
        if(escolaSelecionada === nomeEscola){
            escolaSelecionada = null;
            turmaSelecionada = null;
            document.getElementById("escolaSelecionada").value = "";
            document.getElementById("turmaSelecionada").innerHTML = '<option value="">Selecionar Turma</option>';
        }
    }
}

function atualizarTurmas(){
    escolaSelecionada = document.getElementById("escolaSelecionada").value;
    turmaSelecionada = null;
    
    const select = document.getElementById("turmaSelecionada");
    select.innerHTML = '<option value="">Selecionar Turma</option>';
    
    if(escolaSelecionada && dadosEscolas[escolaSelecionada]){
        Object.keys(dadosEscolas[escolaSelecionada].turmas).forEach(turma => {
            const opt = document.createElement("option");
            opt.value = turma;
            opt.text = turma;
            select.appendChild(opt);
        });
    }
}

// ===== TURMAS =====
function abrirAdicionarTurma(escola){
    const nome = prompt("Nome da turma:");
    if(!nome) return;
    
    if(!dadosEscolas[escola].turmas[nome]){
        dadosEscolas[escola].turmas[nome] = { 
            componentes: {}
        };
        salvarEscolas();
        atualizarListaEscolas();
        atualizarTurmas();
        atualizarEscolasLinks();
    } else {
        alert("Turma já existe");
    }
}

function deletarTurma(escola, turma){
    if(confirm(`Deletar turma "${turma}"?`)){
        delete dadosEscolas[escola].turmas[turma];
        salvarEscolas();
        atualizarListaEscolas();
        atualizarTurmas();
        atualizarEscolasLinks();
        if(turmaSelecionada === turma){
            turmaSelecionada = null;
            limparDados();
        }
    }
}

// ===== CARREGAMENTO E SALVAMENTO =====
function carregarTurma(){
    anoSelecionado = document.getElementById("ano").value;
    turmaSelecionada = document.getElementById("turmaSelecionada").value;
    
    carregarCalendarioGlobal();
    
    if(!escolaSelecionada || !turmaSelecionada) return;
    
    gerarCalendario();
    atualizarComponentes();
    calcularTotaisAnuais();
    atualizarSelectComponentes();
}

function limparDados(){
    document.getElementById("calendario").innerHTML = "";
    document.getElementById("listaComponentes").innerHTML = "";
    document.getElementById("totaisMes").innerHTML = "";
    document.getElementById("totaisAnuais").innerHTML = "";
}

function obterDadosTurmaAtual(){
    if(!escolaSelecionada || !turmaSelecionada) return null;
    return dadosEscolas[escolaSelecionada].turmas[turmaSelecionada];
}

function salvarTurmaAtual(){
    salvarEscolas();
}

// ===== GERAÇÃO DO CALENDÁRIO =====
function gerarCalendario(){
    const calendarioDiv = document.getElementById("calendario");
    const totaisDiv = document.getElementById("totaisMes");

    calendarioDiv.innerHTML="";
    totaisDiv.innerHTML="";

    for(let mes=0; mes<12; mes++){
        const container = document.createElement("div");
        container.className="mes-container";

        const titulo = document.createElement("div");
        titulo.className="mes-titulo";
        titulo.innerText=meses[mes];
        container.appendChild(titulo);

        const diasSemana = document.createElement("div");
        diasSemana.className="dias-semana";
        const nomesSemana = ["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"];

        nomesSemana.forEach(nome=>{
            const d = document.createElement("div");
            d.innerText = nome;
            diasSemana.appendChild(d);
        });

        container.appendChild(diasSemana);

        const grid = document.createElement("div");
        grid.className="mes";

        let totalMes=0;

        const primeiroDia = new Date(anoSelecionado, mes, 1).getDay();
        const diasNoMes = new Date(anoSelecionado, mes+1, 0).getDate();

        for(let i=0;i<primeiroDia;i++){
            const vazio=document.createElement("div");
            vazio.className = "dia vazio";
            grid.appendChild(vazio);
        }

        for(let dia=1; dia<=diasNoMes; dia++){
            const dataKey=`${anoSelecionado}-${mes}-${dia}`;
            const div=document.createElement("div");
            div.className="dia";
            div.innerText=dia;

            const info=diasCalendario[dataKey];

            if(info){
                div.classList.add(info.tipo);
                if(info.tipo==="letivo"||info.tipo==="sabado"){
                    totalMes++;
                }
            }

            div.onclick=()=>abrirModal(dataKey);
            grid.appendChild(div);
        }

        container.appendChild(grid);
        calendarioDiv.appendChild(container);

        totaisDiv.innerHTML+=`<div>${meses[mes]}: ${totalMes} dias letivos</div>`;
    }
}

// ===== COMPONENTES DA TURMA =====
function adicionarComponenteTurma(){
    const turmaAtual = obterDadosTurmaAtual();
    if(!turmaAtual) return alert("Selecione uma turma");
    
    const nome = document.getElementById("selecionarComponente").value;
    if(!nome) return alert("Selecione um componente");
    
    if(turmaAtual.componentes[nome]){
        return alert("Este componente já foi adicionado à turma");
    }
    
    turmaAtual.componentes[nome] = componentesGlobais[nome];
    salvarTurmaAtual();
    
    document.getElementById("selecionarComponente").value = "";
    atualizarComponentes();
    calcularTotaisAnuais();
}

function editarComponenteTurma(nome){
    const turmaAtual = obterDadosTurmaAtual();
    if(!turmaAtual) return;
    
    // Editar o componente específico da turma
    const comp = turmaAtual.componentes[nome];
    
    const seg = prompt("Segunda:", comp.aulas[0]);
    if(seg === null) return;
    
    const ter = prompt("Terça:", comp.aulas[1]);
    const qua = prompt("Quarta:", comp.aulas[2]);
    const qui = prompt("Quinta:", comp.aulas[3]);
    const sex = prompt("Sexta:", comp.aulas[4]);
    
    turmaAtual.componentes[nome].aulas = [+seg||0, +ter||0, +qua||0, +qui||0, +sex||0];
    
    salvarTurmaAtual();
    atualizarComponentes();
    calcularTotaisAnuais();
}

function deletarComponenteTurma(nome){
    const turmaAtual = obterDadosTurmaAtual();
    if(!turmaAtual) return;
    
    if(confirm(`Remover componente "${nome}" desta turma?`)){
        delete turmaAtual.componentes[nome];
        salvarTurmaAtual();
        atualizarComponentes();
        calcularTotaisAnuais();
    }
}

function atualizarComponentes(){
    const turmaAtual = obterDadosTurmaAtual();
    if(!turmaAtual) return;
    
    const lista = document.getElementById("listaComponentes");
    lista.innerHTML="<h4>Componentes da Turma</h4>";

    Object.keys(turmaAtual.componentes).forEach(nome => {
        const comp = turmaAtual.componentes[nome];
        const total = comp.aulas.reduce((a,b)=>a+b, 0);
        lista.innerHTML+=`
            <div class="componente-item">
                <span><strong>${nome}</strong> - ${comp.aulas[0]}h seg, ${comp.aulas[1]}h ter, ${comp.aulas[2]}h qua, ${comp.aulas[3]}h qui, ${comp.aulas[4]}h sex - Total: ${total}h</span>
                <button onclick="editarComponenteTurma('${nome}')">Editar</button>
                <button onclick="deletarComponenteTurma('${nome}')">Remover</button>
            </div>
        `;
    });
}

// ===== CÁLCULOS =====
function calcularTotaisAnuais(){
    const turmaAtual = obterDadosTurmaAtual();
    if(!turmaAtual) return;
    
    const div = document.getElementById("totaisAnuais");
    div.innerHTML = "";
    
    Object.keys(turmaAtual.componentes).forEach(nome => {
        const comp = turmaAtual.componentes[nome];
        // Calcular dias letivos por mês por dia da semana (seg-sex)
        const diasPorSemanaPerMes = Array(12).fill(null).map(() => Array(5).fill(0));

        for(let mes=0; mes<12; mes++){
            const diasNoMes = new Date(anoSelecionado, mes+1, 0).getDate();
            for(let dia=1; dia<=diasNoMes; dia++){
                const dataKey = `${anoSelecionado}-${mes}-${dia}`;
                const info = diasCalendario[dataKey];
                const diaSemana = new Date(anoSelecionado, mes, dia).getDay();

                if(!info) continue;

                if(info.tipo === "letivo"){
                    if(diaSemana >= 1 && diaSemana <= 5){
                        diasPorSemanaPerMes[mes][diaSemana - 1]++;
                    }
                } else if(info.tipo === "sabado"){
                    const corr = info.correspondente ? parseInt(info.correspondente, 10) : null;
                    if(corr >= 1 && corr <= 5){
                        diasPorSemanaPerMes[mes][corr - 1]++;
                    }
                }
            }
        }

        // Calcular total por mês e anual usando dias por semana e horas por dia
        const horas = comp.aulas || [0,0,0,0,0]; // [seg,ter,qua,qui,sex]
        let totalAnual = 0;
        let html = `<div class="total-anual">
            <strong>${nome}</strong>
            <table class="tabela-totais">
                <tr>
                    <th>Mês</th>
                    <th>Dias (equiv.)</th>
                    <th>Horas/Semana</th>
                    <th>Total Mês</th>
                </tr>`;

        const horasSemana = horas.reduce((a,b)=>a+b,0);

        for(let mes=0; mes<12; mes++){
            // total de dias correspondentes no mês (soma nas 5 seg-sex)
            const diasEquivalentes = diasPorSemanaPerMes[mes].reduce((a,b)=>a+b,0);
            // total de horas no mês é soma(diasPorSemana * horas do dia)
            let totalMesHoras = 0;
            for(let i=0;i<5;i++){
                totalMesHoras += diasPorSemanaPerMes[mes][i] * horas[i];
            }
            totalAnual += totalMesHoras;

            html += `<tr>
                <td>${meses[mes]}</td>
                <td>${diasEquivalentes}</td>
                <td>${horasSemana}</td>
                <td>${totalMesHoras.toFixed(1)}</td>
            </tr>`;
        }

        html += '</table>';
        html += `<div class="total-final">Total Anual: ${totalAnual.toFixed(1)} horas</div></div>`;

        div.innerHTML += html;
    });
}

// ===== MODAL =====
function abrirModal(dataKey){
    dataSelecionada = dataKey;

    // preencher modal com estado atual do dia
    const info = diasCalendario[dataSelecionada];
    const tipoSel = document.getElementById("tipoDia");
    const diaCorr = document.getElementById("diaCorrespondente");

    if(info){
        tipoSel.value = info.tipo || "normal";
        if(info.tipo === "sabado" && info.correspondente){
            diaCorr.value = info.correspondente;
            document.getElementById("sabadoOpcao").style.display = 'block';
        } else {
            document.getElementById("sabadoOpcao").style.display = (tipoSel.value === 'sabado') ? 'block' : 'none';
        }
    } else {
        // sem marcação
        tipoSel.value = 'normal';
        document.getElementById("sabadoOpcao").style.display = 'none';
        diaCorr.value = '1';
    }

    document.getElementById("modal").style.display = "flex";
}

function fecharModal(){
    document.getElementById("modal").style.display="none";
}

function salvarDia(){
    const tipo=document.getElementById("tipoDia").value;
    const correspondente=document.getElementById("diaCorrespondente").value;

    // salvar estado anterior no histórico para permitir desfazer
    const prev = diasCalendario[dataSelecionada] ? JSON.parse(JSON.stringify(diasCalendario[dataSelecionada])) : null;
    changeHistory.push({ key: dataSelecionada, prev });
    if(changeHistory.length > 100) changeHistory.shift();

    if(tipo === 'normal'){
        // remover marcação
        if(diasCalendario[dataSelecionada]) delete diasCalendario[dataSelecionada];
    } else {
        diasCalendario[dataSelecionada] = {
            tipo: tipo,
            correspondente: tipo === "sabado" ? correspondente : null
        };
    }

    salvarCalendarioGlobal();
    fecharModal();
    gerarCalendario();
}

function desfazerUltimaMudanca(){
    if(!changeHistory || changeHistory.length === 0){
        return alert('Nenhuma ação para desfazer.');
    }

    const last = changeHistory.pop();
    if(last.prev === null){
        // não existia antes -> remover a entrada
        delete diasCalendario[last.key];
    } else {
        diasCalendario[last.key] = last.prev;
    }

    salvarCalendarioGlobal();
    gerarCalendario();
    alert('Última alteração desfeita.');
}


