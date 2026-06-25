/**
 * Progress Management and Data Persistence Module
 * Coordinates user achievements, streaks, levels, daily rewards, and leaderboards.
 */

export const Progress = {
    data: {
        xp: 0,
        level: 1,
        coins: 50,
        streak: 0,
        completedLessons: [],
        lastLogin: null,
        dailyClaimed: null,
        achievements: [],
        leaderboard: []
    },

    // Achievement definitions
    achievementDefinitions: [
        { id: "first_run", name: "First Code Run", desc: "Successfully execute code in the simulation", icon: "🚀", bonus: 20 },
        { id: "streak_warrior", name: "Streak Warrior", desc: "Gain a study streak of 1 or more days", icon: "🔥", bonus: 30 },
        { id: "quiz_master", name: "Quiz Master", desc: "Correctly answer your first lesson quiz", icon: "🎓", bonus: 25 },
        { id: "game_champion", name: "Game Champion", desc: "Earn a high score in any mini-game", icon: "🏆", bonus: 40 },
        { id: "coin_hoarder", name: "Coin Collector", desc: "Accumulate 100 or more coins", icon: "🪙", bonus: 15 },
        { id: "master_coder", name: "Master Coder", desc: "Complete all beginner and intermediate modules", icon: "👑", bonus: 50 }
    ],

    // Default virtual competitors for the leaderboard
    defaultLeaderboard: [
        { name: "CodeKnight 🛡️", xp: 450, level: 3, isUser: false },
        { name: "PyNinja 🥷", xp: 320, level: 2, isUser: false },
        { name: "ByteBoss 💻", xp: 210, level: 2, isUser: false },
        { name: "ScriptSlayer ⚔️", xp: 140, level: 1, isUser: false },
        { name: "BugHunter 🐜", xp: 80, level: 1, isUser: false }
    ],

    save() {
        try {
            localStorage.setItem('pyquest_user_data', JSON.stringify(this.data));
        } catch (e) {
            console.error("Failed to save progress to LocalStorage:", e);
        }
    },

    load() {
        try {
            const saved = localStorage.getItem('pyquest_user_data');
            if (saved) {
                this.data = { ...this.data, ...JSON.parse(saved) };
            } else {
                // First launch initialization
                this.data.leaderboard = [...this.defaultLeaderboard];
                this.save();
            }
        } catch (e) {
            console.error("Failed to load progress from LocalStorage:", e);
        }
        this.checkStreak();
        this.syncLeaderboard();
        return this.data;
    },

    addXP(amount) {
        this.data.xp += amount;
        let leveledUp = false;
        
        // Dynamic level formula: Each level requires level * 150 XP
        let targetXP = this.getXPRequiredForNextLevel();
        while (this.data.xp >= targetXP) {
            this.data.xp -= targetXP;
            this.data.level++;
            this.data.coins += 20; // Level up bonus coins!
            leveledUp = true;
            targetXP = this.getXPRequiredForNextLevel();
        }

        this.checkCoinAchievement();
        this.syncLeaderboard();
        this.save();
        return leveledUp;
    },

    addCoins(amount) {
        this.data.coins += amount;
        this.checkCoinAchievement();
        this.save();
    },

    getXPRequiredForNextLevel() {
        return this.data.level * 150;
    },

    checkStreak() {
        const todayStr = new Date().toDateString();
        const lastLoginStr = this.data.lastLogin;

        if (!lastLoginStr) {
            this.data.streak = 1;
            this.data.lastLogin = todayStr;
            this.unlockAchievement("streak_warrior");
            this.save();
            return;
        }

        if (lastLoginStr !== todayStr) {
            const lastLoginDate = new Date(lastLoginStr);
            const todayDate = new Date(todayStr);
            const diffTime = Math.abs(todayDate - lastLoginDate);
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

            if (diffDays === 1) {
                // Consecutive day
                this.data.streak++;
                this.unlockAchievement("streak_warrior");
            } else if (diffDays > 1) {
                // Streak broken
                this.data.streak = 1;
            }
            this.data.lastLogin = todayStr;
            this.save();
        }
    },

    claimDailyReward() {
        const todayStr = new Date().toDateString();
        if (this.data.dailyClaimed !== todayStr) {
            this.data.dailyClaimed = todayStr;
            const rewardCoins = 15 + Math.floor(Math.random() * 20); // Random reward: 15-35 coins
            this.addCoins(rewardCoins);
            this.save();
            return { success: true, amount: rewardCoins };
        }
        return { success: false };
    },

    unlockAchievement(id) {
        if (!this.data.achievements.includes(id)) {
            const definition = this.achievementDefinitions.find(def => def.id === id);
            if (definition) {
                this.data.achievements.push(id);
                this.data.xp += definition.bonus; // Bonus XP
                this.save();
                return { success: true, name: definition.name, bonus: definition.bonus, icon: definition.icon };
            }
        }
        return { success: false };
    },

    checkCoinAchievement() {
        if (this.data.coins >= 100) {
            this.unlockAchievement("coin_hoarder");
        }
    },

    checkMasterCoderAchievement() {
        // If completed lessons includes ids 1 to 5, award master coder
        const required = [1, 2, 3, 4, 5];
        const allCompleted = required.every(id => this.data.completedLessons.includes(id));
        if (allCompleted) {
            return this.unlockAchievement("master_coder");
        }
        return { success: false };
    },

    syncLeaderboard() {
        // Calculate user cumulative XP (total XP across levels)
        let totalUserXP = this.data.xp;
        for (let i = 1; i < this.data.level; i++) {
            totalUserXP += i * 150;
        }

        // Initialize or update leaderboard entries
        let currentLeaderboard = this.data.leaderboard || [];
        if (currentLeaderboard.length === 0) {
            currentLeaderboard = [...this.defaultLeaderboard];
        }

        // Keep user in the list or add them
        let userEntry = currentLeaderboard.find(entry => entry.isUser);
        if (!userEntry) {
            userEntry = { name: "You (PyQuest Hero) 🐍", xp: totalUserXP, level: this.data.level, isUser: true };
            currentLeaderboard.push(userEntry);
        } else {
            userEntry.xp = totalUserXP;
            userEntry.level = this.data.level;
        }

        // Dynamically simulate other virtual competitors slightly to keep it alive!
        currentLeaderboard.forEach(entry => {
            if (!entry.isUser) {
                // 30% chance they gain 1-5 XP in a session
                if (Math.random() < 0.3) {
                    entry.xp += Math.floor(Math.random() * 5) + 1;
                    // Auto recalculate level for competitor
                    let competitorLvl = 1;
                    let xpAccumulator = entry.xp;
                    while (xpAccumulator >= competitorLvl * 150) {
                        xpAccumulator -= competitorLvl * 150;
                        competitorLvl++;
                    }
                    entry.level = competitorLvl;
                }
            }
        });

        // Sort by XP descending
        currentLeaderboard.sort((a, b) => b.xp - a.xp);
        this.data.leaderboard = currentLeaderboard;
    }
};
