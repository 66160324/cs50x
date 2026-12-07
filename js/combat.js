/*
 * CS50x 2026 Final Project: CalcBlade — Monster Roster, Combat & Upgrades (js/combat.js)
 * Citation: Combat resolution and upgrade templates assisted by AI (Gemini/Antigravity).
 *
 * Customization Idea for Student:
 * - Add more monsters, boss special rules (e.g., disabling '+' on Boss floors), or new relics!
 */

window.CalcBlade = window.CalcBlade || {};

(function (ns) {
    const MONSTER_ROSTER = [
        { name: "Modulo Slime", avatar: "🟢", minFloor: 1 },
        { name: "Prime Goblin", avatar: "👺", minFloor: 1 },
        { name: "Fraction Bat", avatar: "🦇", minFloor: 2 },
        { name: "Vector Skeleton", avatar: "💀", minFloor: 3 },
        { name: "Matrix Golem", avatar: "🗿", minFloor: 5 },
        { name: "Calculus Lich", avatar: "🧙‍♂️", minFloor: 7 }
    ];

    const BOSS_ROSTER = [
        { name: "Infinity Dragon", avatar: "🐉" },
        { name: "Zero-Division Demon", avatar: "😈" }
    ];

    /**
     * Spawns a monster and solvable card hand for the given floor.
     */
    function createFloorEncounter(floor) {
        const puzzle = ns.Solver.generatePuzzleForFloor(floor);
        const isBoss = floor % 5 === 0;

        let chosen;
        let tier = "NORMAL ENEMY";

        if (isBoss) {
            chosen = BOSS_ROSTER[(floor / 5 - 1) % BOSS_ROSTER.length];
            tier = "🔥 BOSS ENEMY";
        } else {
            const eligible = MONSTER_ROSTER.filter((m) => floor >= m.minFloor);
            chosen = eligible[Math.floor(Math.random() * eligible.length)];
            if (floor >= 6) {
                tier = "ELITE ENEMY";
            }
        }

        return {
            monster: {
                name: chosen.name,
                avatar: chosen.avatar,
                tier,
                hp: puzzle.target
            },
            cards: puzzle.cards
        };
    }

    /**
     * Resolves an attack using the final remaining card value.
     */
    function resolveStrike(strikeValue, gameState) {
        const targetHp = gameState.monster.hp;
        const diff = Math.abs(targetHp - strikeValue);

        if (diff === 0) {
            gameState.exactKills += 1;
            return {
                exact: true,
                damageTaken: 0,
                diff: 0
            };
        }

        const mitigated = Math.max(1, diff - gameState.player.shield);
        gameState.player.hp = Math.max(0, gameState.player.hp - mitigated);

        if (gameState.player.hp === 0) {
            gameState.isGameOver = true;
        }

        return {
            exact: false,
            damageTaken: mitigated,
            diff
        };
    }

    /**
     * Returns 3 upgrade options when the player achieves an Exact Kill.
     */
    function getUpgradeOptions() {
        return [
            {
                label: "❤️ Vitality Potion (+12 HP)",
                apply(player) {
                    player.hp = Math.min(player.maxHp, player.hp + 12);
                }
            },
            {
                label: "🔮 Oracle Scroll (+1 Hint & +2 Card Nudge)",
                apply(player) {
                    player.hintCharges += 1;
                    player.nudgeCharges += 2;
                }
            },
            {
                label: "🛡️ Iron Buckler (+2 Counter-Attack Shield)",
                apply(player) {
                    player.shield += 2;
                }
            }
        ];
    }

    ns.Combat = {
        createFloorEncounter,
        resolveStrike,
        getUpgradeOptions
    };
})(window.CalcBlade);
