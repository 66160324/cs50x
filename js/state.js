/*
 * CS50x 2026 Final Project: CalcBlade — Game State & Persistence (js/state.js)
 * Citation: State management & undo stack structure assisted by AI (Gemini/Antigravity).
 */

window.CalcBlade = window.CalcBlade || {};

(function (ns) {
    const STORAGE_KEY_BEST_FLOOR = "calcblade_best_floor";

    let nextCardId = 1;

    const state = {
        floor: 1,
        bestFloor: loadBestFloor(),
        exactKills: 0,
        player: {
            hp: 50,
            maxHp: 50,
            shield: 0,
            hintCharges: 2,
            nudgeCharges: 2
        },
        monster: {
            name: "Number Slime",
            avatar: "👾",
            tier: "NORMAL ENEMY",
            hp: 24
        },
        initialValues: [],
        hand: [],            // Array of { id: number, value: number }
        undoStack: [],       // Stack of previous hand snapshots
        rewindsLeft: 2,      // Limited Undo/Reset attempts per floor to prevent brute-forcing
        selectedCardId: null,
        selectedOp: null,
        isGameOver: false
    };

    function loadBestFloor() {
        try {
            const saved = parseInt(localStorage.getItem(STORAGE_KEY_BEST_FLOOR), 10);
            return Number.isNaN(saved) || saved < 1 ? 1 : saved;
        } catch (_) {
            return 1;
        }
    }

    function saveBestFloor(floor) {
        if (floor > state.bestFloor) {
            state.bestFloor = floor;
            try {
                localStorage.setItem(STORAGE_KEY_BEST_FLOOR, String(floor));
            } catch (_) {
                // Ignore storage quota / privacy mode errors
            }
        }
    }

    function createCardsFromValues(values) {
        return values.map((v) => ({
            id: nextCardId++,
            value: v
        }));
    }

    function cloneHand(hand) {
        return hand.map((card) => ({ id: card.id, value: card.value }));
    }

    function resetRun() {
        state.floor = 1;
        state.exactKills = 0;
        state.player = {
            hp: 50,
            maxHp: 50,
            shield: 0,
            hintCharges: 2,
            nudgeCharges: 2
        };
        state.isGameOver = false;
    }

    function setEncounter(monsterInfo, cardValues, rewindsForFloor) {
        state.monster = { ...monsterInfo };
        state.initialValues = [...cardValues];
        state.hand = createCardsFromValues(cardValues);
        state.undoStack = [];
        state.rewindsLeft = typeof rewindsForFloor === "number" ? rewindsForFloor : 2;
        state.selectedCardId = null;
        state.selectedOp = null;
    }

    function pushUndoSnapshot() {
        state.undoStack.push(cloneHand(state.hand));
    }

    function undoMove() {
        if (state.undoStack.length === 0 || state.rewindsLeft <= 0) {
            return false;
        }
        state.rewindsLeft -= 1;
        state.hand = state.undoStack.pop();
        state.selectedCardId = state.hand.length === 1 ? state.hand[0].id : null;
        state.selectedOp = null;
        return true;
    }

    function resetHand() {
        if (state.undoStack.length === 0 || state.rewindsLeft <= 0) {
            return false;
        }
        state.rewindsLeft -= 1;
        state.hand = createCardsFromValues(state.initialValues);
        state.undoStack = [];
        state.selectedCardId = null;
        state.selectedOp = null;
        return true;
    }

    function makeCard(value) {
        return { id: nextCardId++, value };
    }

    ns.State = {
        data: state,
        resetRun,
        setEncounter,
        pushUndoSnapshot,
        undoMove,
        resetHand,
        makeCard,
        saveBestFloor
    };
})(window.CalcBlade);
