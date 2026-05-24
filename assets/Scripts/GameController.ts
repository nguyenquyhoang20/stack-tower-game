import {
    _decorator, Component, Node, Graphics, Color, input, Input, KeyCode,
    Label, v3, UITransform, Canvas, EventKeyboard, EventTouch,
    Vec2, Vec3, tween, game
} from 'cc';
import { MazeGenerator } from './MazeGenerator';
const { ccclass } = _decorator;

type Direction = 'up' | 'down' | 'left' | 'right';

const DIR_VECTORS: Record<Direction, { dr: number; dc: number }> = {
    up: { dr: 1, dc: 0 },
    down: { dr: -1, dc: 0 },
    left: { dr: 0, dc: -1 },
    right: { dr: 0, dc: 1 },
};

const WALL_KEY: Record<Direction, string> = {
    up: 'top', down: 'bottom', left: 'left', right: 'right',
};

@ccclass('GameController')
export class GameController extends Component {
    private mazeGraphics: Graphics;
    private playerGraphics: Graphics;
    private hintGraphics: Graphics;
    private monsterGraphics: Graphics;
    private winOverlay: Node;
    private loseOverlay: Node;

    private lblLevel: Label;
    private lblMoves: Label;
    private lblTimer: Label;

    private maze: MazeGenerator;
    private currentLevel = 1;
    private playerRow = 0;
    private playerCol = 0;
    private monsterRow = 0;
    private monsterCol = 0;
    private moves = 0;
    private moveCounter = 0;
    private elapsedTime = 0;
    private isPlaying = false;
    private isWon = false;
    private isLost = false;
    private isMoving = false;
    private cellSize = 40;
    private mazeOriginX = 0;
    private mazeOriginY = 0;
    private screenW = 0;
    private screenH = 0;

    private touchStartPos = new Vec2();
    private hintPath: { row: number; col: number }[] = [];
    private startEndLabels: Node[] = [];

    onLoad() {
        const canvas = this.node.scene!.getComponentInChildren(Canvas);
        if (canvas) {
            const t = canvas.node.getComponent(UITransform);
            if (t) { this.screenW = t.width; this.screenH = t.height; }
        }
        if (this.screenW === 0) {
            this.screenW = game.canvas!.width;
            this.screenH = game.canvas!.height;
        }
        if (this.screenW === 0) { this.screenW = 960; this.screenH = 640; }

        this.createNodes();
        this.createUI();
        this.setupInput();
    }

    start() {
        this.startLevel(this.currentLevel);
    }

    update(dt: number) {
        if (this.isPlaying && !this.isWon && !this.isLost) {
            this.elapsedTime += dt;
            this.updateUI();
        }
    }

    private createNodes() {
        this.mazeGraphics = this.createGraphicsNode('MazeGraphics');
        this.hintGraphics = this.createGraphicsNode('HintGraphics');
        this.monsterGraphics = this.createGraphicsNode('MonsterGraphics');
        this.playerGraphics = this.createGraphicsNode('PlayerGraphics');
    }

    private createGraphicsNode(name: string): Graphics {
        const n = new Node(name);
        n.setParent(this.node);
        return n.addComponent(Graphics);
    }

    private setupInput() {
        input.on(Input.EventType.KEY_DOWN, (e: EventKeyboard) => {
            if (this.isMoving || !this.isPlaying || this.isWon || this.isLost) return;
            switch (e.keyCode) {
                case KeyCode.ARROW_UP: case KeyCode.KEY_W: this.movePlayer('up'); break;
                case KeyCode.ARROW_DOWN: case KeyCode.KEY_S: this.movePlayer('down'); break;
                case KeyCode.ARROW_LEFT: case KeyCode.KEY_A: this.movePlayer('left'); break;
                case KeyCode.ARROW_RIGHT: case KeyCode.KEY_D: this.movePlayer('right'); break;
            }
        });

        this.node.on(Node.EventType.TOUCH_START, (e: EventTouch) => {
            this.touchStartPos = e.getUILocation();
        });
        this.node.on(Node.EventType.TOUCH_END, (e: EventTouch) => {
            if (this.isMoving || !this.isPlaying || this.isWon || this.isLost) return;
            const end = e.getUILocation();
            const dx = end.x - this.touchStartPos.x;
            const dy = end.y - this.touchStartPos.y;
            const th = 20;
            if (Math.abs(dx) < th && Math.abs(dy) < th) return;
            if (Math.abs(dx) > Math.abs(dy)) {
                this.movePlayer(dx > 0 ? 'right' : 'left');
            } else {
                this.movePlayer(dy > 0 ? 'up' : 'down');
            }
        });
    }

    private startLevel(level: number) {
        const gridSize = Math.min(5 + Math.floor((level - 1) / 2), 15);
        this.maze = new MazeGenerator(gridSize, gridSize);
        this.playerRow = 0;
        this.playerCol = 0;
        this.moves = 0;
        this.moveCounter = 0;
        this.elapsedTime = 0;
        this.isPlaying = true;
        this.isWon = false;
        this.isLost = false;
        this.currentLevel = level;
        this.hintPath = [];

        this.calcCellSize();
        this.placeMonster();
        this.drawMaze();
        this.drawPlayer();
        this.drawMonster();
        this.updateUI();
        if (this.winOverlay) this.winOverlay.active = false;
        if (this.loseOverlay) this.loseOverlay.active = false;
    }

    private placeMonster() {
        let bestR = 0, bestC = 0, bestD = 0;
        for (let r = 0; r < this.maze.rows; r++) {
            for (let c = 0; c < this.maze.cols; c++) {
                if (r === 0 && c === 0) continue;
                const d = Math.abs(r) + Math.abs(c);
                if (d > bestD) { bestD = d; bestR = r; bestC = c; }
            }
        }
        this.monsterRow = bestR;
        this.monsterCol = bestC;
    }

    private calcCellSize() {
        const usableW = this.screenW * 0.85;
        const usableH = (this.screenH - 120) * 0.85;
        const cw = Math.floor(usableW / this.maze.cols);
        const ch = Math.floor(usableH / this.maze.rows);
        this.cellSize = Math.max(20, Math.min(cw, ch, 55));

        const mazeW = this.maze.cols * this.cellSize;
        const mazeH = this.maze.rows * this.cellSize;
        this.mazeOriginX = -mazeW / 2;
        this.mazeOriginY = -mazeH / 2;
    }

    private drawMaze() {
        const g = this.mazeGraphics;
        g.clear();
        const s = this.cellSize;
        const ox = this.mazeOriginX;
        const oy = this.mazeOriginY;

        for (let r = 0; r < this.maze.rows; r++) {
            for (let c = 0; c < this.maze.cols; c++) {
                const x = ox + c * s;
                const y = oy + r * s;
                if (r === 0 && c === 0) g.fillColor = new Color(180, 230, 180);
                else if (r === this.maze.rows - 1 && c === this.maze.cols - 1) g.fillColor = new Color(245, 230, 160);
                else g.fillColor = new Color(245, 245, 245);
                g.fillRect(x, y, s, s);
            }
        }

        g.strokeColor = new Color(22, 33, 62);
        g.lineWidth = 3;
        for (let r = 0; r < this.maze.rows; r++) {
            for (let c = 0; c < this.maze.cols; c++) {
                const cell = this.maze.grid[r][c];
                const x = ox + c * s;
                const y = oy + r * s;
                if (cell.walls.top) { g.moveTo(x, y + s); g.lineTo(x + s, y + s); }
                if (cell.walls.right) { g.moveTo(x + s, y + s); g.lineTo(x + s, y); }
                if (cell.walls.bottom) { g.moveTo(x, y); g.lineTo(x + s, y); }
                if (cell.walls.left) { g.moveTo(x, y); g.lineTo(x, y + s); }
            }
        }
        g.stroke();

        this.startEndLabels.forEach(n => n.destroy());
        this.startEndLabels = [];

        const startLabel = this.makeLabel('S', 14, new Color(50, 120, 50));
        startLabel.setPosition(v3(ox + s / 2, oy + s / 2, 0));
        this.node.addChild(startLabel);
        this.startEndLabels.push(startLabel);
        const endLabel = this.makeLabel('E', 14, new Color(140, 110, 0));
        endLabel.setPosition(v3(ox + (this.maze.cols - 1) * s + s / 2, oy + (this.maze.rows - 1) * s + s / 2, 0));
        this.node.addChild(endLabel);
        this.startEndLabels.push(endLabel);
    }

    private makeLabel(text: string, size: number, color: Color): Node {
        const n = new Node('Label');
        const l = n.addComponent(Label);
        l.string = text;
        l.fontSize = size;
        l.color = color;
        return n;
    }

    private drawPlayer() {
        const g = this.playerGraphics;
        g.clear();
        g.fillColor = new Color(50, 120, 220);
        g.circle(0, 0, this.cellSize * 0.28);
        g.fill();
        const pos = this.cellCenter(this.playerRow, this.playerCol);
        this.playerGraphics.node.setPosition(pos);
    }

    private drawMonster() {
        const g = this.monsterGraphics;
        g.clear();
        const s = this.cellSize;
        g.fillColor = new Color(231, 76, 60);
        g.circle(0, 0, s * 0.32);
        g.fill();
        // Eyes
        g.fillColor = Color.WHITE;
        g.circle(-s * 0.08, s * 0.04, s * 0.07);
        g.fill();
        g.circle(s * 0.08, s * 0.04, s * 0.07);
        g.fill();
        g.fillColor = Color.BLACK;
        g.circle(-s * 0.08, s * 0.04, s * 0.035);
        g.fill();
        g.circle(s * 0.08, s * 0.04, s * 0.035);
        g.fill();
        const pos = this.cellCenter(this.monsterRow, this.monsterCol);
        this.monsterGraphics.node.setPosition(pos);
    }

    private cellCenter(row: number, col: number): Vec3 {
        return v3(
            this.mazeOriginX + col * this.cellSize + this.cellSize / 2,
            this.mazeOriginY + row * this.cellSize + this.cellSize / 2,
            0
        );
    }

    private movePlayer(dir: Direction) {
        if (this.isMoving || this.isWon || this.isLost || !this.isPlaying) return;

        const cell = this.maze.grid[this.playerRow][this.playerCol];
        const wk = WALL_KEY[dir] as 'top' | 'right' | 'bottom' | 'left';

        if (cell.walls[wk]) {
            this.bumpAnimation();
            return;
        }

        const dv = DIR_VECTORS[dir];
        const newRow = this.playerRow + dv.dr;
        const newCol = this.playerCol + dv.dc;
        if (newRow < 0 || newRow >= this.maze.rows || newCol < 0 || newCol >= this.maze.cols) return;

        this.isMoving = true;
        this.moves++;
        this.moveCounter++;
        this.playerRow = newRow;
        this.playerCol = newCol;
        this.updateUI();

        const target = this.cellCenter(newRow, newCol);
        tween(this.playerGraphics.node)
            .to(0.12, { position: v3(target.x, target.y, 0) })
            .call(() => {
                if (newRow === this.maze.rows - 1 && newCol === this.maze.cols - 1) {
                    this.onWin(); return;
                }
                const monsterSpeed = Math.max(1, 4 - Math.floor((this.currentLevel - 1) / 3));
                if (this.moveCounter % monsterSpeed === 0) {
                    this.moveMonster();
                }
                this.isMoving = false;
            })
            .start();
    }

    private moveMonster() {
        if (this.isWon || this.isLost) return;
        const path = this.maze.solveMaze(this.monsterRow, this.monsterCol, this.playerRow, this.playerCol);
        if (path.length < 2) return;
        this.monsterRow = path[1].row;
        this.monsterCol = path[1].col;
        this.drawMonster();
        if (this.monsterRow === this.playerRow && this.monsterCol === this.playerCol) {
            this.onLose();
        }
    }

    private bumpAnimation() {
        const orig = this.playerGraphics.node.position.clone();
        tween(this.playerGraphics.node)
            .to(0.05, { position: v3(orig.x + 5, orig.y, 0) })
            .to(0.05, { position: v3(orig.x - 5, orig.y, 0) })
            .to(0.05, { position: orig })
            .start();
    }

    private onWin() {
        this.isWon = true;
        this.isPlaying = false;
        this.showOverlay('win');
    }

    private onLose() {
        this.isLost = true;
        this.isPlaying = false;
        this.showOverlay('lose');
    }

    private showOverlay(type: 'win' | 'lose') {
        const isWin = type === 'win';
        const overlay = this.winOverlay || this.createOverlay();
        overlay.active = true;
        const labels = overlay.getComponentsInChildren(Label);
        if (labels.length >= 2) {
            labels[0].string = isWin ? `Level ${this.currentLevel} Complete!` : 'Caught by Monster!';
            labels[1].string = isWin ? `Moves: ${this.moves}  |  Time: ${this.formatTime(this.elapsedTime)}` : 'Try again!';
        }
    }

    private createOverlay(): Node {
        const overlay = new Node('Overlay');
        overlay.setParent(this.node);
        this.winOverlay = overlay;

        const bg = new Node('Bg');
        bg.setParent(overlay);
        const bgG = bg.addComponent(Graphics);
        bgG.fillColor = new Color(0, 0, 0, 180);
        bgG.fillRect(-this.screenW / 2, -this.screenH / 2, this.screenW, this.screenH);

        const title = this.makeLabel('', 28, new Color(255, 220, 50));
        title.setPosition(v3(0, 80, 0));
        overlay.addChild(title);

        const stats = this.makeLabel('', 18, Color.WHITE);
        stats.setPosition(v3(0, 40, 0));
        overlay.addChild(stats);

        this.makeButton('Next Level', v3(-80, -20, 0), overlay, () => {
            this.startLevel(this.currentLevel + 1);
        });
        this.makeButton('Retry', v3(80, -20, 0), overlay, () => {
            this.startLevel(this.currentLevel);
        });

        return overlay;
    }

    private makeButton(text: string, pos: Vec3, parent: Node, callback: () => void) {
        const n = new Node(text);
        n.setParent(parent);
        n.setPosition(pos);
        const t = n.addComponent(UITransform);
        t.setContentSize(110, 36);
        const g = n.addComponent(Graphics);
        g.fillColor = new Color(60, 60, 120);
        g.fillRect(-55, -18, 110, 36);
        const l = n.addComponent(Label);
        l.string = text;
        l.fontSize = 16;
        l.color = Color.WHITE;
        n.on(Node.EventType.TOUCH_END, callback);
    }

    showHint() {
        if (!this.isPlaying || this.isWon || this.isLost) return;
        if (this.hintPath.length === 0) {
            this.hintPath = this.maze.solveMaze(this.playerRow, this.playerCol, this.maze.rows - 1, this.maze.cols - 1);
        }
        const g = this.hintGraphics;
        g.clear();
        if (this.hintPath.length < 2) return;

        g.strokeColor = new Color(255, 200, 50, 180);
        g.lineWidth = this.cellSize * 0.15;
        const first = this.cellCenter(this.hintPath[0].row, this.hintPath[0].col);
        g.moveTo(first.x, first.y);
        for (let i = 1; i < this.hintPath.length; i++) {
            const p = this.cellCenter(this.hintPath[i].row, this.hintPath[i].col);
            g.lineTo(p.x, p.y);
        }
        g.stroke();

        tween(this.hintGraphics.node)
            .delay(3)
            .call(() => { g.clear(); })
            .start();
    }

    private createUI() {
        const topY = this.screenH / 2 - 25;

        const levelN = this.makeLabel('Lv.1', 18, Color.WHITE);
        levelN.setPosition(v3(-this.screenW / 2 + 70, topY, 0));
        this.node.addChild(levelN);
        this.lblLevel = levelN.getComponent(Label)!;

        const movesN = this.makeLabel('Moves: 0', 18, Color.WHITE);
        movesN.setPosition(v3(0, topY, 0));
        this.node.addChild(movesN);
        this.lblMoves = movesN.getComponent(Label)!;

        const timerN = this.makeLabel('00:00', 18, Color.WHITE);
        timerN.setPosition(v3(this.screenW / 2 - 70, topY, 0));
        this.node.addChild(timerN);
        this.lblTimer = timerN.getComponent(Label)!;

        this.makeButton('⭐ Hint', v3(-this.screenW / 2 + 60, -this.screenH / 2 + 30, 0), this.node, () => this.showHint());
        this.makeButton('↻ Retry', v3(this.screenW / 2 - 60, -this.screenH / 2 + 30, 0), this.node, () => this.startLevel(this.currentLevel));
        this.makeDPad();
    }

    private makeDPad() {
        const dpadNode = new Node('DPad');
        dpadNode.setParent(this.node);
        dpadNode.setPosition(v3(0, -this.screenH / 2 + 85, 0));
        const bs = 38;
        const gap = 4;
        this.makeDPadBtn('↑', v3(0, bs + gap, 0), dpadNode, bs, () => this.movePlayer('up'));
        this.makeDPadBtn('↓', v3(0, -(bs + gap), 0), dpadNode, bs, () => this.movePlayer('down'));
        this.makeDPadBtn('←', v3(-(bs + gap), 0, 0), dpadNode, bs, () => this.movePlayer('left'));
        this.makeDPadBtn('→', v3(bs + gap, 0, 0), dpadNode, bs, () => this.movePlayer('right'));
    }

    private makeDPadBtn(text: string, pos: Vec3, parent: Node, size: number, cb: () => void) {
        const n = new Node(text);
        n.setParent(parent);
        n.setPosition(pos);
        const t = n.addComponent(UITransform);
        t.setContentSize(size, size);
        const g = n.addComponent(Graphics);
        g.fillColor = new Color(50, 50, 80, 200);
        g.fillRect(-size / 2, -size / 2, size, size);
        const l = n.addComponent(Label);
        l.string = text;
        l.fontSize = 20;
        l.color = Color.WHITE;
        n.on(Node.EventType.TOUCH_END, cb);
    }

    private updateUI() {
        if (this.lblLevel) this.lblLevel.string = `Lv.${this.currentLevel}`;
        if (this.lblMoves) this.lblMoves.string = `Moves: ${this.moves}`;
        if (this.lblTimer) this.lblTimer.string = this.formatTime(this.elapsedTime);
    }

    private formatTime(t: number): string {
        const m = Math.floor(t / 60);
        const s = Math.floor(t % 60);
        return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    }
}
