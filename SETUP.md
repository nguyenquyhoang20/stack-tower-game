# Maze Runner - Super Game Application Project

A classic maze puzzle game built with Cocos Creator 3.x.

## Quick Start (Test Immediately)
Open `index.html` in any browser to play instantly without any setup.

## Cocos Creator Setup

### Prerequisites
- Download Cocos Creator 3.8+ from https://www.cocos.com/en/creator

### Steps
1. Open Cocos Creator
2. Click **Open Project** → browse to `maze-game/` folder
3. In the **Assets** panel, create a new **Scene**:
   - Right-click `assets/Scenes` → Create → Scene → name it `MainScene`
4. In the **Hierarchy** panel:
   - Delete the default "Node" (keep Canvas)
   - Right-click **Canvas** → Create Empty Node → name it `GameController`
5. With `GameController` selected, in the **Inspector** panel:
   - Click **Add Component** → search for and select `GameController`
   - (The script is in `assets/Scripts/GameController.ts`)
6. Save the scene: `Ctrl+S`
7. Open **Project → Project Settings → Main Scene** → select `MainScene`
8. Click the **Play** button (top-center) to test

### Build & Deploy
- **Web**: `Project → Build → Web Desktop/Mobile → Build`
- **Android**: `Project → Build → Android → Build`
- **iOS**: `Project → Build → iOS → Build`

## Game Features
- Infinite levels with increasing difficulty (5×5 → 15×15)
- Auto-generated mazes (DFS algorithm - different every time)
- Keyboard arrows / WASD / Swipe / D-pad controls
- Timer & move counter
- Hint system (shows solution path for 3s)
- Smooth player animation
- Level progression

## Ad Monetization Integration Points
The following hooks are ready for ad SDK integration:
- **Rewarded Video**: `showHint()` - player watches ad to see the solution path
- **Interstitial**: `onWin()` - show fullscreen ad between levels
- **Banner**: UI area at the bottom is reserved for banner ads

## Project Structure
```
maze-game/
├── index.html              # Standalone HTML5 version (test immediately)
├── project.json             # Cocos Creator project config
├── settings/
│   └── packages.json
└── assets/
    └── Scripts/
        ├── MazeGenerator.ts    # Maze generation & solving (DFS + BFS)
        ├── MazeGenerator.ts.meta
        ├── GameController.ts   # Main game logic, UI, input, rendering
        └── GameController.ts.meta
```
