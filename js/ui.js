/*
 * CS50x 2026 Final Project: CalcBlade — DOM Rendering & UI Updates (js/ui.js)
 * Citation: UI rendering module assisted by AI (Gemini/Antigravity).
 */

window.CalcBlade = window.CalcBlade || {};

(function (ns) {
    const els = {};

    function cacheElements() {
        els.floorDisplay = document.getElementById("floor-display");
        els.bestFloorDisplay = document.getElementById("best-floor-display");
        els.exactKillsDisplay = document.getElementById("exact-kills-display");
        els.playerHpFill = document.getElementById("player-hp-fill");
        els.playerHpText = document.getElementById("player-hp-text");

        els.monsterZone = document.getElementById("monster-zone");
        els.monsterTier = document.getElementById("monster-tier");
        els.monsterAvatar = document.getElementById("monster-avatar");
        els.monsterName = document.getElementById("monster-name");
        els.monsterHp = document.getElementById("monster-hp");
        els.combatLog = document.getElementById("combat-log");

        els.hintCharges = document.getElementById("hint-charges");
        els.nudgeCharges = document.getElementById("nudge-charges");
        els.btnHint = document.getElementById("btn-hint");
        els.btnNudgeUp = document.getElementById("btn-nudge-up");
        els.btnNudgeDown = document.getElementById("btn-nudge-down");

        els.cardsContainer = document.getElementById("cards-container");
        els.opButtons = document.querySelectorAll(".op-btn");
        els.btnUndo = document.getElementById("btn-undo");
        els.btnReset = document.getElementById("btn-reset");
        els.btnAttack = document.getElementById("btn-attack");

        els.modalOverlay = document.getElementById("modal-overlay");
        els.modalTitle = document.getElementById("modal-title");
        els.modalMessage = document.getElementById("modal-message");
        els.upgradeChoices = document.getElementById("upgrade-choices");
        els.btnModalContinue = document.getElementById("btn-modal-continue");
    }

    function setLog(message) {
        els.combatLog.textContent = message;
    }

    function triggerShake() {
        els.monsterZone.classList.remove("shake");
        void els.monsterZone.offsetWidth; // Force reflow
        els.monsterZone.classList.add("shake");
    }

    function render(gameState, onCardClick) {
        // HUD
        els.floorDisplay.textContent = gameState.floor;
        els.bestFloorDisplay.textContent = gameState.bestFloor;
        els.exactKillsDisplay.textContent = gameState.exactKills;

        const hpPercent = Math.max(0, (gameState.player.hp / gameState.player.maxHp) * 100);
        els.playerHpFill.style.width = `${hpPercent}%`;
        const shieldTag = gameState.player.shield > 0 ? ` (🛡️${gameState.player.shield})` : "";
        els.playerHpText.textContent = `${gameState.player.hp} / ${gameState.player.maxHp}${shieldTag}`;

        // Monster
        els.monsterTier.textContent = gameState.monster.tier;
        els.monsterAvatar.textContent = gameState.monster.avatar;
        els.monsterName.textContent = gameState.monster.name;
        els.monsterHp.textContent = gameState.monster.hp;

        // Skills
        els.hintCharges.textContent = gameState.player.hintCharges;
        els.nudgeCharges.textContent = gameState.player.nudgeCharges;
        els.btnHint.disabled = gameState.player.hintCharges <= 0 || gameState.hand.length <= 1;

        const canNudge = gameState.player.nudgeCharges > 0 && gameState.selectedCardId !== null;
        els.btnNudgeUp.disabled = !canNudge;
        els.btnNudgeDown.disabled = !canNudge;

        // Cards
        els.cardsContainer.innerHTML = "";
        gameState.hand.forEach((card) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "num-card";

            if (card.id === gameState.selectedCardId) {
                btn.classList.add("selected");
            }
            if (gameState.hand.length === 1 && card.value === gameState.monster.hp) {
                btn.classList.add("exact-match");
            }

            btn.innerHTML = `
                <span class="card-corner">${card.value}</span>
                <span class="card-center-value">${card.value}</span>
                <span class="card-corner bottom">${card.value}</span>
            `;

            btn.addEventListener("click", () => onCardClick(card.id));
            els.cardsContainer.appendChild(btn);
        });

        // Operator buttons
        els.opButtons.forEach((btn) => {
            btn.classList.toggle("active", btn.dataset.op === gameState.selectedOp);
        });

        // Undo / Reset / Strike buttons (both share the per-floor rewind limit)
        const canRewind = gameState.undoStack.length > 0 && gameState.rewindsLeft > 0;
        els.btnUndo.disabled = !canRewind;
        els.btnReset.disabled = !canRewind;
        els.btnUndo.textContent = `↩ Undo (${gameState.rewindsLeft} left)`;
        els.btnReset.textContent = `⟳ Reset (${gameState.rewindsLeft} left)`;

        const readyToStrike = gameState.hand.length === 1;
        els.btnAttack.disabled = !readyToStrike;

        if (readyToStrike) {
            const finalVal = gameState.hand[0].value;
            const isExact = finalVal === gameState.monster.hp;
            els.btnAttack.classList.toggle("exact-ready", isExact);
            els.btnAttack.textContent = isExact
                ? `⚡ EXACT STRIKE (${finalVal} DMG)!`
                : `⚔️ Strike for ${finalVal} DMG`;
        } else {
            els.btnAttack.classList.remove("exact-ready");
            els.btnAttack.textContent = `Combine to 1 Card (${gameState.hand.length} left)`;
        }
    }

    function showModal({ title, message, upgrades, continueLabel, onContinue, onPickUpgrade }) {
        els.modalTitle.textContent = title;
        els.modalMessage.textContent = message;
        els.upgradeChoices.innerHTML = "";

        if (upgrades && upgrades.length > 0) {
            els.upgradeChoices.classList.remove("hidden");
            els.btnModalContinue.classList.add("hidden");

            upgrades.forEach((upg) => {
                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = "upgrade-btn";
                btn.textContent = upg.label;
                btn.addEventListener("click", () => {
                    els.modalOverlay.classList.add("hidden");
                    onPickUpgrade(upg);
                });
                els.upgradeChoices.appendChild(btn);
            });
        } else {
            els.upgradeChoices.classList.add("hidden");
            els.btnModalContinue.classList.remove("hidden");
            els.btnModalContinue.textContent = continueLabel || "Continue →";
            els.btnModalContinue.onclick = () => {
                els.modalOverlay.classList.add("hidden");
                onContinue();
            };
        }

        els.modalOverlay.classList.remove("hidden");
    }

    ns.UI = {
        els,
        cacheElements,
        setLog,
        triggerShake,
        render,
        showModal
    };
})(window.CalcBlade);
