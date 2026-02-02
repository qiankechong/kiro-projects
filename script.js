class ChineseCheckers {
    constructor() {
        console.log('创建中国跳棋游戏...');
        this.players = ['red', 'blue', 'green', 'yellow', 'purple', 'orange'];
        this.activePlayers = ['green', 'yellow']; // 默认2人游戏：绿色先走，然后黄色
        this.currentPlayerIndex = 0;
        this.selectedPiece = null;
        this.gameMode = 'ai'; // 默认人机游戏
        this.aiPlayer = 'yellow'; // AI默认控制黄方(右下角)
        this.humanPlayer = 'green'; // 人类玩家控制绿方(左上角)
        this.aiDifficulty = 'smart'; // AI难度：easy, normal, smart
        this.moveHistory = []; // 移动历史记录
        this.gameStartTime = null; // 游戏开始时间
        this.gameBoard = document.getElementById('game-board');
        this.currentPlayerSpan = document.getElementById('current-player');
        this.resetBtn = document.getElementById('reset-btn');
        this.playerCountSelect = document.getElementById('player-count');
        this.gameModeSelect = document.getElementById('game-mode');
        
        if (!this.gameBoard) {
            console.error('找不到游戏棋盘元素！');
            return;
        }
        
        this.board = this.initializeBoard();
        this.initializeGame();
        this.setupEventListeners();
    }
    
    get currentPlayer() {
        return this.activePlayers[this.currentPlayerIndex];
    }
    
    // 初始化棋盘数据结构 - 标准中国跳棋六角星棋盘
    initializeBoard() {
        console.log('初始化标准中国跳棋棋盘...');
        const board = {};
        
        // 直接定义所有121个标准中国跳棋位置
        const allPositions = this.getStandardChineseCheckersPositions();
        
        // 初始化所有位置为空
        allPositions.forEach(([q, r]) => {
            board[`${q},${r}`] = null;
        });
        
        // 完全重新设计 - 确保每个区域10个棋子都在六角星有效位置内
        const triangleRegions = {
            red: [      // 上方红色正三角形 - 只使用满足条件的坐标
                [4, -5], [3, -5], [2, -5], [1, -5],       // r=-5行的有效坐标 (s=1,2,3,4)
                [4, -6], [3, -6], [2, -6],                // r=-6行的有效坐标 (s=2,3,4)
                [4, -7], [3, -7],                         // r=-7行的有效坐标 (s=3,4)
                [4, -8]                                    // r=-8行的有效坐标 (s=4)
            ],
            blue: [     // 下方蓝色正三角形 - 严格满足几何条件 (r >= 5)
                [-4, 5], [-3, 5], [-2, 5], [-1, 5],      // r=5行的有效坐标 (s=-1,-2,-3,-4)
                [-4, 6], [-3, 6], [-2, 6],               // r=6行的有效坐标 (s=-2,-3,-4)
                [-4, 7], [-3, 7],                        // r=7行的有效坐标 (s=-3,-4)
                [-4, 8]                                   // r=8行的有效坐标 (s=-4)
            ],
            green: [    // 左上绿色正三角形 - 严格满足几何条件 (q <= -5)
                [-5, 4], [-5, 3], [-5, 2], [-5, 1],      // q=-5行的有效坐标 (s=1,2,3,4)
                [-6, 4], [-6, 3], [-6, 2],               // q=-6行的有效坐标 (s=2,3,4)
                [-7, 4], [-7, 3],                        // q=-7行的有效坐标 (s=3,4)
                [-8, 4]                                   // q=-8行的有效坐标 (s=4)
            ],
            yellow: [   // 右下黄色正三角形 - 严格满足几何条件 (q >= 5)
                [5, -4], [5, -3], [5, -2], [5, -1],      // q=5行的有效坐标 (s=-1,-2,-3,-4)
                [6, -4], [6, -3], [6, -2],               // q=6行的有效坐标 (s=-2,-3,-4)
                [7, -4], [7, -3],                        // q=7行的有效坐标 (s=-3,-4)
                [8, -4]                                   // q=8行的有效坐标 (s=-4)
            ],
            purple: [   // 右上紫色正三角形 - 真正满足s <= -5 (即q+r >= 5)的坐标
                [4, 1], [3, 2], [2, 3], [1, 4],          // q+r=5,5,5,5：4个坐标
                [4, 2], [3, 3], [2, 4],                  // q+r=6,6,6：3个坐标
                [4, 3], [3, 4],                          // q+r=7,7：2个坐标
                [4, 4]                                    // q+r=8：1个坐标
            ],
            orange: [   // 左下橙色正三角形 - 与purple对称，满足s >= 5 (即q+r <= -5)的坐标
                [-4, -1], [-3, -2], [-2, -3], [-1, -4],  // q+r=-5,-5,-5,-5：4个坐标
                [-4, -2], [-3, -3], [-2, -4],            // q+r=-6,-6,-6：3个坐标
                [-4, -3], [-3, -4],                      // q+r=-7,-7：2个坐标
                [-4, -4]                                  // q+r=-8：1个坐标
            ]
        };
        
        // 验证每个区域都有10个棋子
        Object.keys(triangleRegions).forEach(color => {
            const count = triangleRegions[color].length;
            console.log(`${color} 区域有 ${count} 个棋子位置`);
            if (count !== 10) {
                console.warn(`警告：${color} 区域棋子数量不是10个！`);
            }
        });
        
        // 只为激活的玩家放置棋子
        this.activePlayers.forEach(player => {
            if (triangleRegions[player]) {
                triangleRegions[player].forEach(([q, r]) => {
                    const key = `${q},${r}`;
                    if (board.hasOwnProperty(key)) {
                        board[key] = player;
                        console.log(`放置 ${player} 棋子在 (${q}, ${r})`);
                    } else {
                        console.warn(`位置 (${q}, ${r}) 不在棋盘上！`);
                    }
                });
            }
        });
        
        console.log('棋盘初始化完成，总位置数:', Object.keys(board).length);
        return board;
    }
    
    // 获取标准中国跳棋的所有121个位置
    getStandardChineseCheckersPositions() {
        const positions = [];
        const maxRadius = 8;
        
        // 使用与star-test.html相同的生成逻辑
        for (let q = -maxRadius; q <= maxRadius; q++) {
            for (let r = -maxRadius; r <= maxRadius; r++) {
                const s = -q - r;
                
                if (this.isInHexStar(q, r, s)) {
                    positions.push([q, r]);
                }
            }
        }
        
        console.log(`生成了 ${positions.length} 个棋盘位置`);
        return positions;
    }
    
    // 检查坐标是否在六角星内部 - 与star-test.html保持一致
    isInHexStar(q, r, s) {
        // 中心六边形
        if (Math.abs(q) <= 4 && Math.abs(r) <= 4 && Math.abs(s) <= 4) {
            return true;
        }
        
        // 6个三角形延伸
        if (r <= -5 && Math.abs(q) <= 4 && s >= -4 && s <= 4) return true; // 上方
        if (r >= 5 && Math.abs(q) <= 4 && s >= -4 && s <= 4) return true;  // 下方
        if (q <= -5 && Math.abs(r) <= 4 && s >= -4 && s <= 4) return true; // 左上
        if (q >= 5 && Math.abs(r) <= 4 && s >= -4 && s <= 4) return true;  // 右下
        if (s <= -5 && Math.abs(q) <= 4 && Math.abs(r) <= 4) return true;  // 右上
        if (s >= 5 && Math.abs(q) <= 4 && Math.abs(r) <= 4) return true;   // 左下
        
        return false;
    }
    
    // 生成六角星棋盘的所有位置 - 使用六边形坐标系 (q, r)
    generateHexStarPositions() {
        const positions = [];
        
        // 六角星的形状：中心六边形 + 6个向外延伸的三角形
        // 简化的生成方法，确保正确性
        
        // 定义六角星的范围
        const maxRadius = 8; // 六角星的最大半径
        
        for (let q = -maxRadius; q <= maxRadius; q++) {
            for (let r = -maxRadius; r <= maxRadius; r++) {
                const s = -q - r; // 第三个坐标
                
                // 检查是否在六角星内部
                if (this.isInHexStar(q, r, s)) {
                    positions.push([q, r]);
                }
            }
        }
        
        console.log(`生成了 ${positions.length} 个棋盘位置`);
        return positions;
    }
    
    // 检查坐标是否在六角星内部
    isInHexStar(q, r, s) {
        // 六角星由中心六边形和6个三角形组成
        // 中心六边形：所有坐标的绝对值都小于等于4
        if (Math.abs(q) <= 4 && Math.abs(r) <= 4 && Math.abs(s) <= 4) {
            return true;
        }
        
        // 6个三角形延伸
        // 上方三角形 (r < -4)
        if (r <= -5 && Math.abs(q) <= 4 && s >= -4 && s <= 4) {
            return true;
        }
        
        // 下方三角形 (r > 4)
        if (r >= 5 && Math.abs(q) <= 4 && s >= -4 && s <= 4) {
            return true;
        }
        
        // 左上三角形 (q < -4)
        if (q <= -5 && Math.abs(r) <= 4 && s >= -4 && s <= 4) {
            return true;
        }
        
        // 右下三角形 (q > 4)
        if (q >= 5 && Math.abs(r) <= 4 && s >= -4 && s <= 4) {
            return true;
        }
        
        // 右上三角形 (s < -4)
        if (s <= -5 && Math.abs(q) <= 4 && Math.abs(r) <= 4) {
            return true;
        }
        
        // 左下三角形 (s > 4)
        if (s >= 5 && Math.abs(q) <= 4 && Math.abs(r) <= 4) {
            return true;
        }
        
        return false;
    }
    
    // 将六边形坐标转换为屏幕坐标 - 调整中心X坐标适应窄画布
    getScreenX(q, r) {
        const centerX = 550; // 调整为画布宽度1100的中心
        const size = 21.6; // 18 * 1.2
        // 旋转90度：原来的Y坐标变成X坐标
        return centerX + size * (Math.sqrt(3)/2 * q + Math.sqrt(3) * r);
    }
    
    getScreenY(q, r) {
        const centerY = 432; // 360 * 1.2
        const size = 21.6; // 18 * 1.2
        // 旋转90度：原来的X坐标变成Y坐标（取负值）
        return centerY - size * (3/2 * q);
    }
    
    // 初始化游戏界面
    initializeGame() {
        console.log('初始化游戏...');
        console.log('棋盘数据:', this.board);
        console.log('激活玩家:', this.activePlayers);
        this.drawBoard();
        this.updateCurrentPlayer();
    }
    
    // 绘制棋盘
    drawBoard() {
        console.log('绘制棋盘...');
        // 清空棋盘
        this.gameBoard.innerHTML = '';
        
        // 首先创建SVG渐变定义
        this.createGradientDefs();
        
        // 绘制六角星底图（包含中心六边形）
        this.drawStarBackground();
        
        // 绘制连接线
        this.drawBoardLines();
        
        let pieceCount = 0;
        // 绘制棋子和点位
        Object.keys(this.board).forEach(key => {
            const [q, r] = key.split(',').map(Number);
            const piece = this.board[key];
            
            // 绘制棋盘点位
            this.drawBoardPoint(q, r);
            
            // 绘制棋子
            if (piece) {
                this.drawPiece(q, r, piece);
                pieceCount++;
            }
        });
        
        console.log(`绘制了 ${pieceCount} 个棋子`);
        console.log(`总共 ${Object.keys(this.board).length} 个位置`);
        console.log('中心六边形已绘制在六角星中心位置');
    }
    
    // 创建SVG渐变定义
    createGradientDefs() {
        const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
        
        const gradients = [
            { id: 'redGradient', color1: '#FF6B6B', color2: '#DC143C' },
            { id: 'blueGradient', color1: '#4169E1', color2: '#0000CD' },
            { id: 'greenGradient', color1: '#32CD32', color2: '#228B22' },
            { id: 'yellowGradient', color1: '#FFD700', color2: '#FFA500' },
            { id: 'purpleGradient', color1: '#DA70D6', color2: '#9932CC' },
            { id: 'orangeGradient', color1: '#FF8C00', color2: '#FF4500' }
        ];
        
        gradients.forEach(grad => {
            const gradient = document.createElementNS('http://www.w3.org/2000/svg', 'radialGradient');
            gradient.setAttribute('id', grad.id);
            gradient.setAttribute('cx', '30%');
            gradient.setAttribute('cy', '30%');
            
            const stop1 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
            stop1.setAttribute('offset', '0%');
            stop1.setAttribute('stop-color', grad.color1);
            
            const stop2 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
            stop2.setAttribute('offset', '100%');
            stop2.setAttribute('stop-color', grad.color2);
            
            gradient.appendChild(stop1);
            gradient.appendChild(stop2);
            defs.appendChild(gradient);
        });
        
        // 添加中心六边形的渐变
        const centerGradient = document.createElementNS('http://www.w3.org/2000/svg', 'radialGradient');
        centerGradient.setAttribute('id', 'centerHexagonGradient');
        centerGradient.setAttribute('cx', '50%');
        centerGradient.setAttribute('cy', '50%');
        
        const centerStop1 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
        centerStop1.setAttribute('offset', '0%');
        centerStop1.setAttribute('stop-color', '#FFF8DC'); // 浅米色
        
        const centerStop2 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
        centerStop2.setAttribute('offset', '100%');
        centerStop2.setAttribute('stop-color', '#F5DEB3'); // 小麦色
        
        centerGradient.appendChild(centerStop1);
        centerGradient.appendChild(centerStop2);
        defs.appendChild(centerGradient);
        
        this.gameBoard.appendChild(defs);
    }
    
    // 绘制六角星背景 - 调整中心坐标适应窄画布
    drawStarBackground() {
        const centerX = 550; // 调整为画布宽度1100的中心
        const centerY = 432; // 放大后的中心Y坐标 (360 * 1.2)
        
        // 绘制中心六边形
        this.drawCenterHexagon(centerX, centerY, 144); // 120 * 1.2 = 144
        
        console.log('绘制了六角星背景和中心六边形');
    }
    
    // 绘制三角形区域 - 放大1.44倍 (1.2 × 1.2)
    drawTriangleRegion(centerX, centerY, size, angle, color) {
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        
        const angleRad = (angle * Math.PI) / 180;
        const innerRadius = size * 0.5;
        const outerRadius = size * 1.5;
        
        // 外顶点
        const outerX = centerX + Math.cos(angleRad) * outerRadius;
        const outerY = centerY + Math.sin(angleRad) * outerRadius;
        
        // 左内顶点
        const leftAngle = angleRad - Math.PI / 3;
        const leftX = centerX + Math.cos(leftAngle) * innerRadius;
        const leftY = centerY + Math.sin(leftAngle) * innerRadius;
        
        // 右内顶点
        const rightAngle = angleRad + Math.PI / 3;
        const rightX = centerX + Math.cos(rightAngle) * innerRadius;
        const rightY = centerY + Math.sin(rightAngle) * innerRadius;
        
        const pathData = `M ${outerX} ${outerY} L ${leftX} ${leftY} L ${rightX} ${rightY} Z`;
        
        path.setAttribute('d', pathData);
        path.setAttribute('fill', color);
        path.setAttribute('stroke', '#8B4513');
        path.setAttribute('stroke-width', '2.88'); // 2.4 * 1.2
        path.setAttribute('opacity', '0.3');
        
        this.gameBoard.appendChild(path);
    }
    
    // 绘制中心六边形 - 与六角星中心正六边形边重叠
    drawCenterHexagon(centerX, centerY, radius) {
        // 计算六角星中心正六边形的边界
        // 中心六边形由坐标条件 Math.abs(q) <= 4 && Math.abs(r) <= 4 && Math.abs(s) <= 4 定义
        // 边界点包括：(4,0), (0,4), (-4,4), (-4,0), (0,-4), (4,-4)
        
        // 计算到边界点的距离作为六边形半径
        // 使用坐标(4,0)到中心的距离
        const boundaryX = this.getScreenX(4, 0);
        const boundaryY = this.getScreenY(4, 0);
        const hexagonRadius = Math.sqrt(Math.pow(boundaryX - centerX, 2) + Math.pow(boundaryY - centerY, 2));
        
        const hexagon = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
        
        // 使用标准角度绘制正六边形，确保上下边水平
        let points = '';
        for (let i = 0; i < 6; i++) {
            // 从右侧顶点开始，逆时针旋转
            // 0°(右), 60°(右上), 120°(左上), 180°(左), 240°(左下), 300°(右下)
            const angle = i * 60 * Math.PI / 180;
            const x = centerX + Math.cos(angle) * hexagonRadius;
            const y = centerY + Math.sin(angle) * hexagonRadius;
            points += `${x},${y} `;
        }
        
        hexagon.setAttribute('points', points.trim());
        hexagon.setAttribute('fill', 'url(#centerHexagonGradient)');
        hexagon.setAttribute('stroke', '#8B4513');
        hexagon.setAttribute('stroke-width', '5.76'); // 4.8 * 1.2
        hexagon.setAttribute('opacity', '0.7');
        hexagon.setAttribute('class', 'center-hexagon');
        
        this.gameBoard.appendChild(hexagon);
        
        console.log(`中心六边形已绘制：半径=${hexagonRadius.toFixed(2)}，与六角星中心区域边界重叠`);
        
        // 验证六边形顶点是否与棋盘关键坐标对齐
        const keyCoords = [[4,0], [2,4], [-2,4], [-4,0], [-2,-4], [2,-4]];
        console.log('六边形顶点与棋盘坐标对比：');
        for (let i = 0; i < 6; i++) {
            const angle = i * 60 * Math.PI / 180;
            const hexX = centerX + Math.cos(angle) * hexagonRadius;
            const hexY = centerY + Math.sin(angle) * hexagonRadius;
            
            const [q, r] = keyCoords[i];
            const boardX = this.getScreenX(q, r);
            const boardY = this.getScreenY(q, r);
            
            const distance = Math.sqrt(Math.pow(hexX - boardX, 2) + Math.pow(hexY - boardY, 2));
            console.log(`顶点${i}: 六边形(${hexX.toFixed(1)}, ${hexY.toFixed(1)}) vs 棋盘(${q},${r})(${boardX.toFixed(1)}, ${boardY.toFixed(1)}) 距离=${distance.toFixed(2)}`);
        }
    }
    
    // 绘制棋盘线条
    drawBoardLines() {
        // 简化线条绘制
        const positions = Object.keys(this.board).map(key => {
            const [q, r] = key.split(',').map(Number);
            return { q, r, screenX: this.getScreenX(q, r), screenY: this.getScreenY(q, r) };
        });
        
        // 绘制六边形网格的连接线
        positions.forEach(pos => {
            // 连接到右边的邻居
            const rightNeighbor = positions.find(p => p.q === pos.q + 1 && p.r === pos.r);
            if (rightNeighbor) {
                this.drawLine(pos.screenX, pos.screenY, rightNeighbor.screenX, rightNeighbor.screenY);
            }
            
            // 连接到右下的邻居
            const rightDownNeighbor = positions.find(p => p.q === pos.q && p.r === pos.r + 1);
            if (rightDownNeighbor) {
                this.drawLine(pos.screenX, pos.screenY, rightDownNeighbor.screenX, rightDownNeighbor.screenY);
            }
            
            // 连接到左下的邻居
            const leftDownNeighbor = positions.find(p => p.q === pos.q - 1 && p.r === pos.r + 1);
            if (leftDownNeighbor) {
                this.drawLine(pos.screenX, pos.screenY, leftDownNeighbor.screenX, leftDownNeighbor.screenY);
            }
        });
    }
    
    // 绘制单条线 - 放大1.44倍 (1.2 × 1.2)
    drawLine(x1, y1, x2, y2) {
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('x1', x1);
        line.setAttribute('y1', y1);
        line.setAttribute('x2', x2);
        line.setAttribute('y2', y2);
        line.setAttribute('stroke', '#8B4513');
        line.setAttribute('stroke-width', '1.44'); // 1.2 * 1.2
        line.setAttribute('opacity', '0.4');
        this.gameBoard.appendChild(line);
    }
    
    // 绘制棋盘点位 - 放大1.44倍 (1.2 × 1.2)
    drawBoardPoint(q, r) {
        const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        circle.setAttribute('cx', this.getScreenX(q, r));
        circle.setAttribute('cy', this.getScreenY(q, r));
        circle.setAttribute('r', 4.32); // 3.6 * 1.2
        circle.setAttribute('fill', '#D3D3D3');
        circle.setAttribute('stroke', '#8B4513');
        circle.setAttribute('stroke-width', '1.44'); // 1.2 * 1.2
        circle.setAttribute('class', 'board-point');
        circle.setAttribute('data-q', q);
        circle.setAttribute('data-r', r);
        
        circle.addEventListener('click', (e) => this.handleEmptyPointClick(e));
        
        this.gameBoard.appendChild(circle);
    }
    
    // 绘制棋子 - 放大1.44倍 (1.2 × 1.2)
    drawPiece(q, r, color) {
        const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        group.setAttribute('class', 'piece-group');
        group.setAttribute('data-q', q);
        group.setAttribute('data-r', r);
        
        // 阴影效果 - 放大1.44倍
        const shadow = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        shadow.setAttribute('cx', this.getScreenX(q, r) + 1.44); // 1.2 * 1.2
        shadow.setAttribute('cy', this.getScreenY(q, r) + 1.44); // 1.2 * 1.2
        shadow.setAttribute('r', 8.64); // 7.2 * 1.2
        shadow.setAttribute('fill', 'rgba(0, 0, 0, 0.3)');
        group.appendChild(shadow);
        
        // 主棋子 - 放大1.44倍
        const piece = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        piece.setAttribute('cx', this.getScreenX(q, r));
        piece.setAttribute('cy', this.getScreenY(q, r));
        piece.setAttribute('r', 8.64); // 7.2 * 1.2
        piece.setAttribute('class', `piece ${color}`);
        piece.setAttribute('data-q', q);
        piece.setAttribute('data-r', r);
        
        // 根据颜色设置渐变填充
        const gradientMap = {
            red: 'url(#redGradient)',
            blue: 'url(#blueGradient)',
            green: 'url(#greenGradient)',
            yellow: 'url(#yellowGradient)',
            purple: 'url(#purpleGradient)',
            orange: 'url(#orangeGradient)'
        };
        
        const strokeMap = {
            red: '#8B0000',
            blue: '#000080',
            green: '#006400',
            yellow: '#FF8C00',
            purple: '#8B008B',
            orange: '#B22222'
        };
        
        piece.setAttribute('fill', gradientMap[color] || '#666');
        piece.setAttribute('stroke', strokeMap[color] || '#333');
        piece.setAttribute('stroke-width', '1.44'); // 1.2 * 1.2
        
        // 高光效果 - 放大1.44倍
        const highlight = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        highlight.setAttribute('cx', this.getScreenX(q, r) - 1.44); // -1.2 * 1.2
        highlight.setAttribute('cy', this.getScreenY(q, r) - 1.44); // -1.2 * 1.2
        highlight.setAttribute('r', 2.88); // 2.4 * 1.2
        highlight.setAttribute('fill', 'rgba(255, 255, 255, 0.6)');
        
        group.appendChild(piece);
        group.appendChild(highlight);
        
        // 在group上添加事件监听器，提供更稳定的悬停区域
        group.addEventListener('click', (e) => this.handlePieceClick(e));
        group.addEventListener('mouseenter', (e) => this.handlePieceHover(e));
        group.addEventListener('mouseleave', (e) => this.handlePieceLeave(e));
        
        this.gameBoard.appendChild(group);
    }
    
    // 处理棋子点击事件 - 在人机模式下限制AI棋子的交互
    handlePieceClick(event) {
        const group = event.currentTarget;
        const q = parseInt(group.getAttribute('data-q'));
        const r = parseInt(group.getAttribute('data-r'));
        const piece = this.board[`${q},${r}`];
        
        // 在人机模式下，玩家不能操作AI的棋子
        if (this.gameMode === 'ai' && piece === this.aiPlayer) {
            console.log('不能操作AI的棋子');
            return;
        }
        
        if (piece === this.currentPlayer) {
            this.selectPiece(q, r);
        }
    }
    
    // 处理棋子鼠标悬停 - 在人机模式下限制AI棋子的悬停效果
    handlePieceHover(event) {
        const group = event.currentTarget;
        const q = parseInt(group.getAttribute('data-q'));
        const r = parseInt(group.getAttribute('data-r'));
        const piece = this.board[`${q},${r}`];
        
        // 在人机模式下，AI棋子不显示悬停效果
        if (this.gameMode === 'ai' && piece === this.aiPlayer) {
            return;
        }
        
        // 只对当前玩家的棋子显示悬停效果
        if (piece === this.currentPlayer) {
            const pieceElement = group.querySelector('.piece');
            
            // 棋子变大 - 放大1.44倍
            const originalR = pieceElement.getAttribute('r');
            pieceElement.setAttribute('data-original-r', originalR);
            pieceElement.setAttribute('r', 11.52); // 9.6 * 1.2
            
            // 阴影也要相应调整
            const shadowElement = group.querySelector('circle:first-child');
            shadowElement.setAttribute('r', 11.52); // 9.6 * 1.2
            
            // 显示可移动位置
            this.showValidMovesPreview(q, r);
        }
    }
    
    // 处理棋子鼠标离开 - 放大1.2倍
    handlePieceLeave(event) {
        const group = event.currentTarget;
        const q = parseInt(group.getAttribute('data-q'));
        const r = parseInt(group.getAttribute('data-r'));
        const pieceElement = group.querySelector('.piece');
        const shadowElement = group.querySelector('circle:first-child');
        
        // 恢复棋子大小
        const originalR = pieceElement.getAttribute('data-original-r') || '8.64'; // 7.2 * 1.2
        pieceElement.setAttribute('r', originalR);
        shadowElement.setAttribute('r', originalR);
        
        // 隐藏可移动位置预览（除非棋子被选中）
        if (!this.selectedPiece || this.selectedPiece.q !== q || this.selectedPiece.r !== r) {
            this.clearValidMovesPreview();
        }
    }
    
    // 显示可移动位置预览 - 放大1.2倍
    showValidMovesPreview(q, r) {
        // 先清除之前的预览
        this.clearValidMovesPreview();
        
        const validMoves = this.getValidMoves(q, r);
        
        validMoves.forEach(([moveQ, moveR]) => {
            const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            circle.setAttribute('cx', this.getScreenX(moveQ, moveR));
            circle.setAttribute('cy', this.getScreenY(moveQ, moveR));
            circle.setAttribute('r', 11.52); // 9.6 * 1.2
            circle.setAttribute('class', 'valid-move-preview');
            circle.setAttribute('data-move-q', moveQ);
            circle.setAttribute('data-move-r', moveR);
            
            // 设置固定样式
            circle.setAttribute('fill', 'rgba(76, 175, 80, 0.3)');
            circle.setAttribute('stroke', '#4caf50');
            circle.setAttribute('stroke-width', '2.88'); // 2.4 * 1.2
            circle.setAttribute('opacity', '0.6');
            
            // 添加点击事件
            circle.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.handleMoveClick(e);
            });
            
            this.gameBoard.appendChild(circle);
        });
    }
    
    // 清除可移动位置预览
    clearValidMovesPreview() {
        document.querySelectorAll('.valid-move-preview').forEach(el => {
            el.remove();
        });
    }
    
    // 处理空点位点击
    handleEmptyPointClick(event) {
        const q = parseInt(event.target.getAttribute('data-q'));
        const r = parseInt(event.target.getAttribute('data-r'));
        
        console.log(`点击空位：(${q}, ${r})`);
        
        if (this.selectedPiece && this.board[`${q},${r}`] === null) {
            const validMoves = this.getValidMoves(this.selectedPiece.q, this.selectedPiece.r);
            const isValidMove = validMoves.some(([moveQ, moveR]) => moveQ === q && moveR === r);
            
            console.log(`是否为有效移动：${isValidMove}`);
            
            if (isValidMove) {
                this.movePiece(this.selectedPiece.q, this.selectedPiece.r, q, r);
            } else {
                console.log('无效移动位置');
            }
        }
    }
    
    // 选择棋子 - 放大1.2倍
    selectPiece(q, r) {
        this.clearSelection();
        
        this.selectedPiece = { q, r };
        
        // 找到棋子的group元素
        const groups = document.querySelectorAll('.piece-group');
        let selectedGroup = null;
        
        groups.forEach(group => {
            const groupQ = parseInt(group.getAttribute('data-q'));
            const groupR = parseInt(group.getAttribute('data-r'));
            if (groupQ === q && groupR === r) {
                selectedGroup = group;
            }
        });
        
        if (selectedGroup) {
            const pieceElement = selectedGroup.querySelector('.piece');
            const shadowElement = selectedGroup.querySelector('circle:first-child');
            
            // 棋子变大并高亮 - 放大1.44倍
            pieceElement.setAttribute('r', 11.52); // 9.6 * 1.2
            shadowElement.setAttribute('r', 11.52); // 9.6 * 1.2
            pieceElement.classList.add('selected');
            
            // 显示可移动位置
            this.showValidMoves(q, r);
        }
    }
    
    // 显示可移动的位置 - 放大1.2倍
    showValidMoves(q, r) {
        const validMoves = this.getValidMoves(q, r);
        
        validMoves.forEach(([moveQ, moveR]) => {
            const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            circle.setAttribute('cx', this.getScreenX(moveQ, moveR));
            circle.setAttribute('cy', this.getScreenY(moveQ, moveR));
            circle.setAttribute('r', 14.4); // 12 * 1.2
            circle.setAttribute('class', 'valid-move');
            circle.setAttribute('data-move-q', moveQ);
            circle.setAttribute('data-move-r', moveR);
            
            // 设置固定样式，避免CSS冲突
            circle.setAttribute('fill', 'rgba(76, 175, 80, 0.6)');
            circle.setAttribute('stroke', '#4caf50');
            circle.setAttribute('stroke-width', '4.32'); // 3.6 * 1.2
            circle.setAttribute('opacity', '0.8');
            
            // 添加稳定的事件处理
            circle.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.handleMoveClick(e);
            });
            
            // 添加鼠标事件，但不改变大小
            circle.addEventListener('mouseenter', (e) => {
                e.target.setAttribute('opacity', '1');
                e.target.setAttribute('fill', 'rgba(76, 175, 80, 0.8)');
            });
            
            circle.addEventListener('mouseleave', (e) => {
                e.target.setAttribute('opacity', '0.8');
                e.target.setAttribute('fill', 'rgba(76, 175, 80, 0.6)');
            });
            
            this.gameBoard.appendChild(circle);
        });
    }
    
    // 获取有效移动位置
    getValidMoves(q, r) {
        const moves = [];
        const visited = new Set();
        
        // 获取相邻位置
        const adjacent = this.getAdjacentPositions(q, r);
        
        // 直接移动到相邻空位
        adjacent.forEach(([adjQ, adjR]) => {
            if (this.board[`${adjQ},${adjR}`] === null) {
                moves.push([adjQ, adjR]);
            }
        });
        
        // 跳跃移动
        this.findJumpMoves(q, r, moves, visited);
        
        return moves;
    }
    
    // 获取六边形相邻位置
    getAdjacentPositions(q, r) {
        const directions = [
            [1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]
        ];
        
        return directions
            .map(([dq, dr]) => [q + dq, r + dr])
            .filter(([newQ, newR]) => this.board.hasOwnProperty(`${newQ},${newR}`));
    }
    
    // 查找跳跃移动
    findJumpMoves(q, r, moves, visited) {
        const key = `${q},${r}`;
        if (visited.has(key)) return;
        visited.add(key);
        
        const adjacent = this.getAdjacentPositions(q, r);
        
        adjacent.forEach(([adjQ, adjR]) => {
            if (this.board[`${adjQ},${adjR}`] !== null) {
                const jumpQ = adjQ + (adjQ - q);
                const jumpR = adjR + (adjR - r);
                
                if (this.board.hasOwnProperty(`${jumpQ},${jumpR}`) && 
                    this.board[`${jumpQ},${jumpR}`] === null) {
                    
                    const jumpKey = `${jumpQ},${jumpR}`;
                    if (!moves.some(([mq, mr]) => mq === jumpQ && mr === jumpR)) {
                        moves.push([jumpQ, jumpR]);
                        this.findJumpMoves(jumpQ, jumpR, moves, visited);
                    }
                }
            }
        });
    }
    
    // 处理移动点击事件 - 稳定版本
    handleMoveClick(event) {
        // 防止事件冒泡和默认行为
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
        
        const moveQ = parseInt(event.target.getAttribute('data-move-q'));
        const moveR = parseInt(event.target.getAttribute('data-move-r'));
        
        // 验证数据有效性
        if (isNaN(moveQ) || isNaN(moveR)) {
            console.error('无效的移动坐标');
            return;
        }
        
        if (this.selectedPiece) {
            console.log(`移动棋子从 (${this.selectedPiece.q}, ${this.selectedPiece.r}) 到 (${moveQ}, ${moveR})`);
            
            // 立即移除可移动位置提示，避免闪动
            this.clearValidMovesAndPreview();
            
            // 执行移动
            this.movePiece(this.selectedPiece.q, this.selectedPiece.r, moveQ, moveR);
        }
    }
    
    // 清除所有可移动位置提示
    clearValidMovesAndPreview() {
        document.querySelectorAll('.valid-move').forEach(el => {
            el.remove();
        });
        document.querySelectorAll('.valid-move-preview').forEach(el => {
            el.remove();
        });
    }
    
    // 移动棋子 - 添加历史记录和统计
    movePiece(fromQ, fromR, toQ, toR) {
        console.log(`执行移动：从 (${fromQ}, ${fromR}) 到 (${toQ}, ${toR})`);
        
        // 记录移动历史
        const moveData = {
            player: this.currentPlayer,
            from: { q: fromQ, r: fromR },
            to: { q: toQ, r: toR },
            timestamp: Date.now(),
            moveNumber: this.moveHistory.length + 1,
            isJump: Math.abs(toQ - fromQ) + Math.abs(toR - fromR) > 1
        };
        this.moveHistory.push(moveData);
        
        // 更新棋盘数据
        const piece = this.board[`${fromQ},${fromR}`];
        this.board[`${fromQ},${fromR}`] = null;
        this.board[`${toQ},${toR}`] = piece;
        
        // 清除选择状态和可移动位置提示
        this.clearSelection();
        
        // 重新绘制棋盘
        this.drawBoard();
        
        // 检查胜利条件
        const winner = this.checkWin();
        if (winner) {
            this.handleGameEnd(winner);
            return;
        }
        
        // 切换到下一个玩家
        this.switchPlayer();
        
        console.log(`移动完成，当前玩家：${this.currentPlayer}`);
        
        // 如果是人机游戏且轮到AI，让AI自动下棋
        if (this.gameMode === 'ai' && this.currentPlayer === this.aiPlayer) {
            setTimeout(() => {
                this.makeAIMove();
            }, 500); // 减少延迟从800ms到500ms，提高游戏节奏
        }
    }
    
    // 处理游戏结束
    handleGameEnd(winner) {
        const gameEndTime = Date.now();
        const gameDuration = this.gameStartTime ? (gameEndTime - this.gameStartTime) / 1000 : 0;
        const totalMoves = this.moveHistory.length;
        
        const playerNames = {
            red: '红方', blue: '蓝方', green: '绿方',
            yellow: '黄方', purple: '紫方', orange: '橙方'
        };
        
        let winMessage = `${playerNames[winner]}获胜！\n`;
        winMessage += `所有10个棋子已成功到达目标区域！\n`;
        winMessage += `游戏时长：${gameDuration.toFixed(1)}秒\n`;
        winMessage += `总移动次数：${totalMoves}步`;
        
        if (this.gameMode === 'ai') {
            const aiMoves = this.moveHistory.filter(move => move.player === this.aiPlayer).length;
            const playerMoves = this.moveHistory.filter(move => move.player !== this.aiPlayer).length;
            
            if (winner === this.aiPlayer) {
                winMessage += `\nAI用了${aiMoves}步将所有棋子移动到目标区域获胜！`;
                console.log('AI获胜统计：', {
                    aiMoves,
                    playerMoves,
                    efficiency: (aiMoves / (aiMoves + playerMoves) * 100).toFixed(1) + '%',
                    allPiecesInTarget: true
                });
            } else {
                winMessage += `\n主人用了${playerMoves}步将所有棋子移动到目标区域获胜！`;
            }
        }
        
        setTimeout(() => {
            alert(winMessage);
        }, 100);
    }
    
    // 清除选择状态 - 放大1.2倍
    clearSelection() {
        if (this.selectedPiece) {
            // 恢复选中棋子的大小
            const groups = document.querySelectorAll('.piece-group');
            groups.forEach(group => {
                const groupQ = parseInt(group.getAttribute('data-q'));
                const groupR = parseInt(group.getAttribute('data-r'));
                if (groupQ === this.selectedPiece.q && groupR === this.selectedPiece.r) {
                    const pieceElement = group.querySelector('.piece');
                    const shadowElement = group.querySelector('circle:first-child');
                    if (pieceElement) {
                        pieceElement.setAttribute('r', 8.64); // 7.2 * 1.2
                        pieceElement.classList.remove('selected');
                    }
                    if (shadowElement) {
                        shadowElement.setAttribute('r', 8.64); // 7.2 * 1.2
                    }
                }
            });
        }
        
        this.selectedPiece = null;
        
        // 清除选中样式
        document.querySelectorAll('.selected').forEach(el => {
            el.classList.remove('selected');
        });
        
        // 使用新的清除方法
        this.clearValidMovesAndPreview();
    }
    
    // 切换玩家
    switchPlayer() {
        this.currentPlayerIndex = (this.currentPlayerIndex + 1) % this.activePlayers.length;
        this.updateCurrentPlayer();
    }
    
    // 更新当前玩家显示
    updateCurrentPlayer() {
        const playerNames = {
            red: '红方', blue: '蓝方', green: '绿方',
            yellow: '黄方', purple: '紫方', orange: '橙方'
        };
        
        const playerColors = {
            red: '#f44336', blue: '#2196f3', green: '#4caf50',
            yellow: '#FF8C00', purple: '#9c27b0', orange: '#ff9800'  // 将黄色从#ffeb3b改为#FF8C00(深橙色)
        };
        
        let playerName = playerNames[this.currentPlayer] || this.currentPlayer;
        
        // 在人机模式下显示是玩家还是AI
        if (this.gameMode === 'ai') {
            if (this.currentPlayer === this.aiPlayer) {
                playerName += ' (AI)';
            } else {
                playerName += ' (主人)';
            }
        }
        
        this.currentPlayerSpan.textContent = `当前玩家: ${playerName}`;
        this.currentPlayerSpan.style.color = playerColors[this.currentPlayer] || '#333';
    }
    
    // 检查胜利条件 - 改进版本
    checkWin() {
        // 检查每个激活玩家是否获胜
        for (const player of this.activePlayers) {
            if (this.checkPlayerWin(player)) {
                return player;
            }
        }
        return null;
    }
    
    // 检查特定玩家是否获胜
    checkPlayerWin(player) {
        // 获取该玩家的所有棋子
        const playerPieces = [];
        Object.keys(this.board).forEach(key => {
            if (this.board[key] === player) {
                const [q, r] = key.split(',').map(Number);
                playerPieces.push({ q, r });
            }
        });
        
        if (playerPieces.length === 0) return false;
        
        // 检查是否所有棋子都在目标区域
        return this.areAllPiecesInTargetArea(playerPieces, player);
    }
    
    // 检查所有棋子是否都在目标区域
    areAllPiecesInTargetArea(pieces, player) {
        const targetArea = this.getTargetArea(player);
        
        return pieces.every(piece => {
            return this.isInTargetArea(piece.q, piece.r, targetArea);
        });
    }
    
    // 获取玩家的目标区域定义
    getTargetArea(player) {
        const targetAreas = {
            red: { type: 'bottom', condition: (q, r) => r >= 5 && Math.abs(q) <= 4 }, // 蓝方起始区域
            blue: { type: 'top', condition: (q, r) => r <= -5 && Math.abs(q) <= 4 }, // 红方起始区域
            green: { type: 'bottom-right', condition: (q, r) => q >= 5 && Math.abs(r) <= 4 }, // 黄方起始区域
            yellow: { type: 'top-left', condition: (q, r) => q <= -5 && Math.abs(r) <= 4 }, // 绿方起始区域
            purple: { type: 'bottom-left', condition: (q, r) => q + r <= -5 && Math.abs(q) <= 4 && Math.abs(r) <= 4 }, // 橙方起始区域
            orange: { type: 'top-right', condition: (q, r) => q + r >= 5 && Math.abs(q) <= 4 && Math.abs(r) <= 4 } // 紫方起始区域
        };
        
        return targetAreas[player];
    }
    
    // 检查位置是否在目标区域内
    isInTargetArea(q, r, targetArea) {
        if (!targetArea) return false;
        return targetArea.condition(q, r);
    }
    
    // 重置游戏 - 添加统计重置
    resetGame() {
        this.board = this.initializeBoard();
        this.currentPlayerIndex = 0;
        this.selectedPiece = null;
        this.moveHistory = []; // 重置移动历史
        this.gameStartTime = Date.now(); // 记录游戏开始时间
        this.clearSelection();
        this.drawBoard();
        this.updateCurrentPlayer();
        
        console.log('游戏重置，开始新的对局');
        console.log(`AI控制：${this.aiPlayer}，人类控制：${this.humanPlayer}`);
        
        // 如果是人机游戏且AI先手（红方），让AI开始
        if (this.gameMode === 'ai' && this.currentPlayer === this.aiPlayer) {
            setTimeout(() => {
                this.makeAIMove();
            }, 1000);
        }
    }
    
    // 设置玩家数量
    setPlayerCount(count) {
        const playerConfigs = {
            2: ['green', 'yellow'], // 绿色先走，黄色后走
            3: ['green', 'yellow', 'red'],
            4: ['green', 'yellow', 'red', 'blue'],
            6: ['green', 'yellow', 'red', 'blue', 'purple', 'orange']
        };
        
        this.activePlayers = playerConfigs[count] || ['green', 'yellow'];
        
        // 在人机模式下，确保只有2个玩家
        if (this.gameMode === 'ai' && count !== 2) {
            console.log('人机游戏只支持2人模式');
            this.playerCountSelect.value = '2';
            this.activePlayers = ['green', 'yellow'];
        }
        
        this.resetGame();
    }
    
    // 设置事件监听器
    setupEventListeners() {
        this.resetBtn.addEventListener('click', () => this.resetGame());
        
        this.playerCountSelect.addEventListener('change', (e) => {
            this.setPlayerCount(parseInt(e.target.value));
        });
        
        this.gameModeSelect.addEventListener('change', (e) => {
            this.gameMode = e.target.value;
            console.log(`游戏模式切换为：${this.gameMode === 'ai' ? '人机游戏' : '人人游戏'}`);
            this.resetGame();
        });
        
        this.gameBoard.addEventListener('click', (e) => {
            if (e.target === this.gameBoard) {
                this.clearSelection();
            }
        });
    }
    
    // AI移动逻辑 - 改进为支持连续跳跃和最优路径，专注快速到达目标
    makeAIMove() {
        console.log('AI开始快速思考最优策略...');
        
        // 获取AI的所有棋子
        const aiPieces = [];
        Object.keys(this.board).forEach(key => {
            if (this.board[key] === this.aiPlayer) {
                const [q, r] = key.split(',').map(Number);
                aiPieces.push({ q, r });
            }
        });
        
        if (aiPieces.length === 0) {
            console.log('AI没有棋子可移动');
            return;
        }
        
        // 分析当前局面
        this.analyzeGameState(aiPieces);
        
        // 寻找最佳移动序列 - 优先考虑速度
        const bestMove = this.findOptimalMove(aiPieces);
        
        if (bestMove) {
            const distance = Math.abs(bestMove.toQ - bestMove.fromQ) + Math.abs(bestMove.toR - bestMove.fromR);
            console.log(`AI选择移动：从 (${bestMove.fromQ}, ${bestMove.fromR}) 到 (${bestMove.toQ}, ${bestMove.toR})，距离：${distance}`);
            this.executeBestMove(bestMove);
        } else {
            console.log('AI找不到有效移动，跳过回合');
            this.switchPlayer();
        }
    }
    
    // 分析当前游戏状态
    analyzeGameState(aiPieces) {
        let inTargetArea = 0;
        let nearTargetArea = 0;
        let totalDistance = 0;
        
        aiPieces.forEach(piece => {
            const distance = this.getDistanceToTarget(piece.q, piece.r, this.aiPlayer);
            totalDistance += distance;
            
            if (this.aiPlayer === 'yellow') {
                if (piece.q <= -5) {
                    inTargetArea++;
                } else if (piece.q <= -2) {
                    nearTargetArea++;
                }
            } else if (this.aiPlayer === 'green') {
                if (piece.q >= 5) {
                    inTargetArea++;
                } else if (piece.q >= 2) {
                    nearTargetArea++;
                }
            } else if (this.aiPlayer === 'red') {
                if (piece.r >= 5) {
                    inTargetArea++;
                } else if (piece.r >= 2) {
                    nearTargetArea++;
                }
            } else if (this.aiPlayer === 'blue') {
                if (piece.r <= -5) {
                    inTargetArea++;
                } else if (piece.r <= -2) {
                    nearTargetArea++;
                }
            }
        });
        
        const progress = (inTargetArea / aiPieces.length * 100).toFixed(1);
        console.log(`AI状态分析：${inTargetArea}/10个棋子在目标区域(${progress}%)，${nearTargetArea}个棋子接近目标，平均距离：${(totalDistance/aiPieces.length).toFixed(1)}`);
        
        // 如果接近胜利，调整策略优先级
        if (inTargetArea >= 7) {
            console.log('AI接近胜利，优先移动剩余棋子到目标区域');
        }
    }
    
    // 寻找最优移动 - 改进为全局棋子协调策略，专注于全部棋子到达目标
    findOptimalMove(aiPieces) {
        // 分析所有棋子的状态
        const pieceAnalysis = this.analyzePiecePositions(aiPieces);
        
        // 计算胜利进度
        const victoryProgress = pieceAnalysis.inTarget.length / aiPieces.length;
        
        // 如果接近胜利（70%以上棋子已到达），优先移动剩余棋子
        if (victoryProgress >= 0.7) {
            console.log(`AI胜利进度：${(victoryProgress * 100).toFixed(1)}%，专注于移动剩余棋子`);
            
            // 优先移动距离目标最近但还未到达的棋子
            const remainingPieces = [...pieceAnalysis.nearTarget, ...pieceAnalysis.midField, ...pieceAnalysis.backField];
            const urgentMoves = this.findUrgentTargetMoves(remainingPieces);
            if (urgentMoves.length > 0) {
                console.log('AI选择紧急目标移动');
                return this.selectBestFromMoves(urgentMoves);
            }
        }
        
        // 1. 优先级1：如果有棋子阻塞了其他棋子的最优路径，优先移动阻塞棋子
        const unblockingMoves = this.findUnblockingMoves(aiPieces, pieceAnalysis);
        if (unblockingMoves.length > 0) {
            console.log('AI选择解除阻塞的移动');
            return this.selectBestFromMoves(unblockingMoves);
        }
        
        // 2. 优先级2：移动距离目标最远且有好路径的棋子
        const backPieceMoves = this.findBackPieceMoves(aiPieces, pieceAnalysis);
        if (backPieceMoves.length > 0) {
            console.log('AI选择移动后方棋子');
            return this.selectBestFromMoves(backPieceMoves);
        }
        
        // 3. 优先级3：寻找能够连续跳跃到目标区域的移动
        const directTargetMoves = this.findDirectTargetMoves(aiPieces);
        if (directTargetMoves.length > 0) {
            console.log('AI选择直达目标的移动');
            return this.selectBestFromMoves(directTargetMoves);
        }
        
        // 4. 优先级4：寻找长距离跳跃移动，但要考虑全局影响
        const coordinatedJumpMoves = this.findCoordinatedJumpMoves(aiPieces, pieceAnalysis);
        if (coordinatedJumpMoves.length > 0) {
            console.log('AI选择协调跳跃移动');
            return this.selectBestFromMoves(coordinatedJumpMoves);
        }
        
        // 5. 最后选择：向目标方向的最佳移动
        const progressMoves = this.findProgressMoves(aiPieces);
        if (progressMoves.length > 0) {
            console.log('AI选择前进移动');
            return this.selectBestFromMoves(progressMoves);
        }
        
        return null;
    }
    
    // 寻找紧急目标移动（接近胜利时使用）
    findUrgentTargetMoves(remainingPieces) {
        const urgentMoves = [];
        
        // 按距离目标排序，优先移动最接近目标的棋子
        remainingPieces.sort((a, b) => a.distance - b.distance);
        
        // 只考虑最接近目标的几个棋子
        const priorityPieces = remainingPieces.slice(0, Math.min(3, remainingPieces.length));
        
        priorityPieces.forEach(piece => {
            const validMoves = this.getValidMoves(piece.q, piece.r);
            
            validMoves.forEach(([toQ, toR]) => {
                const currentDistance = this.getDistanceToTarget(piece.q, piece.r, this.aiPlayer);
                const newDistance = this.getDistanceToTarget(toQ, toR, this.aiPlayer);
                
                // 必须向目标前进
                if (newDistance < currentDistance) {
                    let score = this.evaluateMove(piece.q, piece.r, toQ, toR);
                    
                    // 如果能直接到达目标区域，给予巨大奖励
                    let isDirectTarget = false;
                    if (this.aiPlayer === 'yellow' && toQ <= -5) isDirectTarget = true;
                    else if (this.aiPlayer === 'green' && toQ >= 5) isDirectTarget = true;
                    else if (this.aiPlayer === 'red' && toR >= 5) isDirectTarget = true;
                    else if (this.aiPlayer === 'blue' && toR <= -5) isDirectTarget = true;
                    
                    if (isDirectTarget) {
                        score += 2000; // 超高优先级
                    }
                    
                    // 距离目标越近的棋子移动优先级越高
                    score += (10 - currentDistance) * 100;
                    
                    urgentMoves.push({
                        fromQ: piece.q,
                        fromR: piece.r,
                        toQ: toQ,
                        toR: toR,
                        score: score,
                        type: 'urgent',
                        progress: currentDistance - newDistance
                    });
                }
            });
        });
        
        return urgentMoves.sort((a, b) => b.score - a.score);
    }
    
    // 分析所有棋子的位置状态
    analyzePiecePositions(aiPieces) {
        const analysis = {
            inTarget: [],      // 已在目标区域的棋子
            nearTarget: [],    // 接近目标区域的棋子
            midField: [],      // 中场棋子
            backField: [],     // 后方棋子
            totalDistance: 0,
            averageDistance: 0
        };
        
        let totalDistance = 0;
        
        aiPieces.forEach(piece => {
            const distance = this.getDistanceToTarget(piece.q, piece.r, this.aiPlayer);
            totalDistance += distance;
            
            if (this.aiPlayer === 'yellow') {
                // 黄方AI分析
                if (piece.q <= -5) {
                    analysis.inTarget.push({...piece, distance});
                } else if (piece.q <= -2) {
                    analysis.nearTarget.push({...piece, distance});
                } else if (piece.q <= 2) {
                    analysis.midField.push({...piece, distance});
                } else {
                    analysis.backField.push({...piece, distance});
                }
            } else if (this.aiPlayer === 'green') {
                // 绿方AI分析
                if (piece.q >= 5) {
                    analysis.inTarget.push({...piece, distance});
                } else if (piece.q >= 2) {
                    analysis.nearTarget.push({...piece, distance});
                } else if (piece.q >= -2) {
                    analysis.midField.push({...piece, distance});
                } else {
                    analysis.backField.push({...piece, distance});
                }
            } else if (this.aiPlayer === 'red') {
                // 红方AI分析
                if (piece.r >= 5) {
                    analysis.inTarget.push({...piece, distance});
                } else if (piece.r >= 2) {
                    analysis.nearTarget.push({...piece, distance});
                } else if (piece.r >= -2) {
                    analysis.midField.push({...piece, distance});
                } else {
                    analysis.backField.push({...piece, distance});
                }
            } else if (this.aiPlayer === 'blue') {
                // 蓝方AI分析
                if (piece.r <= -5) {
                    analysis.inTarget.push({...piece, distance});
                } else if (piece.r <= -2) {
                    analysis.nearTarget.push({...piece, distance});
                } else if (piece.r <= 2) {
                    analysis.midField.push({...piece, distance});
                } else {
                    analysis.backField.push({...piece, distance});
                }
            }
        });
        
        analysis.totalDistance = totalDistance;
        analysis.averageDistance = totalDistance / aiPieces.length;
        
        // 按距离排序，距离最远的在前
        analysis.backField.sort((a, b) => b.distance - a.distance);
        analysis.midField.sort((a, b) => b.distance - a.distance);
        analysis.nearTarget.sort((a, b) => b.distance - a.distance);
        
        console.log(`棋子分布：目标区域${analysis.inTarget.length}个，接近目标${analysis.nearTarget.length}个，中场${analysis.midField.length}个，后方${analysis.backField.length}个`);
        
        return analysis;
    }
    
    // 寻找解除阻塞的移动
    findUnblockingMoves(aiPieces, analysis) {
        const unblockingMoves = [];
        
        // 检查是否有棋子阻塞了关键路径
        const criticalPaths = this.identifyCriticalPaths(analysis);
        
        aiPieces.forEach(piece => {
            const validMoves = this.getValidMoves(piece.q, piece.r);
            
            validMoves.forEach(([toQ, toR]) => {
                // 检查这个移动是否能解除关键路径的阻塞
                if (this.doesMoveUnblockPath(piece, {q: toQ, r: toR}, criticalPaths)) {
                    const score = this.evaluateMove(piece.q, piece.r, toQ, toR) + 500; // 高优先级
                    unblockingMoves.push({
                        fromQ: piece.q,
                        fromR: piece.r,
                        toQ: toQ,
                        toR: toR,
                        score: score,
                        type: 'unblocking'
                    });
                }
            });
        });
        
        return unblockingMoves;
    }
    
    // 识别关键路径
    identifyCriticalPaths(analysis) {
        const paths = [];
        
        // 为后方棋子识别到目标的最短路径
        analysis.backField.forEach(piece => {
            const path = this.findShortestPathToTarget(piece);
            if (path.length > 0) {
                paths.push({
                    piece: piece,
                    path: path,
                    priority: piece.distance // 距离越远优先级越高
                });
            }
        });
        
        return paths.sort((a, b) => b.priority - a.priority);
    }
    
    // 寻找到目标的最短路径
    findShortestPathToTarget(piece) {
        // 简化的路径查找 - 直线方向到目标区域
        const path = [];
        const targetQ = 2; // 目标区域中心
        const targetR = -6;
        
        let currentQ = piece.q;
        let currentR = piece.r;
        
        // 计算大致方向
        while (Math.abs(currentQ - targetQ) > 1 || Math.abs(currentR - targetR) > 1) {
            const deltaQ = targetQ - currentQ;
            const deltaR = targetR - currentR;
            
            // 选择最大的移动方向
            let nextQ = currentQ;
            let nextR = currentR;
            
            if (Math.abs(deltaQ) > Math.abs(deltaR)) {
                nextQ += deltaQ > 0 ? 1 : -1;
            } else {
                nextR += deltaR > 0 ? 1 : -1;
            }
            
            path.push({q: nextQ, r: nextR});
            currentQ = nextQ;
            currentR = nextR;
            
            // 防止无限循环
            if (path.length > 15) break;
        }
        
        return path;
    }
    
    // 检查移动是否解除路径阻塞
    doesMoveUnblockPath(piece, newPos, criticalPaths) {
        // 检查移动后是否为其他棋子让出了关键位置
        return criticalPaths.some(pathInfo => {
            return pathInfo.path.some(pathPos => {
                return pathPos.q === piece.q && pathPos.r === piece.r;
            });
        });
    }
    
    // 寻找后方棋子的移动 - 优化为更激进的推进策略
    findBackPieceMoves(aiPieces, analysis) {
        const backMoves = [];
        
        // 优先移动最远的后方棋子，增加考虑数量
        const piecesToMove = [...analysis.backField, ...analysis.midField].slice(0, 5); // 从3个增加到5个
        
        piecesToMove.forEach(piece => {
            const validMoves = this.getValidMoves(piece.q, piece.r);
            
            validMoves.forEach(([toQ, toR]) => {
                const currentDistance = this.getDistanceToTarget(piece.q, piece.r, this.aiPlayer);
                const newDistance = this.getDistanceToTarget(toQ, toR, this.aiPlayer);
                
                // 必须向目标前进
                if (newDistance < currentDistance) {
                    let score = this.evaluateMove(piece.q, piece.r, toQ, toR);
                    
                    // 后方棋子移动给更大奖励
                    const progressValue = (currentDistance - newDistance);
                    score += progressValue * 80; // 增加从50到80
                    
                    // 跳跃移动额外奖励
                    const jumpDistance = Math.abs(toQ - piece.q) + Math.abs(toR - piece.r);
                    if (jumpDistance > 1) {
                        score += jumpDistance * 50; // 增加从30到50
                    }
                    
                    // 距离起始位置越远的棋子，移动优先级越高
                    score += piece.distance * 10;
                    
                    backMoves.push({
                        fromQ: piece.q,
                        fromR: piece.r,
                        toQ: toQ,
                        toR: toR,
                        score: score,
                        type: 'backPiece',
                        progress: progressValue,
                        originalDistance: piece.distance
                    });
                }
            });
        });
        
        return backMoves.sort((a, b) => {
            // 综合考虑进度、原始距离和分数
            const aValue = a.progress * 100 + a.originalDistance * 20 + a.score;
            const bValue = b.progress * 100 + b.originalDistance * 20 + b.score;
            return bValue - aValue;
        });
    }
    
    // 寻找协调的跳跃移动
    findCoordinatedJumpMoves(aiPieces, analysis) {
        const coordinatedMoves = [];
        
        // 为每个不在目标区域的棋子寻找跳跃移动
        const activePieces = [...analysis.backField, ...analysis.midField, ...analysis.nearTarget];
        
        activePieces.forEach(piece => {
            const validMoves = this.getValidMoves(piece.q, piece.r);
            
            validMoves.forEach(([toQ, toR]) => {
                const jumpDistance = Math.abs(toQ - piece.q) + Math.abs(toR - piece.r);
                
                if (jumpDistance >= 2) { // 跳跃移动
                    let score = this.evaluateMove(piece.q, piece.r, toQ, toR);
                    
                    // 评估这个移动对整体进度的贡献
                    const globalImpact = this.evaluateGlobalImpact(piece, {q: toQ, r: toR}, analysis);
                    score += globalImpact;
                    
                    coordinatedMoves.push({
                        fromQ: piece.q,
                        fromR: piece.r,
                        toQ: toQ,
                        toR: toR,
                        score: score,
                        type: 'coordinated',
                        jumpDistance: jumpDistance
                    });
                }
            });
        });
        
        return coordinatedMoves.sort((a, b) => b.score - a.score);
    }
    
    // 评估移动对全局的影响
    evaluateGlobalImpact(piece, newPos, analysis) {
        let impact = 0;
        
        // 如果移动后为其他棋子创造了跳跃机会
        const wouldCreateJumpOpportunity = this.wouldCreateJumpOpportunity(piece, newPos, analysis);
        if (wouldCreateJumpOpportunity) {
            impact += 20;
        }
        
        // 如果移动到了一个能帮助其他棋子的位置
        const wouldHelpOthers = this.wouldHelpOtherPieces(newPos, analysis);
        if (wouldHelpOthers) {
            impact += 15;
        }
        
        // 如果移动避免了拥堵
        const avoidsTrafficJam = this.avoidsTrafficJam(piece, newPos, analysis);
        if (avoidsTrafficJam) {
            impact += 25;
        }
        
        return impact;
    }
    
    // 检查是否为其他棋子创造跳跃机会
    wouldCreateJumpOpportunity(piece, newPos, analysis) {
        // 简化检查：看新位置是否在其他棋子的跳跃路径上
        const otherPieces = [...analysis.backField, ...analysis.midField, ...analysis.nearTarget]
            .filter(p => p.q !== piece.q || p.r !== piece.r);
        
        return otherPieces.some(otherPiece => {
            const distance = Math.abs(newPos.q - otherPiece.q) + Math.abs(newPos.r - otherPiece.r);
            return distance === 1; // 相邻位置可以被跳跃
        });
    }
    
    // 检查是否帮助其他棋子
    wouldHelpOtherPieces(newPos, analysis) {
        // 检查新位置是否在通往目标的关键路径上
        if (this.aiPlayer === 'yellow') {
            // 黄方：在中心通道或接近绿方目标区域
            return (Math.abs(newPos.r) <= 2 && newPos.q >= -4 && newPos.q <= 0);
        } else if (this.aiPlayer === 'green') {
            // 绿方：在中心通道或接近黄方目标区域
            return (Math.abs(newPos.r) <= 2 && newPos.q >= 0 && newPos.q <= 4);
        } else if (this.aiPlayer === 'red') {
            // 红方：在中心通道或接近蓝方目标区域
            return (Math.abs(newPos.q) <= 2 && newPos.r >= 0 && newPos.r <= 4);
        } else if (this.aiPlayer === 'blue') {
            // 蓝方：在中心通道或接近红方目标区域
            return (Math.abs(newPos.q) <= 2 && newPos.r >= -4 && newPos.r <= 0);
        }
        return false;
    }
    
    // 检查是否避免拥堵
    avoidsTrafficJam(piece, newPos, analysis) {
        // 检查原位置周围是否有很多己方棋子
        const adjacent = this.getAdjacentPositions(piece.q, piece.r);
        let nearbyPieces = 0;
        
        adjacent.forEach(([adjQ, adjR]) => {
            if (this.board[`${adjQ},${adjR}`] === this.aiPlayer) {
                nearbyPieces++;
            }
        });
        
        return nearbyPieces >= 2; // 如果周围有2个以上己方棋子，移动可以避免拥堵
    }
    
    // 寻找能直接到达目标区域的移动
    findDirectTargetMoves(aiPieces) {
        const targetMoves = [];
        
        aiPieces.forEach(piece => {
            const validMoves = this.getValidMoves(piece.q, piece.r);
            
            validMoves.forEach(([toQ, toR]) => {
                let isTargetMove = false;
                
                if (this.aiPlayer === 'yellow' && toQ <= -5) {
                    isTargetMove = true;
                } else if (this.aiPlayer === 'green' && toQ >= 5) {
                    isTargetMove = true;
                } else if (this.aiPlayer === 'red' && toR >= 5) {
                    isTargetMove = true;
                } else if (this.aiPlayer === 'blue' && toR <= -5) {
                    isTargetMove = true;
                }
                
                if (isTargetMove) {
                    const score = this.evaluateMove(piece.q, piece.r, toQ, toR);
                    targetMoves.push({
                        fromQ: piece.q,
                        fromR: piece.r,
                        toQ: toQ,
                        toR: toR,
                        score: score + 1000 // 巨大奖励
                    });
                }
            });
        });
        
        return targetMoves;
    }
    
    // 寻找长距离跳跃移动 - 优化为更激进的策略
    findLongJumpMoves(aiPieces) {
        const jumpMoves = [];
        
        aiPieces.forEach(piece => {
            const validMoves = this.getValidMoves(piece.q, piece.r);
            
            validMoves.forEach(([toQ, toR]) => {
                const distance = Math.abs(toQ - piece.q) + Math.abs(toR - piece.r);
                if (distance >= 2) { // 降低门槛，2格以上就算长距离
                    const score = this.evaluateMove(piece.q, piece.r, toQ, toR);
                    
                    // 额外的方向性奖励
                    let directionBonus = 0;
                    if (this.aiPlayer === 'yellow') {
                        // 黄方：向左上方向移动奖励更多
                        if (toQ < piece.q) {
                            directionBonus += (piece.q - toQ) * 20;
                        }
                    }
                    
                    jumpMoves.push({
                        fromQ: piece.q,
                        fromR: piece.r,
                        toQ: toQ,
                        toR: toR,
                        score: score + directionBonus,
                        distance: distance
                    });
                }
            });
        });
        
        // 按距离和分数排序，优先选择最远且分数最高的移动
        return jumpMoves.sort((a, b) => {
            const aValue = a.distance * 50 + a.score;
            const bValue = b.distance * 50 + b.score;
            return bValue - aValue;
        });
    }
    
    // 寻找向目标前进的移动
    findProgressMoves(aiPieces) {
        const progressMoves = [];
        
        aiPieces.forEach(piece => {
            const validMoves = this.getValidMoves(piece.q, piece.r);
            const currentDistance = this.getDistanceToTarget(piece.q, piece.r, this.aiPlayer);
            
            validMoves.forEach(([toQ, toR]) => {
                const newDistance = this.getDistanceToTarget(toQ, toR, this.aiPlayer);
                if (newDistance < currentDistance) { // 确实向目标前进
                    const score = this.evaluateMove(piece.q, piece.r, toQ, toR);
                    progressMoves.push({
                        fromQ: piece.q,
                        fromR: piece.r,
                        toQ: toQ,
                        toR: toR,
                        score: score,
                        progress: currentDistance - newDistance
                    });
                }
            });
        });
        
        return progressMoves.sort((a, b) => (b.progress * 20 + b.score) - (a.progress * 20 + a.score));
    }
    
    // 从移动列表中选择最佳移动
    selectBestFromMoves(moves) {
        if (moves.length === 0) return null;
        
        // 返回分数最高的移动
        return moves.reduce((best, current) => {
            return current.score > best.score ? current : best;
        });
    }
    
    // 执行最佳移动
    executeBestMove(move) {
        // 检查是否是连续跳跃的开始
        const distance = Math.abs(move.toQ - move.fromQ) + Math.abs(move.toR - move.fromR);
        if (distance > 1) {
            console.log(`AI执行跳跃移动，距离：${distance}`);
        }
        
        this.movePiece(move.fromQ, move.fromR, move.toQ, move.toR);
    }
    
    // 寻找AI的最佳移动
    findBestAIMove(aiPieces) {
        let bestMove = null;
        let bestScore = -Infinity;
        
        // 遍历所有AI棋子的所有可能移动
        for (const piece of aiPieces) {
            const validMoves = this.getValidMoves(piece.q, piece.r);
            
            for (const [toQ, toR] of validMoves) {
                const score = this.evaluateMove(piece.q, piece.r, toQ, toR);
                
                if (score > bestScore) {
                    bestScore = score;
                    bestMove = {
                        fromQ: piece.q,
                        fromR: piece.r,
                        toQ: toQ,
                        toR: toR
                    };
                }
            }
        }
        
        return bestMove;
    }
    
    // 评估移动的分数 - 改进为最快完成游戏的策略，专注黄色AI快速到达绿方区域
    evaluateMove(fromQ, fromR, toQ, toR) {
        let score = 0;
        
        // 1. 目标导向：计算到目标区域的距离改进 - 最高权重
        const targetScore = this.calculateTargetScore(fromQ, fromR, toQ, toR);
        score += targetScore * 150; // 增加权重从100到150
        
        // 2. 跳跃奖励：优先选择跳跃移动 - 大幅提升
        const jumpScore = this.calculateJumpScore(fromQ, fromR, toQ, toR);
        score += jumpScore * 80; // 增加权重从50到80
        
        // 3. 位置优势：评估目标位置的战略价值
        const positionScore = this.calculatePositionScore(toQ, toR);
        score += positionScore * 40; // 增加权重从30到40
        
        // 4. 阻塞避免：避免阻塞其他棋子的路径
        const blockingScore = this.calculateBlockingScore(toQ, toR);
        score += blockingScore * 25; // 增加权重从20到25
        
        // 5. 连续跳跃潜力：评估是否能继续跳跃
        const continuousJumpScore = this.calculateContinuousJumpPotential(toQ, toR);
        score += continuousJumpScore * 60; // 增加权重从40到60
        
        // 6. 新增：速度奖励 - 鼓励快速前进
        const speedBonus = this.calculateSpeedBonus(fromQ, fromR, toQ, toR);
        score += speedBonus * 50;
        
        return score;
    }
    
    // 新增：计算速度奖励
    calculateSpeedBonus(fromQ, fromR, toQ, toR) {
        let bonus = 0;
        
        if (this.aiPlayer === 'yellow') {
            // 黄方：向左上方移动（q减少）给予奖励
            const qProgress = fromQ - toQ; // q减少为正值
            if (qProgress > 0) {
                bonus += qProgress * 10; // 每向左移动一格奖励10分
            }
            
            // 大跨度移动额外奖励
            const totalDistance = Math.abs(toQ - fromQ) + Math.abs(toR - fromR);
            if (totalDistance >= 3) {
                bonus += totalDistance * 15; // 长距离跳跃额外奖励
            }
            
            // 如果移动后更接近绿方区域边界，给予额外奖励
            if (toQ <= -3) {
                bonus += 20; // 接近目标区域奖励
            }
            if (toQ <= -5) {
                bonus += 50; // 进入目标区域巨大奖励
            }
        }
        
        return bonus;
    }
    
    // 计算目标导向分数
    calculateTargetScore(fromQ, fromR, toQ, toR) {
        if (this.aiPlayer === 'yellow') {
            // 黄方目标是绿方区域（q <= -5的区域）
            const fromDistance = this.getDistanceToTarget(fromQ, fromR, 'yellow');
            const toDistance = this.getDistanceToTarget(toQ, toR, 'yellow');
            return fromDistance - toDistance; // 距离减少得分为正
        } else if (this.aiPlayer === 'green') {
            // 绿方目标是黄方区域（q >= 5的区域）
            const fromDistance = this.getDistanceToTarget(fromQ, fromR, 'green');
            const toDistance = this.getDistanceToTarget(toQ, toR, 'green');
            return fromDistance - toDistance; // 距离减少得分为正
        } else if (this.aiPlayer === 'red') {
            // 红方目标是蓝方区域（r >= 5的区域）
            const fromDistance = this.getDistanceToTarget(fromQ, fromR, 'red');
            const toDistance = this.getDistanceToTarget(toQ, toR, 'red');
            return fromDistance - toDistance; // 距离减少得分为正
        } else if (this.aiPlayer === 'blue') {
            // 蓝方目标是红方区域（r <= -5的区域）
            const fromDistance = this.getDistanceToTarget(fromQ, fromR, 'blue');
            const toDistance = this.getDistanceToTarget(toQ, toR, 'blue');
            return fromDistance - toDistance; // 距离减少得分为正
        }
        return 0;
    }
    
    // 计算到目标区域的距离
    getDistanceToTarget(q, r, player) {
        if (player === 'yellow') {
            // 黄方目标：绿方区域的中心点大约在 (-6, 2)
            const targetQ = -6;
            const targetR = 2;
            return Math.abs(q - targetQ) + Math.abs(r - targetR);
        } else if (player === 'green') {
            // 绿方目标：黄方区域的中心点大约在 (6, -2)
            const targetQ = 6;
            const targetR = -2;
            return Math.abs(q - targetQ) + Math.abs(r - targetR);
        } else if (player === 'red') {
            // 红方目标：蓝方区域的中心点大约在 (0, 6)
            const targetQ = 0;
            const targetR = 6;
            return Math.abs(q - targetQ) + Math.abs(r - targetR);
        } else if (player === 'blue') {
            // 蓝方目标：红方区域的中心点大约在 (0, -6)
            const targetQ = 0;
            const targetR = -6;
            return Math.abs(q - targetQ) + Math.abs(r - targetR);
        }
        return 0;
    }
    
    // 计算跳跃分数 - 优化为更激进的跳跃策略
    calculateJumpScore(fromQ, fromR, toQ, toR) {
        const distance = Math.abs(toQ - fromQ) + Math.abs(toR - fromR);
        if (distance > 1) {
            // 跳跃距离越远，分数越高，且增长更快
            let jumpScore = distance * distance * 3; // 平方增长，鼓励长距离跳跃
            
            // 超长跳跃额外奖励
            if (distance >= 4) {
                jumpScore += 30; // 4格以上跳跃额外奖励
            }
            if (distance >= 6) {
                jumpScore += 50; // 6格以上跳跃巨大奖励
            }
            
            return Math.min(jumpScore, 100); // 限制最大分数避免过度偏重
        }
        return -10; // 普通移动给负分，强烈鼓励跳跃
    }
    
    // 计算位置战略价值
    calculatePositionScore(q, r) {
        let score = 0;
        
        if (this.aiPlayer === 'yellow') {
            // 黄方AI：优先占据通向绿方区域的关键路径
            // 中心区域的位置更有价值（便于跳跃）
            if (Math.abs(r) <= 2 && q >= -2 && q <= 2) {
                score += 5; // 中心区域奖励
            }
            
            // 已经进入目标区域的位置给高分
            if (q <= -5) {
                score += 20; // 目标区域内高分
                // 目标区域内越深入越好
                score += Math.abs(q + 5) * 3;
            }
        } else if (this.aiPlayer === 'green') {
            // 绿方AI：优先占据通向黄方区域的关键路径
            // 中心区域的位置更有价值（便于跳跃）
            if (Math.abs(r) <= 2 && q >= -2 && q <= 2) {
                score += 5; // 中心区域奖励
            }
            
            // 已经进入目标区域的位置给高分
            if (q >= 5) {
                score += 20; // 目标区域内高分
                // 目标区域内越深入越好
                score += Math.abs(q - 5) * 3;
            }
        } else if (this.aiPlayer === 'red') {
            // 红方AI：优先占据通向蓝方区域的关键路径
            // 中心区域的位置更有价值（便于跳跃）
            if (Math.abs(q) <= 2 && r >= -2 && r <= 2) {
                score += 5; // 中心区域奖励
            }
            
            // 已经进入目标区域的位置给高分
            if (r >= 5) {
                score += 20; // 目标区域内高分
                // 目标区域内越深入越好
                score += Math.abs(r - 5) * 3;
            }
        } else if (this.aiPlayer === 'blue') {
            // 蓝方AI：优先占据通向红方区域的关键路径
            // 中心区域的位置更有价值（便于跳跃）
            if (Math.abs(q) <= 2 && r >= -2 && r <= 2) {
                score += 5; // 中心区域奖励
            }
            
            // 已经进入目标区域的位置给高分
            if (r <= -5) {
                score += 20; // 目标区域内高分
                // 目标区域内越深入越好
                score += Math.abs(r + 5) * 3;
            }
        }
        
        return score;
    }
    
    // 计算阻塞分数（避免阻塞己方棋子）
    calculateBlockingScore(q, r) {
        let score = 0;
        
        // 检查周围是否有己方棋子
        const adjacent = this.getAdjacentPositions(q, r);
        let ownPiecesNearby = 0;
        
        adjacent.forEach(([adjQ, adjR]) => {
            if (this.board[`${adjQ},${adjR}`] === this.aiPlayer) {
                ownPiecesNearby++;
            }
        });
        
        // 如果周围己方棋子太多，可能造成拥堵
        if (ownPiecesNearby >= 3) {
            score -= 10;
        } else if (ownPiecesNearby === 0) {
            score += 2; // 独立位置稍微有利
        }
        
        return score;
    }
    
    // 计算连续跳跃潜力
    calculateContinuousJumpPotential(q, r) {
        let score = 0;
        
        // 模拟从这个位置能否继续跳跃
        const possibleJumps = this.getValidMoves(q, r).filter(([moveQ, moveR]) => {
            const distance = Math.abs(moveQ - q) + Math.abs(moveR - r);
            return distance > 1; // 只考虑跳跃移动
        });
        
        // 能跳跃的选择越多越好
        score += possibleJumps.length * 2;
        
        // 如果能跳跃到更接近目标的位置，额外奖励
        possibleJumps.forEach(([jumpQ, jumpR]) => {
            const currentDistance = this.getDistanceToTarget(q, r, this.aiPlayer);
            const jumpDistance = this.getDistanceToTarget(jumpQ, jumpR, this.aiPlayer);
            if (jumpDistance < currentDistance) {
                score += 3;
            }
        });
        
        return score;
    }
    
    // 寻找AI的最佳移动 - 改进算法
    findBestAIMove(aiPieces) {
        let bestMove = null;
        let bestScore = -Infinity;
        
        // 首先检查是否有棋子可以直接到达目标区域
        for (const piece of aiPieces) {
            const validMoves = this.getValidMoves(piece.q, piece.r);
            
            for (const [toQ, toR] of validMoves) {
                // 如果能直接到达目标区域，优先考虑
                if (this.aiPlayer === 'blue' && toR <= -5) {
                    const score = this.evaluateMove(piece.q, piece.r, toQ, toR) + 1000; // 巨大奖励
                    
                    if (score > bestScore) {
                        bestScore = score;
                        bestMove = {
                            fromQ: piece.q,
                            fromR: piece.r,
                            toQ: toQ,
                            toR: toR
                        };
                    }
                }
            }
        }
        
        // 如果没有直接到达目标的移动，寻找最佳策略移动
        if (!bestMove) {
            for (const piece of aiPieces) {
                const validMoves = this.getValidMoves(piece.q, piece.r);
                
                for (const [toQ, toR] of validMoves) {
                    const score = this.evaluateMove(piece.q, piece.r, toQ, toR);
                    
                    if (score > bestScore) {
                        bestScore = score;
                        bestMove = {
                            fromQ: piece.q,
                            fromR: piece.r,
                            toQ: toQ,
                            toR: toR
                        };
                    }
                }
            }
        }
        
        // 如果找到了移动，检查是否是多步跳跃的一部分
        if (bestMove) {
            console.log(`AI评估最佳移动：从(${bestMove.fromQ},${bestMove.fromR})到(${bestMove.toQ},${bestMove.toR})，分数：${bestScore.toFixed(2)}`);
        }
        
        return bestMove;
    }
}

// 初始化游戏
document.addEventListener('DOMContentLoaded', () => {
    new ChineseCheckers();
});