import { Progress } from './progress.js';
import { UI } from './ui.js';
import { Editor } from './editor.js';
import { Games } from './game.js';

const App = {
    progress: Progress,
    ui: UI,
    editor: Editor,
    games: Games,
    lessons: [],
    currentLesson: null,
    audioCtx: null,

    async init() {
        try {
            // Load lesson data
            const response = await fetch('./data/lessons.json');
            this.lessons = await response.json();
        } catch (e) {
            console.error("Failed to fetch lessons.json from assets, using fallback database:", e);
            this.lessons = this.getFallbackLessons();
        }

        // Initialize progress persistence
        this.progress.load();

        // Bind interactive elements
        this.bindEvents();

        // Render standard dashboards
        this.updateProgressUi();

        // Initial Pythor mascot welcoming advice
        setTimeout(() => {
            this.ui.showMascotMessage("👋 Hi! I'm Pythor, your Python guide. Tap on <b>Lesson 1: Hello Python</b> on the map below to begin your coding adventure!", "happy");
        }, 800);

        // Render games screen dashboard
        this.games.initGameScreen();
    },

    bindEvents() {
        // Core Navigation Bar
        document.querySelectorAll('.nav-item').forEach(btn => {
            btn.onclick = () => {
                this.playSound('click');
                const targetScreen = btn.dataset.screen;
                this.showScreen(targetScreen);
            };
        });

        // Claim daily rewards click
        const dailyBtn = document.getElementById('btn-claim-daily');
        if (dailyBtn) {
            dailyBtn.onclick = () => {
                this.playSound('success');
                const result = this.progress.claimDailyReward();
                if (result.success) {
                    this.updateProgressUi();
                    this.ui.showMascotMessage(`🎉 Hooray! You claimed your daily gift and found <b>+${result.amount} Coins</b>! Come back tomorrow for more!`, "excited");
                }
            };
        }

        // Back buttons inside views
        document.querySelectorAll('.btn-back').forEach(btn => {
            btn.onclick = () => {
                this.playSound('click');
                this.showScreen('screen-home');
            };
        });

        // Submit actions for checking code inside a lesson
        const btnCheck = document.getElementById('btn-check-answer');
        if (btnCheck) {
            btnCheck.onclick = () => this.validateLessonStage();
        }
    },

    showScreen(screenId) {
        this.ui.showScreen(screenId);
        
        // Custom screen focus initializations
        if (screenId === 'screen-home') {
            this.ui.renderLessonMap(this.lessons, this.progress.data.completedLessons, this.progress.data.level);
            this.ui.showMascotMessage("Select a module on the map above. Practice daily to grow your streak! 🔥", "happy");
        } else if (screenId === 'screen-profile') {
            this.updateProgressUi();
            this.ui.showMascotMessage("This is your Profile hub. Check out your accumulated achievements and compete on the Global Leaderboards! 🏆", "excited");
        } else if (screenId === 'screen-games') {
            this.games.exitGame();
            this.ui.showMascotMessage("Choose one of our 4 educational mini-games to practice Python in highly specialized modes! ⚡", "happy");
        }
    },

    updateProgressUi(triggeredLevelUp = false) {
        this.ui.updateTopStats(this.progress.data);
        this.ui.renderLessonMap(this.lessons, this.progress.data.completedLessons, this.progress.data.level);
        this.ui.renderProfileScreen(this.progress.data, this.progress.achievementDefinitions);

        if (triggeredLevelUp) {
            this.ui.triggerLevelUpSplash(this.progress.data.level, () => {
                this.updateProgressUi(false);
            });
        }
    },

    startLesson(lesson) {
        this.currentLesson = lesson;
        this.showScreen('screen-lesson');

        const titleEl = document.getElementById('lesson-title');
        const contentEl = document.getElementById('lesson-content');
        const feedbackEl = document.getElementById('lesson-feedback');
        const checkBtn = document.getElementById('btn-check-answer');

        if (titleEl) titleEl.innerText = lesson.title;
        if (feedbackEl) feedbackEl.innerHTML = "";
        if (checkBtn) {
            checkBtn.innerText = "Check Answer & Quiz";
            checkBtn.disabled = false;
        }

        // Build HTML Layout with explanation, editor spacer, and multiple-choice quiz
        if (contentEl) {
            contentEl.innerHTML = `
                <div class="lesson-explanation-section">
                    <p>${lesson.explanation}</p>
                </div>

                <div class="lesson-task-section">
                    <h3><i class="fas fa-clipboard-list"></i> Coding Assignment:</h3>
                    <p class="lesson-question-text">${lesson.question}</p>
                </div>

                <div id="editor-injection-anchor"></div>

                <div class="lesson-quiz-section">
                    <h3><i class="fas fa-question-circle"></i> Quick Lesson Quiz:</h3>
                    <p class="quiz-question">${lesson.quiz.question}</p>
                    <div class="quiz-options-grid" id="lesson-quiz-options">
                        ${lesson.quiz.options.map((opt, idx) => `
                            <button class="quiz-option-btn" data-index="${idx}">
                                <span class="option-letter">${String.fromCharCode(65 + idx)}</span>
                                <span class="option-text">${this.escapeHtml(opt)}</span>
                            </button>
                        `).join('')}
                    </div>
                </div>
            `;
        }

        // Initialize editor
        this.editor.render('editor-injection-anchor', lesson.code_template);

        // Bind editor RUN button specifically
        const editorRunBtn = document.getElementById('btn-editor-run');
        if (editorRunBtn) {
            editorRunBtn.onclick = () => {
                this.playSound('click');
                const code = this.editor.getCode();
                this.editor.runSimulation(code);
                
                // Track achievement run code
                const unlocked = this.progress.unlockAchievement("first_run");
                if (unlocked.success) {
                    this.updateProgressUi();
                    this.ui.showMascotMessage(`🚀 Achievement Unlocked: <b>${unlocked.name}</b>! +${unlocked.bonus} XP Bonus!`, "excited");
                }
            };
        }

        // Bind Quiz multiple-choice clicks
        let selectedQuizIndex = null;
        const quizOptionButtons = document.querySelectorAll('.quiz-option-btn');
        quizOptionButtons.forEach(btn => {
            btn.onclick = (e) => {
                this.playSound('click');
                selectedQuizIndex = parseInt(e.currentTarget.dataset.index);
                quizOptionButtons.forEach(b => b.classList.remove('selected'));
                e.currentTarget.classList.add('selected');
            };
        });

        // Store stage state
        this.currentLessonStage = {
            selectedQuizIndex: () => selectedQuizIndex
        };

        this.ui.showMascotMessage("Read the instructions, write Python code in the compiler, run it, and answer the multiple-choice question! 🐍");
    },

    validateLessonStage() {
        const userCode = this.editor.getCode();
        const correctCode = this.currentLesson.correct_answer;
        const quizAnswer = this.currentLesson.quiz.answer;
        const userQuizAnswer = this.currentLessonStage.selectedQuizIndex();

        const feedbackEl = document.getElementById('lesson-feedback');
        const codeValid = this.editor.checkCode(userCode, correctCode);

        // Check if quiz option is selected
        if (userQuizAnswer === null) {
            this.playSound('fail');
            feedbackEl.innerHTML = `<p class="error-text"><i class="fas fa-exclamation-triangle"></i> Complete the Quick Lesson Quiz before checking answers!</p>`;
            this.ui.showMascotMessage("Oops! You forgot to answer the lesson quiz question.", "confused");
            return;
        }

        const quizValid = userQuizAnswer === quizAnswer;

        if (codeValid && quizValid) {
            // Success! Complete lesson
            this.playSound('success');
            
            feedbackEl.innerHTML = `
                <div class="lesson-feedback-success-card animate-bounce">
                    <h3>🏆 Correct! Module Cleared!</h3>
                    <p>Both your Python code syntax and multiple-choice quiz answers are absolutely flawless.</p>
                    <div class="reward-tag-row">
                        <span><i class="fas fa-star"></i> +20 XP</span>
                        <span><i class="fas fa-coins"></i> +10 Coins</span>
                    </div>
                </div>
            `;

            // Disable check button
            document.getElementById('btn-check-answer').disabled = true;

            // Track completions
            let xpBonus = 20;
            let coinBonus = 10;
            let leveledUp = false;

            if (!this.progress.data.completedLessons.includes(this.currentLesson.id)) {
                this.progress.data.completedLessons.push(this.currentLesson.id);
                leveledUp = this.progress.addXP(xpBonus);
                this.progress.addCoins(coinBonus);

                // Check achievements
                const unlockedQuizAch = this.progress.unlockAchievement("quiz_master");
                const unlockedMaster = this.progress.checkMasterCoderAchievement();
                
                if (unlockedQuizAch.success) {
                    this.updateProgressUi(leveledUp);
                    this.ui.showMascotMessage(`🎓 Achievement Unlocked: <b>${unlockedQuizAch.name}</b>!`, "excited");
                }
                if (unlockedMaster && unlockedMaster.success) {
                    this.updateProgressUi(leveledUp);
                    this.ui.showMascotMessage(`👑 Achievement Unlocked: <b>${unlockedMaster.name}</b>!`, "excited");
                }
            }

            this.updateProgressUi(leveledUp);

            // Return to map screen after delay
            setTimeout(() => {
                this.showScreen('screen-home');
            }, 3500);

        } else {
            this.playSound('fail');
            // Give smart feedback hint
            let errorText = "";
            let mascotMood = "sad";
            if (!codeValid && !quizValid) {
                errorText = "Incorrect code syntax AND wrong quiz choice! Keep trying.";
                mascotMood = "confused";
            } else if (!codeValid) {
                errorText = `Incorrect Python code structure. Hint: ${this.currentLesson.hints[0] || "Check assignment"}`;
            } else {
                errorText = "Python compiler passed! But your quiz answer is incorrect. Review the lesson explanation!";
            }

            feedbackEl.innerHTML = `<p class="error-text"><i class="fas fa-times-circle"></i> ${errorText}</p>`;
            this.ui.showMascotMessage(errorText, mascotMood);
        }
    },

    // 8-Bit Synthesizer using Browser Web Audio API
    playSound(type) {
        try {
            // Initialize AudioContext lazily on user gesture
            if (!this.audioCtx) {
                this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            }

            if (this.audioCtx.state === 'suspended') {
                this.audioCtx.resume();
            }

            const ctx = this.audioCtx;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.connect(gain);
            gain.connect(ctx.destination);

            if (type === 'click') {
                // Short arcade tap
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(600, ctx.currentTime);
                osc.frequency.exponentialRampToValueAtTime(150, ctx.currentTime + 0.1);
                
                gain.gain.setValueAtTime(0.15, ctx.currentTime);
                gain.gain.linearRampToValueAtTime(0.01, ctx.currentTime + 0.1);
                
                osc.start(ctx.currentTime);
                osc.stop(ctx.currentTime + 0.1);
            } 
            else if (type === 'success') {
                // Happy double ascending synth arpeggio
                osc.type = 'sine';
                
                // Note 1
                osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
                gain.gain.setValueAtTime(0.15, ctx.currentTime);
                gain.gain.linearRampToValueAtTime(0.05, ctx.currentTime + 0.15);
                
                // Note 2
                osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.15); // E5
                gain.gain.setValueAtTime(0.15, ctx.currentTime + 0.15);
                gain.gain.linearRampToValueAtTime(0.05, ctx.currentTime + 0.3);

                // Note 3 (fanfare peak!)
                osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.3); // G5
                gain.gain.setValueAtTime(0.2, ctx.currentTime + 0.3);
                gain.gain.linearRampToValueAtTime(0.001, ctx.currentTime + 0.55);

                osc.start(ctx.currentTime);
                osc.stop(ctx.currentTime + 0.55);
            } 
            else if (type === 'fail') {
                // Decaying buzz
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(220, ctx.currentTime); // A3
                osc.frequency.linearRampToValueAtTime(110, ctx.currentTime + 0.35); // A2
                
                gain.gain.setValueAtTime(0.12, ctx.currentTime);
                gain.gain.linearRampToValueAtTime(0.001, ctx.currentTime + 0.35);
                
                osc.start(ctx.currentTime);
                osc.stop(ctx.currentTime + 0.35);
            }
        } catch (e) {
            console.warn("Web Audio API disabled or suspended by current browser engine.", e);
        }
    },

    escapeHtml(text) {
        return text
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");
    },

    getFallbackLessons() {
        return [
            {
                "id": 1,
                "title": "Hello Python",
                "difficulty": "Beginner",
                "category": "Variables",
                "explanation": "Welcome to Python! In Python, we use the <code>print()</code> function to display information on the screen. Words and letters must be wrapped in quotes.",
                "question": "Use the print function to print \"Hello PyQuest\" to the terminal.",
                "code_template": "# Type your code below\nprint()",
                "correct_answer": "print(\"Hello PyQuest\")",
                "hints": ["Remember to type the word print in lowercase.", "Wrap your text in double quotes inside the parentheses."],
                "quiz": {
                  "question": "Which of the following is the correct way to output text in Python?",
                  "options": ["print(\"Hello\")", "console.log(\"Hello\")", "echo \"Hello\"", "System.out.println(\"Hello\")"],
                  "answer": 0
                }
            }
        ];
    }
};

window.app = App;
document.addEventListener('DOMContentLoaded', () => App.init());
