// Etapas da esteira. "dias" é o prazo de cada uma.
const ETAPAS = [
  { nome: 'Recebimento', curto: 'Receber', dias: 1 },
  { nome: 'Higienização', curto: 'Limpar', dias: 2 },
  { nome: 'Fotografia', curto: 'Fotos', dias: 2 },
  { nome: 'Cadastro no site', curto: 'Cadastro', dias: 1 },
  { nome: 'Publicado', curto: 'No ar' },
];
const ULTIMA = ETAPAS.length - 1;

// Desenho e cor de cada tipo de produto.
const TIPOS = {
  Roupa: { cor: '#ffd84d', desenho: '<path d="M11 5l-8 5 3 6 4-2v13h12V14l4 2 3-6-8-5c-1 5-9 5-10 0z"/>' },
  Calçado: { cor: '#ffa38f', desenho: '<path d="M4 9v14h25v-3c0-4-8-3-13-11-2 3-8 4-12 0zM4 19h20M17 13l-3 2M20 16l-3 2"/>' },
  Casa: { cor: '#86e8c4', desenho: '<path d="M11 5h10l5 12H6zM16 17v9M10 27h12"/>' },
  Eletrônico: { cor: '#93d4ff', desenho: '<path d="M5 20v-4a11 11 0 0122 0v4M5 18h5v9H7a2 2 0 01-2-2zM27 18h-5v9h3a2 2 0 002-2z"/>' },
  Livro: { cor: '#ffb5e1', desenho: '<path d="M16 9C12 6 7 6 3 7v18c4-1 9-1 13 2 4-3 9-3 13-2V7c-4-1-9-1-13 2zM16 9v18"/>' },
};
const SETA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const CERTO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l5 5 9-11"/></svg>';
const LAPIS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-5L16 4l4 4L9 19z"/></svg>';

const CHAVE = 'esteira-de-cadastro-v2';
const pegar = (id) => document.getElementById(id);

let produtos = carregar();
let etapaAberta = 0;
let editando = null;   // produto aberto na janela
let copia = null;      // lista anterior, usada pelo "Desfazer"
let relogioAviso;

/* ---------- Dados ---------- */

// Data local (sem hora) de alguns dias atrás, no formato 2026-12-30.
function dataDeDiasAtras(dias) {
  const d = new Date();
  d.setDate(d.getDate() - dias);
  const dois = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
}

function exemplos() {
  return [
    ['Jaqueta jeans', 'Bia', 'Roupa', 0, 0],
    ['Tênis de corrida', 'Caio', 'Calçado', 0, 2],
    ['Luminária de mesa', 'Bia', 'Casa', 1, 1],
    ['Vestido floral', 'Lia', 'Roupa', 1, 0],
    ['Fone sem fio', 'Caio', 'Eletrônico', 2, 4],
    ['Bota de couro', 'Lia', 'Calçado', 2, 1],
    ['Guia de jardinagem', 'Davi', 'Livro', 3, 0],
    ['Camisa de linho', 'Davi', 'Roupa', 4, 0],
  ].map(([nome, responsavel, tipo, etapa, dias], i) => (
    { id: `exemplo-${i}`, nome, responsavel, tipo, etapa, desde: dataDeDiasAtras(dias) }
  ));
}

function carregar() {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE));
    if (Array.isArray(salvo)) return salvo;
  } catch { /* sem dados salvos: usa os exemplos */ }
  return exemplos();
}

function salvar() {
  try { localStorage.setItem(CHAVE, JSON.stringify(produtos)); } catch { /* navegador sem armazenamento */ }
}

// Quantos dias faltam para o prazo da etapa (negativo = atrasado).
function diasRestantes(produto) {
  const passou = Math.round((new Date(`${dataDeDiasAtras(0)}T00:00`) - new Date(`${produto.desde}T00:00`)) / 864e5);
  return ETAPAS[produto.etapa].dias - passou;
}
const estaAtrasado = (p) => p.etapa < ULTIMA && diasRestantes(p) < 0;

/* ---------- Tela ---------- */

function criar(tag, classe, texto) {
  const elemento = document.createElement(tag);
  if (classe) elemento.className = classe;
  if (texto) elemento.textContent = texto;
  return elemento;
}

function textoDoPrazo(produto) {
  if (produto.etapa === ULTIMA) return 'Disponível no site';
  const dias = diasRestantes(produto);
  if (dias === 0) return 'Vence hoje';
  const quantidade = `${Math.abs(dias)} ${Math.abs(dias) === 1 ? 'dia' : 'dias'}`;
  return dias < 0 ? `Atrasado há ${quantidade}` : `Vence em ${quantidade}`;
}

function criarFigura(classe, produto) {
  const tipo = TIPOS[produto.tipo] || TIPOS.Casa;
  const figura = criar('span', classe);
  figura.style.background = tipo.cor;
  figura.innerHTML = `<svg viewBox="0 0 32 32" aria-hidden="true">${tipo.desenho}</svg>`;
  return figura;
}

// Anima a mudança na tela quando o navegador permite.
function animar(mudanca) {
  const semMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (document.startViewTransition && !semMovimento) document.startViewTransition(mudanca);
  else mudanca();
}

function criarCartao(produto) {
  const cartao = criar('article', 'cartao');
  cartao.style.viewTransitionName = `produto-${produto.id}`;

  const situacao = produto.etapa === ULTIMA ? 'pronto' : estaAtrasado(produto) ? 'atrasado' : '';
  const editar = criar('button', 'editar');
  editar.type = 'button';
  editar.innerHTML = LAPIS;
  editar.setAttribute('aria-label', `Editar ${produto.nome}`);
  editar.addEventListener('click', () => abrirJanela(produto));

  const figura = criarFigura('figura', produto);
  figura.append(criar('span', `prazo ${situacao}`, textoDoPrazo(produto)), editar);

  const dados = criar('div', 'dados');
  const pessoa = criar('span', 'pessoa');
  const inicial = criar('i', '', produto.responsavel[0].toUpperCase());
  inicial.setAttribute('aria-hidden', 'true');
  pessoa.append(inicial, produto.responsavel);
  dados.append(criar('strong', '', produto.nome), pessoa);

  cartao.append(figura, dados);
  if (produto.etapa < ULTIMA) cartao.append(criarDeslizante(produto));
  return cartao;
}

// Botão que pode ser tocado ou arrastado até o fim.
function criarDeslizante(produto) {
  const botao = criar('button', 'concluir');
  const bolinha = criar('span', 'bolinha');
  const texto = criar('span', '', 'Concluir etapa');
  botao.type = 'button';
  bolinha.innerHTML = SETA;
  botao.append(bolinha, texto);

  let inicio = null;
  let andou = 0;
  const limite = () => botao.clientWidth - 52;

  function concluir() {
    if (botao.classList.contains('feito')) return;
    botao.classList.add('feito');
    botao.style.setProperty('--x', `${limite()}px`);
    bolinha.innerHTML = CERTO;
    texto.textContent = 'Concluída';
    setTimeout(() => mover(produto, 1), 650);
  }

  function soltar() {
    if (inicio === null) return;
    inicio = null;
    botao.classList.remove('arrastando');
    if (andou > limite() * 0.6) concluir();
    else if (!botao.classList.contains('feito')) botao.style.setProperty('--x', '0px');
  }

  botao.addEventListener('pointerdown', (e) => {
    if (botao.classList.contains('feito')) return;
    inicio = e.clientX;
    andou = 0;
    botao.setPointerCapture(e.pointerId);
  });
  botao.addEventListener('pointermove', (e) => {
    if (inicio === null) return;
    andou = Math.min(Math.max(e.clientX - inicio, 0), limite());
    botao.classList.add('arrastando');
    botao.style.setProperty('--x', `${andou}px`);
  });
  botao.addEventListener('pointerup', soltar);
  botao.addEventListener('pointercancel', () => { andou = 0; soltar(); });
  // Um toque simples (ou Enter no teclado) também conclui; arrastar pouco, não.
  botao.addEventListener('click', (e) => { if (e.detail === 0 || andou < 6) concluir(); });
  return botao;
}

function desenhar() {
  const busca = pegar('busca').value.trim().toLowerCase();
  const soAtrasados = pegar('atrasados').getAttribute('aria-pressed') === 'true';
  const visiveis = produtos.filter((p) => (
    `${p.nome} ${p.responsavel}`.toLowerCase().includes(busca) && (!soAtrasados || estaAtrasado(p))
  ));

  const andamento = produtos.filter((p) => p.etapa < ULTIMA).length;
  const atrasados = produtos.filter(estaAtrasado).length;
  pegar('resumo').textContent = `${andamento} em andamento, ${atrasados} ${atrasados === 1 ? 'atrasado' : 'atrasados'}`;

  pegar('estacoes').replaceChildren(...ETAPAS.map((etapa, i) => {
    const daEtapa = visiveis.filter((p) => p.etapa === i);
    const total = daEtapa.length;
    const estacao = criar('button', 'estacao');
    estacao.type = 'button';
    estacao.setAttribute('aria-pressed', i === etapaAberta);
    estacao.setAttribute('aria-label', `${etapa.nome}: ${total}`);
    const pilha = criar('span', `pilha ${total > 1 ? 'varios' : ''}`);
    pilha.append(total ? criarFigura('caixa', daEtapa[0]) : criar('span', 'caixa sem-nada'));
    if (total) pilha.append(criar('b', '', String(total)));
    estacao.append(pilha, criar('span', 'nome', etapa.curto));
    estacao.addEventListener('click', () => {
      etapaAberta = i;
      animar(() => {
        desenhar();
        pegar('estacoes').children[i].focus({ preventScroll: true });
      });
    });
    return estacao;
  }));

  pegar('quadro').replaceChildren(...ETAPAS.map((etapa, i) => {
    const coluna = criar('section', `coluna ${i === etapaAberta ? 'aberta' : ''}`);
    const daEtapa = visiveis.filter((p) => p.etapa === i);
    coluna.append(criar('h2', '', etapa.nome), ...daEtapa.map(criarCartao));
    if (!daEtapa.length) {
      coluna.append(criar('p', 'vazia', busca || soAtrasados ? 'Nada com esse filtro' : 'Nenhum produto aqui'));
    }
    return coluna;
  }));
}

/* ---------- Ações ---------- */

function atualizar(novaLista, mensagem) {
  copia = produtos;
  produtos = novaLista;
  salvar();
  animar(desenhar);
  pegar('aviso-texto').textContent = mensagem;
  pegar('aviso').hidden = false;
  clearTimeout(relogioAviso);
  relogioAviso = setTimeout(() => { pegar('aviso').hidden = true; }, 6000);
}

function mover(produto, passo) {
  const etapa = produto.etapa + passo;
  atualizar(
    produtos.map((p) => (p.id === produto.id ? { ...p, etapa, desde: dataDeDiasAtras(0) } : p)),
    `${produto.nome} foi para ${ETAPAS[etapa].nome}`,
  );
  const cinta = pegar('cinta');
  cinta.classList.remove('andando');
  void cinta.offsetWidth; // reinicia a animação
  cinta.classList.add('andando');
}

function abrirJanela(produto) {
  editando = produto;
  pegar('titulo-janela').textContent = produto ? 'Editar produto' : 'Adicionar produto';
  pegar('nome').value = produto?.nome ?? '';
  pegar('responsavel').value = produto?.responsavel ?? '';
  pegar('tipo').value = produto?.tipo ?? 'Roupa';
  pegar('extras').hidden = !produto;
  pegar('voltar').hidden = !produto?.etapa;
  pegar('janela').showModal();
}

pegar('formulario').addEventListener('submit', (e) => {
  e.preventDefault();
  const dados = {
    nome: pegar('nome').value.trim(),
    responsavel: pegar('responsavel').value.trim(),
    tipo: pegar('tipo').value,
  };
  if (!dados.nome || !dados.responsavel) return;
  pegar('janela').close();
  if (editando) {
    atualizar(produtos.map((p) => (p.id === editando.id ? { ...p, ...dados } : p)), `${dados.nome} foi atualizado`);
  } else {
    etapaAberta = 0;
    const novo = { id: `${Date.now()}`, ...dados, etapa: 0, desde: dataDeDiasAtras(0) };
    atualizar([novo, ...produtos], `${dados.nome} entrou na esteira`);
  }
});

pegar('novo').addEventListener('click', () => abrirJanela(null));
pegar('cancelar').addEventListener('click', () => pegar('janela').close());
pegar('voltar').addEventListener('click', () => { pegar('janela').close(); mover(editando, -1); });
pegar('excluir').addEventListener('click', () => {
  pegar('janela').close();
  atualizar(produtos.filter((p) => p.id !== editando.id), `${editando.nome} foi excluído`);
});
pegar('desfazer').addEventListener('click', () => {
  produtos = copia;
  salvar();
  animar(desenhar);
  pegar('aviso').hidden = true;
});
pegar('busca').addEventListener('input', desenhar);
pegar('atrasados').addEventListener('click', (e) => {
  const ligado = e.currentTarget.getAttribute('aria-pressed') === 'true';
  e.currentTarget.setAttribute('aria-pressed', !ligado);
  desenhar();
});

pegar('tipo').append(...Object.keys(TIPOS).map((nome) => new Option(nome, nome)));
desenhar();
