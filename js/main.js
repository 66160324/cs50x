/*
 * CS50x 2026 Final Project: CalcBlade — Main Controller (js/main.js)
 * Citation: Event wiring and turn flow assisted by AI (Gemini/Antigravity).
 */

window.CalcBlade = window.CalcBlade || {};

(function (ns) {
    const game = ns.State.data;

    function startFloor(floorNumber) {
        game.floor = floorNumber;
        ns.State.saveBestFloor(floorNumber);

        const encounter = ns.Combat.createFloorEncounter(floorNumber);
        // Normal floors grant 2 rewinds; Boss floors (every 5th floor) grant only 1 rewind
        const rewindsForFloor = floorNumber % 5 === 0 ? 1 : 2;
        ns.State.setEncounter(encounter.monster, encounter.cards, rewindsForFloor);

        ns.UI.setLog(
            `Floor ${floorNumber}: Combine cards carefully — only ${rewindsForFloor} Undo/Reset attempt(s) allowed!`
        );
        refreshUI();
    }

    function refreshUI() {
        ns.UI.render(game, handleCardClick);
    }

    function handleCardClick(clickedId) {
        // Case 1: Nothing selected yet -> select this card
        if (game.selectedCardId === null) {
            game.selectedCardId = clickedId;
            ns.UI.setLog("Now choose an operator (+, −, ×, ÷) or use a Card ±1 skill.");
            refreshUI();
            return;
        }

        // Case 2: Clicking the already-selected card -> deselect
        if (game.selectedCardId === clickedId) {
            game.selectedCardId = null;
            game.selectedOp = null;
            ns.UI.setLog("Selection cleared.");
            refreshUI();
            return;
        }

        // Case 3: Another card is selected, but no operator chosen -> switch selection
        if (game.selectedOp === null) {
            game.selectedCardId = clickedId;
            ns.UI.setLog("Switched selected card. Choose an operator (+, −, ×, ÷) to combine!");
            refreshUI();
            return;
        }

        // Case 4: Card A + Operator + Card B -> attempt merge!
        const cardA = game.hand.find((c) => c.id === game.selectedCardId);
        const cardB = game.hand.find((c) => c.id === clickedId);
        if (!cardA || !cardB) return;

        const result = ns.Solver.applyOperation(cardA.value, cardB.value, game.selectedOp);
        if (result === null) {
            ns.UI.setLog(
                game.selectedOp === "/"
                    ? `Cannot divide ${cardA.value} ÷ ${cardB.value} evenly! Try another pair or order.`
                    : `Cannot subtract ${cardA.value} − ${cardB.value} below zero! Flip the card order.`
            );
            return;
        }

        const opSymbol = ns.Solver.formatOp(game.selectedOp);
        ns.State.pushUndoSnapshot();

        // Build updated hand replacing cardA & cardB with the merged card
        const mergedCard = ns.State.makeCard(result);
        game.hand = game.hand.filter((c) => c.id !== cardA.id && c.id !== cardB.id);
        game.hand.push(mergedCard);

        // Auto-select the newly merged card so chaining operations feels fast and smooth!
        game.selectedCardId = mergedCard.id;
        game.selectedOp = null;

        if (game.hand.length === 1) {
            if (mergedCard.value === game.monster.hp) {
                ns.UI.setLog(`${cardA.value} ${opSymbol} ${cardB.value} = ${result} — EXACT MATCH! Strike now!`);
            } else if (game.rewindsLeft > 0) {
                ns.UI.setLog(
                    `${cardA.value} ${opSymbol} ${cardB.value} = ${result}. Strike now or Undo (${game.rewindsLeft} left)!`
                );
            } else {
                ns.UI.setLog(
                    `${cardA.value} ${opSymbol} ${cardB.value} = ${result}. Out of rewinds — you must Strike now!`
                );
            }
        } else {
            ns.UI.setLog(`${cardA.value} ${opSymbol} ${cardB.value} = ${result}! Keep combining.`);
        }

        refreshUI();
    }

    function handleOperatorClick(op) {
        if (game.hand.length <= 1) {
            ns.UI.setLog("Only 1 card remains — press Strike or Undo!");
            return;
        }
        if (game.selectedCardId === null) {
            ns.UI.setLog("Click your first number card before choosing an operator!");
            return;
        }

        game.selectedOp = game.selectedOp === op ? null : op;
        const symbol = ns.Solver.formatOp(op);
        ns.UI.setLog(
            game.selectedOp ? `Operator ${symbol} active — click a second card to combine!` : "Operator cleared."
        );
        refreshUI();
    }

    function handleNudge(delta) {
        if (game.player.nudgeCharges <= 0 || game.selectedCardId === null) return;

        const targetCard = game.hand.find((c) => c.id === game.selectedCardId);
        if (!targetCard) return;
        if (targetCard.value + delta < 0) {
            ns.UI.setLog("Card value cannot go below 0!");
            return;
        }

        ns.State.pushUndoSnapshot();
        targetCard.value += delta;
        game.player.nudgeCharges -= 1;
        game.selectedOp = null;

        ns.UI.setLog(`Adjusted card by ${delta > 0 ? "+1" : "−1"} → now ${targetCard.value}!`);
        refreshUI();
    }

    function handleHint() {
        if (game.player.hintCharges <= 0 || game.hand.length <= 1) return;

        const currentValues = game.hand.map((c) => c.value);
        const steps = ns.Solver.findExactSolution(currentValues, game.monster.hp);

        if (!steps || steps.length === 0) {
            ns.UI.setLog("🔮 Oracle says: No Exact Hit left from this board — press Undo or Reset Hand first!");
            return;
        }

        game.player.hintCharges -= 1;
        const first = steps[0];
        ns.UI.setLog(
            `🔮 Oracle Hint: Try ${first.a} ${ns.Solver.formatOp(first.op)} ${first.b} = ${first.result}`
        );
        refreshUI();
    }

    function handleStrike() {
        if (game.hand.length !== 1) return;

        const strikeValue = game.hand[0].value;
        const outcome = ns.Combat.resolveStrike(strikeValue, game);
        ns.UI.triggerShake();
        refreshUI();

        if (outcome.exact) {
            ns.UI.showModal({
                title: `⚡ EXACT HIT! (${strikeValue} DMG)`,
                message: `${game.monster.name} was vaporized cleanly! Choose a reward before Floor ${game.floor + 1}:`,
                upgrades: ns.Combat.getUpgradeOptions(),
                onPickUpgrade(chosenUpgrade) {
                    chosenUpgrade.apply(game.player);
                    startFloor(game.floor + 1);
                }
            });
            return;
        }

        if (game.isGameOver) {
            ns.UI.showModal({
                title: "💀 Defeated!",
                message: `Your strike (${strikeValue}) missed ${game.monster.hp} by ${outcome.diff}, dealing ${outcome.damageTaken} counter-damage. You reached Floor ${game.floor} with ${game.exactKills} Exact Kills!`,
                continueLabel: "Play Again",
                onContinue() {
                    ns.State.resetRun();
                    startFloor(1);
                }
            });
            return;
        }

        ns.UI.showModal({
            title: `⚔️ Imperfect Strike (${strikeValue} vs ${game.monster.hp})`,
            message: `${game.monster.name} fell, but countered for ${outcome.damageTaken} HP! Press Undo earlier next time if you want an Exact Hit.`,
            continueLabel: `Proceed to Floor ${game.floor + 1} →`,
            onContinue() {
                startFloor(game.floor + 1);
            }
        });
    }

    function init() {
        ns.UI.cacheElements();

        ns.UI.els.opButtons.forEach((btn) => {
            btn.addEventListener("click", () => handleOperatorClick(btn.dataset.op));
        });

        ns.UI.els.btnUndo.addEventListener("click", () => {
            if (ns.State.undoMove()) {
                ns.UI.setLog(`Reverted last move (${game.rewindsLeft} rewind(s) left on this floor).`);
                refreshUI();
            }
        });

        ns.UI.els.btnReset.addEventListener("click", () => {
            if (ns.State.resetHand()) {
                ns.UI.setLog(`Hand reset to start (${game.rewindsLeft} rewind(s) left on this floor).`);
                refreshUI();
            }
        });

        ns.UI.els.btnHint.addEventListener("click", handleHint);
        ns.UI.els.btnNudgeUp.addEventListener("click", () => handleNudge(1));
        ns.UI.els.btnNudgeDown.addEventListener("click", () => handleNudge(-1));
        ns.UI.els.btnAttack.addEventListener("click", handleStrike);

        startFloor(1);
    }

    document.addEventListener("DOMContentLoaded", init);
})(window.CalcBlade);
