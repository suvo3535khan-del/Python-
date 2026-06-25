/**
 * Python Code Editor & Parser Simulation Module
 * Simulates a real-time syntax highlighter and evaluates basic Python execution.
 */

export const Editor = {
    // Basic Python keywords, functions, and regex expressions for coloring
    keywords: ["def", "if", "else", "elif", "for", "while", "in", "import", "return", "and", "or", "not"],
    builtins: ["print", "range", "len", "int", "str", "float", "dict", "list"],

    render(containerId, initialCode = "") {
        const container = document.getElementById(containerId);
        if (!container) return;

        container.innerHTML = `
            <div class="editor-wrapper">
                <div class="editor-header">
                    <span class="editor-lang-badge"><i class="fab fa-python"></i> main.py</span>
                    <button class="editor-action-btn" id="btn-editor-run"><i class="fas fa-play"></i> Run Code</button>
                </div>
                <div class="editor-body">
                    <div class="line-numbers-container" id="editor-line-numbers">
                        <div>1</div>
                    </div>
                    <div class="textarea-container">
                        <!-- Backdrop is highlighted, textarea receives real-time text -->
                        <pre class="highlight-backdrop" id="editor-backdrop" aria-hidden="true"><code></code></pre>
                        <textarea class="editor-textarea" id="editor-input" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="# Type python code here...">${initialCode}</textarea>
                    </div>
                </div>
                <div class="output-container">
                    <div class="output-header"><i class="fas fa-terminal"></i> Console Output</div>
                    <pre class="output-body" id="editor-console">Terminal ready. Click 'Run Code' to execute your program.</pre>
                </div>
            </div>
        `;

        const textarea = document.getElementById('editor-input');
        const backdrop = document.getElementById('editor-backdrop');
        const runBtn = document.getElementById('btn-editor-run');

        // Initial setup
        this.updateHighlight(textarea.value, backdrop);
        this.updateLineNumbers(textarea.value);

        // Sync scrolling and typing
        textarea.addEventListener('input', () => {
            this.updateHighlight(textarea.value, backdrop);
            this.updateLineNumbers(textarea.value);
        });

        textarea.addEventListener('scroll', () => {
            backdrop.scrollTop = textarea.scrollTop;
            backdrop.scrollLeft = textarea.scrollLeft;
        });

        // Tab indentation support
        textarea.addEventListener('keydown', (e) => {
            if (e.key === 'Tab') {
                e.preventDefault();
                const start = textarea.selectionStart;
                const end = textarea.selectionEnd;
                const value = textarea.value;
                textarea.value = value.substring(0, start) + "    " + value.substring(end);
                textarea.selectionStart = textarea.selectionEnd = start + 4;
                this.updateHighlight(textarea.value, backdrop);
                this.updateLineNumbers(textarea.value);
            }
        });
    },

    updateHighlight(code, element) {
        if (!element) return;
        let highlighted = this.escapeHtml(code);

        // 1. Highlight comments (starting with #)
        highlighted = highlighted.replace(/(#[^\n]*)/g, '<span class="syntax-comment">$1</span>');

        // 2. Highlight double-quoted strings
        highlighted = highlighted.replace(/(".*?")/g, '<span class="syntax-string">$1</span>');
        // Single-quoted strings
        highlighted = highlighted.replace(/('.*?')/g, '<span class="syntax-string">$1</span>');

        // 3. Highlight numbers
        highlighted = highlighted.replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="syntax-number">$1</span>');

        // 4. Highlight Python Keywords
        this.keywords.forEach(kw => {
            const regex = new RegExp(`\\b(${kw})\\b`, 'g');
            highlighted = highlighted.replace(regex, '<span class="syntax-keyword">$1</span>');
        });

        // 5. Highlight Builtins
        this.builtins.forEach(bi => {
            const regex = new RegExp(`\\b(${bi})\\b`, 'g');
            highlighted = highlighted.replace(regex, '<span class="syntax-builtin">$1</span>');
        });

        // Add a trailing newline space so typing at the bottom feels normal
        element.querySelector('code').innerHTML = highlighted + "\n";
    },

    updateLineNumbers(code) {
        const lines = code.split('\n').length;
        const container = document.getElementById('editor-line-numbers');
        if (!container) return;
        container.innerHTML = Array.from({ length: lines }, (_, i) => `<div>${i + 1}</div>`).join('');
    },

    escapeHtml(text) {
        return text
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");
    },

    getCode() {
        const input = document.getElementById('editor-input');
        return input ? input.value : "";
    },

    /**
     * Executes the simulated Python engine.
     * Evaluates print statements, assignment statements, mathematical values, and basic if conditions.
     */
    runSimulation(code) {
        const consoleEl = document.getElementById('editor-console');
        if (!consoleEl) return { output: "", variables: {} };

        consoleEl.innerHTML = "";
        consoleEl.classList.remove('error');

        const lines = code.split('\n');
        let simulatedOutput = [];
        let variables = {};
        let insideIfBlock = false;
        let ifConditionMet = false;

        try {
            for (let i = 0; i < lines.length; i++) {
                let line = lines[i].trim();
                if (line === "" || line.startsWith('#')) continue;

                // Handle basic indentation/if blocks block scoping
                const isIndented = lines[i].startsWith(' ') || lines[i].startsWith('\t');
                
                if (insideIfBlock && !isIndented) {
                    // We left the if block
                    insideIfBlock = false;
                }

                if (insideIfBlock && !ifConditionMet) {
                    // Inside if block, but condition wasn't met. Skip execution.
                    continue;
                }

                // Parse print statement: print("...") or print(variable) or print(math)
                if (line.startsWith('print(') && line.endsWith(')')) {
                    const printBody = line.slice(6, -1).trim();
                    
                    // Case 1: String literal double quotes
                    if (printBody.startsWith('"') && printBody.endsWith('"')) {
                        simulatedOutput.push(printBody.slice(1, -1));
                    }
                    // Case 2: String literal single quotes
                    else if (printBody.startsWith("'") && printBody.endsWith("'")) {
                        simulatedOutput.push(printBody.slice(1, -1));
                    }
                    // Case 3: variable
                    else if (variables[printBody] !== undefined) {
                        simulatedOutput.push(variables[printBody]);
                    }
                    // Case 4: Mathematical evaluations
                    else {
                        try {
                            // Replace variables in print statement
                            let evalStr = printBody;
                            Object.keys(variables).forEach(varName => {
                                evalStr = evalStr.replace(new RegExp(`\\b${varName}\\b`, 'g'), variables[varName]);
                            });
                            // Basic sanitization check for JS eval
                            if (/^[0-9+\-*/().\s]+$/.test(evalStr)) {
                                const result = Function(`"use strict"; return (${evalStr})`)();
                                simulatedOutput.push(result);
                            } else {
                                simulatedOutput.push(printBody);
                            }
                        } catch (e) {
                            simulatedOutput.push(printBody);
                        }
                    }
                } 
                // Parse variable assignment: name = value
                else if (line.includes('=')) {
                    // Check that it's not a comparison ==
                    if (!line.includes('==') && !line.includes('>') && !line.includes('<')) {
                        const parts = line.split('=');
                        const varName = parts[0].trim();
                        let varValStr = parts[1].trim();

                        // Match correct name syntax
                        if (/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(varName)) {
                            // Parse value
                            let varVal;
                            if ((varValStr.startsWith('"') && varValStr.endsWith('"')) || (varValStr.startsWith("'") && varValStr.endsWith("'"))) {
                                varVal = varValStr.slice(1, -1);
                            } else if (varValStr.startsWith('[') && varValStr.endsWith(']')) {
                                // Simple list parser
                                const elements = varValStr.slice(1, -1).split(',').map(el => el.trim());
                                varVal = elements.map(el => {
                                    if ((el.startsWith('"') && el.endsWith('"')) || (el.startsWith("'") && el.endsWith("'"))) {
                                        return el.slice(1, -1);
                                    }
                                    return Number(el);
                                });
                            } else if (varValStr.startsWith('{') && varValStr.endsWith('}')) {
                                // Simple dict parser
                                varVal = varValStr;
                            } else {
                                // Try float/int
                                varVal = Number(varValStr);
                                if (isNaN(varVal)) {
                                    varVal = varValStr;
                                }
                            }
                            variables[varName] = varVal;
                        } else {
                            throw new Error(`SyntaxError: invalid syntax on line ${i + 1}`);
                        }
                    }
                }
                // Parse IF statement: if condition:
                else if (line.startsWith('if ') && line.endsWith(':')) {
                    insideIfBlock = true;
                    const conditionStr = line.slice(3, -1).trim();
                    
                    // Simple relational conditional parser
                    let cleanCondition = conditionStr;
                    Object.keys(variables).forEach(varName => {
                        cleanCondition = cleanCondition.replace(new RegExp(`\\b${varName}\\b`, 'g'), typeof variables[varName] === 'string' ? `"${variables[varName]}"` : variables[varName]);
                    });

                    try {
                        // Safe evaluation for condition (e.g. "95 > 80")
                        if (/^[a-zA-Z0-9_+\-*/().\s<>=!'"&|]+$/.test(cleanCondition)) {
                            // Convert single = to == for evaluation protection just in case
                            if (cleanCondition.includes('=') && !cleanCondition.includes('==') && !cleanCondition.includes('>') && !cleanCondition.includes('<')) {
                                cleanCondition = cleanCondition.replace('=', '==');
                            }
                            ifConditionMet = Function(`"use strict"; return (${cleanCondition})`)();
                        } else {
                            ifConditionMet = false;
                        }
                    } catch (e) {
                        ifConditionMet = false;
                    }
                } else {
                    // Ignore or raise error
                }
            }

            // Print final results
            if (simulatedOutput.length === 0) {
                consoleEl.innerHTML = `<span class="syntax-comment"># Code ran successfully with no output.\nVariables set: ${JSON.stringify(variables)}</span>`;
            } else {
                consoleEl.innerText = simulatedOutput.join('\n');
            }
        } catch (err) {
            consoleEl.classList.add('error');
            consoleEl.innerHTML = `<i class="fas fa-exclamation-triangle"></i> Traceback (most recent call last):\n  File "main.py", line of error\n${err.message}`;
        }

        return {
            output: simulatedOutput.join('\n'),
            variables: variables
        };
    },

    checkCode(userCode, correctCode) {
        // Strict cleanup to avoid formatting discrepancies
        const clean = (str) => str
            .replace(/\r\n/g, '\n')
            .replace(/\s+/g, '')       // strip all whitespace
            .replace(/'/g, '"')         // unify string quotes
            .replace(/#.*$/gm, '');     // strip comments

        return clean(userCode) === clean(correctCode);
    }
};
