# Gems & Mines Predictor

A simulation system that predicts mine positions in a 5x5 grid game, similar to the "Gems & Mines" casino game. This system is created for educational purposes to demonstrate pattern recognition and prediction algorithms.

## Table of Contents
- [Features](#features)
- [Technical Details](#technical-details)
- [Setup Instructions](#setup-instructions)
- [Usage Guide](#usage-guide)
- [System Architecture](#system-architecture)
- [Learning System](#learning-system)
- [Contributing](#contributing)
- [License](#license)

## Features

### Regular Mode
- **Mine Count Selection**: Choose between 2 to 20 mines
- **Pattern Prediction**: System predicts mine positions using various algorithms
- **Pattern Learning**: Learns from successful and failed predictions
- **Adaptive Algorithms**: 
  - Random pattern generation
  - Cluster-based patterns
  - Sequence-based patterns
  - Hybrid pattern combinations

### Auto Play Mode
- **Round Selection**: Choose between 5, 10, or 25 rounds
- **Betting System**: 
  - Select bet positions before each round
  - Visual feedback for selected positions
  - Clear indication of safe zones
- **Round Management**:
  - Multiple round display
  - Individual round results
  - Win/Lose tracking
  - Overall win rate calculation

### Pattern Learning System
- **Success Tracking**: Records successful patterns
- **Pattern Variations**: Generates variations of successful patterns
- **Adaptive Learning**: Improves predictions based on user feedback
- **Pattern Analysis**:
  - Position frequency analysis
  - Cluster detection
  - Sequence recognition
  - Success rate tracking

### User Interface
- **Interactive Grid**: 5x5 grid display
- **Visual Feedback**:
  - Mine positions (red)
  - Bet positions (blue)
  - Win/Lose indicators
- **Mode Selection**: Toggle between Regular and Auto Play modes
- **Round Management**: Easy navigation between rounds
- **Result Display**: Clear win/lose indicators and statistics

## Technical Details

### Pattern Generation Algorithms
1. **Random Pattern**:
   - Basic random mine placement
   - Used as fallback algorithm
   - Ensures unpredictable patterns

2. **Cluster Pattern**:
   - Groups mines in adjacent positions
   - Creates natural-looking clusters
   - Considers grid boundaries
   - Maintains minimum distance between clusters

3. **Sequence Pattern**:
   - Places mines in sequential order
   - Creates linear patterns
   - Supports multiple sequence types
   - Adapts to grid constraints

4. **Hybrid Pattern**:
   - Combines multiple pattern types
   - Adapts based on success rates
   - Balances between different approaches
   - Optimizes for success probability

### Learning System
- **Pattern Storage**: Maintains database of successful patterns
- **Variation Generation**:
  - Shifted patterns (moves pattern in different directions)
  - Mirrored patterns (horizontal and vertical reflections)
  - Rotated patterns (90-degree rotations)
- **Success Rate Tracking**: Weights patterns based on success
- **Pattern Evolution**: Adapts patterns based on user feedback

## Setup Instructions

1. **Prerequisites**:
   - Modern web browser (Chrome, Firefox, Safari, Edge)
   - JavaScript enabled
   - Local server for development

2. **Installation**:
   ```bash
   # Clone the repository
   git clone [repository-url]

   # Navigate to project directory
   cd gems-mines-predictor

   # Open index.html in your browser
   ```

3. **Development Setup**:
   - Use a local server (e.g., Live Server in VS Code)
   - Ensure all files are in the same directory
   - Check browser console for any errors

## Usage Guide

### Regular Mode
1. **Starting a Prediction**:
   - Select number of mines (2-20)
   - Click "Start Prediction"
   - View predicted mine positions
   - Verify results

2. **Pattern Learning**:
   - System learns from each prediction
   - Adapts algorithms based on success
   - Stores successful patterns
   - Generates variations

### Auto Play Mode
1. **Setting Up**:
   - Select number of rounds (5, 10, 25)
   - Choose number of mines
   - Place initial bets

2. **Round Management**:
   - View predictions for each round
   - Track results
   - Continue or reset
   - Analyze win rate

3. **Pattern Analysis**:
   - View successful patterns
   - Check pattern variations
   - Monitor success rates
   - Track algorithm performance

## System Architecture

### Frontend Components
- **Grid System**: 5x5 interactive grid
- **Control Panel**: Mode selection and settings
- **Result Display**: Win/lose indicators
- **Statistics Panel**: Performance metrics

### Backend Logic
- **Pattern Generator**: Creates mine patterns
- **Learning System**: Adapts based on results
- **Algorithm Manager**: Handles different algorithms
- **Data Storage**: Maintains pattern history

### Data Flow
1. User input → Pattern generation
2. Pattern display → User feedback
3. Feedback → Pattern learning
4. Learning → Improved predictions

## Learning System

### Pattern Recognition
- **Position Analysis**: Tracks mine positions
- **Cluster Detection**: Identifies mine groups
- **Sequence Analysis**: Finds patterns in placement
- **Success Tracking**: Records successful patterns

### Pattern Evolution
- **Variation Generation**: Creates pattern variations
- **Success Weighting**: Prioritizes successful patterns
- **Algorithm Adaptation**: Adjusts based on results
- **Pattern Combination**: Merges successful patterns

### Performance Metrics
- **Win Rate**: Overall success rate
- **Pattern Success**: Individual pattern performance
- **Algorithm Success**: Algorithm effectiveness
- **Learning Progress**: System improvement over time

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## License

This project is created for educational purposes only. All rights reserved.

## Note
This system is created for educational purposes only. It demonstrates pattern recognition, prediction algorithms, and machine learning concepts in a game-like environment. The system is not intended for actual gambling or casino use.
