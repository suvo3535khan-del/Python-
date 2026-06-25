/**
 * User Interface & Navigation Module
 * Controls transitions, custom rendering, stats updates, and visual overlays.
 */

export const UI = {
    // Standard screen switcher
    showScreen(screenId) {
        document.querySelectorAll('.screen').forEach(s => {
            s.classList.remove('active');
        });
        
        const activeScreen = document.getElementById(screenId);
        if (activeScreen) {
            activeScreen.classList.add('active');
        }

        // Highlight bottom navigation items
        document.querySelectorAll('.nav-item').forEach(item => {
            const screen = item.dataset.screen;
            if (screen === screenId) {
                item.classList.add('active');
            } else {
                item.classList.remove('active');
            }
        });
    },

    // Updates top stats banner values
    updateTopStats(progressData) {
        const streakVal = document.getElementById('stat-streak');
        const xpVal = document.getElementById('stat-xp');
        const coinsVal = document.getElementById('stat-coins');

        if (streakVal) streakVal.innerText = progressData.streak || 0;
        if (xpVal) xpVal.innerText = progressData.xp || 0;
        if (coinsVal) coinsVal.innerText = progressData.coins || 0;
    },

    // Renders the Duolingo-style connected lesson node tree
    renderLessonMap(lessons, completedLessonIds, activeLevel) {
        const container = document.getElementById('lesson-map');
        if (!container) return;

        container.innerHTML = "";

        // Add a header/title for the world
        const mapHeader = document.createElement('div');
        mapHeader.className = "map-world-banner";
        mapHeader.innerHTML = `
            <h3>🐍 Python World 1: The Basics</h3>
            <p>Master Python variables, loops, and custom logic blocks!</p>
        `;
        container.appendChild(mapHeader);

        // Render each lesson node
        lessons.forEach((lesson, index) => {
            const isCompleted = completedLessonIds.includes(lesson.id);
            
            // A lesson is unlocked if it's first, or if the previous lesson is completed
            const isUnlocked = index === 0 || completedLessonIds.includes(lessons[index - 1].id);

            const nodeWrapper = document.createElement('div');
            nodeWrapper.className = `level-node-wrapper ${isUnlocked ? 'unlocked' : 'locked'}`;

            // Handle offsets to make a zig-zag snake pattern
            let offsetClass = "offset-center";
            if (index % 3 === 1) offsetClass = "offset-left";
            if (index % 3 === 2) offsetClass = "offset-right";
            nodeWrapper.classList.add(offsetClass);

            const nodeElement = document.createElement('div');
            nodeElement.className = `level-node ${isCompleted ? 'completed' : isUnlocked ? 'active' : 'locked'}`;
            
            // Set dynamic icon or index
            let innerHtml = "";
            if (isCompleted) {
                innerHtml = `<i class="fas fa-check-double"></i>`;
            } else if (!isUnlocked) {
                innerHtml = `<i class="fas fa-lock"></i>`;
            } else {
                innerHtml = `<i class="fab fa-python"></i>`;
            }

            nodeElement.innerHTML = `
                <div class="level-node-circle">
                    ${innerHtml}
                    <div class="level-node-index">${index + 1}</div>
                </div>
                <div class="level-node-tooltip">
                    <span class="level-node-tooltip-difficulty">${lesson.difficulty}</span>
                    <strong class="level-node-tooltip-title">${lesson.title}</strong>
                    <span class="level-node-tooltip-category">${lesson.category}</span>
                </div>
            `;

            // On click actions
            if (isUnlocked) {
                nodeElement.onclick = () => {
                    window.app.playSound('click');
                    window.app.startLesson(lesson);
                };
            } else {
                nodeElement.onclick = () => {
                    window.app.playSound('fail');
                    this.showMascotMessage("🔒 This module is locked! Complete preceding challenges to unlock access.");
                };
            }

            nodeWrapper.appendChild(nodeElement);
            container.appendChild(nodeWrapper);

            // Create a connector link to the next lesson (except for the last one)
            if (index < lessons.length - 1) {
                const connector = document.createElement('div');
                connector.className = `level-connector ${isCompleted ? 'active' : 'inactive'}`;
                
                // Align connector based on current and next offset
                const nextIndex = index + 1;
                let directionClass = "conn-straight";
                if (index % 3 === 0 && nextIndex % 3 === 1) directionClass = "conn-right-left";
                if (index % 3 === 1 && nextIndex % 3 === 2) directionClass = "conn-left-right";
                connector.classList.add(directionClass);
                
                container.appendChild(connector);
            }
        });

        // Add a spacing footer at the map bottom
        const mapFooter = document.createElement('div');
        mapFooter.className = "map-world-footer";
        mapFooter.innerHTML = `<i class="fas fa-flag-checkered"></i> Python Master Castle Ahead!`;
        container.appendChild(mapFooter);
    },

    // Renders profile metrics, dynamic achievements list, and custom leaderboard
    renderProfileScreen(progressData, definitions) {
        const lvlEl = document.getElementById('profile-level');
        const xpBarFill = document.getElementById('xp-progress-fill');
        const xpText = document.getElementById('xp-progress-text');
        const achievementsList = document.getElementById('achievements-list');
        const leaderboardList = document.getElementById('leaderboard-list');

        if (lvlEl) lvlEl.innerText = progressData.level;

        // Level text name update
        const titleEl = document.getElementById('user-level-name');
        if (titleEl) {
            if (progressData.level <= 1) titleEl.innerText = "Python Egg 🥚";
            else if (progressData.level <= 3) titleEl.innerText = "Python Novice 🐍";
            else if (progressData.level <= 5) titleEl.innerText = "Code Apprentice 🛠️";
            else if (progressData.level <= 7) titleEl.innerText = "Syntax Wizard 🔮";
            else titleEl.innerText = "Grandmaster Python Developer 👑";
        }

        // XP progress bar
        const requiredXP = progressData.level * 150;
        const currentXP = progressData.xp;
        const pct = Math.min(100, (currentXP / requiredXP) * 100);
        if (xpBarFill) xpBarFill.style.width = `${pct}%`;
        if (xpText) xpText.innerText = `${currentXP} / ${requiredXP} XP`;

        // Daily Reward Button Status Check
        const dailyBtn = document.getElementById('btn-claim-daily');
        if (dailyBtn) {
            const todayStr = new Date().toDateString();
            if (progressData.dailyClaimed === todayStr) {
                dailyBtn.disabled = true;
                dailyBtn.innerText = "Claimed Today ✓";
                dailyBtn.classList.add('claimed');
            } else {
                dailyBtn.disabled = false;
                dailyBtn.innerText = "🎁 Claim Daily Reward!";
                dailyBtn.classList.remove('claimed');
            }
        }

        // Achievements Grid
        if (achievementsList) {
            achievementsList.innerHTML = "";
            definitions.forEach(ach => {
                const isEarned = progressData.achievements.includes(ach.id);
                const item = document.createElement('div');
                item.className = `achievement-item ${isEarned ? 'earned' : 'locked'}`;
                item.innerHTML = `
                    <div class="achievement-icon-wrapper">
                        <span class="achievement-icon">${ach.icon}</span>
                    </div>
                    <div class="achievement-details">
                        <h4>${ach.name}</h4>
                        <p>${ach.desc}</p>
                        <span class="achievement-bonus-badge">+${ach.bonus} XP Reward</span>
                    </div>
                    ${isEarned ? '<div class="earned-checkmark"><i class="fas fa-check-circle"></i></div>' : ''}
                `;
                achievementsList.appendChild(item);
            });
        }

        // Renders simulated competitive leaderboards
        if (leaderboardList) {
            leaderboardList.innerHTML = "";
            const sortedLeaderboard = progressData.leaderboard || [];

            sortedLeaderboard.forEach((user, index) => {
                const item = document.createElement('div');
                item.className = `leaderboard-item ${user.isUser ? 'user-highlight' : ''}`;

                let trophy = "";
                if (index === 0) trophy = "🥇";
                else if (index === 1) trophy = "🥈";
                else if (index === 2) trophy = "🥉";
                else trophy = `<span class="leaderboard-pos-num">${index + 1}</span>`;

                item.innerHTML = `
                    <div class="leaderboard-left">
                        <div class="leaderboard-rank">${trophy}</div>
                        <div class="leaderboard-name-wrapper">
                            <span class="leaderboard-name">${user.name}</span>
                            <span class="leaderboard-lvl-tag">Lvl ${user.level}</span>
                        </div>
                    </div>
                    <div class="leaderboard-xp">${user.xp} Total XP</div>
                `;
                leaderboardList.appendChild(item);
            });
        }
    },

    // Animation: level up splash overlay
    triggerLevelUpSplash(level, onComplete) {
        window.app.playSound('success'); // High pitched victory
        const overlay = document.createElement('div');
        overlay.className = "levelup-splash-overlay";
        overlay.innerHTML = `
            <div class="levelup-splash-card animate-scale-up">
                <div class="confetti-container" id="splash-confetti"></div>
                <div class="splash-badge-crown">👑</div>
                <h2>LEVEL UP!</h2>
                <div class="splash-level-tag">Level ${level}</div>
                <p>Incredible progress, Python Master! You unlocked 20 Bonus Coins and increased your rank!</p>
                <button class="btn-primary" id="btn-splash-close">Let's Go!</button>
            </div>
        `;
        document.body.appendChild(overlay);

        // Simple falling particles animation
        const confettiEl = overlay.querySelector('#splash-confetti');
        for (let i = 0; i < 40; i++) {
            const c = document.createElement('div');
            c.className = "confetti-particle";
            c.style.left = `${Math.random() * 100}%`;
            c.style.backgroundColor = `hsl(${Math.random() * 360}, 100%, 50%)`;
            c.style.animationDelay = `${Math.random() * 2}s`;
            c.style.transform = `scale(${0.5 + Math.random()})`;
            confettiEl.appendChild(c);
        }

        document.getElementById('btn-splash-close').onclick = () => {
            window.app.playSound('click');
            overlay.remove();
            if (onComplete) onComplete();
        };
    },

    // Displays Pythor (Python Mascot Guide) dialogue bubbles
    showMascotMessage(message, mood = "happy") {
        const bubble = document.getElementById('mascot-bubble');
        const guideEl = document.getElementById('pythor-guide');
        if (!bubble || !guideEl) return;

        bubble.innerHTML = message;
        bubble.classList.add('pulse-bubble');
        setTimeout(() => bubble.classList.remove('pulse-bubble'), 500);

        // Adjust mascot mood styles
        guideEl.className = "pythor-mascot";
        if (mood === "sad") guideEl.classList.add('mascot-sad');
        else if (mood === "confused") guideEl.classList.add('mascot-confused');
        else if (mood === "excited") guideEl.classList.add('mascot-excited');
    }
};
