/**
 * Gamified Mini-Games Module
 * Controls the states, templates, answers, and game cycles for our 4 distinct modes.
 */

export const Games = {
    currentMode: null,
    score: 0,
    timer: null,
    timeLeft: 0,
    currentIndex: 0,

    // Game data pools
    fixerPool: [
        {
            code: "prnt(\"Learn Python!\")",
            instruction: "Fix the function name typo to output the string correctly.",
            correct: "print(\"Learn Python!\")",
            hint: "Python uses 'print', not 'prnt'."
        },
        {
            code: "if level > 5\n    print(\"Master!\")",
            instruction: "Fix the missing syntax token at the end of the 'if' condition statement.",
            correct: "if level > 5:\n    print(\"Master!\")",
            hint: "Every if condition statement in Python must end with a colon (:)."
        },
        {
            code: "msg = Hello World",
            instruction: "Fix the string declaration. Strings must be wrapped in quotes.",
            correct: "msg = \"Hello World\"",
            hint: "Put double quotes or single quotes around Hello World."
        },
        {
            code: "def test()\n    return True",
            instruction: "Add the missing colon to define the function.",
            correct: "def test():\n    return True",
            hint: "Function definitions 'def name()' must end with a colon (:)."
        }
    ],

    predictPool: [
        {
            code: "x = 10\ny = 5\nprint(x + y)",
            options: ["105", "15", "x + y", "Error"],
            answer: 1, // index of "15"
            explanation: "x is 10 and y is 5. Adding them together gives 15."
        },
        {
            code: "name = \"Pythor\"\nprint(\"Hi \" + name)",
            options: ["Hi name", "HiPythor", "Hi Pythor", "Error"],
            answer: 2,
            explanation: "String concatenation combines 'Hi ' and 'Pythor' into 'Hi Pythor'."
        },
        {
            code: "nums = [1, 2, 3]\nprint(nums[1])",
            options: ["1", "2", "3", "None"],
            answer: 1,
            explanation: "Python lists are 0-indexed. Index 0 is 1, and Index 1 is 2."
        },
        {
            code: "y = 20\nif y < 15:\n    print(\"Yes\")\nelse:\n    print(\"No\")",
            options: ["Yes", "No", "YesNo", "Nothing prints"],
            answer: 1,
            explanation: "Since 20 is not less than 15, the else block runs, printing 'No'."
        }
    ],

    builderPool: [
        {
            prompt: "Arrange blocks to print 'Hello':",
            scrambled: ["'Hello'", ")", "print", "("],
            correct: ["print", "(", "'Hello'", ")"]
        },
        {
            prompt: "Arrange blocks to check if level is greater than 10:",
            scrambled: ["10", "if", ":", ">", "level"],
            correct: ["if", "level", ">", "10", ":"]
        },
        {
            prompt: "Arrange blocks to create a list called data with 1 and 2:",
            scrambled: [",", "data", "2", "[", "]", "1", "="],
            correct: ["data", "=", "[", "1", ",", "2", "]"]
        }
    ],

    speedPool: [
        { q: "Is Python dynamically typed?", a: true },
        { q: "Do variables need to be declared with 'var'?", a: false },
        { q: "Are list indexes starting from 1?", a: false },
        { q: "Does the print() function require a colon?", a: false },
        { q: "Is 'elif' the correct else-if statement in Python?", a: true },
        { q: "Is 'False' capitalized in Python?", a: true },
        { q: "Are comments written with a double slash (//)?", a: false },
        { q: "Can a list hold multiple data types?", a: true },
        { q: "Does 'def' define a class in Python?", a: false }
    ],

    initGameScreen() {
        const grid = document.querySelector('.game-grid');
        if (!grid) return;

        // Render game selectors
        grid.innerHTML = `
            <div class="game-card" id="card-fixer">
                <div class="game-card-icon"><i class="fas fa-tools"></i></div>
                <h3>Code Fixer</h3>
                <p>Repair syntax and bugs in real Python code blocks.</p>
                <div class="game-reward-badge">+15 XP • +5 Coins</div>
            </div>
            <div class="game-card" id="card-predict">
                <div class="game-card-icon"><i class="fas fa-eye"></i></div>
                <h3>Output Predictor</h3>
                <p>Read the code and guess the printed console output.</p>
                <div class="game-reward-badge">+10 XP • +3 Coins</div>
            </div>
            <div class="game-card" id="card-builder">
                <div class="game-card-icon"><i class="fas fa-cubes"></i></div>
                <h3>Block Builder</h3>
                <p>Tap scrambling blocks to assemble correct programs.</p>
                <div class="game-reward-badge">+20 XP • +6 Coins</div>
            </div>
            <div class="game-card" id="card-speed">
                <div class="game-card-icon"><i class="fas fa-bolt"></i></div>
                <h3>Speed Run</h3>
                <p>Beat the timer in a rapid-fire coding trivia challenge!</p>
                <div class="game-reward-badge">+25 XP • +8 Coins</div>
            </div>
        `;

        document.getElementById('card-fixer').onclick = () => this.startFixer();
        document.getElementById('card-predict').onclick = () => this.startPredictor();
        document.getElementById('card-builder').onclick = () => this.startBuilder();
        document.getElementById('card-speed').onclick = () => this.startSpeed();
    },

    startFixer() {
        this.currentMode = "fixer";
        this.score = 0;
        this.currentIndex = Math.floor(Math.random() * this.fixerPool.length);
        const puzzle = this.fixerPool[this.currentIndex];

        const container = document.getElementById('screen-games');
        container.innerHTML = `
            <div class="game-play-layout glass-card">
                <div class="game-play-header">
                    <button class="btn-game-back" id="btn-game-exit"><i class="fas fa-arrow-left"></i> Exit</button>
                    <h2><i class="fas fa-tools"></i> Code Fixer</h2>
                </div>
                
                <div class="game-instruction">${puzzle.instruction}</div>
                
                <div class="game-code-container">
                    <textarea class="game-code-textarea" id="fixer-input" spellcheck="false" autocomplete="off">${puzzle.code}</textarea>
                </div>
                
                <div class="game-feedback" id="game-feedback"></div>
                
                <div class="game-actions">
                    <button class="btn-action-outline" id="btn-fixer-hint"><i class="fas fa-lightbulb"></i> Hint</button>
                    <button class="btn-primary" id="btn-fixer-submit"><i class="fas fa-check-circle"></i> Submit Fix</button>
                </div>
            </div>
        `;

        document.getElementById('btn-game-exit').onclick = () => this.exitGame();
        
        document.getElementById('btn-fixer-hint').onclick = () => {
            const feedback = document.getElementById('game-feedback');
            feedback.innerHTML = `<p class="hint-text"><i class="fas fa-info-circle"></i> ${puzzle.hint}</p>`;
            window.app.playSound('click');
        };

        document.getElementById('btn-fixer-submit').onclick = () => {
            const val = document.getElementById('fixer-input').value.trim();
            const feedback = document.getElementById('game-feedback');
            
            // Normalize spaces and quotes for matching
            const clean = str => str.replace(/\r\n/g, '\n').replace(/\s+/g, '').replace(/'/g, '"');
            if (clean(val) === clean(puzzle.correct)) {
                feedback.innerHTML = `<p class="success-text"><i class="fas fa-check"></i> Brilliant! Code compiled successfully. +15 XP & +5 Coins earned!</p>`;
                window.app.playSound('success');
                this.awardRewards(15, 5);
                setTimeout(() => this.exitGame(), 2000);
            } else {
                feedback.innerHTML = `<p class="error-text"><i class="fas fa-times"></i> Compilation Error! Code is still broken. Try again!</p>`;
                window.app.playSound('fail');
            }
        };
    },

    startPredictor() {
        this.currentMode = "predict";
        this.currentIndex = Math.floor(Math.random() * this.predictPool.length);
        const puzzle = this.predictPool[this.currentIndex];

        const container = document.getElementById('screen-games');
        container.innerHTML = `
            <div class="game-play-layout glass-card">
                <div class="game-play-header">
                    <button class="btn-game-back" id="btn-game-exit"><i class="fas fa-arrow-left"></i> Exit</button>
                    <h2><i class="fas fa-eye"></i> Output Predictor</h2>
                </div>
                
                <div class="game-instruction">Read the following Python code block carefully and predict the printed result:</div>
                
                <pre class="game-code-block"><code>${this.escapeHtml(puzzle.code)}</code></pre>
                
                <div class="game-options-container" id="predict-options">
                    ${puzzle.options.map((opt, idx) => `
                        <button class="game-option-btn" data-index="${idx}">${opt}</button>
                    `).join('')}
                </div>
                
                <div class="game-feedback" id="game-feedback"></div>
            </div>
        `;

        document.getElementById('btn-game-exit').onclick = () => this.exitGame();

        const optionBtns = document.querySelectorAll('.game-option-btn');
        optionBtns.forEach(btn => {
            btn.onclick = (e) => {
                const selectedIdx = parseInt(e.currentTarget.dataset.index);
                const feedback = document.getElementById('game-feedback');
                
                // Disable all option buttons
                optionBtns.forEach(b => b.disabled = true);

                if (selectedIdx === puzzle.answer) {
                    e.currentTarget.classList.add('correct');
                    feedback.innerHTML = `<p class="success-text"><i class="fas fa-check"></i> Correct! ${puzzle.explanation} +10 XP & +3 Coins earned!</p>`;
                    window.app.playSound('success');
                    this.awardRewards(10, 3);
                    setTimeout(() => this.exitGame(), 2500);
                } else {
                    e.currentTarget.classList.add('incorrect');
                    optionBtns[puzzle.answer].classList.add('correct');
                    feedback.innerHTML = `<p class="error-text"><i class="fas fa-times"></i> Incorrect. ${puzzle.explanation} Let's study more!</p>`;
                    window.app.playSound('fail');
                    setTimeout(() => this.exitGame(), 3000);
                }
            };
        });
    },

    startBuilder() {
        this.currentMode = "builder";
        this.currentIndex = Math.floor(Math.random() * this.builderPool.length);
        const puzzle = this.builderPool[this.currentIndex];

        // Scramble copy
        let workspace = [];
        let scrambledBlocks = [...puzzle.scrambled];

        const container = document.getElementById('screen-games');
        container.innerHTML = `
            <div class="game-play-layout glass-card">
                <div class="game-play-header">
                    <button class="btn-game-back" id="btn-game-exit"><i class="fas fa-arrow-left"></i> Exit</button>
                    <h2><i class="fas fa-cubes"></i> Block Builder</h2>
                </div>
                
                <div class="game-instruction">${puzzle.prompt}</div>
                
                <div class="builder-workspace-container">
                    <div class="builder-label">Your Workspace:</div>
                    <div class="builder-blocks-area" id="builder-workspace">
                        <span class="builder-empty-text">Tap scrambled blocks below to align them in order...</span>
                    </div>
                </div>

                <div class="builder-scrambled-container">
                    <div class="builder-label">Scrambled Blocks:</div>
                    <div class="builder-blocks-area" id="builder-scrambled">
                        ${scrambledBlocks.map((block, idx) => `
                            <button class="code-block-chip" data-id="${idx}">${block}</button>
                        `).join('')}
                    </div>
                </div>
                
                <div class="game-feedback" id="game-feedback"></div>

                <div class="game-actions">
                    <button class="btn-action-outline" id="btn-builder-reset"><i class="fas fa-redo"></i> Reset Workspace</button>
                    <button class="btn-primary" id="btn-builder-submit"><i class="fas fa-play"></i> Test Code</button>
                </div>
            </div>
        `;

        document.getElementById('btn-game-exit').onclick = () => this.exitGame();

        const workspaceEl = document.getElementById('builder-workspace');
        const scrambledEl = document.getElementById('builder-scrambled');
        const resetBtn = document.getElementById('btn-builder-reset');
        const submitBtn = document.getElementById('btn-builder-submit');
        const feedback = document.getElementById('game-feedback');

        const reRenderBlocks = () => {
            // Render scrambled
            scrambledEl.innerHTML = scrambledBlocks.map((block, idx) => `
                <button class="code-block-chip" data-idx="${idx}" data-source="scrambled">${block}</button>
            `).join('');

            // Render workspace
            if (workspace.length === 0) {
                workspaceEl.innerHTML = `<span class="builder-empty-text">Tap scrambled blocks below to align them in order...</span>`;
            } else {
                workspaceEl.innerHTML = workspace.map((block, idx) => `
                    <button class="code-block-chip workspace-chip" data-idx="${idx}" data-source="workspace">${block}</button>
                `).join('');
            }

            // Bind click listeners for moving blocks
            document.querySelectorAll('.code-block-chip').forEach(chip => {
                chip.onclick = (e) => {
                    const idx = parseInt(e.currentTarget.dataset.idx);
                    const source = e.currentTarget.dataset.source;
                    window.app.playSound('click');

                    if (source === "scrambled") {
                        const [item] = scrambledBlocks.splice(idx, 1);
                        workspace.push(item);
                    } else {
                        const [item] = workspace.splice(idx, 1);
                        scrambledBlocks.push(item);
                    }
                    reRenderBlocks();
                };
            });
        };

        reRenderBlocks();

        resetBtn.onclick = () => {
            window.app.playSound('click');
            scrambledBlocks = [...puzzle.scrambled];
            workspace = [];
            feedback.innerHTML = "";
            reRenderBlocks();
        };

        submitBtn.onclick = () => {
            const isCorrect = workspace.length === puzzle.correct.length && 
                              workspace.every((v, i) => v === puzzle.correct[i]);
            
            if (isCorrect) {
                feedback.innerHTML = `<p class="success-text"><i class="fas fa-check"></i> Perfect order! Code ran successfully. +20 XP & +6 Coins earned!</p>`;
                window.app.playSound('success');
                this.awardRewards(20, 6);
                setTimeout(() => this.exitGame(), 2000);
            } else {
                feedback.innerHTML = `<p class="error-text"><i class="fas fa-times"></i> Invalid order. Code fails with a compilation error. Rearrange and try again!</p>`;
                window.app.playSound('fail');
            }
        };
    },

    startSpeed() {
        this.currentMode = "speed";
        this.score = 0;
        this.timeLeft = 30; // 30 seconds
        this.currentIndex = 0;

        // Shuffle the speed pool
        this.currentSpeedPool = [...this.speedPool].sort(() => Math.random() - 0.5);

        const container = document.getElementById('screen-games');
        container.innerHTML = `
            <div class="game-play-layout glass-card">
                <div class="game-play-header">
                    <button class="btn-game-back" id="btn-game-exit"><i class="fas fa-arrow-left"></i> Abort</button>
                    <h2><i class="fas fa-bolt"></i> Speed Run</h2>
                </div>
                
                <div class="speed-stats">
                    <div class="speed-timer" id="speed-timer-badge">Time: 30s</div>
                    <div class="speed-score">Score: 0</div>
                </div>

                <div class="speed-card">
                    <div class="speed-q-badge">True or False?</div>
                    <div class="speed-q-text" id="speed-q-display">Is Python compilation required manually before execution?</div>
                </div>

                <div class="speed-actions">
                    <button class="btn-danger speed-decision-btn" id="speed-btn-false"><i class="fas fa-times-circle"></i> FALSE</button>
                    <button class="btn-primary speed-decision-btn" id="speed-btn-true"><i class="fas fa-check-circle"></i> TRUE</button>
                </div>
                
                <div class="game-feedback" id="game-feedback"></div>
            </div>
        `;

        document.getElementById('btn-game-exit').onclick = () => {
            this.clearSpeedTimer();
            this.exitGame();
        };

        this.startSpeedTimer();
        this.showNextSpeedQuestion();

        const falseBtn = document.getElementById('speed-btn-false');
        const trueBtn = document.getElementById('speed-btn-true');

        falseBtn.onclick = () => this.handleSpeedAnswer(false);
        trueBtn.onclick = () => this.handleSpeedAnswer(true);
    },

    showNextSpeedQuestion() {
        if (this.currentIndex >= this.currentSpeedPool.length) {
            // Re-shuffle to keep going if they are too fast
            this.currentSpeedPool = [...this.speedPool].sort(() => Math.random() - 0.5);
            this.currentIndex = 0;
        }

        const currentQ = this.currentSpeedPool[this.currentIndex];
        document.getElementById('speed-q-display').innerText = currentQ.q;
    },

    handleSpeedAnswer(userAnswer) {
        const currentQ = this.currentSpeedPool[this.currentIndex];
        const isCorrect = currentQ.a === userAnswer;

        const feedback = document.getElementById('game-feedback');
        
        if (isCorrect) {
            this.score += 10;
            this.timeLeft += 3; // add 3 seconds bonus
            document.querySelector('.speed-score').innerText = `Score: ${this.score}`;
            document.getElementById('speed-timer-badge').classList.add('bonus-flash');
            setTimeout(() => document.getElementById('speed-timer-badge').classList.remove('bonus-flash'), 400);

            feedback.innerHTML = `<span class="success-bullet">+3s Speed Bonus!</span>`;
            window.app.playSound('success');
        } else {
            this.timeLeft = Math.max(0, this.timeLeft - 5); // penalty of 5s
            feedback.innerHTML = `<span class="error-bullet">-5s Penalty!</span>`;
            window.app.playSound('fail');
        }

        this.currentIndex++;
        this.showNextSpeedQuestion();
    },

    startSpeedTimer() {
        this.clearSpeedTimer();
        const timerBadge = document.getElementById('speed-timer-badge');

        this.timer = setInterval(() => {
            this.timeLeft--;
            if (timerBadge) {
                timerBadge.innerText = `Time: ${this.timeLeft}s`;
                if (this.timeLeft <= 10) {
                    timerBadge.style.color = 'var(--danger)';
                    timerBadge.style.fontWeight = 'bold';
                    timerBadge.classList.add('pulse-timer');
                } else {
                    timerBadge.style.color = '';
                    timerBadge.classList.remove('pulse-timer');
                }
            }

            if (this.timeLeft <= 0) {
                this.clearSpeedTimer();
                this.endSpeedChallenge();
            }
        }, 1000);
    },

    clearSpeedTimer() {
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }
    },

    endSpeedChallenge() {
        window.app.playSound('success'); // finish fanfare
        const container = document.getElementById('screen-games');
        
        // Calculate coins: 1 coin per 10 points
        const coinsEarned = Math.floor(this.score / 10);
        const xpEarned = this.score;

        container.innerHTML = `
            <div class="game-play-layout glass-card results-screen text-center">
                <i class="fas fa-trophy highlight-trophy"></i>
                <h2>Time Up!</h2>
                <p>Speed Run concluded! You scored a total of:</p>
                <div class="results-score">${this.score} pts</div>
                
                <div class="results-rewards-row">
                    <div><i class="fas fa-star"></i> +${xpEarned} XP</div>
                    <div><i class="fas fa-coins"></i> +${coinsEarned} Coins</div>
                </div>

                <button class="btn-primary" id="btn-speed-results-ok">Superb!</button>
            </div>
        `;

        this.awardRewards(xpEarned, coinsEarned);
        if (this.score >= 50) {
            window.app.unlockAchievement("game_champion");
        }

        document.getElementById('btn-speed-results-ok').onclick = () => this.exitGame();
    },

    awardRewards(xp, coins) {
        const leveledUp = window.app.progress.addXP(xp);
        window.app.progress.addCoins(coins);
        window.app.updateProgressUi(leveledUp);
    },

    exitGame() {
        this.clearSpeedTimer();
        this.currentMode = null;
        // Restore games screen layout
        const container = document.getElementById('screen-games');
        container.innerHTML = `
            <h2>Mini-Games</h2>
            <div class="game-grid"></div>
        `;
        this.initGameScreen();
        // Go back to screen
        window.app.showScreen('screen-games');
    },

    escapeHtml(text) {
        return text
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");
    }
};
