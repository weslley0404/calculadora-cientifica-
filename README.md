# Antigravity Calc — Calculadora Científica Premium

Uma calculadora científica moderna, elegante e extremamente segura, construída como uma aplicação web nativa utilizando práticas avançadas de desenvolvimento frontend.

O design adota uma estética sofisticada de **glassmorphism** com gradientes fluidos, temas claro e escuro integrados, e microanimações suaves que proporcionam um visual altamente premium. A arquitetura de código é projetada sob rigorosos padrões de segurança cibernética, eliminando vetores de ataque comuns.

---

## 🔒 Segurança em Primeiro Lugar: Arquitetura Sem `eval()`

A maioria das calculadoras JavaScript simples utiliza a função nativa `eval()` ou o construtor `new Function()` para avaliar expressões matemáticas digitadas pelo usuário. **Esta é uma prática altamente insegura**, pois abre margem para ataques de injeção de código (XSS) e execução de scripts maliciosos.

A **Antigravity Calc** implementa um **compilador matemático próprio**:
1. **Tokenizador Personalizado**: Transforma a string de entrada em uma lista de tokens tipados (números, operadores, funções e constantes).
2. **Multiplicações Implícitas**: Identifica e converte expressões implícitas como `2pi` em `2 * pi` ou `2(3+4)` em `2 * (3+4)`.
3. **Algoritmo Shunting-Yard**: Reorganiza os tokens em formato infixo para a Notação Polonesa Reversa (RPN ou formato postfix) respeitando a precedência PEMDAS e associatividades.
4. **Avaliador RPN Seguro**: Processa a pilha de tokens de forma controlada. A execução é isolada do interpretador Javascript principal, garantindo 100% de segurança contra qualquer tentativa de injeção de script.

---

## ✨ Recursos de Design & Experiência do Usuário

- **Estética Glassmorphism**: Cartão flutuante translúcido com desfoque profundo (`backdrop-filter: blur(25px)`), bordas iluminadas internas e sombreamentos suaves.
- **Teclado Científico Adaptável**: Teclado científico expansível que se integra lateralmente de forma fluida em telas de Desktop ou se empilha harmoniosamente em dispositivos móveis.
- **Tema Duplo Nativo**: Alternador instantâneo entre o **Tema Escuro** (padrão de ficção científica espacial) e o **Tema Claro** (estética minimalista e refrescante).
- **Tela de Linha Dupla**: Exibe a equação completa em fonte secundária na linha de cima e a entrada ativa ou resultado principal em destaque na linha inferior, com redimensionamento de fonte adaptativo automático.
- **Painel de Histórico Deslizante**: Armazena e exibe seus últimos 20 cálculos. Você pode clicar em qualquer cálculo do histórico para recarregá-lo instantaneamente no display de edição.
- **Operações de Memória Avançadas**: MC, MR, M+, M-, MS com sinalização de indicador LED ativo na tela.
- **Integração com Área de Transferência**: Copie o resultado calculado com um único clique com feedback visual animado de sucesso.

---

## ⌨️ Atalhos do Teclado Físico Suportados

Para máxima eficiência, você pode operar a calculadora diretamente pelo teclado do seu computador:

| Tecla Física | Ação Correspondente na Calculadora |
| :--- | :--- |
| **0 a 9** e **.** | Digitação de números e casas decimais |
| **+**, **-**, **\***, **/** | Operadores básicos de adição, subtração, multiplicação e divisão |
| **%** | Operador de porcentagem / módulo |
| **^** | Operação de potência ($x^y$) |
| **!** | Fatorial ($x!$) |
| **(** e **)** | Parênteses para controle de prioridades |
| **Enter** ou **=** | Executar cálculo e exibir resultado |
| **Backspace** | Apagar o último caractere (ou apagar a função inteira) |
| **Escape** ou **C** | Limpar tudo (AC) |

---

## 🔬 Auto-Testes Integrados

Ao abrir a aplicação, a calculadora executa automaticamente uma suíte integrada de 15 cenários de testes de precisão no console do desenvolvedor. Ela verifica:
- Operações de precedência PEMDAS complexas.
- Funções trigonométricas em graus e radianos.
- Logaritmos naturais e de base diferente.
- Multiplicações implícitas e associatividades.
- Comportamentos de exceção matemática (como divisões por zero ou limites de fatoriais).

Você pode visualizar os logs abrindo o console do desenvolvedor (`F12` ou `Ctrl + Shift + I` no navegador).

---

## 🚀 Como Executar Localmente

Sendo uma aplicação web de altíssima performance construída puramente em HTML, CSS e JavaScript nativos, **não há necessidade de instalar dependências de pacotes (npm/node)**.

Para visualizar o projeto em ação:
1. Abra o arquivo `index.html` em qualquer navegador web moderno.
2. Alternativamente, execute um servidor local rápido (como a extensão *Live Server* do VS Code, ou rodando `python -m http.server` no terminal da pasta do projeto).
