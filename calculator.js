/**
 * Antigravity Calc — Lógica Principal e Parser de Expressões Seguro
 * Desenvolvido com foco em segurança absoluta (Sem eval) utilizando o Algoritmo Shunting-Yard.
 */

// ==========================================================================
// 1. Motor Lógico Matemático (Parser Seguro)
// ==========================================================================

/**
 * Tokeniza uma expressão matemática string em tokens tipados.
 * @param {string} str - A expressão matemática a ser tokenizada.
 * @returns {Array} Array de objetos token.
 */
function tokenize(str) {
    const tokens = [];
    let i = 0;
    
    // Remove espaços em branco
    str = str.replace(/\s+/g, "");
    
    // Mapeamento de substituição visual para simplificar tokenização
    str = str.replace(/×/g, "*")
             .replace(/÷/g, "/")
             .replace(/−/g, "-") // hífen grande do CSS
             .replace(/π/g, "pi");

    while (i < str.length) {
        const char = str[i];

        // 1. Números (incluindo decimais e notação científica e.g. 1e5 ou 2.5e-3)
        if (/[0-9.]/.test(char)) {
            let numStr = "";
            let hasDecimal = false;
            
            while (i < str.length && /[0-9.eE]/.test(str[i])) {
                // Previne múltiplos pontos decimais no mesmo token de número
                if (str[i] === ".") {
                    if (hasDecimal) break;
                    hasDecimal = true;
                }
                
                // Trata sinal opcional na notação científica (ex: 1e+5 ou 1e-5)
                if ((str[i] === "e" || str[i] === "E") && (str[i + 1] === "+" || str[i + 1] === "-")) {
                    numStr += str[i] + str[i + 1];
                    i += 2;
                    continue;
                }
                
                numStr += str[i];
                i++;
            }
            
            const parsedNum = parseFloat(numStr);
            if (isNaN(parsedNum)) {
                throw new Error("Número inválido");
            }
            tokens.push({ type: "NUMBER", value: parsedNum });
            continue;
        }

        // 2. Operadores de caractere único e parênteses
        if ("+*/^%()!".includes(char)) {
            tokens.push({ type: "OPERATOR", value: char });
            i++;
            continue;
        }

        // Subtração/Negativo
        if (char === "-") {
            tokens.push({ type: "OPERATOR", value: "-" });
            i++;
            continue;
        }

        // 3. Letras (Funções e Constantes)
        if (/[a-zA-Z]/.test(char)) {
            let word = "";
            while (i < str.length && /[a-zA-Z0-9]/.test(str[i])) {
                word += str[i];
                i++;
            }

            const lowerWord = word.toLowerCase();
            if (lowerWord === "pi") {
                tokens.push({ type: "CONSTANT", value: Math.PI });
            } else if (lowerWord === "e") {
                tokens.push({ type: "CONSTANT", value: Math.E });
            } else if ([
                "sin", "cos", "tan", "asin", "acos", "atan", 
                "ln", "log", "log2", "sqrt", "cbrt"
            ].includes(lowerWord)) {
                tokens.push({ type: "FUNCTION", value: lowerWord });
            } else {
                throw new Error(`Símbolo desconhecido: ${word}`);
            }
            continue;
        }

        // Se chegou aqui, encontrou um caractere inválido
        throw new Error(`Caractere inválido: ${char}`);
    }

    return tokens;
}

/**
 * Insere multiplicações implícitas na lista de tokens (ex: 2pi -> 2 * pi, 2(3+4) -> 2 * (3+4))
 * @param {Array} tokens - Lista original de tokens.
 * @returns {Array} Lista de tokens com multiplicações implícitas inseridas.
 */
function insertImplicitMultiplications(tokens) {
    const result = [];
    for (let i = 0; i < tokens.length; i++) {
        const curr = tokens[i];
        if (i > 0) {
            const prev = tokens[i - 1];
            
            const isPrevValue = prev.type === "NUMBER" || 
                               prev.type === "CONSTANT" || 
                               (prev.type === "OPERATOR" && (prev.value === ")" || prev.value === "!"));
                               
            const isCurrValue = curr.type === "NUMBER" || 
                               curr.type === "CONSTANT" || 
                               curr.type === "FUNCTION" || 
                               (curr.type === "OPERATOR" && curr.value === "(");
            
            if (isPrevValue && isCurrValue) {
                result.push({ type: "OPERATOR", value: "*" });
            }
        }
        result.push(curr);
    }
    return result;
}

/**
 * Identifica e marca operadores unários (especificamente o sinal de negativo unário "u-").
 * @param {Array} tokens - Lista de tokens.
 * @returns {Array} Lista de tokens com sinais unários marcados.
 */
function processUnaryOperators(tokens) {
    const result = [];
    for (let i = 0; i < tokens.length; i++) {
        const curr = tokens[i];
        
        // Trata sinal de menos (-) unário
        if (curr.type === "OPERATOR" && curr.value === "-") {
            const isUnary = i === 0 || 
                (tokens[i - 1].type === "OPERATOR" && tokens[i - 1].value !== ")" && tokens[i - 1].value !== "!");
            if (isUnary) {
                result.push({ type: "UNARY_OPERATOR", value: "u-" });
                continue;
            }
        }
        
        // Ignora sinal de mais (+) unário (não altera o valor matemático)
        if (curr.type === "OPERATOR" && curr.value === "+") {
            const isUnary = i === 0 || 
                (tokens[i - 1].type === "OPERATOR" && tokens[i - 1].value !== ")" && tokens[i - 1].value !== "!");
            if (isUnary) {
                continue;
            }
        }
        
        result.push(curr);
    }
    return result;
}

/**
 * Converte uma lista de tokens em ordem infixa para Notação Polonesa Reversa (RPN) usando Shunting-Yard.
 * @param {Array} tokens - Lista de tokens infixa.
 * @returns {Array} Fila de tokens em formato RPN (postfix).
 */
function shuntingYard(tokens) {
    const outputQueue = [];
    const operatorStack = [];

    const precedence = {
        "+": 2,
        "-": 2,
        "*": 3,
        "/": 3,
        "%": 3,
        "^": 4,
        "u-": 5 // Elevada precedência para sinal negativo unário
    };

    const associativity = {
        "+": "LEFT",
        "-": "LEFT",
        "*": "LEFT",
        "/": "LEFT",
        "%": "LEFT",
        "^": "RIGHT",
        "u-": "RIGHT"
    };

    for (const token of tokens) {
        if (token.type === "NUMBER" || token.type === "CONSTANT") {
            outputQueue.push(token);
        } else if (token.type === "FUNCTION") {
            operatorStack.push(token);
        } else if (token.type === "OPERATOR" && token.value === "!") {
            // Operador de fatorial postfix unário vai diretamente para o output
            outputQueue.push({ type: "POSTFIX_OPERATOR", value: "!" });
        } else if (token.type === "OPERATOR" || token.type === "UNARY_OPERATOR") {
            const op = token.value;
            while (operatorStack.length > 0) {
                const top = operatorStack[operatorStack.length - 1];
                if (top.type === "FUNCTION") {
                    outputQueue.push(operatorStack.pop());
                } else if (top.type === "OPERATOR" || top.type === "UNARY_OPERATOR") {
                    const topOp = top.value;
                    const p1 = precedence[op];
                    const p2 = precedence[topOp];

                    if ((associativity[op] === "LEFT" && p1 <= p2) || 
                        (associativity[op] === "RIGHT" && p1 < p2)) {
                        outputQueue.push(operatorStack.pop());
                    } else {
                        break;
                    }
                } else {
                    break;
                }
            }
            operatorStack.push(token);
        } else if (token.type === "OPERATOR" && token.value === "(") {
            operatorStack.push(token);
        } else if (token.type === "OPERATOR" && token.value === ")") {
            let foundMatch = false;
            while (operatorStack.length > 0) {
                const top = operatorStack[operatorStack.length - 1];
                if (top.type === "OPERATOR" && top.value === "(") {
                    operatorStack.pop();
                    foundMatch = true;
                    break;
                } else {
                    outputQueue.push(operatorStack.pop());
                }
            }
            if (!foundMatch) {
                throw new Error("Parênteses incompatíveis");
            }
            // Se houver uma chamada de função no topo da pilha, joga no output
            if (operatorStack.length > 0 && operatorStack[operatorStack.length - 1].type === "FUNCTION") {
                outputQueue.push(operatorStack.pop());
            }
        }
    }

    while (operatorStack.length > 0) {
        const top = operatorStack.pop();
        if (top.type === "OPERATOR" && (top.value === "(" || top.value === ")")) {
            throw new Error("Parênteses incompatíveis");
        }
        outputQueue.push(top);
    }

    return outputQueue;
}

/**
 * Avalia uma fila RPN e calcula seu resultado final.
 * @param {Array} rpn - Fila de tokens postfix.
 * @param {string} angleMode - Unidade angular ("DEG" ou "RAD").
 * @returns {number} O resultado matemático da expressão.
 */
function evaluateRPN(rpn, angleMode = "DEG") {
    const stack = [];

    const factorial = (n) => {
        if (n < 0) throw new Error("Fatorial negativo inválido");
        if (n === 0 || n === 1) return 1;
        if (!Number.isInteger(n)) {
            throw new Error("Fatorial requer inteiro");
        }
        if (n > 170) throw new Error("Estouro de limite do fatorial"); // Estouro em JS
        let res = 1;
        for (let i = 2; i <= n; i++) res *= i;
        return res;
    };

    const toRadians = (val) => angleMode === "DEG" ? (val * Math.PI) / 180 : val;
    const toDegrees = (val) => angleMode === "DEG" ? (val * 180) / Math.PI : val;

    for (const token of rpn) {
        if (token.type === "NUMBER" || token.type === "CONSTANT") {
            stack.push(token.value);
        } else if (token.type === "UNARY_OPERATOR" && token.value === "u-") {
            if (stack.length < 1) throw new Error("Expressão malformada");
            const val = stack.pop();
            stack.push(-val);
        } else if (token.type === "POSTFIX_OPERATOR" && token.value === "!") {
            if (stack.length < 1) throw new Error("Expressão malformada");
            const val = stack.pop();
            stack.push(factorial(val));
        } else if (token.type === "OPERATOR") {
            if (stack.length < 2) throw new Error("Expressão malformada");
            const b = stack.pop();
            const a = stack.pop();

            switch (token.value) {
                case "+": stack.push(a + b); break;
                case "-": stack.push(a - b); break;
                case "*": stack.push(a * b); break;
                case "/": 
                    if (b === 0) throw new Error("Divisão por zero");
                    stack.push(a / b); 
                    break;
                case "^": stack.push(Math.pow(a, b)); break;
                case "%": stack.push(a % b); break;
                default: throw new Error(`Operador desconhecido: ${token.value}`);
            }
        } else if (token.type === "FUNCTION") {
            if (stack.length < 1) throw new Error("Expressão malformada");
            const val = stack.pop();

            switch (token.value) {
                case "sin": stack.push(Math.sin(toRadians(val))); break;
                case "cos": stack.push(Math.cos(toRadians(val))); break;
                case "tan": 
                    if (angleMode === "DEG" && Math.abs(val % 180) === 90) {
                        throw new Error("Tangente indefinida");
                    }
                    stack.push(Math.tan(toRadians(val))); 
                    break;
                case "asin": 
                    if (val < -1 || val > 1) throw new Error("Domínio de asin inválido");
                    stack.push(toDegrees(Math.asin(val))); 
                    break;
                case "acos": 
                    if (val < -1 || val > 1) throw new Error("Domínio de acos inválido");
                    stack.push(toDegrees(Math.acos(val))); 
                    break;
                case "atan": stack.push(toDegrees(Math.atan(val))); break;
                case "ln": 
                    if (val <= 0) throw new Error("Domínio de ln inválido");
                    stack.push(Math.log(val)); 
                    break;
                case "log": 
                    if (val <= 0) throw new Error("Domínio de log inválido");
                    stack.push(Math.log10(val)); 
                    break;
                case "log2": 
                    if (val <= 0) throw new Error("Domínio de log2 inválido");
                    stack.push(Math.log2(val)); 
                    break;
                case "sqrt": 
                    if (val < 0) throw new Error("Raiz quadrada negativa");
                    stack.push(Math.sqrt(val)); 
                    break;
                case "cbrt": stack.push(Math.cbrt(val)); break;
                default: throw new Error(`Função desconhecida: ${token.value}`);
            }
        }
    }

    if (stack.length !== 1) {
        throw new Error("Expressão malformada");
    }

    return stack[0];
}

/**
 * Função de conveniência para realizar o cálculo completo a partir da string bruta.
 * @param {string} expressionStr - A string matemática digitada pelo usuário.
 * @param {string} angleMode - Unidade angular ("DEG" ou "RAD").
 * @returns {number} O valor numérico calculado.
 */
function evaluateExpression(expressionStr, angleMode = "DEG") {
    let tokens = tokenize(expressionStr);
    tokens = insertImplicitMultiplications(tokens);
    tokens = processUnaryOperators(tokens);
    const rpn = shuntingYard(tokens);
    return evaluateRPN(rpn, angleMode);
}

/**
 * Corrige pequenos artefatos de precisão flutuante e formata a saída em string limpa.
 * @param {number} val - O valor calculado.
 * @returns {string} String do número formatado para o display.
 */
function formatResult(val) {
    if (typeof val !== "number" || isNaN(val)) return "Erro";
    if (!isFinite(val)) return "Erro";

    // Corrige flutuações minúsculas próximas a zero (ex: Math.sin(Math.PI) -> 1e-16 -> 0)
    if (Math.abs(val) < 1e-14) {
        val = 0;
    }

    // Inteiros
    if (Number.isInteger(val)) {
        return val.toString();
    }

    // Limita número de casas decimais grandes
    const str = val.toString();
    if (str.includes(".") && str.split(".")[1].length > 10) {
        return parseFloat(val.toFixed(10)).toString();
    }

    return str;
}

// ==========================================================================
// 2. Controlador de Interface do Usuário (UI) & Estados
// ==========================================================================

document.addEventListener("DOMContentLoaded", () => {
    // Referências do DOM
    const displayExpression = document.getElementById("displayExpression");
    const displayInput = document.getElementById("displayInput");
    const errorIndicator = document.getElementById("errorIndicator");
    const angleToggle = document.getElementById("angleToggle");
    const angleIndicator = document.getElementById("angleIndicator");
    const modeToggle = document.getElementById("modeToggle");
    const scientificKeypad = document.getElementById("scientificKeypad");
    const calculatorApp = document.getElementById("calculatorApp");
    const themeToggle = document.getElementById("themeToggle");
    const sunIcon = themeToggle.querySelector(".sun-icon");
    const moonIcon = themeToggle.querySelector(".moon-icon");
    const historyBtn = document.getElementById("historyBtn");
    const historyPanel = document.getElementById("historyPanel");
    const closeHistoryBtn = document.getElementById("closeHistoryBtn");
    const historyList = document.getElementById("historyList");
    const clearHistoryBtn = document.getElementById("clearHistoryBtn");
    const copyBtn = document.getElementById("copyBtn");
    const memoryIndicator = document.getElementById("memoryIndicator");

    // Estados internos da aplicação
    let currentExpression = "";
    let isShowingResult = false;
    let angleMode = "DEG"; // "DEG" ou "RAD"
    let memoryValue = 0;
    let history = JSON.parse(localStorage.getItem("calc_history")) || [];
    let currentTheme = localStorage.getItem("calc_theme") || "dark";

    // ==========================================
    // Inicializações de Temas e Estados
    // ==========================================
    
    // Define tema inicial
    document.documentElement.setAttribute("data-theme", currentTheme);
    if (currentTheme === "light") {
        sunIcon.style.display = "none";
        moonIcon.style.display = "block";
    } else {
        sunIcon.style.display = "block";
        moonIcon.style.display = "none";
    }

    // Inicialização da Memória salva (se houver)
    const savedMemory = localStorage.getItem("calc_memory");
    if (savedMemory) {
        memoryValue = parseFloat(savedMemory);
        updateMemoryIndicator();
    }

    // Renderiza histórico carregado
    renderHistory();

    // ==========================================
    // Lógica das Atualizações do Display
    // ==========================================

    function updateDisplay(resultText = "") {
        // Formata visualmente a expressão para o display
        displayExpression.textContent = currentExpression;
        
        if (resultText !== "") {
            displayInput.value = resultText;
            displayInput.style.fontSize = getAdaptiveFontSize(resultText.length);
        } else {
            // Em digitação, mostra o último bloco inserido ou "0" se vazio
            const tempVal = currentExpression === "" ? "0" : currentExpression;
            displayInput.value = tempVal;
            displayInput.style.fontSize = getAdaptiveFontSize(tempVal.length);
        }
        
        // Rola automaticamente o display superior de expressão para a direita
        displayExpression.scrollLeft = displayExpression.scrollWidth;
    }

    function getAdaptiveFontSize(textLength) {
        if (textLength > 16) return "1.25rem";
        if (textLength > 12) return "1.6rem";
        if (textLength > 8) return "1.9rem";
        return "2.15rem";
    }

    function setErrorMessage(msg) {
        errorIndicator.textContent = msg;
        errorIndicator.style.display = "inline-block";
        displayInput.value = "Erro";
        displayInput.style.fontSize = "2.15rem";
        
        // Tremor visual da calculadora
        calculatorApp.classList.remove("shake");
        void calculatorApp.offsetWidth; // Trigger reflow para reiniciar animação
        calculatorApp.classList.add("shake");
        
        setTimeout(() => {
            calculatorApp.classList.remove("shake");
        }, 300);
    }

    function clearError() {
        errorIndicator.style.display = "none";
    }

    function clearAll() {
        currentExpression = "";
        isShowingResult = false;
        clearError();
        updateDisplay("0");
    }

    function deleteLastChar() {
        if (isShowingResult) {
            clearAll();
            return;
        }
        
        clearError();
        
        if (currentExpression.length > 0) {
            // Se os últimos caracteres formarem uma função (ex: 'sin(' ou 'sqrt('), apaga ela inteira
            const functions = ["asin(", "acos(", "atan(", "sqrt(", "cbrt(", "log2(", "sin(", "cos(", "tan(", "log(", "ln(", "10^", "e^"];
            let functionDeleted = false;
            
            for (const func of functions) {
                if (currentExpression.endsWith(func)) {
                    currentExpression = currentExpression.substring(0, currentExpression.length - func.length);
                    functionDeleted = true;
                    break;
                }
            }
            
            if (!functionDeleted) {
                currentExpression = currentExpression.slice(0, -1);
            }
        }
        
        updateDisplay();
    }

    // ==========================================
    // Funções Trigonométricas, Parenteses e Toggles
    // ==========================================

    // Alternar modo de medição angular (DEG vs RAD)
    angleToggle.addEventListener("click", () => {
        if (angleMode === "DEG") {
            angleMode = "RAD";
            angleToggle.textContent = "RAD";
            angleIndicator.textContent = "Radianos";
            angleToggle.classList.add("active");
        } else {
            angleMode = "DEG";
            angleToggle.textContent = "DEG";
            angleIndicator.textContent = "Graus";
            angleToggle.classList.remove("active");
        }
    });

    // Alternar Layout Standard vs Científico
    modeToggle.addEventListener("click", () => {
        const isCollapsed = scientificKeypad.classList.toggle("collapsed");
        if (isCollapsed) {
            modeToggle.classList.remove("active");
            calculatorApp.classList.remove("scientific-active");
        } else {
            modeToggle.classList.add("active");
            calculatorApp.classList.add("scientific-active");
        }
    });

    // Alternador de Temas (Claro / Escuro)
    themeToggle.addEventListener("click", () => {
        let theme = document.documentElement.getAttribute("data-theme");
        if (theme === "dark") {
            theme = "light";
            sunIcon.style.display = "none";
            moonIcon.style.display = "block";
        } else {
            theme = "dark";
            sunIcon.style.display = "block";
            moonIcon.style.display = "none";
        }
        
        document.documentElement.setAttribute("data-theme", theme);
        localStorage.setItem("calc_theme", theme);
    });

    // ==========================================
    // Lógica das Ações das Teclas Clínicas/Standard
    // ==========================================

    // Cliques genéricos de botões numéricos/operadores
    document.querySelectorAll(".key[data-value]").forEach(button => {
        button.addEventListener("click", () => {
            const value = button.getAttribute("data-value");
            clearError();

            if (isShowingResult) {
                // Se um operador for clicado logo após o resultado, continue calculando
                if ("+*/^%!".includes(value) || value === "×" || value === "÷" || value === "−") {
                    currentExpression = displayInput.value + value;
                } else {
                    currentExpression = value;
                }
                isShowingResult = false;
            } else {
                if (currentExpression === "0" && !isNaN(value)) {
                    currentExpression = value;
                } else {
                    currentExpression += value;
                }
            }

            updateDisplay();
        });
    });

    // Botão Limpar Tudo (AC)
    document.getElementById("clearAllBtn").addEventListener("click", clearAll);

    // Botão Apagar (Backspace)
    document.getElementById("backspaceBtn").addEventListener("click", deleteLastChar);

    // Botão Trocar Sinal (±)
    document.getElementById("negateBtn").addEventListener("click", () => {
        clearError();
        if (isShowingResult) {
            const val = parseFloat(displayInput.value);
            if (!isNaN(val)) {
                currentExpression = formatResult(-val);
                isShowingResult = false;
                updateDisplay();
            }
            return;
        }

        // Se a expressão atual estiver vazia, adiciona o sinal de menos unário
        if (currentExpression === "") {
            currentExpression = "-";
        } else {
            // Caso simples: se terminar com um número simples ou constante, alterna
            // Caso complexo: envolve parênteses. Um jeito eficaz é colocar parênteses com '-' na frente
            if (currentExpression.startsWith("-(") && currentExpression.endsWith(")")) {
                // Remove o sinal negativo de fora
                currentExpression = currentExpression.substring(2, currentExpression.length - 1);
            } else if (currentExpression.startsWith("(") && currentExpression.endsWith(")")) {
                currentExpression = "-" + currentExpression;
            } else {
                currentExpression = "-(" + currentExpression + ")";
            }
        }
        updateDisplay();
    });

    // Executa Cálculo Principal (=)
    const equalsBtn = document.getElementById("equalsBtn");
    equalsBtn.addEventListener("click", executeCalculation);

    function executeCalculation() {
        if (currentExpression.trim() === "") return;
        
        clearError();
        
        try {
            // Corrige parênteses abertos no final automaticamente para conveniência
            let exprToEval = currentExpression;
            let openParens = (exprToEval.match(/\(/g) || []).length;
            let closeParens = (exprToEval.match(/\)/g) || []).length;
            
            while (openParens > closeParens) {
                exprToEval += ")";
                closeParens++;
            }

            const rawResult = evaluateExpression(exprToEval, angleMode);
            const formatted = formatResult(rawResult);

            if (formatted === "Erro") {
                setErrorMessage("Valor Indefinido");
                return;
            }

            // Adiciona no Histórico
            addHistoryItem(currentExpression, formatted);

            // Transiciona o estado do display
            displayExpression.textContent = currentExpression + " =";
            displayInput.value = formatted;
            displayInput.style.fontSize = getAdaptiveFontSize(formatted.length);
            
            currentExpression = formatted; // Mantém o resultado para encadeamento
            isShowingResult = true;
        } catch (err) {
            setErrorMessage(err.message || "Erro de Sintaxe");
        }
    }

    // ==========================================
    // Operações de Memória
    // ==========================================

    document.querySelectorAll(".mem-btn[data-action]").forEach(btn => {
        btn.addEventListener("click", () => {
            const action = btn.getAttribute("data-action");
            clearError();

            try {
                // MS, M+, M- avaliam a expressão atual para obter o número a ser guardado
                let activeValue = 0;
                if (currentExpression !== "") {
                    activeValue = evaluateExpression(currentExpression, angleMode);
                } else {
                    activeValue = parseFloat(displayInput.value) || 0;
                }

                if (isNaN(activeValue) || !isFinite(activeValue)) {
                    throw new Error("Valor de memória inválido");
                }

                switch (action) {
                    case "mc": // Memory Clear
                        memoryValue = 0;
                        localStorage.removeItem("calc_memory");
                        break;
                    case "mr": // Memory Recall
                        clearError();
                        const memStr = formatResult(memoryValue);
                        if (isShowingResult) {
                            currentExpression = memStr;
                            isShowingResult = false;
                        } else {
                            currentExpression += memStr;
                        }
                        updateDisplay();
                        return;
                    case "m+": // Memory Add
                        memoryValue += activeValue;
                        localStorage.setItem("calc_memory", memoryValue);
                        break;
                    case "m-": // Memory Subtract
                        memoryValue -= activeValue;
                        localStorage.setItem("calc_memory", memoryValue);
                        break;
                    case "ms": // Memory Store
                        memoryValue = activeValue;
                        localStorage.setItem("calc_memory", memoryValue);
                        break;
                }

                updateMemoryIndicator();
                
                // Pisca a tela rapidamente para dar feedback visual de sucesso na memória
                displayInput.style.opacity = "0.4";
                setTimeout(() => displayInput.style.opacity = "1", 120);

            } catch (err) {
                setErrorMessage(err.message || "Erro na Memória");
            }
        });
    });

    function updateMemoryIndicator() {
        if (memoryValue !== 0) {
            memoryIndicator.style.display = "block";
        } else {
            memoryIndicator.style.display = "none";
        }
    }

    // ==========================================
    // Controle do Histórico de Cálculos
    // ==========================================

    historyBtn.addEventListener("click", () => {
        historyPanel.classList.remove("collapsed");
    });

    closeHistoryBtn.addEventListener("click", () => {
        historyPanel.classList.add("collapsed");
    });

    clearHistoryBtn.addEventListener("click", () => {
        history = [];
        localStorage.removeItem("calc_history");
        renderHistory();
    });

    function addHistoryItem(expr, res) {
        // Previne duplicados imediatos
        if (history.length > 0 && history[0].expression === expr && history[0].result === res) {
            return;
        }

        history.unshift({ expression: expr, result: res });
        
        // Limita a 20 itens históricos
        if (history.length > 20) {
            history.pop();
        }

        localStorage.setItem("calc_history", JSON.stringify(history));
        renderHistory();
    }

    function renderHistory() {
        historyList.innerHTML = "";
        
        if (history.length === 0) {
            historyList.innerHTML = '<div class="history-empty">Nenhum cálculo recente</div>';
            return;
        }

        history.forEach((item, index) => {
            const historyItem = document.createElement("div");
            historyItem.className = "history-item";
            historyItem.setAttribute("tabindex", "0");
            historyItem.setAttribute("role", "button");
            historyItem.setAttribute("aria-label", `Expressão: ${item.expression}, Resultado: ${item.result}`);
            
            historyItem.innerHTML = `
                <div class="history-item-expr">${item.expression}</div>
                <div class="history-item-res">${item.result}</div>
            `;
            
            // Recarrega o cálculo quando selecionado
            const loadCalculatorItem = () => {
                clearError();
                currentExpression = item.expression;
                isShowingResult = false;
                updateDisplay();
                historyPanel.classList.add("collapsed");
            };

            historyItem.addEventListener("click", loadCalculatorItem);
            historyItem.addEventListener("keydown", (e) => {
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    loadCalculatorItem();
                }
            });

            historyList.appendChild(historyItem);
        });
    }

    // ==========================================
    // Clipboard e Copiar Resultados
    // ==========================================

    copyBtn.addEventListener("click", () => {
        const textToCopy = displayInput.value;
        if (textToCopy === "Erro" || textToCopy === "") return;

        navigator.clipboard.writeText(textToCopy).then(() => {
            copyBtn.classList.add("copied");
            const originalHTML = copyBtn.innerHTML;
            copyBtn.innerHTML = `
                <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="20 6 9 17 4 12"></polyline>
                </svg> Copiado!
            `;
            
            setTimeout(() => {
                copyBtn.classList.remove("copied");
                copyBtn.innerHTML = originalHTML;
            }, 1800);
        }).catch(err => {
            console.error("Falha ao copiar: ", err);
        });
    });

    // ==========================================
    // Mapeamento e Suporte ao Teclado Físico
    // ==========================================

    document.addEventListener("keydown", (event) => {
        const key = event.key;
        
        // Bloqueia teclas no caso do usuário estar interagindo com botões focáveis
        if (event.target.tagName === "INPUT" || event.target.tagName === "TEXTAREA") {
            return;
        }

        // Mapeamento das teclas
        if (/[0-9.]/.test(key)) {
            event.preventDefault();
            simulateKeyPress(key);
        } else if (key === "+") {
            event.preventDefault();
            simulateKeyPress("+");
        } else if (key === "-") {
            event.preventDefault();
            simulateKeyPress("-");
        } else if (key === "*") {
            event.preventDefault();
            simulateKeyPress("*");
        } else if (key === "/") {
            event.preventDefault();
            simulateKeyPress("/");
        } else if (key === "%") {
            event.preventDefault();
            simulateKeyPress("%");
        } else if (key === "(") {
            event.preventDefault();
            simulateKeyPress("(");
        } else if (key === ")") {
            event.preventDefault();
            simulateKeyPress(")");
        } else if (key === "^") {
            event.preventDefault();
            simulateKeyPress("^");
        } else if (key === "!") {
            event.preventDefault();
            simulateKeyPress("!");
        } else if (key === "Enter" || key === "=") {
            event.preventDefault();
            executeCalculation();
            // Anima visualmente o botão '='
            const eqBtn = document.getElementById("equalsBtn");
            eqBtn.classList.add("active");
            setTimeout(() => eqBtn.classList.remove("active"), 120);
        } else if (key === "Backspace") {
            event.preventDefault();
            deleteLastChar();
            // Anima backspace
            const bsBtn = document.getElementById("backspaceBtn");
            bsBtn.classList.add("active");
            setTimeout(() => bsBtn.classList.remove("active"), 120);
        } else if (key === "Escape" || key.toLowerCase() === "c") {
            event.preventDefault();
            clearAll();
            // Anima AC
            const acBtn = document.getElementById("clearAllBtn");
            acBtn.classList.add("active");
            setTimeout(() => acBtn.classList.remove("active"), 120);
        }
    });

    function simulateKeyPress(char) {
        clearError();
        
        // Converte operadores visuais
        let mappedChar = char;
        if (char === "*") mappedChar = "×";
        if (char === "/") mappedChar = "÷";
        if (char === "-") mappedChar = "−";

        if (isShowingResult) {
            if ("+−×÷^%!".includes(mappedChar)) {
                currentExpression = displayInput.value + mappedChar;
            } else {
                currentExpression = mappedChar;
            }
            isShowingResult = false;
        } else {
            if (currentExpression === "0" && !isNaN(char)) {
                currentExpression = mappedChar;
            } else {
                currentExpression += mappedChar;
            }
        }
        
        updateDisplay();
        
        // Encontra o botão correspondente no HTML e adiciona efeito visual rápido
        let targetSelector = `.key[data-value="${char}"]`;
        if (char === "*") targetSelector = `.key[data-value="×"]`;
        if (char === "/") targetSelector = `.key[data-value="÷"]`;
        if (char === "-") targetSelector = `.key[data-value="−"]`;
        
        const btn = document.querySelector(targetSelector);
        if (btn) {
            btn.classList.add("active");
            setTimeout(() => btn.classList.remove("active"), 100);
        }
    }
});

// ==========================================================================
// 3. Suíte de Auto-Testes Integrada para Verificação de Precisão
// ==========================================================================

(function runSelfTests() {
    console.group("%c Antigravity Calc — Auto-Testes de Precisão Matemática ", "background: #05070a; color: #00e5ff; font-weight: bold; padding: 4px;");
    
    const testCases = [
        { expr: "2 + 2", expected: 4, desc: "Soma Básica" },
        { expr: "10 - 3 * 2", expected: 4, desc: "Precedência PEMDAS" },
        { expr: "(10 - 3) * 2", expected: 14, desc: "Precedência por Parênteses" },
        { expr: "2 ^ 3 ^ 2", expected: 512, desc: "Precedência Associativa à Direita da Potência (2^(3^2) = 512)" },
        { expr: "-5 + 3", expected: -2, desc: "Operador Unário no Início" },
        { expr: "5 * -3", expected: -15, desc: "Operador Unário após Operador" },
        { expr: "5!", expected: 120, desc: "Operador Postfix Unário (Fatorial)" },
        { expr: "sin(pi/2)", expected: 1, angleMode: "RAD", desc: "Função Trigonométrica em Radianos" },
        { expr: "sin(90)", expected: 1, angleMode: "DEG", desc: "Função Trigonométrica em Graus" },
        { expr: "cos(pi)", expected: -1, angleMode: "RAD", desc: "Cosseno em Radianos" },
        { expr: "ln(e)", expected: 1, desc: "Logaritmo Natural e Constante e" },
        { expr: "log(100)", expected: 2, desc: "Logaritmo Base 10" },
        { expr: "2pi", expected: 2 * Math.PI, desc: "Multiplicação Implícita (Número e Constante)" },
        { expr: "2(3+4)", expected: 14, desc: "Multiplicação Implícita (Número e Parênteses)" },
        { expr: "sqrt(16)", expected: 4, desc: "Raiz Quadrada" }
    ];

    let passedCount = 0;

    testCases.forEach((tc, idx) => {
        try {
            const res = evaluateExpression(tc.expr, tc.angleMode || "DEG");
            const diff = Math.abs(res - tc.expected);
            
            // Tolerância para imprecisões de ponto flutuante em testes de frações/trigonométricas
            if (diff < 1e-9) {
                console.log(`%c[OK] Teste ${idx + 1}: ${tc.desc} ("${tc.expr}") = ${res}`, "color: #2ecc71;");
                passedCount++;
            } else {
                console.error(`[FALHA] Teste ${idx + 1}: ${tc.desc} ("${tc.expr}") -> Esperado: ${tc.expected}, Obtido: ${res}`);
            }
        } catch (err) {
            console.error(`[ERRO] Teste ${idx + 1}: ${tc.desc} ("${tc.expr}") -> Lançou exceção: ${err.message}`);
        }
    });

    console.log(`%cResultado da Verificação: ${passedCount}/${testCases.length} Passaram.`, `color: ${passedCount === testCases.length ? '#2ecc71' : '#e74c3c'}; font-weight: bold;`);
    console.groupEnd();
})();
