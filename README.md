# ReforçoIA

Tutor inteligente de programação baseado no **Método Socrático** e no **aprendizado guiado**.

IAs genéricas entregam o código pronto e eliminam a reflexão crítica do estudante. O ReforçoIA faz o contrário: o aluno envia o código e a mensagem de erro do terminal, e o tutor responde com perguntas, dicas e conceitos em **3 níveis de ajuda**, sem entregar a solução.

> Projeto da disciplina de Algoritmos e Programação de Computadores (CIC0004), tema "IA no Aprendizado de Programação".

## Visão do produto

| | |
|---|---|
| **Problema** | IAs genéricas entregam o código pronto e o aluno deixa de refletir. |
| **Solução** | Tutor socrático com perguntas direcionadas e suporte escalonado em 3 níveis. |
| **Impacto** | Desenvolvimento do raciocínio autônomo de depuração e fixação conceitual. |

## Como funciona

1. **Recepção de dados:** o aluno envia o código-fonte e a mensagem do terminal.
2. **Prompt restritivo:** a IA é instruída a nunca enviar código corrigido. Uma segunda barreira remove blocos de código que escapem.
3. **Filtro de nível:** o servidor só devolve o que o nível de ajuda ativo permite.
4. **Resposta:** a API devolve um JSON já filtrado, pronto para ser exibido.

| Nível | O que a tela mostra |
|---|---|
| 1 | Perguntas socráticas |
| 2 | Dicas conceituais |
| 3 | Aprofundamentos teóricos |

Cada nível mostra só as suas respostas. Elas se acumulam em ordem ("Pergunta guiada 1, 2, 3") e continuam disponíveis quando o aluno troca de nível e volta.

5. **Parabéns:** quando o aluno reenvia o código depois de uma análise, a IA compara com a versão anterior. Se concluir que o problema foi corrigido, a tela mostra uma mensagem de parabéns e o bug é marcado como resolvido. Essa avaliação é da IA e pode errar, por isso a tela lembra o aluno de testar o código.

O veredito é decidido pela IA **antes** de escrever as perguntas (o JSON traz `motivo_veredito` primeiro) e é registrado no terminal do servidor, o que facilita a depuração.

**Rodadas por nível:** cada nível pode ter até 3 respostas. O botão **Outra pergunta** pede à IA um conteúdo novo no nível atual, e ela recebe o que já foi dito para não repetir. A tela mostra o uso em cada botão de nível ("1 de 3"). Quando as 3 rodadas de um nível acabam, o pedido seguinte já vem no próximo nível. No nível 3, depois das 3 rodadas, o botão é desabilitado. Reenviar o código também gera uma resposta nova, que recomeça no nível 1.

A IA gera as três camadas de uma vez e o servidor as guarda na sessão. Subir de nível não faz nova chamada à IA, e o conteúdo dos níveis ainda não liberados nunca sai do servidor.

## Estrutura do repositório

```
ReforcoIA/
├── backend.py          # API (FastAPI) + integração com o Gemini
├── frontend/           # interface web (consome a API)
│   ├── index.html      # estrutura da tela
│   ├── app.js          # lógica: chamadas à API e renderização
│   └── styles.css      # tema visual (terminal fósforo) e realce do código
├── requirements.txt    # dependências Python
├── .env.example        # modelo de configuração (sem segredos)
├── .gitignore          # impede o envio do .env
└── README.md
```

## Como rodar

Requisitos: Python 3.10 ou superior e uma chave gratuita do Gemini.

```bash
# 1. Clonar
git clone https://github.com/RenanF-Dev/ReforcoIA.git
cd ReforcoIA

# 2. Ambiente virtual (recomendado)
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate

# 3. Dependências
python -m pip install -r requirements.txt

# 4. Configurar a chave da IA
cp .env.example .env               # Windows: copy .env.example .env
# abra o .env e cole sua chave em GEMINI_API_KEY

# 5. Subir o servidor
python -m uvicorn backend:app --port 8000
```

- Verificação: <http://localhost:8000/api/saude> deve mostrar `"ia_configurada": true`.
- Documentação interativa (Swagger): <http://localhost:8000/docs>
- Versão publicada, sem instalar nada: veja a seção [Publicação (Render)](#publicação-render).
- Depois de editar o `.env`, reinicie o servidor (`Ctrl+C` e suba de novo).

### Abrindo a interface

Para usar a versão publicada, basta abrir o link da seção [Publicação (Render)](#publicação-render). Para usar a interface com o seu servidor local, com o servidor rodando, sirva a pasta `frontend` em outro terminal e abra o endereço no navegador:

```bash
cd frontend
python -m http.server 5500
# abra http://localhost:5500
```

Abrir o `frontend/index.html` com duplo clique também funciona, mas nesse caso a tela usa a API publicada no Render e não o servidor local. Não há nada para instalar na interface: a tela usa só HTML, CSS e JavaScript simples. A fonte e a biblioteca de realce de sintaxe (highlight.js) vêm de CDN, então é preciso estar online para ver o visual completo.

- O canto superior direito mostra o estado da conexão: **API online** (com o modelo em uso), **IA sem chave** ou **API offline**.
- O endereço do backend é escolhido sozinho em `frontend/app.js`: aberta em `localhost` (por exemplo, com o `http.server` acima) a tela usa `http://localhost:8000`; em qualquer outro lugar (arquivo aberto direto ou site publicado) usa o backend do Render. Para outra porta local, ajuste `API_LOCAL`.

Uso:
1. Cole o código (ele ganha cores de editor, com a linguagem identificada sozinha) e, se tiver, a mensagem do terminal. Clique em **Analisar Código** (ou `Ctrl + Enter`). A análise começa no nível 1.
2. Use os botões 1, 2 e 3 ou **Aumentar Nível de Ajuda** para liberar dica e aprofundamento. Cada botão mostra quantas das 3 respostas do nível já foram usadas ("1 de 3").
3. Se ainda tiver dúvida no mesmo nível, clique em **Outra pergunta**: a IA traz um novo ângulo, sem repetir o que já disse.
4. Corrigiu o código? Cole a versão nova no mesmo campo e clique em **Analisar Código** de novo, sem precisar apagar a mensagem de erro antiga. A IA compara com a versão anterior e, se o problema foi resolvido, mostra os parabéns e marca o bug como resolvido. **Limpar** recomeça do zero.
5. **Já resolvi o bug** encerra a sessão manualmente.

## Publicação (Render)

O projeto está publicado no [Render](https://render.com) no plano gratuito e pode ser acessado de qualquer computador, sem instalar nada:

| Parte | Tipo no Render | Endereço |
|---|---|---|
| Interface | Static Site (`reforcoia-app`) | <https://reforcoia-app.onrender.com> |
| API | Web Service (`reforcoia`) | <https://reforcoia.onrender.com> (documentação em `/docs`, saúde em `/api/saude`) |

Os dois serviços são ligados ao repositório do GitHub: a cada `git push` na branch `main`, o Render publica a versão nova sozinho (cerca de 30 segundos para a interface, 1 a 2 minutos para a API).

**Configuração do serviço da API (Web Service)**

| Campo | Valor |
|---|---|
| Linguagem | Python 3 |
| Build Command | `pip install -r requirements.txt` |
| Start Command | `uvicorn backend:app --host 0.0.0.0 --port $PORT` |
| Instance Type | Free |
| Variáveis de ambiente | `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_MODEL_RESERVA` |

A chave do Gemini é cadastrada no painel do Render, em *Environment*. Ela **não** vai para o Git, e o `.env` continua só no computador local.

**Configuração da interface (Static Site)**

| Campo | Valor |
|---|---|
| Branch | `main` |
| Build Command | vazio |
| Publish Directory | `frontend` |

A interface escolhe sozinha o backend: em `localhost` usa o servidor local, em qualquer outro endereço usa o da API no Render (constantes `API_LOCAL` e `API_PUBLICA` no início de `frontend/app.js`).

**Avisos sobre o plano gratuito**
- Após 15 minutos sem acesso, a API "dorme" e o primeiro uso seguinte demora cerca de 1 minuto para acordar. Ao apresentar o projeto, abra o link um pouco antes.
- As sessões ficam em memória: quando a API reinicia ou dorme, as análises anteriores se perdem (o aluno só precisa analisar o código de novo).
- Qualquer pessoa com o link usa a cota gratuita da chave do Gemini.

## Configuração (.env)

```
GEMINI_API_KEY=sua_chave_aqui
GEMINI_MODEL=gemini-3.8-flash
GEMINI_MODEL_RESERVA=gemini-3.5-flash-lite
```

| Variável | Obrigatória | Descrição |
|---|---|---|
| `GEMINI_API_KEY` | Sim | Chave gerada no [Google AI Studio](https://aistudio.google.com/apikey) (plano gratuito). |
| `GEMINI_MODEL` | Não | Modelo principal. Os nomes mudam com frequência: se der erro 404, troque aqui. |
| `GEMINI_MODEL_RESERVA` | Não | Modelo usado se o principal falhar. |

O `.env` **não é versionado**. Se uma chave for exposta por engano, apague-a no AI Studio e gere outra.

## API

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/saude` | Status do servidor e se a IA está configurada |
| POST | `/api/sessoes` | Analisa código + erro e cria uma sessão |
| GET | `/api/sessoes/{id}` | Consulta a sessão (já filtrada pelo nível) |
| PUT | `/api/sessoes/{id}/nivel` | Define o nível de ajuda (1 a 3) |
| POST | `/api/sessoes/{id}/aumentar-nivel` | Sobe um nível (máximo 3) |
| POST | `/api/sessoes/{id}/outra-pergunta` | Nova resposta da IA no nível atual (até 3 por nível; sobe de nível quando acabam) |
| POST | `/api/sessoes/{id}/resolvido` | Marca o bug como resolvido |

Exemplo de requisição:

```json
POST /api/sessoes
{
  "codigo": "def media(n):\n    s = 0\n    for i in range(len(n) + 1):\n        s += n[i]\n    return s / len(n)",
  "erro_terminal": "IndexError: list index out of range",
  "linguagem": "auto",
  "nivel_ajuda": 1
}
```

Para reenviar o código corrigido, inclua `"id_sessao_anterior"` com o `id_sessao` da análise anterior (a interface faz isso sozinha). Sem esse campo não há comparação e `codigo_correto` é sempre `false`.

O campo `linguagem` vale `"auto"` por padrão: a IA identifica a linguagem pelo código. O `erro_terminal` é opcional, e sem ele a IA analisa o código por conta própria.

Exemplo de resposta (nível 1). O campo `resposta_ia` traz a resposta mais recente da IA, filtrada pelo nível ativo. A interface usa `itens_por_nivel`, que reúne o que cada nível já liberou:

```json
{
  "id_sessao": 1,
  "nivel_ajuda": 1,
  "resposta_ia": {
    "pergunta_socratica": "Você sabe qual é o último índice válido de uma lista com 3 elementos e até que número o seu `range` está tentando chegar?",
    "dica_conceitual": "",
    "aprofundamento": "",
    "codigo_correto": false,
    "parabens": ""
  },
  "bug_resolvido": false,
  "itens_por_nivel": [["Você sabe qual é o último índice válido ..."], [], []],
  "rodadas_por_nivel": [1, 0, 0],
  "rodadas_max": 3
}
```

### Códigos de erro

| Código | Significado |
|---|---|
| 404 | Sessão inexistente |
| 409 | Ação não permitida: bug já resolvido ou rodadas do nível máximo esgotadas (`outra-pergunta`) |
| 422 | Dados inválidos (código vazio ou grande demais) |
| 502 | Falha ao consultar a IA (sobrecarga, tempo esgotado, resposta inválida) |
| 503 | Servidor sem `GEMINI_API_KEY` configurada |

## Robustez da integração com a IA

- **Limite de tempo:** cada chamada ao Gemini desiste após 30 segundos.
- **Novas tentativas:** erros temporários (503, 504 e 429) são repetidos com espera entre as tentativas.
- **Modelo reserva:** se o principal continuar falhando, o backend tenta o `GEMINI_MODEL_RESERVA`.
- **Resposta validada:** se a IA devolver JSON inválido ou sem a pergunta socrática, a chamada é repetida.
- **Proteção contra injeção:** o código do aluno é tratado como dado, e instruções escritas em comentários ou mensagens de erro são ignoradas.
- **Limites de tamanho:** código até 20.000 caracteres e erro até 5.000.

## Modelo de dados

```python
class SessaoTutor:
    id_sessao: int
    codigo_aluno: str
    erro_terminal: str
    linguagem: str          # "auto" = a IA identifica
    nivel_ajuda: int        # 1:Pergunta, 2:Dica, 3:Conceito
    resposta_ia: RespostaIA # pergunta_socratica, dica_conceitual, aprofundamento,
                            # codigo_correto, parabens
    bug_resolvido: bool
    itens: list[list[str]]  # o que cada nível já mostrou: perguntas, dicas e aprofundamentos (máximo 3 de cada)
    historico: list[RespostaIA]  # respostas já mostradas (interno, enviadas à IA)
```

As sessões ficam em memória e são perdidas ao reiniciar o servidor.

## Testes realizados

| Teste | Resultado |
|---|---|
| `GET /api/saude` com a chave configurada | `ia_configurada: true` |
| `POST /api/sessoes`: `IndexError` em Python (nível 1) | 200, pergunta socrática sem entregar a solução |
| `POST /api/sessoes`: `TypeError` com `input()` em Python (nível 1) | 200, a IA se adaptou ao novo erro |
| `POST /api/sessoes`: `TypeError` em JavaScript (níveis 2 e 3) | 200, camadas liberadas conforme o nível pedido |
| `POST /api/sessoes/{id}/aumentar-nivel` (2 para 3) | `aprofundamento` liberado, sem nova chamada à IA |
| `PUT /api/sessoes/{id}/nivel` (1, 2 e 3) | Conteúdo escondido e liberado de acordo com o nível; os textos se mantêm entre as trocas |
| Conteúdo das respostas | Nenhuma camada trouxe o código corrigido |
| Interface em navegador automatizado, com a API real e respostas da IA simuladas | Análise, níveis, "resolvido", limpar, atalho `Ctrl + Enter`, avisos de erro (502 e 422), escape de HTML, realce de sintaxe e cores dos níveis: 43 verificações OK |
| Interface com o fluxo de correção (IA simulada) | Primeira análise sem sessão anterior, reenvio ainda errado sem parabéns, reenvio correto com parabéns e bug resolvido, referência mantida após falha da IA, reinício após Limpar: 38 verificações OK no total |
| Reenvio do código corrigido com a IA real (`IndexError` em `range(len(n) + 1)`) | Primeira análise sem veredito; no reenvio a IA concluiu `codigo_correto=true`, a tela mostrou só os parabéns e marcou "Bug Resolvido" |
| Versão publicada no Render (interface + API), de outro computador | Análise com a IA real, os três níveis e o reenvio com parabéns funcionando pelo link público |
| Rodadas por nível, direto na API (IA simulada) | Listas por nível sem vazar camadas ainda não liberadas, contagem, subida automática ao esgotar 3, histórico enviado à IA, 409 no nível máximo e com bug resolvido, 404, e falha da IA sem consumir rodada: 18 verificações OK |
| Rodadas por nível na interface (IA simulada) | Contador "n de 3" nos botões, botão "Outra pergunta", respostas acumuladas em cada nível e preservadas ao trocar de nível, aviso de subida de nível e botão desabilitado no esgotamento: 55 verificações da interface OK no total |
| Falha do modelo principal (504) | O backend passou ao modelo reserva e respondeu |
| `git status` | `.env` fora da lista de arquivos a versionar |

Ainda não testados: o veredito com outros tipos de bug e com reenvios que continuam errados (falsos positivos), `aumentar-nivel` com a sessão já no nível 3, os erros 404 (sessão inexistente) e 422 (código vazio) direto na API, além de outras linguagens.

## Planejamento

| Etapa | Entregáveis | Status |
|---|---|---|
| Sprint 1: Especificação | Visão do produto, protótipo de interface e repositório Git documentado | Concluído |
| Etapa 2: Algoritmo & IA | Backend, integração com a IA e documentação dos commits no Git | Em andamento |
| Etapa 3: Refinamento & Entrega | Ajustes finais de UI, validação pedagógica do prompt e documentação final | Planejado |

## Limitações conhecidas

- Sessões em memória (sem banco de dados).
- Sem autenticação; CORS aberto para desenvolvimento. Restrinja `allow_origins` antes de publicar.
- Cada rodada extra é uma chamada à IA (até 9 por problema). Para uma demonstração isso é tranquilo, mas com muitos usuários seria preciso observar o limite diário do plano gratuito.
- A qualidade das perguntas depende do modelo de IA e do plano gratuito, com limites de uso por minuto e por dia.
- Os nomes dos modelos do Gemini mudam com frequência e podem exigir ajuste em `GEMINI_MODEL`.

## Uso de IA no desenvolvimento

Este projeto foi desenvolvido com apoio do Claude (Anthropic) como assistente de programação.

**Onde a IA ajudou**
- Estrutura inicial do backend em FastAPI, a partir do protótipo da Sprint 1.
- Redação do prompt restritivo e da camada que remove código das respostas.
- Integração com a API do Gemini, incluindo tratamento de erros, novas tentativas e modelo reserva.
- Rascunho do README, dos arquivos de configuração, dos slides da Etapa 2 e o passo a passo da publicação no Render.

**O que foi feito pelo autor**
- Definição do problema, da visão do produto e dos 3 níveis de ajuda (Sprint 1).
- Configuração do ambiente, geração da chave, publicação no Render e execução dos testes.
- Revisão do código e das respostas da IA, e as decisões do projeto, como usar o Gemini no plano gratuito e remover os exemplos prontos para trabalhar com erros reais.

O código foi lido e testado pelo autor antes de ser incluído no repositório.
