export interface Cell {
    row: number;
    col: number;
    walls: { top: boolean; right: boolean; bottom: boolean; left: boolean };
}

interface CellNode {
    row: number;
    col: number;
    visited: boolean;
}

export class MazeGenerator {
    rows: number;
    cols: number;
    grid: Cell[][];
    private cellNodes: CellNode[][];

    constructor(rows: number, cols: number) {
        this.rows = rows;
        this.cols = cols;
        this.grid = [];
        this.cellNodes = [];
        this.initGrid();
        this.generate();
        this.buildCellGrid();
    }

    private initGrid() {
        for (let r = 0; r < this.rows; r++) {
            this.cellNodes[r] = [];
            for (let c = 0; c < this.cols; c++) {
                this.cellNodes[r][c] = {
                    row: r, col: c,
                    walls: { top: true, right: true, bottom: true, left: true },
                    visited: false
                };
            }
        }
    }

    private generate() {
        const stack: CellNode[] = [];
        const start = this.cellNodes[0][0];
        start.visited = true;
        stack.push(start);

        while (stack.length > 0) {
            const current = stack[stack.length - 1];
            const neighbors = this.getUnvisitedNeighbors(current);
            if (neighbors.length === 0) {
                stack.pop();
            } else {
                const next = neighbors[Math.floor(Math.random() * neighbors.length)];
                this.removeWalls(current, next);
                next.visited = true;
                stack.push(next);
            }
        }
    }

    private getUnvisitedNeighbors(cell: CellNode): CellNode[] {
        const neighbors: CellNode[] = [];
        const { row, col } = cell;
        if (row > 0 && !this.cellNodes[row - 1][col].visited)
            neighbors.push(this.cellNodes[row - 1][col]);
        if (row < this.rows - 1 && !this.cellNodes[row + 1][col].visited)
            neighbors.push(this.cellNodes[row + 1][col]);
        if (col > 0 && !this.cellNodes[row][col - 1].visited)
            neighbors.push(this.cellNodes[row][col - 1]);
        if (col < this.cols - 1 && !this.cellNodes[row][col + 1].visited)
            neighbors.push(this.cellNodes[row][col + 1]);
        return neighbors;
    }

    private removeWalls(a: CellNode, b: CellNode) {
        const dr = a.row - b.row;
        const dc = a.col - b.col;
        if (dr === 1) { a.walls.bottom = false; b.walls.top = false; }
        if (dr === -1) { a.walls.top = false; b.walls.bottom = false; }
        if (dc === 1) { a.walls.left = false; b.walls.right = false; }
        if (dc === -1) { a.walls.right = false; b.walls.left = false; }
    }

    private buildCellGrid() {
        for (let r = 0; r < this.rows; r++) {
            this.grid[r] = [];
            for (let c = 0; c < this.cols; c++) {
                this.grid[r][c] = {
                    row: r, col: c,
                    walls: { ...this.cellNodes[r][c].walls }
                };
            }
        }
    }

    solveMaze(fromRow = 0, fromCol = 0, toRow?: number, toCol?: number): { row: number; col: number }[] {
        const tr = toRow ?? this.rows - 1;
        const tc = toCol ?? this.cols - 1;
        const queue: { row: number; col: number; path: { row: number; col: number }[] }[] = [];
        const visited = new Set<string>();
        const startPath = [{ row: fromRow, col: fromCol }];

        queue.push({ row: fromRow, col: fromCol, path: startPath });
        visited.add(`${fromRow},${fromCol}`);

        while (queue.length > 0) {
            const current = queue.shift()!;
            if (current.row === tr && current.col === tc) {
                return current.path;
            }

            const cell = this.grid[current.row][current.col];
            const { row, col } = current;

            if (!cell.walls.top && row < this.rows - 1) this.tryVisit(row + 1, col, current.path, queue, visited);
            if (!cell.walls.bottom && row > 0) this.tryVisit(row - 1, col, current.path, queue, visited);
            if (!cell.walls.right && col < this.cols - 1) this.tryVisit(row, col + 1, current.path, queue, visited);
            if (!cell.walls.left && col > 0) this.tryVisit(row, col - 1, current.path, queue, visited);
        }
        return [];
    }

    private tryVisit(
        row: number, col: number,
        currentPath: { row: number; col: number }[],
        queue: { row: number; col: number; path: { row: number; col: number }[] }[],
        visited: Set<string>
    ) {
        const key = `${row},${col}`;
        if (!visited.has(key)) {
            visited.add(key);
            queue.push({ row, col, path: [...currentPath, { row, col }] });
        }
    }
}
