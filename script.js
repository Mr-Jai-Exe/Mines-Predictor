class GemsAndMinesPredictor {
    constructor() {
        this.gridSize = 5;
        this.numberOfMines = 2;
        this.predictionActive = false;
        this.predictedMines = [];
        this.patterns = [];
        this.patternStats = {
            frequencies: new Map(), // Frequency of each position
            sequences: new Map(), // Common sequences of positions
            clusters: new Map(), // Common clusters of mines
            successRate: new Map() // Success rate of each pattern
        };
        this.currentPattern = null;
        this.predictionHistory = [];
        this.patternAlgorithms = {
            random: this.generateRandomPattern.bind(this),
            cluster: this.generateClusterPattern.bind(this),
            sequence: this.generateSequencePattern.bind(this),
            hybrid: this.generateHybridPattern.bind(this)
        };
        this.algorithmSuccessRates = new Map();
        this.currentAlgorithm = 'random';
        this.successfulPatterns = new Map(); // Store successful patterns with their variations
        this.patternVariations = new Map(); // Store variations for each successful pattern
        this.variationCount = 3; // Number of variations to generate for each successful pattern
        this.previousMineCount = this.numberOfMines; // Track previous mine count
        this.autoPlayRounds = 0;
        this.currentRound = 0;
        this.autoPlayResults = [];
        this.isAutoPlayMode = false;
        this.roundGrids = [];
        this.userBets = new Set(); // Store user's bet positions
        this.roundPredictions = []; // Store predictions for each round
        this.isBettingPhase = false;

        this.initializeElements();
        this.attachEventListeners();
    }

    initializeElements() {
        this.gameGrid = document.getElementById('gameGrid');
        this.startButton = document.getElementById('startPrediction');
        this.winButton = document.getElementById('winButton');
        this.loseButton = document.getElementById('loseButton');
        this.mineInput = document.getElementById('mineInput');
        this.minePositionsInput = document.getElementById('minePositions');
        this.submitMinesButton = document.getElementById('submitMines');
        this.resultMessage = document.getElementById('resultMessage');
        this.patternInfo = document.getElementById('patternInfo');
        this.mineButtons = document.querySelectorAll('.mine-btn');
        this.modeButtons = document.querySelectorAll('.game-mode button');
        this.roundButtons = document.querySelectorAll('.round-btn');
    }

    attachEventListeners() {
        this.startButton.addEventListener('click', () => {
            if (this.isAutoPlayMode) {
                this.startAutoPlay();
            } else {
                this.startPrediction();
            }
        });
        this.winButton.addEventListener('click', () => this.handleWin());
        this.loseButton.addEventListener('click', () => this.handleLose());
        this.submitMinesButton.addEventListener('click', () => this.submitActualMines());
        this.mineButtons.forEach(btn => {
            btn.addEventListener('click', (e) => this.setMineCount(e));
        });
        this.modeButtons.forEach(btn => {
            btn.addEventListener('click', (e) => this.setGameMode(e));
        });
        this.roundButtons.forEach(btn => {
            btn.addEventListener('click', (e) => this.setRoundCount(e));
        });
    }

    setMineCount(event) {
        const newMineCount = parseInt(event.target.dataset.mines);

        // Check if mine count has changed
        if (newMineCount !== this.previousMineCount) {
            // Reset patterns and algorithms for the new mine count
            this.resetForNewMineCount(newMineCount);
        }

        this.mineButtons.forEach(btn => btn.classList.remove('active'));
        event.target.classList.add('active');
        this.numberOfMines = newMineCount;
        this.previousMineCount = newMineCount;
    }

    resetForNewMineCount(newMineCount) {
        // Clear all patterns and statistics
        this.patterns = [];
        this.successfulPatterns.clear();
        this.patternVariations.clear();
        this.algorithmSuccessRates.clear();
        this.predictionHistory = [];

        // Reset to default algorithm
        this.currentAlgorithm = 'random';

        // Clear the grid
        this.createGrid();

        // Update UI
        this.updatePatternInfo();

        // Show reset message
        this.showResetMessage(newMineCount);
    }

    showResetMessage(newMineCount) {
        const message = document.createElement('div');
        message.className = 'reset-message';
        message.textContent = `Reset patterns for ${newMineCount} mines`;

        // Remove any existing reset message
        const existingMessage = document.querySelector('.reset-message');
        if (existingMessage) {
            existingMessage.remove();
        }

        // Add new message
        this.gameGrid.parentNode.insertBefore(message, this.gameGrid.nextSibling);

        // Remove message after 2 seconds
        setTimeout(() => {
            message.remove();
        }, 2000);
    }

    setGameMode(event) {
        this.modeButtons.forEach(btn => btn.classList.remove('active'));
        event.target.classList.add('active');

        this.isAutoPlayMode = event.target.id === 'autoMode';

        // Show/hide round selector for auto play
        const roundSelector = document.getElementById('roundSelector');
        if (roundSelector) {
            roundSelector.style.display = this.isAutoPlayMode ? 'block' : 'none';
        }

        // Update start button text
        this.startButton.textContent = this.isAutoPlayMode ?
            (this.autoPlayRounds > 0 ? `Start ${this.autoPlayRounds} Rounds` : 'Select Number of Rounds') :
            'Start Prediction';
    }

    setRoundCount(event) {
        // Remove active class from all round buttons
        this.roundButtons.forEach(btn => btn.classList.remove('active'));

        // Add active class to clicked button
        event.target.classList.add('active');

        // Set the number of rounds
        this.autoPlayRounds = parseInt(event.target.dataset.rounds);

        // Update start button text
        this.startButton.textContent = `Start ${this.autoPlayRounds} Rounds`;
    }

    startPrediction() {
        this.predictionActive = true;
        this.createGrid();

        // Generate prediction using the current algorithm
        this.predictedMines = this.patternAlgorithms[this.currentAlgorithm]();

        // Display prediction
        this.predictedMines.forEach(index => {
            const cell = document.querySelector(`.grid-cell[data-index="${index}"]`);
            cell.classList.add('mine');
        });

        this.updatePatternInfo();
    }

    createGrid() {
        this.gameGrid.innerHTML = '';
        for (let i = 0; i < this.gridSize * this.gridSize; i++) {
            const cell = document.createElement('div');
            cell.className = 'grid-cell';
            cell.dataset.index = i;
            this.gameGrid.appendChild(cell);
        }
    }

    generatePrediction() {
        this.predictedMines = [];
        document.querySelectorAll('.grid-cell').forEach(cell => {
            cell.classList.remove('mine');
        });

        if (this.patterns.length > 0) {
            this.currentPattern = this.selectBestPattern();
            this.predictedMines = [...this.currentPattern];
        } else {
            this.predictedMines = this.generateRandomMines();
        }

        // Display prediction
        this.predictedMines.forEach(index => {
            const cell = document.querySelector(`.grid-cell[data-index="${index}"]`);
            cell.classList.add('mine');
        });

        this.updatePatternInfo();
    }

    selectBestPattern() {
        if (this.patterns.length === 0) return null;

        // Calculate pattern scores based on multiple factors
        const patternScores = this.patterns.map(pattern => {
            const score = this.calculatePatternScore(pattern);
            return { pattern, score };
        });

        // Sort patterns by score
        patternScores.sort((a, b) => b.score - a.score);

        // Select top 3 patterns
        const topPatterns = patternScores.slice(0, 3);

        // Combine patterns to create a new prediction
        return this.combinePatterns(topPatterns.map(p => p.pattern));
    }

    calculatePatternScore(pattern) {
        let score = 0;

        // Factor 1: Recent Success Rate
        const successRate = this.patternStats.successRate.get(pattern.join(',')) || 0;
        score += successRate * 0.4;

        // Factor 2: Position Frequency
        pattern.forEach(pos => {
            const freq = this.patternStats.frequencies.get(pos) || 0;
            score += freq * 0.2;
        });

        // Factor 3: Cluster Analysis
        const clusterScore = this.analyzeClusters(pattern);
        score += clusterScore * 0.2;

        // Factor 4: Sequence Analysis
        const sequenceScore = this.analyzeSequences(pattern);
        score += sequenceScore * 0.2;

        return score;
    }

    analyzeClusters(pattern) {
        let score = 0;
        const clusters = this.findClusters(pattern);

        clusters.forEach(cluster => {
            const clusterKey = cluster.sort().join(',');
            const clusterFreq = this.patternStats.clusters.get(clusterKey) || 0;
            score += clusterFreq;
        });

        return score / clusters.length;
    }

    findClusters(pattern) {
        const clusters = [];
        const visited = new Set();

        pattern.forEach(pos => {
            if (visited.has(pos)) return;

            const cluster = [pos];
            visited.add(pos);

            // Find adjacent positions
            const adjacent = this.getAdjacentPositions(pos);
            adjacent.forEach(adjPos => {
                if (pattern.includes(adjPos) && !visited.has(adjPos)) {
                    cluster.push(adjPos);
                    visited.add(adjPos);
                }
            });

            if (cluster.length > 1) {
                clusters.push(cluster);
            }
        });

        return clusters;
    }

    getAdjacentPositions(pos) {
        const row = Math.floor(pos / this.gridSize);
        const col = pos % this.gridSize;
        const adjacent = [];

        // Check all 8 directions
        for (let i = -1; i <= 1; i++) {
            for (let j = -1; j <= 1; j++) {
                if (i === 0 && j === 0) continue;

                const newRow = row + i;
                const newCol = col + j;

                if (newRow >= 0 && newRow < this.gridSize &&
                    newCol >= 0 && newCol < this.gridSize) {
                    adjacent.push(newRow * this.gridSize + newCol);
                }
            }
        }

        return adjacent;
    }

    analyzeSequences(pattern) {
        let score = 0;
        const sortedPattern = [...pattern].sort((a, b) => a - b);

        // Check for common sequences
        for (let i = 0; i < sortedPattern.length - 1; i++) {
            const sequence = sortedPattern.slice(i, i + 2).join(',');
            const seqFreq = this.patternStats.sequences.get(sequence) || 0;
            score += seqFreq;
        }

        return score / (pattern.length - 1);
    }

    combinePatterns(patterns) {
        const positionScores = new Map();

        // Calculate position scores from all patterns
        patterns.forEach(pattern => {
            pattern.forEach(pos => {
                positionScores.set(pos, (positionScores.get(pos) || 0) + 1);
            });
        });

        // Select top positions based on scores
        const selectedPositions = [];
        const sortedPositions = Array.from(positionScores.entries())
            .sort((a, b) => b[1] - a[1]);

        for (let i = 0; i < this.numberOfMines; i++) {
            if (i < sortedPositions.length) {
                selectedPositions.push(sortedPositions[i][0]);
            } else {
                // If we need more positions, generate random ones
                let newPos;
                do {
                    newPos = Math.floor(Math.random() * (this.gridSize * this.gridSize));
                } while (selectedPositions.includes(newPos));
                selectedPositions.push(newPos);
            }
        }

        return selectedPositions;
    }

    generateRandomMines() {
        const mines = [];
        while (mines.length < this.numberOfMines) {
            const position = Math.floor(Math.random() * (this.gridSize * this.gridSize));
            if (!mines.includes(position)) {
                mines.push(position);
            }
        }
        return mines;
    }

    handleWin() {
        // Store the successful pattern and generate variations
        this.storeSuccessfulPattern(this.predictedMines);

        this.resultMessage.textContent = 'Prediction Successful! Generating variations...';
        this.resultMessage.className = 'result-message win';

        // Generate and display variations
        this.generateAndDisplayVariations();

        setTimeout(() => {
            this.startPrediction();
        }, 2000);
    }

    storeSuccessfulPattern(pattern) {
        const patternKey = pattern.sort().join(',');

        // Store the original pattern
        if (!this.successfulPatterns.has(patternKey)) {
            this.successfulPatterns.set(patternKey, {
                original: pattern,
                variations: [],
                successCount: 0
            });
        }

        // Increment success count
        const patternData = this.successfulPatterns.get(patternKey);
        patternData.successCount++;

        // Generate variations if this is a new pattern
        if (patternData.variations.length === 0) {
            patternData.variations = this.generatePatternVariations(pattern);
        }
    }

    generatePatternVariations(pattern) {
        const variations = [];
        const gridSize = this.gridSize * this.gridSize;

        // Generate different types of variations
        for (let i = 0; i < this.variationCount; i++) {
            let variation;
            switch (i % 3) {
                case 0:
                    variation = this.generateShiftedVariation(pattern);
                    break;
                case 1:
                    variation = this.generateMirroredVariation(pattern);
                    break;
                case 2:
                    variation = this.generateRotatedVariation(pattern);
                    break;
            }
            variations.push(variation);
        }

        return variations;
    }

    generateShiftedVariation(pattern) {
        const variation = new Set();
        const shift = Math.floor(Math.random() * 4); // 0-3 for different shift directions

        pattern.forEach(pos => {
            const row = Math.floor(pos / this.gridSize);
            const col = pos % this.gridSize;
            let newRow = row;
            let newCol = col;

            switch (shift) {
                case 0: // Shift right
                    newCol = (col + 1) % this.gridSize;
                    break;
                case 1: // Shift down
                    newRow = (row + 1) % this.gridSize;
                    break;
                case 2: // Shift left
                    newCol = (col - 1 + this.gridSize) % this.gridSize;
                    break;
                case 3: // Shift up
                    newRow = (row - 1 + this.gridSize) % this.gridSize;
                    break;
            }

            const newPos = newRow * this.gridSize + newCol;
            if (!variation.has(newPos)) {
                variation.add(newPos);
            }
        });

        return Array.from(variation);
    }

    generateMirroredVariation(pattern) {
        const variation = new Set();
        const mirrorType = Math.random() < 0.5 ? 'horizontal' : 'vertical';

        pattern.forEach(pos => {
            const row = Math.floor(pos / this.gridSize);
            const col = pos % this.gridSize;
            let newRow = row;
            let newCol = col;

            if (mirrorType === 'horizontal') {
                newCol = this.gridSize - 1 - col;
            } else {
                newRow = this.gridSize - 1 - row;
            }

            const newPos = newRow * this.gridSize + newCol;
            if (!variation.has(newPos)) {
                variation.add(newPos);
            }
        });

        return Array.from(variation);
    }

    generateRotatedVariation(pattern) {
        const variation = new Set();
        const rotation = Math.floor(Math.random() * 4); // 0-3 for different rotations

        pattern.forEach(pos => {
            const row = Math.floor(pos / this.gridSize);
            const col = pos % this.gridSize;
            let newRow = row;
            let newCol = col;

            // Rotate 90 degrees clockwise
            for (let i = 0; i < rotation; i++) {
                const temp = newRow;
                newRow = newCol;
                newCol = this.gridSize - 1 - temp;
            }

            const newPos = newRow * this.gridSize + newCol;
            if (!variation.has(newPos)) {
                variation.add(newPos);
            }
        });

        return Array.from(variation);
    }

    generateAndDisplayVariations() {
        // Get the most successful pattern
        const mostSuccessfulPattern = this.getMostSuccessfulPattern();
        if (!mostSuccessfulPattern) return;

        // Display variations in the pattern info
        const variations = this.successfulPatterns.get(mostSuccessfulPattern).variations;
        const variationInfo = variations.map((variation, index) =>
            `Variation ${index + 1}: ${variation.join(', ')}`
        ).join('\n');

        this.patternInfo.innerHTML = `
            <div class="pattern-variations">
                <h3>Successful Pattern Variations</h3>
                <p>Original Pattern: ${mostSuccessfulPattern}</p>
                <p>Success Count: ${this.successfulPatterns.get(mostSuccessfulPattern).successCount}</p>
                <h4>Generated Variations:</h4>
                <pre>${variationInfo}</pre>
            </div>
        `;
    }

    getMostSuccessfulPattern() {
        let maxSuccess = 0;
        let bestPattern = null;

        this.successfulPatterns.forEach((data, pattern) => {
            if (data.successCount > maxSuccess) {
                maxSuccess = data.successCount;
                bestPattern = pattern;
            }
        });

        return bestPattern;
    }

    handleLose() {
        this.resultMessage.textContent = `Prediction Failed. Select exactly ${this.numberOfMines} mine positions.`;
        this.resultMessage.className = 'result-message lose';

        // Make grid cells clickable
        document.querySelectorAll('.grid-cell').forEach(cell => {
            cell.classList.add('clickable');
            cell.addEventListener('click', (e) => this.handleMineSelection(e));
        });

        // Add submit button for mine positions
        const submitButton = document.createElement('button');
        submitButton.id = 'submitMineSelection';
        submitButton.className = 'submit-btn';
        submitButton.textContent = `Select ${this.numberOfMines} mines`;
        submitButton.disabled = true;
        submitButton.addEventListener('click', () => this.submitSelectedMines());

        // Remove old submit button if it exists
        const oldSubmit = document.getElementById('submitMineSelection');
        if (oldSubmit) oldSubmit.remove();

        this.gameGrid.parentNode.insertBefore(submitButton, this.gameGrid.nextSibling);

        // Initialize selected mines with predicted mines
        this.selectedMines = new Set(this.predictedMines);

        // Update submit button state
        this.updateSubmitButtonState();
    }

    handleMineSelection(event) {
        const cell = event.target;
        const index = parseInt(cell.dataset.index);

        if (cell.classList.contains('mine')) {
            // Allow deselection of any mine
            cell.classList.remove('mine');
            this.selectedMines.delete(index);
        } else {
            // Add mine if we haven't reached the limit
            if (this.selectedMines.size < this.numberOfMines) {
                cell.classList.add('mine');
                this.selectedMines.add(index);
            } else {
                this.showLimitMessage();
            }
        }

        this.updateSubmitButtonState();
    }

    showLimitMessage() {
        // Create or update limit message
        let limitMessage = document.getElementById('limitMessage');
        if (!limitMessage) {
            limitMessage = document.createElement('div');
            limitMessage.id = 'limitMessage';
            limitMessage.className = 'limit-message';
            this.gameGrid.parentNode.insertBefore(limitMessage, this.gameGrid.nextSibling);
        }

        limitMessage.textContent = `Maximum ${this.numberOfMines} mines allowed`;

        // Remove message after 2 seconds
        setTimeout(() => {
            limitMessage.remove();
        }, 2000);
    }

    updateSubmitButtonState() {
        const submitButton = document.getElementById('submitMineSelection');
        if (submitButton) {
            const remaining = this.numberOfMines - this.selectedMines.size;
            submitButton.disabled = remaining !== 0;

            // Update button text to show progress
            if (remaining > 0) {
                submitButton.textContent = `Select ${remaining} more mine${remaining > 1 ? 's' : ''}`;
            } else {
                // Show how many mines were changed from prediction
                const changedMines = this.getChangedMinesCount();
                submitButton.textContent = changedMines > 0 ?
                    `Submit (${changedMines} position${changedMines > 1 ? 's' : ''} changed)` :
                    'Submit (No changes)';
            }
        }
    }

    getChangedMinesCount() {
        // Count how many mines are different from the original prediction
        return Array.from(this.selectedMines).filter(mine =>
            !this.predictedMines.includes(mine)
        ).length;
    }

    submitSelectedMines() {
        if (this.selectedMines.size !== this.numberOfMines) {
            this.resultMessage.textContent = `Please select exactly ${this.numberOfMines} mine positions.`;
            return;
        }

        const actualMines = Array.from(this.selectedMines);

        // Analyze prediction accuracy
        const correctPredictions = this.predictedMines.filter(mine =>
            actualMines.includes(mine)
        ).length;

        const accuracy = (correctPredictions / this.numberOfMines) * 100;

        // Update pattern statistics and generate new algorithm
        this.updatePatternStats(actualMines, accuracy);
        this.generateNewAlgorithm(actualMines);

        this.patterns.push(actualMines);
        this.predictionHistory.push({
            prediction: this.predictedMines,
            actual: actualMines,
            accuracy: accuracy,
            changedPositions: this.getChangedMinesCount(),
            algorithm: this.currentAlgorithm,
            timestamp: new Date()
        });

        // Remove clickable class and event listeners
        document.querySelectorAll('.grid-cell').forEach(cell => {
            cell.classList.remove('clickable');
            cell.replaceWith(cell.cloneNode(true));
        });

        // Remove submit button
        const submitButton = document.getElementById('submitMineSelection');
        if (submitButton) submitButton.remove();

        // Show detailed result message
        const changedCount = this.getChangedMinesCount();
        let resultMessage = `Pattern learned. Prediction accuracy: ${Math.round(accuracy)}%.`;
        if (changedCount > 0) {
            resultMessage += ` ${changedCount} position${changedCount > 1 ? 's' : ''} were changed.`;
        } else {
            resultMessage += ' No positions were changed.';
        }
        resultMessage += `\nNew algorithm generated: ${this.currentAlgorithm}`;
        this.resultMessage.textContent = resultMessage;

        setTimeout(() => {
            this.startPrediction();
        }, 2000);
    }

    generateNewAlgorithm(actualMines) {
        // Analyze the actual mine positions to determine the best algorithm
        const analysis = this.analyzeMinePattern(actualMines);

        // Update algorithm success rates
        this.updateAlgorithmSuccessRates(analysis);

        // Select the most appropriate algorithm based on the analysis
        this.currentAlgorithm = this.selectBestAlgorithm(analysis);
    }

    analyzeMinePattern(mines) {
        const analysis = {
            hasClusters: false,
            hasSequences: false,
            clusterSize: 0,
            sequenceLength: 0,
            distribution: this.analyzeDistribution(mines),
            symmetry: this.analyzeSymmetry(mines)
        };

        // Check for clusters
        const clusters = this.findClusters(mines);
        if (clusters.length > 0) {
            analysis.hasClusters = true;
            analysis.clusterSize = Math.max(...clusters.map(c => c.length));
        }

        // Check for sequences
        const sequences = this.findSequences(mines);
        if (sequences.length > 0) {
            analysis.hasSequences = true;
            analysis.sequenceLength = Math.max(...sequences.map(s => s.length));
        }

        return analysis;
    }

    analyzeDistribution(mines) {
        const rows = new Array(this.gridSize).fill(0);
        const cols = new Array(this.gridSize).fill(0);

        mines.forEach(pos => {
            const row = Math.floor(pos / this.gridSize);
            const col = pos % this.gridSize;
            rows[row]++;
            cols[col]++;
        });

        return { rows, cols };
    }

    analyzeSymmetry(mines) {
        const center = (this.gridSize * this.gridSize - 1) / 2;
        let symmetricCount = 0;

        mines.forEach(pos => {
            const symmetricPos = 2 * center - pos;
            if (mines.includes(symmetricPos)) {
                symmetricCount++;
            }
        });

        return symmetricCount / mines.length;
    }

    findSequences(mines) {
        const sequences = [];
        const sortedMines = [...mines].sort((a, b) => a - b);

        for (let i = 0; i < sortedMines.length - 1; i++) {
            const sequence = [sortedMines[i]];
            let j = i + 1;
            while (j < sortedMines.length &&
                sortedMines[j] - sortedMines[j - 1] === 1) {
                sequence.push(sortedMines[j]);
                j++;
            }
            if (sequence.length > 1) {
                sequences.push(sequence);
            }
        }

        return sequences;
    }

    updateAlgorithmSuccessRates(analysis) {
        // Update success rates for each algorithm based on the analysis
        Object.entries(this.patternAlgorithms).forEach(([name, algorithm]) => {
            const currentRate = this.algorithmSuccessRates.get(name) || 0;
            let newRate = currentRate;

            switch (name) {
                case 'cluster':
                    newRate += analysis.hasClusters ? 0.1 : -0.1;
                    break;
                case 'sequence':
                    newRate += analysis.hasSequences ? 0.1 : -0.1;
                    break;
                case 'hybrid':
                    newRate += (analysis.hasClusters || analysis.hasSequences) ? 0.1 : -0.1;
                    break;
                default:
                    newRate += 0.05; // Random algorithm gets a small boost
            }

            this.algorithmSuccessRates.set(name, Math.max(0, Math.min(1, newRate)));
        });
    }

    selectBestAlgorithm(analysis) {
        // Select algorithm based on analysis and success rates
        if (analysis.hasClusters && analysis.clusterSize > 2) {
            return 'cluster';
        } else if (analysis.hasSequences && analysis.sequenceLength > 2) {
            return 'sequence';
        } else if (analysis.symmetry > 0.5) {
            return 'hybrid';
        }

        // Fall back to the algorithm with the highest success rate
        let bestAlgorithm = 'random';
        let bestRate = 0;

        this.algorithmSuccessRates.forEach((rate, algorithm) => {
            if (rate > bestRate) {
                bestRate = rate;
                bestAlgorithm = algorithm;
            }
        });

        return bestAlgorithm;
    }

    generateRandomPattern() {
        const mines = new Set();
        while (mines.size < this.numberOfMines) {
            const pos = Math.floor(Math.random() * (this.gridSize * this.gridSize));
            mines.add(pos);
        }
        return Array.from(mines);
    }

    generateClusterPattern() {
        const mines = new Set();
        // Start with a random position
        const startPos = Math.floor(Math.random() * (this.gridSize * this.gridSize));
        mines.add(startPos);

        // Add adjacent positions to create clusters
        while (mines.size < this.numberOfMines) {
            const currentMines = Array.from(mines);
            const adjacent = this.getAdjacentPositions(
                currentMines[Math.floor(Math.random() * currentMines.length)]
            );
            const validAdjacent = adjacent.filter(pos => !mines.has(pos));
            if (validAdjacent.length > 0) {
                mines.add(validAdjacent[Math.floor(Math.random() * validAdjacent.length)]);
            } else {
                // If no valid adjacent positions, add a random position
                let newPos;
                do {
                    newPos = Math.floor(Math.random() * (this.gridSize * this.gridSize));
                } while (mines.has(newPos));
                mines.add(newPos);
            }
        }
        return Array.from(mines);
    }

    generateSequencePattern() {
        const mines = new Set();
        // Start with a random position
        const startPos = Math.floor(Math.random() * (this.gridSize * this.gridSize));
        mines.add(startPos);

        // Add positions in sequence
        while (mines.size < this.numberOfMines) {
            const currentMines = Array.from(mines).sort((a, b) => a - b);
            const lastPos = currentMines[currentMines.length - 1];
            const nextPos = lastPos + 1;

            if (nextPos < this.gridSize * this.gridSize && !mines.has(nextPos)) {
                mines.add(nextPos);
            } else {
                // If no valid next position, add a random position
                let newPos;
                do {
                    newPos = Math.floor(Math.random() * (this.gridSize * this.gridSize));
                } while (mines.has(newPos));
                mines.add(newPos);
            }
        }
        return Array.from(mines);
    }

    generateHybridPattern() {
        // Combine cluster and sequence patterns
        const clusterMines = this.generateClusterPattern();
        const sequenceMines = this.generateSequencePattern();

        // Merge patterns, preferring unique positions
        const mines = new Set();
        [...clusterMines, ...sequenceMines].forEach(pos => {
            if (mines.size < this.numberOfMines) {
                mines.add(pos);
            }
        });

        // Fill remaining positions if needed
        while (mines.size < this.numberOfMines) {
            let newPos;
            do {
                newPos = Math.floor(Math.random() * (this.gridSize * this.gridSize));
            } while (mines.has(newPos));
            mines.add(newPos);
        }

        return Array.from(mines);
    }

    submitActualMines() {
        const input = this.minePositionsInput.value;
        const actualMines = input.split(',').map(num => parseInt(num.trim())).filter(num => !isNaN(num));

        if (actualMines.length !== this.numberOfMines) {
            this.resultMessage.textContent = `Please enter exactly ${this.numberOfMines} mine positions.`;
            return;
        }

        this.patterns.push(actualMines);
        this.resultMessage.textContent = 'Pattern learned. Generating new prediction...';
        this.mineInput.style.display = 'none';
        this.minePositionsInput.value = '';

        setTimeout(() => {
            this.startPrediction();
        }, 1500);
    }

    updatePatternStats(actualMines, accuracy) {
        // Update frequency statistics with accuracy weight
        actualMines.forEach(pos => {
            const currentFreq = this.patternStats.frequencies.get(pos) || 0;
            this.patternStats.frequencies.set(
                pos,
                currentFreq + (accuracy / 100) // Weight by accuracy
            );
        });

        // Update sequence statistics
        const sortedMines = [...actualMines].sort((a, b) => a - b);
        for (let i = 0; i < sortedMines.length - 1; i++) {
            const sequence = sortedMines.slice(i, i + 2).join(',');
            const currentSeqFreq = this.patternStats.sequences.get(sequence) || 0;
            this.patternStats.sequences.set(
                sequence,
                currentSeqFreq + (accuracy / 100)
            );
        }

        // Update cluster statistics
        const clusters = this.findClusters(actualMines);
        clusters.forEach(cluster => {
            const clusterKey = cluster.sort().join(',');
            const currentClusterFreq = this.patternStats.clusters.get(clusterKey) || 0;
            this.patternStats.clusters.set(
                clusterKey,
                currentClusterFreq + (accuracy / 100)
            );
        });

        // Update success rate with accuracy consideration
        const patternKey = actualMines.sort().join(',');
        const currentRate = this.patternStats.successRate.get(patternKey) || 0;
        this.patternStats.successRate.set(
            patternKey,
            currentRate + (accuracy / 100)
        );
    }

    updatePatternInfo() {
        const info = [
            `Patterns learned: ${this.patterns.length}`,
            `Successful patterns: ${this.successfulPatterns.size}`,
            `Current algorithm: ${this.currentAlgorithm}`,
            `Number of mines: ${this.numberOfMines}`,
            `Algorithm success rates:`,
            ...Array.from(this.algorithmSuccessRates.entries())
            .map(([algo, rate]) => `  ${algo}: ${Math.round(rate * 100)}%`),
            `Last prediction accuracy: ${this.getLastPredictionAccuracy()}%`
        ].join('\n');

        this.patternInfo.innerHTML = info.replace(/\n/g, '<br>');
    }

    calculateOverallSuccessRate() {
        if (this.predictionHistory.length === 0) return 0;

        const successfulPredictions = this.predictionHistory.filter(entry => {
            return this.areArraysEqual(entry.prediction, entry.actual);
        }).length;

        return Math.round((successfulPredictions / this.predictionHistory.length) * 100);
    }

    getMostCommonPosition() {
        let maxFreq = 0;
        let mostCommon = null;

        this.patternStats.frequencies.forEach((freq, pos) => {
            if (freq > maxFreq) {
                maxFreq = freq;
                mostCommon = pos;
            }
        });

        return mostCommon !== null ? `Position ${mostCommon}` : 'None';
    }

    calculatePatternConfidence() {
        if (this.patterns.length === 0) return 0;

        const currentPatternKey = this.predictedMines.sort().join(',');
        const successRate = this.patternStats.successRate.get(currentPatternKey) || 0;
        const totalUses = this.patterns.filter(p =>
            p.sort().join(',') === currentPatternKey
        ).length;

        return totalUses > 0 ? Math.round((successRate / totalUses) * 100) : 0;
    }

    getLastPredictionAccuracy() {
        if (this.predictionHistory.length === 0) return 0;
        const lastPrediction = this.predictionHistory[this.predictionHistory.length - 1];
        return Math.round(lastPrediction.accuracy);
    }

    getLastChangesCount() {
        if (this.predictionHistory.length === 0) return 'None';
        const lastPrediction = this.predictionHistory[this.predictionHistory.length - 1];
        return lastPrediction.changedPositions > 0 ?
            `${lastPrediction.changedPositions} position${lastPrediction.changedPositions > 1 ? 's' : ''}` :
            'No changes';
    }

    areArraysEqual(arr1, arr2) {
        if (arr1.length !== arr2.length) return false;
        const sorted1 = [...arr1].sort();
        const sorted2 = [...arr2].sort();
        return sorted1.every((val, idx) => val === sorted2[idx]);
    }

    resetPrediction() {
        this.predictionActive = false;
        this.startButton.disabled = false;
        this.winButton.disabled = true;
        this.loseButton.disabled = true;
    }

    getNextPrediction() {
        // Try to use a variation of a successful pattern
        const mostSuccessfulPattern = this.getMostSuccessfulPattern();
        if (mostSuccessfulPattern) {
            const patternData = this.successfulPatterns.get(mostSuccessfulPattern);
            if (patternData.variations.length > 0) {
                // Randomly select a variation
                return patternData.variations[
                    Math.floor(Math.random() * patternData.variations.length)
                ];
            }
        }

        // Fall back to algorithm-based prediction if no variations available
        return this.patternAlgorithms[this.currentAlgorithm]();
    }

    startAutoPlay() {
        if (this.autoPlayRounds <= 0) {
            this.showMessage('Please select number of rounds');
            return;
        }

        this.currentRound = 0;
        this.autoPlayResults = [];
        this.roundGrids = [];
        this.roundPredictions = [];
        this.isAutoPlayMode = true;
        this.isBettingPhase = true;

        // Create container for round grids
        this.createRoundGridsContainer();

        // Start betting phase
        this.startBettingPhase();
    }

    createRoundGridsContainer() {
        // Remove existing container if any
        const existingContainer = document.getElementById('roundGridsContainer');
        if (existingContainer) {
            existingContainer.remove();
        }

        // Create new container
        const container = document.createElement('div');
        container.id = 'roundGridsContainer';
        container.className = 'round-grids-container';

        // Create grid for each round
        for (let i = 0; i < this.autoPlayRounds; i++) {
            const roundGrid = document.createElement('div');
            roundGrid.className = 'round-grid';
            roundGrid.innerHTML = `
                <h3>Round ${i + 1}</h3>
                <div class="grid-container" id="roundGrid${i}"></div>
                <div class="round-result" id="roundResult${i}"></div>
            `;
            container.appendChild(roundGrid);
        }

        // Add container to the game board
        this.gameGrid.parentNode.insertBefore(container, this.gameGrid.nextSibling);
    }

    startBettingPhase() {
        // Create betting grid
        const bettingGrid = document.createElement('div');
        bettingGrid.id = 'bettingGrid';
        bettingGrid.className = 'betting-grid';
        bettingGrid.innerHTML = `
            <h3>Select Your Bet Positions</h3>
            <div class="grid-container" id="bettingGridContainer"></div>
            <div class="betting-controls">
                <button id="confirmBets" class="confirm-btn">Confirm Bets</button>
                <button id="clearBets" class="clear-btn">Clear Bets</button>
            </div>
        `;

        // Remove existing betting grid if any
        const existingGrid = document.getElementById('bettingGrid');
        if (existingGrid) {
            existingGrid.remove();
        }

        // Add betting grid to the container
        this.gameGrid.parentNode.insertBefore(bettingGrid, this.gameGrid.nextSibling);

        // Create betting grid cells
        const gridContainer = document.getElementById('bettingGridContainer');
        for (let i = 0; i < this.gridSize * this.gridSize; i++) {
            const cell = document.createElement('div');
            cell.className = 'grid-cell';
            cell.dataset.index = i;
            cell.addEventListener('click', (e) => this.handleBetSelection(e));
            gridContainer.appendChild(cell);
        }

        // Add event listeners for control buttons
        document.getElementById('confirmBets').addEventListener('click', () => this.confirmBets());
        document.getElementById('clearBets').addEventListener('click', () => this.clearBets());
    }

    handleBetSelection(event) {
        const cell = event.target;
        const index = parseInt(cell.dataset.index);

        if (cell.classList.contains('bet')) {
            cell.classList.remove('bet');
            this.userBets.delete(index);
        } else {
            cell.classList.add('bet');
            this.userBets.add(index);
        }
    }

    confirmBets() {
        if (this.userBets.size === 0) {
            this.showMessage('Please select at least one position to bet');
            return;
        }

        // Hide betting grid
        const bettingGrid = document.getElementById('bettingGrid');
        if (bettingGrid) {
            bettingGrid.style.display = 'none';
        }

        this.isBettingPhase = false;
        this.startNextRound();
    }

    clearBets() {
        this.userBets.clear();
        document.querySelectorAll('#bettingGridContainer .grid-cell').forEach(cell => {
            cell.classList.remove('bet');
        });
    }

    startNextRound() {
        if (this.currentRound >= this.autoPlayRounds) {
            this.finishAutoPlay();
            return;
        }

        // Generate prediction for current round
        const prediction = this.patternAlgorithms[this.currentAlgorithm]();
        this.roundPredictions[this.currentRound] = prediction;

        // Display prediction in the current round's grid
        this.displayRoundPrediction(prediction);

        // Add result buttons for the current round
        this.addRoundResultButtons(this.currentRound);

        // Update round counter
        this.currentRound++;
    }

    displayRoundPrediction(prediction) {
        const roundGrid = document.getElementById(`roundGrid${this.currentRound}`);
        if (!roundGrid) return;

        // Clear existing grid
        roundGrid.innerHTML = '';

        // Create 5x5 grid
        for (let i = 0; i < this.gridSize * this.gridSize; i++) {
            const cell = document.createElement('div');
            cell.className = 'grid-cell';

            // Add classes based on prediction and user bet
            if (prediction.includes(i)) {
                cell.classList.add('mine');
            }
            if (this.userBets.has(i)) {
                cell.classList.add('bet');
            }

            roundGrid.appendChild(cell);
        }
    }

    addRoundResultButtons(roundIndex) {
        const roundResult = document.getElementById(`roundResult${roundIndex}`);
        if (!roundResult) return;

        // Clear existing content
        roundResult.innerHTML = '';

        // Create result buttons
        const winButton = document.createElement('button');
        winButton.className = 'result-btn win-btn';
        winButton.textContent = 'Win';
        winButton.addEventListener('click', () => this.handleRoundResult(true));

        const loseButton = document.createElement('button');
        loseButton.className = 'result-btn lose-btn';
        loseButton.textContent = 'Lose';
        loseButton.addEventListener('click', () => this.handleRoundResult(false));

        // Add buttons to result div
        roundResult.appendChild(winButton);
        roundResult.appendChild(loseButton);
    }

    handleRoundResult(isWin) {
        const roundIndex = this.currentRound - 1;
        const roundResult = document.getElementById(`roundResult${roundIndex}`);
        if (roundResult) {
            // Remove result buttons
            roundResult.innerHTML = '';

            // Show result
            const resultText = document.createElement('div');
            resultText.className = `result-text ${isWin ? 'win' : 'lose'}`;
            resultText.textContent = isWin ? 'Win' : 'Lose';
            roundResult.appendChild(resultText);
        }

        // Store result with bet information
        this.autoPlayResults.push({
            round: roundIndex + 1,
            prediction: this.roundPredictions[roundIndex],
            userBets: Array.from(this.userBets),
            result: isWin
        });

        // Start next round after a short delay
        setTimeout(() => {
            this.startNextRound();
        }, 1000);
    }

    finishAutoPlay() {
        const wins = this.autoPlayResults.filter(r => r.result).length;
        const winRate = (wins / this.autoPlayRounds) * 100;

        // Analyze successful patterns
        this.analyzeSuccessfulPatterns();

        // Show completion message and continue options
        this.showCompletionOptions(winRate);
    }

    showCompletionOptions(winRate) {
        const completionDiv = document.createElement('div');
        completionDiv.className = 'completion-options';
        completionDiv.innerHTML = `
            <h3>Auto Play Complete!</h3>
            <p>Win Rate: ${Math.round(winRate)}%</p>
            <div class="completion-buttons">
                <button id="playMoreBtn" class="continue-btn">Play More Rounds</button>
                <button id="resetBtn" class="reset-btn">Reset</button>
            </div>
        `;

        // Remove any existing completion options
        const existingOptions = document.querySelector('.completion-options');
        if (existingOptions) {
            existingOptions.remove();
        }

        // Add completion options to the game board
        this.gameGrid.parentNode.insertBefore(completionDiv, this.gameGrid.nextSibling);

        // Add event listeners for the buttons
        document.getElementById('playMoreBtn').addEventListener('click', () => this.startNewRoundSet());
        document.getElementById('resetBtn').addEventListener('click', () => this.resetSystem());
    }

    startNewRoundSet() {
        // Clear previous round results
        this.clearRoundResults();

        // Reset round counter
        this.currentRound = 0;
        this.autoPlayResults = [];
        this.roundGrids = [];
        this.roundPredictions = [];

        // Start new betting phase
        this.isBettingPhase = true;
        this.startBettingPhase();
    }

    clearRoundResults() {
        // Remove all round grids
        const roundGridsContainer = document.getElementById('roundGridsContainer');
        if (roundGridsContainer) {
            roundGridsContainer.remove();
        }

        // Remove completion options
        const completionOptions = document.querySelector('.completion-options');
        if (completionOptions) {
            completionOptions.remove();
        }

        // Clear result message
        this.resultMessage.textContent = '';
        this.resultMessage.className = 'result-message';
    }

    resetSystem() {
        // Clear all data
        this.clearRoundResults();
        this.userBets.clear();
        this.autoPlayResults = [];
        this.roundGrids = [];
        this.roundPredictions = [];
        this.currentRound = 0;
        this.isAutoPlayMode = false;
        this.isBettingPhase = false;

        // Reset UI elements
        this.startButton.disabled = false;
        this.startButton.textContent = 'Start Prediction';

        // Hide round selector
        const roundSelector = document.getElementById('roundSelector');
        if (roundSelector) {
            roundSelector.style.display = 'none';
        }

        // Reset mode buttons
        this.modeButtons.forEach(btn => {
            btn.classList.remove('active');
            if (btn.id === 'regularMode') {
                btn.classList.add('active');
            }
        });

        // Reset round buttons
        this.roundButtons.forEach(btn => {
            btn.classList.remove('active');
        });

        // Show reset message
        this.showMessage('System has been reset');
    }

    showMessage(message) {
        const messageDiv = document.createElement('div');
        messageDiv.className = 'message';
        messageDiv.textContent = message;

        // Remove any existing message
        const existingMessage = document.querySelector('.message');
        if (existingMessage) {
            existingMessage.remove();
        }

        // Add new message
        this.gameGrid.parentNode.insertBefore(messageDiv, this.gameGrid.nextSibling);

        // Remove message after 2 seconds
        setTimeout(() => {
            messageDiv.remove();
        }, 2000);
    }

    analyzeSuccessfulPatterns() {
        // Analyze patterns from successful rounds
        const successfulRounds = this.autoPlayResults.filter(r => r.result);

        successfulRounds.forEach(round => {
            // Store the pattern that led to success
            this.storeSuccessfulPattern(round.prediction);

            // Update pattern statistics based on user bets
            this.updatePatternStats(round.prediction, 100, round.userBets);
        });
    }
}

// Initialize the predictor when the page loads
document.addEventListener('DOMContentLoaded', () => {
    const predictor = new GemsAndMinesPredictor();
});