/*
 * CS50x 2026 Final Project: CalcBlade — Math Solver & Puzzle Generator (js/solver.js)
 * Citation: Backtracking solver structure assisted by AI (Gemini/Antigravity) per CS50x guidelines.
 *
 * Responsibilities:
 * 1. Safely evaluate integer card combinations (+, -, *, exact /).
 * 2. Recursively search all card pairings (Backtracking) to verify if a hand can reach Target HP.
 * 3. Generate guaranteed-solvable monster HP + card hands scaled by floor difficulty.
 */

const _calcBladeRoot = typeof window !== "undefined" ? window : globalThis;
_calcBladeRoot.CalcBlade = _calcBladeRoot.CalcBlade || {};

(function (ns) {
    const OPERATORS = ["+", "-", "*", "/"];

    /**
     * Applies an arithmetic operator to two integers.
     * Returns null if the operation is invalid (e.g., negative result or non-exact division).
     */
    function applyOperation(a, b, op) {
        switch (op) {
            case "+":
                return a + b;
            case "-":
                return a - b >= 0 ? a - b : null;
            case "*":
                return a * b;
            case "/":
                if (b === 0 || a % b !== 0) {
                    return null;
                }
                return a / b;
            default:
                return null;
        }
    }

    /**
     * Formats an operator symbol for human-readable hints.
     */
    function formatOp(op) {
        if (op === "*") return "×";
        if (op === "/") return "÷";
        if (op === "-") return "−";
        return "+";
    }

    /**
     * Recursive Backtracking Solver:
     * Searches for a sequence of steps that combines ALL numbers in `nums`
     * down to a single final card equal to `target`.
     *
     * @param {number[]} nums - Array of current card values
     * @param {number} target - Target Monster HP
     * @returns {Array<{a: number, op: string, b: number, result: number}> | null}
     */
    function findExactSolution(nums, target) {
        // Base Case: Only 1 card left — check if it matches target HP
        if (nums.length === 1) {
            return nums[0] === target ? [] : null;
        }

        // Recursive Case: Try picking every ordered pair (i, j) and every operator
        for (let i = 0; i < nums.length; i++) {
            for (let j = 0; j < nums.length; j++) {
                if (i === j) continue;

                const a = nums[i];
                const b = nums[j];

                // Optimization: '+' and '*' are commutative, so skip duplicate order when i > j
                for (const op of OPERATORS) {
                    if ((op === "+" || op === "*") && i > j) {
                        continue;
                    }

                    const result = applyOperation(a, b, op);
                    if (result === null) {
                        continue;
                    }

                    // Build next smaller hand with remaining cards + the newly merged result
                    const nextNums = [];
                    for (let k = 0; k < nums.length; k++) {
                        if (k !== i && k !== j) {
                            nextNums.push(nums[k]);
                        }
                    }
                    nextNums.push(result);

                    const subSteps = findExactSolution(nextNums, target);
                    if (subSteps !== null) {
                        return [{ a, op, b, result }, ...subSteps];
                    }
                }
            }
        }

        return null;
    }

    /**
     * Generates a random integer between min and max (inclusive).
     */
    function randInt(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    /**
     * Generates a guaranteed-solvable puzzle (Target HP + 4 starting cards)
     * scaled to the current floor number.
     */
    function generatePuzzleForFloor(floor) {
        // Scale target HP range by floor difficulty
        let minTarget = 12;
        let maxTarget = 30;
        let maxCard = 9;

        if (floor >= 4 && floor <= 7) {
            minTarget = 24;
            maxTarget = 55;
            maxCard = 12;
        } else if (floor >= 8) {
            minTarget = 36;
            maxTarget = 90;
            maxCard = 13;
        }

        // Try random target + hand combinations until the solver confirms a valid path
        for (let attempt = 0; attempt < 500; attempt++) {
            const target = randInt(minTarget, maxTarget);
            const cards = [
                randInt(1, maxCard),
                randInt(1, maxCard),
                randInt(1, maxCard),
                randInt(2, maxCard)
            ];

            // Avoid trivial hands where a single card already equals target
            if (cards.includes(target)) {
                continue;
            }

            const solution = findExactSolution(cards, target);
            if (solution !== null) {
                return {
                    target,
                    cards,
                    solution
                };
            }
        }

        // Fallback classic 24 puzzle if random attempts ever miss
        return {
            target: 24,
            cards: [3, 8, 3, 1],
            solution: findExactSolution([3, 8, 3, 1], 24)
        };
    }

    ns.Solver = {
        applyOperation,
        formatOp,
        findExactSolution,
        generatePuzzleForFloor
    };
})(_calcBladeRoot.CalcBlade);

// Export for Node.js CLI verification during development
if (typeof module !== "undefined" && module.exports) {
    module.exports = _calcBladeRoot.CalcBlade.Solver;
}
