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
        this.mineCountSelected = false; // Add this new property
        this.patternWeights = new Map(); // Store pattern weights
        this.confidenceThreshold = 0.7; // Minimum confidence for predictions

        // Add new properties for advanced prediction
        this.patternDatabase = new Map(); // Store all observed patterns
        this.probabilityMatrix = Array(25).fill().map(() => Array(25).fill(0)); // 5x5 grid probability matrix
        this.patternConfidence = new Map(); // Store confidence scores for patterns
        this.learningRate = 0.1; // Rate at which the system learns from new data
        this.minConfidenceThreshold = 0.8; // Minimum confidence for predictions
        this.patternMemory = []; // Store recent patterns for quick access
        this.successfulPredictions = new Map(); // Store successful predictions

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
    }

    attachEventListeners() {
        this.startButton.addEventListener('click', () => this.startPrediction());
        this.winButton.addEventListener('click', () => {
            if (!this.predictionActive) {
                this.showWarning('Please start a prediction first');
                return;
            }
            this.handleWin();
        });
        this.loseButton.addEventListener('click', () => {
            if (!this.predictionActive) {
                this.showWarning('Please start a prediction first');
                return;
            }
            this.handleLose();
        });
        this.submitMinesButton.addEventListener('click', () => this.submitActualMines());
        this.mineButtons.forEach(btn => {
            btn.addEventListener('click', (e) => this.setMineCount(e));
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
        this.mineCountSelected = true; // Set to true when mine count is selected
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

    startPrediction() {
        if (!this.mineCountSelected) {
            this.showWarning('Please select number of mines first');
            return;
        }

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
        this.analyzeAdvancedPatterns(this.predictedMines);
        this.storeSuccessfulPattern(this.predictedMines);

        // Update success rates
        const patternKey = this.predictedMines.sort().join(',');
        const patternData = this.patternDatabase.get(patternKey);
        if (patternData) {
            patternData.success++;
            this.calculatePatternConfidence(this.predictedMines);
        }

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
        // Learn from the actual mine positions
        this.analyzeAdvancedPatterns(this.selectedMines);

        // Update probability matrix with negative reinforcement
        this.updateProbabilityMatrixWithFailure(this.predictedMines);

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

    showWarning(message) {
        const warningDiv = document.createElement('div');
        warningDiv.className = 'warning-message';
        warningDiv.textContent = message;

        // Remove any existing warning
        const existingWarning = document.querySelector('.warning-message');
        if (existingWarning) {
            existingWarning.remove();
        }

        // Add new warning
        this.gameGrid.parentNode.insertBefore(warningDiv, this.gameGrid.nextSibling);

        // Remove warning after 2 seconds
        setTimeout(() => {
            warningDiv.remove();
        }, 2000);
    }

    // Add new method for pattern weight analysis
    analyzePatternWeights() {
        const recentPatterns = this.getRecentPatterns(10);
        const weights = new Map();

        recentPatterns.forEach(pattern => {
            const key = pattern.join('');
            const weight = weights.get(key) || 0;
            weights.set(key, weight + 1);
        });

        this.patternWeights = weights;
    }

    // Enhanced pattern matching
    findMatchingPatterns(currentPattern) {
        const matches = [];
        const patternStr = currentPattern.join('');

        // Check for exact matches with weights
        for (const [pattern, weight] of this.patternWeights) {
            if (pattern.startsWith(patternStr)) {
                matches.push({
                    pattern: pattern.split('').map(Number),
                    weight: weight,
                    confidence: weight / this.patternWeights.size
                });
            }
        }

        // Sort by confidence
        return matches.sort((a, b) => b.confidence - a.confidence);
    }

    // Enhanced prediction method
    predictNextMines() {
        if (this.patterns.length < 3) {
            return this.generateInitialPrediction();
        }

        const predictions = this.generatePredictions();
        const bestPrediction = this.selectBestPrediction(predictions);

        if (bestPrediction.confidence >= this.minConfidenceThreshold) {
            return bestPrediction;
        }

        return this.generateFallbackPrediction();
    }

    generatePredictions() {
        const predictions = [];

        // Generate predictions based on pattern database
        this.patternDatabase.forEach((data, patternKey) => {
            if (data.confidence >= this.minConfidenceThreshold) {
                const pattern = patternKey.split(',').map(Number);
                predictions.push({
                    mines: pattern,
                    confidence: data.confidence,
                    source: 'pattern_database'
                });
            }
        });

        // Generate predictions based on probability matrix
        const probabilityBasedPrediction = this.generateProbabilityBasedPrediction();
        if (probabilityBasedPrediction) {
            predictions.push(probabilityBasedPrediction);
        }

        return predictions;
    }

    generateProbabilityBasedPrediction() {
        const probabilities = [];

        // Calculate probabilities for each cell
        for (let i = 0; i < this.gridSize * this.gridSize; i++) {
            const row = Math.floor(i / this.gridSize);
            const col = i % this.gridSize;
            probabilities.push({
                position: i,
                probability: this.probabilityMatrix[row][col]
            });
        }

        // Sort by probability and select top positions
        probabilities.sort((a, b) => b.probability - a.probability);
        const selectedPositions = probabilities
            .slice(0, this.numberOfMines)
            .map(p => p.position);

        return {
            mines: selectedPositions,
            confidence: this.calculateProbabilityConfidence(probabilities),
            source: 'probability_matrix'
        };
    }

    calculateProbabilityConfidence(probabilities) {
        const selectedProbs = probabilities
            .slice(0, this.numberOfMines)
            .map(p => p.probability);

        return selectedProbs.reduce((sum, prob) => sum + prob, 0) / this.numberOfMines;
    }

    selectBestPrediction(predictions) {
        if (predictions.length === 0) {
            return this.generateFallbackPrediction();
        }

        // Sort predictions by confidence
        predictions.sort((a, b) => b.confidence - a.confidence);

        // Apply additional filters
        const filteredPredictions = predictions.filter(pred =>
            this.isValidPrediction(pred.mines) &&
            this.hasMinimumConfidence(pred.confidence)
        );

        return filteredPredictions[0] || this.generateFallbackPrediction();
    }

    isValidPrediction(mines) {
        // Check if prediction follows known patterns
        const patternKey = mines.sort().join(',');
        return this.patternDatabase.has(patternKey) ||
            this.isValidVariation(mines);
    }

    isValidVariation(mines) {
        // Check if prediction is a valid variation of known patterns
        return Array.from(this.patternDatabase.values())
            .some(data => Array.from(data.variations)
                .some(variation => this.areArraysEqual(
                    variation.split(',').map(Number),
                    mines
                ))
            );
    }

    hasMinimumConfidence(confidence) {
        return confidence >= this.minConfidenceThreshold;
    }

    generateFallbackPrediction() {
        // Use hybrid approach when no confident predictions are available
        const hybridPrediction = {
            mines: this.generateHybridPattern(),
            confidence: 0.5,
            source: 'hybrid'
        };

        return hybridPrediction;
    }

    updateProbabilityMatrixWithFailure(predictedMines) {
        predictedMines.forEach(pos => {
            const row = Math.floor(pos / this.gridSize);
            const col = pos % this.gridSize;
            this.probabilityMatrix[row][col] -= this.learningRate;
        });
    }

    // Add new method for advanced pattern analysis
    analyzeAdvancedPatterns(actualMines) {
        // Update probability matrix
        this.updateProbabilityMatrix(actualMines);

        // Update pattern database
        this.updatePatternDatabase(actualMines);

        // Calculate pattern confidence
        this.calculatePatternConfidence(actualMines);

        // Update pattern memory
        this.updatePatternMemory(actualMines);
    }

    updateProbabilityMatrix(mines) {
        // Update probabilities based on actual mine positions
        mines.forEach(pos => {
            const row = Math.floor(pos / this.gridSize);
            const col = pos % this.gridSize;

            // Update probabilities for adjacent cells
            for (let i = -1; i <= 1; i++) {
                for (let j = -1; j <= 1; j++) {
                    const newRow = row + i;
                    const newCol = col + j;

                    if (newRow >= 0 && newRow < this.gridSize &&
                        newCol >= 0 && newCol < this.gridSize) {
                        const index = newRow * this.gridSize + newCol;
                        this.probabilityMatrix[row][col] += this.learningRate;
                    }
                }
            }
        });
    }

    updatePatternDatabase(mines) {
        const patternKey = mines.sort().join(',');
        const patternData = this.patternDatabase.get(patternKey) || {
            count: 0,
            success: 0,
            variations: new Set(),
            lastSeen: Date.now()
        };

        patternData.count++;
        patternData.lastSeen = Date.now();

        // Generate and store variations
        const variations = this.generatePatternVariations(mines);
        variations.forEach(variation => {
            patternData.variations.add(variation.join(','));
        });

        this.patternDatabase.set(patternKey, patternData);
    }

    calculatePatternConfidence(mines) {
        const patternKey = mines.sort().join(',');
        const patternData = this.patternDatabase.get(patternKey);

        if (patternData) {
            const timeWeight = this.calculateTimeWeight(patternData.lastSeen);
            const frequencyWeight = patternData.count / this.patterns.length;
            const successWeight = patternData.success / patternData.count;

            const confidence = (timeWeight * 0.3 + frequencyWeight * 0.4 + successWeight * 0.3);
            this.patternConfidence.set(patternKey, confidence);
        }
    }

    calculateTimeWeight(lastSeen) {
        const now = Date.now();
        const hoursSinceLastSeen = (now - lastSeen) / (1000 * 60 * 60);
        return Math.exp(-hoursSinceLastSeen / 24); // Exponential decay over 24 hours
    }

    // Update the handleLose method to include learning from failures
    handleLose() {
        // Learn from the actual mine positions
        this.analyzeAdvancedPatterns(this.selectedMines);

        // Update probability matrix with negative reinforcement
        this.updateProbabilityMatrixWithFailure(this.predictedMines);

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

    updateProbabilityMatrixWithFailure(predictedMines) {
        predictedMines.forEach(pos => {
            const row = Math.floor(pos / this.gridSize);
            const col = pos % this.gridSize;
            this.probabilityMatrix[row][col] -= this.learningRate;
        });
    }

    // Update the handleWin method to include advanced pattern analysis
    handleWin() {
        this.analyzeAdvancedPatterns(this.predictedMines);
        this.storeSuccessfulPattern(this.predictedMines);

        // Update success rates
        const patternKey = this.predictedMines.sort().join(',');
        const patternData = this.patternDatabase.get(patternKey);
        if (patternData) {
            patternData.success++;
            this.calculatePatternConfidence(this.predictedMines);
        }

        this.resultMessage.textContent = 'Prediction Successful! Generating variations...';
        this.resultMessage.className = 'result-message win';

        // Generate and display variations
        this.generateAndDisplayVariations();

        setTimeout(() => {
            this.startPrediction();
        }, 2000);
    }
}

// Initialize the predictor when the page loads
document.addEventListener('DOMContentLoaded', () => {
    const predictor = new GemsAndMinesPredictor();
});