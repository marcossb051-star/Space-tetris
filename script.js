var jogador = document.getElementById("jogador");
var campo = document.getElementById("campo");
var placarEl = document.getElementById("placar");
var recordeEl = document.getElementById("recorde");
var nivelEl = document.getElementById("nivel");
var vidasEl = document.getElementById("vidas");
var telaMensagem = document.getElementById("tela-mensagem");
var tituloMensagem = document.getElementById("titulo-mensagem");
var subtituloMensagem = document.getElementById("subtitulo-mensagem");
var btnJogar = document.getElementById("btn-jogar");
var containerNome = document.getElementById("container-nome");
var inputNome = document.getElementById("input-nome");
var listaRanking = document.getElementById("lista-ranking");

var posJogadorX = 145;
var velocidadeJogador = 7;
var pontuacao = 0;
var nivel = 1;
var totalVidas = 3;
var nomeJogador = "Piloto";

var jogoRodando = false;
var jogoPausado = false;
var podeAtirar = true;

// Objeto para rastrear múltiplas teclas pressionadas simultaneamente
var teclasPressionadas = {};

// Carrega ranking e recorde salvos
var ranking = JSON.parse(localStorage.getItem("spaceTetrisRanking")) || [];
var recorde = ranking.length > 0 ? ranking[0].pontos : (localStorage.getItem("spaceTetrisRecorde") || 0);
recordeEl.innerText = recorde;

// Carrega o último nome usado, se houver
var ultimoNome = localStorage.getItem("spaceTetrisUltimoNome");
if (ultimoNome) {
    inputNome.value = ultimoNome;
}

// Variáveis de dificuldade dinâmica
var velocidadeQueda = 1.2;
var chanceSpawn = 0.018;

var tiros = [];
var blocos = [];

var pecasTetris = [
    { nome: "I", cor: "#00f0f0", formato: [[1, 1, 1, 1]] },
    { nome: "O", cor: "#f0f000", formato: [[1, 1], [1, 1]] },
    { nome: "T", cor: "#a000f0", formato: [[0, 1, 0], [1, 1, 1]] },
    { nome: "L", cor: "#f0a000", formato: [[0, 0, 1], [1, 1, 1]] },
    { nome: "J", cor: "#0055ff", formato: [[1, 0, 0], [1, 1, 1]] },
    { nome: "S", cor: "#00f000", formato: [[0, 1, 1], [1, 1, 0]] },
    { nome: "Z", cor: "#f00000", formato: [[1, 1, 0], [0, 1, 1]] }
];

// Atualiza a exibição do ranking na tela
function renderizarRanking() {
    listaRanking.innerHTML = "";
    if (ranking.length === 0) {
        listaRanking.innerHTML = "<li style='list-style:none; margin-left:-22px; text-align:center; color:#888;'>Nenhuma pontuação registrada</li>";
        return;
    }

    for (var i = 0; i < ranking.length; i++) {
        var item = document.createElement("li");
        item.innerHTML = ranking[i].nome + " <span class='pontos-rank'>" + ranking[i].pontos + " pts</span>";
        listaRanking.appendChild(item);
    }
}

function salvarNoRanking(nome, pontos) {
    if (pontos <= 0) return;

    ranking.push({ nome: nome, pontos: pontos });
    ranking.sort(function(a, b) {
        return b.pontos - a.pontos;
    });
    ranking = ranking.slice(0, 5); // Mantém apenas o Top 5

    localStorage.setItem("spaceTetrisRanking", JSON.stringify(ranking));
    renderizarRanking();
}

renderizarRanking();

// Gira a matriz da peça em 90 graus
function rotacionarMatriz(matriz) {
    return matriz[0].map((_, index) => matriz.map(row => row[index]).reverse());
}

// Registra quando uma tecla é pressionada
document.addEventListener("keydown", function(evento) {
    // Permite iniciar com Enter caso esteja digitando o nome
    if (!jogoRodando && evento.key === "Enter" && document.activeElement === inputNome) {
        iniciarJogo();
        return;
    }

    if (!jogoRodando) return;

    // Pausa o jogo com a tecla P
    if (evento.key === "p" || evento.key === "P") {
        alternarPausa();
        return;
    }

    if (evento.key === " ") {
        evento.preventDefault();
    }

    teclasPressionadas[evento.key.toLowerCase()] = true;
});

// Registra quando uma tecla é solta
document.addEventListener("keyup", function(evento) {
    teclasPressionadas[evento.key.toLowerCase()] = false;
});

// Limpa as teclas caso o usuário mude de aba
window.addEventListener("blur", function() {
    teclasPressionadas = {};
});

function alternarPausa() {
    jogoPausado = !jogoPausado;
    if (jogoPausado) {
        tituloMensagem.innerText = "JOGO PAUSADO";
        subtituloMensagem.innerText = "Pressione P para continuar";
        containerNome.style.display = "none";
        btnJogar.style.display = "none";
        telaMensagem.style.display = "flex";
        teclasPressionadas = {};
    } else {
        telaMensagem.style.display = "none";
    }
}

function atirar() {
    if (!podeAtirar) return;

    var novoTiro = document.createElement("div");
    novoTiro.className = "tiro";
    novoTiro.style.left = (posJogadorX + 13) + "px";
    novoTiro.style.top = "380px";
    
    campo.appendChild(novoTiro);
    tiros.push(novoTiro);

    podeAtirar = false;
    setTimeout(function() {
        podeAtirar = true;
    }, 180);
}

function criarBloco() {
    var pecaSorteada = pecasTetris[Math.floor(Math.random() * pecasTetris.length)];
    var formatoAtual = pecaSorteada.formato;
    var tamanhoQuadrado = 20;

    var rotacoes = Math.floor(Math.random() * 4);
    for (var r = 0; r < rotacoes; r++) {
        formatoAtual = rotacionarMatriz(formatoAtual);
    }

    var novoBloco = document.createElement("div");
    novoBloco.className = "blocoTetris";
    
    var larguraPeca = formatoAtual[0].length * tamanhoQuadrado;
    var maxColunas = Math.floor((320 - larguraPeca) / tamanhoQuadrado);
    var coluna = Math.floor(Math.random() * (maxColunas + 1)) * tamanhoQuadrado;

    novoBloco.style.left = coluna + "px";
    novoBloco.style.top = "0px";
    novoBloco.dataset.top = "0";

    for (var linha = 0; linha < formatoAtual.length; linha++) {
        for (var col = 0; col < formatoAtual[linha].length; col++) {
            if (formatoAtual[linha][col] === 1) {
                var quadrado = document.createElement("div");
                quadrado.className = "quadrado";
                quadrado.style.backgroundColor = pecaSorteada.cor;
                quadrado.style.left = (col * tamanhoQuadrado) + "px";
                quadrado.style.top = (linha * tamanhoQuadrado) + "px";
                novoBloco.appendChild(quadrado);
            }
        }
    }
    
    campo.appendChild(novoBloco);
    blocos.push(novoBloco);
}

function atualizarPontuacao(pontosGanhos) {
    pontuacao += pontosGanhos;
    placarEl.innerText = pontuacao;

    if (pontuacao > recorde) {
        recorde = pontuacao;
        recordeEl.innerText = recorde;
        localStorage.setItem("spaceTetrisRecorde", recorde);
    }

    var novoNivel = Math.floor(pontuacao / 150) + 1;
    if (novoNivel > nivel) {
        nivel = novoNivel;
        nivelEl.innerText = nivel;
        velocidadeQueda = 1.2 + (nivel - 1) * 0.35;
        chanceSpawn = Math.min(0.06, 0.018 + (nivel - 1) * 0.004);
    }
}

function perderVida() {
    totalVidas--;
    vidasEl.innerText = "❤️".repeat(Math.max(0, totalVidas));

    campo.classList.add("dano");
    setTimeout(function() {
        campo.classList.remove("dano");
    }, 300);

    if (totalVidas <= 0) {
        finalizarJogo();
    }
}

function finalizarJogo() {
    jogoRodando = false;
    teclasPressionadas = {};
    salvarNoRanking(nomeJogador, pontuacao);

    tituloMensagem.innerText = "GAME OVER";
    tituloMensagem.style.color = "#ff0044";
    subtituloMensagem.innerText = nomeJogador + ": " + pontuacao + " pts | Nível: " + nivel;
    containerNome.style.display = "block";
    btnJogar.innerText = "Jogar Novamente";
    btnJogar.style.display = "inline-block";
    telaMensagem.style.display = "flex";
}

function iniciarJogo() {
    var nomeDigitado = inputNome.value.trim();
    nomeJogador = nomeDigitado !== "" ? nomeDigitado : "Piloto";
    localStorage.setItem("spaceTetrisUltimoNome", nomeJogador);
    inputNome.blur();

    for (var i = 0; i < blocos.length; i++) blocos[i].remove();
    for (var t = 0; t < tiros.length; t++) tiros[t].remove();
    blocos = [];
    tiros = [];
    teclasPressionadas = {};
    
    pontuacao = 0;
    nivel = 1;
    totalVidas = 3;
    velocidadeQueda = 1.2;
    chanceSpawn = 0.018;
    
    placarEl.innerText = pontuacao;
    nivelEl.innerText = nivel;
    vidasEl.innerText = "❤️❤️❤️";
    
    posJogadorX = 145;
    jogador.style.left = posJogadorX + "px";
    
    tituloMensagem.style.color = "#00ffcc";
    telaMensagem.style.display = "none";
    
    jogoPausado = false;
    jogoRodando = true;
}

// Loop principal do jogo (a cada 30ms)
setInterval(function() {
    if (!jogoRodando || jogoPausado) return;

    // Processa movimentação e tiro simultaneamente
    if (teclasPressionadas["arrowleft"] || teclasPressionadas["a"]) {
        posJogadorX -= velocidadeJogador;
        if (posJogadorX < 5) posJogadorX = 5;
        jogador.style.left = posJogadorX + "px";
    }
    if (teclasPressionadas["arrowright"] || teclasPressionadas["d"]) {
        posJogadorX += velocidadeJogador;
        if (posJogadorX > 285) posJogadorX = 285;
        jogador.style.left = posJogadorX + "px";
    }
    if (teclasPressionadas[" "]) {
        atirar();
    }

    if (Math.random() < chanceSpawn) {
        criarBloco();
    }

    // Movimento dos tiros
    for (var t = 0; t < tiros.length; t++) {
        var tAtual = tiros[t];
        var tTopo = parseInt(tAtual.style.top);
        tAtual.style.top = (tTopo - 12) + "px";

        if (tTopo < 0) {
            tAtual.remove();
            tiros.splice(t, 1);
            t--;
        }
    }

    // Movimento das peças e colisões
    for (var b = 0; b < blocos.length; b++) {
        var bAtual = blocos[b];
        var bTopo = parseFloat(bAtual.dataset.top) + velocidadeQueda;
        
        bAtual.dataset.top = bTopo;
        bAtual.style.top = bTopo + "px";

        var quadrados = bAtual.getElementsByClassName("quadrado");
        var bEsquerda = parseInt(bAtual.style.left);
        var invadiu = false;

        for (var q = 0; q < quadrados.length; q++) {
            var qTopoReal = bTopo + parseInt(quadrados[q].style.top);
            if (qTopoReal > 380) {
                invadiu = true;
                break;
            }
        }

        if (invadiu) {
            bAtual.remove();
            blocos.splice(b, 1);
            b--;
            perderVida();
            if (!jogoRodando) return;
            continue;
        }

        // Verifica colisão dos tiros com os quadradinhos
        for (var i = 0; i < tiros.length; i++) {
            var tiroAtual = tiros[i];
            var tiroX = parseInt(tiroAtual.style.left);
            var tiroY = parseInt(tiroAtual.style.top);
            var acertou = false;

            for (var q = 0; q < quadrados.length; q++) {
                var quad = quadrados[q];
                var quadX = bEsquerda + parseInt(quad.style.left);
                var quadY = bTopo + parseInt(quad.style.top);

                if (tiroX + 4 >= quadX && tiroX <= quadX + 20 && tiroY <= quadY + 20 && tiroY + 12 >= quadY) {
                    quad.remove();
                    acertou = true;
                    atualizarPontuacao(10);
                    break;
                }
            }

            if (acertou) {
                tiroAtual.remove();
                tiros.splice(i, 1);
                i--;

                if (quadrados.length === 0) {
                    bAtual.remove();
                    blocos.splice(b, 1);
                    b--;
                    atualizarPontuacao(20);
                    break;
                }
            }
        }
    }
}, 30);