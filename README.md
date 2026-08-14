# Pokématch

Responda doze perguntas sobre o seu jeito de ser e receba o Pokémon inicial que
mais combina com você — entre as **1.025 espécies** da PokéAPI, com o porquê
aberto eixo por eixo.

```bash
pnpm install
pnpm dataset    # baixa a PokéAPI → src/data/pokemon-dataset.json (cacheado em .cache/)
pnpm dev

pnpm test       # suíte de validação do cálculo
pnpm validate   # relatório com os números atuais
```

## Como o match é calculado

O cálculo é **determinístico**: as mesmas respostas devolvem sempre o mesmo
Pokémon. Ele acontece no servidor (`/api/match`) porque depende do dataset
inteiro projetado no espaço de traços — o browser recebe só o resultado.

### 1. Seis eixos de personalidade

`coragem · disciplina · energia · intelecto · afeto · curiosidade`

### 2. O Pokémon entra nesses eixos por dados objetivos

Nada é escrito à mão por espécie. Cada uma é projetada a partir de
([`traits.ts`](src/lib/match/traits.ts)):

| Fonte | Peso | O que entra |
|---|---|---|
| Base stats | 45% | os seis stats, em percentil dentro do pool |
| Tipos | 35% | matriz 18×6 do temperamento de cada tipo |
| Espécie | 20% | `base_happiness`, `growth_rate`, `hatch_counter`, `habitat`, `capture_rate`, estágio evolutivo |

No fim cada eixo é normalizado por percentil, o que deixa os 1.025 espalhados
uniformemente em 0–100 por eixo — sem isso o matching colapsaria na região densa.

### 3. Suas respostas entram na mesma escala

Somar pesos de resposta dá uma curva de sino: quase todo mundo cairia perto de
50 e receberia o mesmo punhado de Pokémon centrais. Como os pesos são inteiros,
[`calibrate.ts`](src/lib/match/calibrate.ts) convolui as perguntas e obtém a
distribuição **exata** da pontuação de cada eixo sob resposta aleatória. Seu
percentil nessa distribuição é uniforme por construção — a mesma régua do pool.

### 4. Segundo canal: onde você gosta de estar

Personalidade não é tudo — quem curte velocidade e avião deveria ter mais chance
de receber algo que voa. Duas perguntas de ambiente e uma de região alimentam um
canal separado ([`environment.ts`](src/lib/match/environment.ts)):

```
compatibilidade = 0,70 × personalidade + 0,30 × contexto
contexto        = 0,60 × ambiente      + 0,40 × região
```

**O problema do habitat.** A PokéAPI só preenche `habitat` até a geração 3:
**62% das espécies vêm com `habitat: null`**, e as gerações 4 a 9 são 100%
nulas. Um filtro de ambiente baseado nesse campo entregaria só Pokémon antigos.
Então o ambiente é derivado dos **tipos**, que existem para todos, com o habitat
real entrando como reforço de 65% quando existe — é o que faz um Charizard
(habitat `mountain`) ainda pontuar no céu, que é onde ele de fato está.

A derivação é medida contra as 386 espécies que têm habitat declarado:

| | |
|---|---|
| acerto top-1 (7 classes) | **49,7%** |
| acerto top-2 | 71,8% |
| chute da classe majoritária | 23,1% |
| acaso | 14,3% |

Os erros se concentram em ambientes vizinhos (campo↔floresta,
montanha↔caverna), e o match usa o vetor inteiro, não só o vencedor.

**O efeito na prática** (`pnpm validate:contexto`):

| Preferência | Entregues | No pool | Ganho |
|---|---|---|---|
| Região Kanto | 87,8% | 14,7% | 6,0× |
| "água, praia" → mar | ~100% | 15,1% | 6,6× |
| "velocidade, avião" → céu | 34,3% | 2,7% | **12,6×** |
| "trilha, mato" → floresta | 87,8% | 21,5% | 4,1× |

Preferência, não filtro: a região escolhida domina mas não trava, e a
correlação de personalidade cai de 0,91 para 0,83 — o preço de ceder 30% do
score ao contexto. Sem responder ambiente nem região, o canal fica desligado e
a compatibilidade volta a ser personalidade pura.

### 5. Afinidade, e só então sorteio

A afinidade é a distância euclidiana ponderada entre os dois vetores, com peso
maior nos eixos em que você é mais extremo. Entre os **60 mais próximos**, um
sorteio com semente nas suas respostas escolhe o parceiro. O sorteio existe para
dar variedade e para que **raridade** e **cara de inicial** entrem como
probabilidade — lendário pode sair, mas quase nunca.

Dois parâmetros governam esse sorteio e eles se compensam: `TEMPERATURE`
(quanto a afinidade manda) e `RARITY_WEIGHT` (quanto a raridade manda). Mexer
em um sem o outro desregula o resultado — ver a nota no fim desta página.

## Validação

O ponto sensível de um app assim é ser sorteio disfarçado de personalidade. A
suíte ([`tests/matching.test.ts`](tests/matching.test.ts), 30 testes) existe para
falsificar isso. Números de `pnpm validate` com 20.000 perfis aleatórios:

| O que se mede | Resultado |
|---|---|
| **Correlação usuário ↔ Pokémon entregue**, por eixo | **0,89 – 0,92** (média 0,91) |
| Espécies distintas entregues | 846 de 1.025 |
| Entropia normalizada da distribuição | 0,93 |
| Fatia do Pokémon mais frequente | 0,85% |
| Cada pergunta muda o resultado em | > 90% dos casos |
| Afinidade mínima · mediana | 71 · 89 de 100 |
| Distância do parceiro para o melhor finalista | mediana 0,5 · p90 4,7 |
| Lendários · míticos no resultado | 0,20% · 0,01% |
| Perfis com lendário entre os finalistas | 325 de 2.000 (raro ≠ impossível) |

Os eixos também são checados entre si: nenhum par passa de |0,75| de correlação,
para que os seis não estejam medindo a mesma coisa várias vezes.

**Validade de face** — quem responde tudo puxando um eixo recebe um Pokémon
extremo nesse eixo:

| Perfil | Recebe | Valor no eixo |
|---|---|---|
| disciplina ↑ | Registeel | 100 |
| afeto ↑ | Audino | 98 |
| energia ↑ | Pawmo | 95 |
| intelecto ↑ | Arboliva | 92 |
| coragem ↑ | Dugtrio | 90 |
| afeto ↓ | Axew | 1,7 |
| disciplina ↓ | Litten | 2,3 |

### A regressão que só o uso real pegou

A primeira versão usava `TEMPERATURE = 3.5`. Com um campo de 60 candidatos, a
temperatura alta achatava tanto a afinidade que os pesos de raridade passavam
por cima dela: **o escolhido não era o de maior afinidade em 87% dos casos**, e
24% dos perfis recebiam um parceiro 8+ pontos abaixo de um candidato listado na
própria tela de resultado. Nenhum dos testes de então pegava isso — todos
mediam o parceiro contra o pool, nenhum media o parceiro contra o que o app
mostra ao lado dele.

O ajuste foi baixar `TEMPERATURE` para 1.4 e, como os dois parâmetros se
compensam, reapertar os pesos das três pontas mais raras para segurar a fatia de
lendários (sem isso ela subia para 1,1%). Todas as métricas melhoraram junto:
correlação 0,84 → 0,91, espécies distintas 769 → 846, gap mediano 5,0 → 0,5.

Um teste agora trava essa propriedade explicitamente, comparando o parceiro com
os finalistas que aparecem na tela.

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind 4 · Vitest.
Sem dependências de UI ou de gráfico — o radar e as barras são SVG escritos à mão.

O par de cores do radar foi validado para separação em daltonismo (ΔE 26,8 em
protanopia, piso 8), e todo gráfico traz legenda e tabela de valores para que a
identidade nunca dependa só da cor.

## Estrutura

```
src/lib/match/      motor: traits · quiz · calibrate · engine · rng · narrative
src/app/            telas: home · quiz · resultado · pokedex · perfil
src/components/     radar, barras, cards, tab bar
scripts/            build-dataset.ts · validate-matching.ts
tests/              suíte de validação
```

Dados de [PokéAPI](https://pokeapi.co). Pokémon é marca da Nintendo/Game Freak;
este é um projeto de estudo, sem afiliação.
