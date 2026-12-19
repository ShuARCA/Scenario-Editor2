import { describe, it, expect, vi } from 'vitest';
import { AlignmentHelper } from '../src/flowchart/AlignmentHelper.js';

describe('AlignmentHelper (ノード整列・サイズ調整・等間隔配置)', () => {
    // テスト用のサンプルシェイプ生成ヘルパー
    const createSampleShapes = () => [
        { id: 'shape-1', x: 100, y: 50, width: 120, height: 60, element: { style: {} } },
        { id: 'shape-2', x: 300, y: 150, width: 80, height: 40, element: { style: {} } },
        { id: 'shape-3', x: 200, y: 250, width: 100, height: 80, element: { style: {} } },
    ];

    describe('水平整列', () => {
        it('alignLeft で全シェイプが最小X座標に揃うこと', () => {
            const shapes = createSampleShapes(); // x: 100, 300, 200 => minX: 100
            const changed = AlignmentHelper.alignLeft(shapes);

            expect(changed).toBe(true);
            expect(shapes[0].x).toBe(100);
            expect(shapes[1].x).toBe(100);
            expect(shapes[2].x).toBe(100);
        });

        it('alignCenterHorizontal で全シェイプの水平中心がバウンディングボックス中心に揃うこと', () => {
            const shapes = createSampleShapes();
            // shape-1: x=100, w=120 (right=220)
            // shape-2: x=300, w=80  (right=380)
            // shape-3: x=200, w=100 (right=300)
            // minX = 100, maxXRight = 380 => centerX = (100 + 380) / 2 = 240
            const changed = AlignmentHelper.alignCenterHorizontal(shapes);

            expect(changed).toBe(true);
            expect(shapes[0].x).toBe(240 - 120 / 2); // 180
            expect(shapes[1].x).toBe(240 - 80 / 2);  // 200
            expect(shapes[2].x).toBe(240 - 100 / 2); // 190
        });

        it('alignRight で全シェイプの右端が最大右端座標に揃うこと', () => {
            const shapes = createSampleShapes();
            // maxRight = 380 (shape-2: 300 + 80)
            const changed = AlignmentHelper.alignRight(shapes);

            expect(changed).toBe(true);
            expect(shapes[0].x).toBe(380 - 120); // 260
            expect(shapes[1].x).toBe(380 - 80);  // 300
            expect(shapes[2].x).toBe(380 - 100); // 280
        });
    });

    describe('垂直整列', () => {
        it('alignTop で全シェイプが最小Y座標に揃うこと', () => {
            const shapes = createSampleShapes(); // y: 50, 150, 250 => minY: 50
            const changed = AlignmentHelper.alignTop(shapes);

            expect(changed).toBe(true);
            expect(shapes[0].y).toBe(50);
            expect(shapes[1].y).toBe(50);
            expect(shapes[2].y).toBe(50);
        });

        it('alignCenterVertical で全シェイプの垂直中心がバウンディングボックス中心に揃うこと', () => {
            const shapes = createSampleShapes();
            // shape-1: y=50, h=60   (bottom=110)
            // shape-2: y=150, h=40  (bottom=190)
            // shape-3: y=250, h=80  (bottom=330)
            // minY = 50, maxYBottom = 330 => centerY = (50 + 330) / 2 = 190
            const changed = AlignmentHelper.alignCenterVertical(shapes);

            expect(changed).toBe(true);
            expect(shapes[0].y).toBe(190 - 60 / 2); // 160
            expect(shapes[1].y).toBe(190 - 40 / 2); // 170
            expect(shapes[2].y).toBe(190 - 80 / 2); // 150
        });

        it('alignBottom で全シェイプの下端が最大下端座標に揃うこと', () => {
            const shapes = createSampleShapes();
            // maxBottom = 330 (shape-3: 250 + 80)
            const changed = AlignmentHelper.alignBottom(shapes);

            expect(changed).toBe(true);
            expect(shapes[0].y).toBe(330 - 60); // 270
            expect(shapes[1].y).toBe(330 - 40); // 290
            expect(shapes[2].y).toBe(330 - 80); // 250
        });
    });

    describe('サイズ調整（等幅・等高さ）', () => {
        it('matchWidth で基準シェイプ（右クリックしたノード）の幅に全シェイプが揃うこと', () => {
            const shapes = createSampleShapes(); // widths: 120, 80, 100
            const refShape = shapes[1]; // width: 80
            const changed = AlignmentHelper.matchWidth(shapes, refShape);

            expect(changed).toBe(true);
            expect(shapes[0].width).toBe(80);
            expect(shapes[1].width).toBe(80);
            expect(shapes[2].width).toBe(80);
        });

        it('matchWidth で基準シェイプが未指定の場合は最大幅に揃うこと', () => {
            const shapes = createSampleShapes(); // widths: 120, 80, 100 => max: 120
            const changed = AlignmentHelper.matchWidth(shapes, null);

            expect(changed).toBe(true);
            expect(shapes[0].width).toBe(120);
            expect(shapes[1].width).toBe(120);
            expect(shapes[2].width).toBe(120);
        });

        it('matchHeight で基準シェイプ（右クリックしたノード）の高さに全シェイプが揃うこと', () => {
            const shapes = createSampleShapes(); // heights: 60, 40, 80
            const refShape = shapes[0]; // height: 60
            const changed = AlignmentHelper.matchHeight(shapes, refShape);

            expect(changed).toBe(true);
            expect(shapes[0].height).toBe(60);
            expect(shapes[1].height).toBe(60);
            expect(shapes[2].height).toBe(60);
        });

        it('matchHeight で基準シェイプが未指定の場合は最大高さに揃うこと', () => {
            const shapes = createSampleShapes(); // heights: 60, 40, 80 => max: 80
            const changed = AlignmentHelper.matchHeight(shapes, null);

            expect(changed).toBe(true);
            expect(shapes[0].height).toBe(80);
            expect(shapes[1].height).toBe(80);
            expect(shapes[2].height).toBe(80);
        });
    });

    describe('等間隔配置（水平・垂直）', () => {
        it('distributeHorizontal で3つのノードがX軸方向に等間隔に配置されること', () => {
            // first: x=0, w=100
            // middle: x=150, w=100
            // last: x=400, w=100
            // totalSpan = 400 - (0 + 100) = 300
            // totalGap = 300 - 100 = 200
            // gap = 200 / 2 = 100
            // new middle.x = 0 + 100 + 100 = 200
            const shapes = [
                { id: '1', x: 0, y: 0, width: 100, height: 50 },
                { id: '2', x: 150, y: 0, width: 100, height: 50 },
                { id: '3', x: 400, y: 0, width: 100, height: 50 },
            ];
            const changed = AlignmentHelper.distributeHorizontal(shapes);

            expect(changed).toBe(true);
            expect(shapes[0].x).toBe(0);
            expect(shapes[1].x).toBe(200);
            expect(shapes[2].x).toBe(400);
        });

        it('distributeVertical で3つのノードがY軸方向に等間隔に配置されること', () => {
            const shapes = [
                { id: '1', x: 0, y: 0, width: 50, height: 100 },
                { id: '2', x: 0, y: 120, width: 50, height: 100 },
                { id: '3', x: 0, y: 500, width: 50, height: 100 },
            ];
            // totalSpan = 500 - (0 + 100) = 400
            // totalGap = 400 - 100 = 300
            // gap = 300 / 2 = 150
            // new middle.y = 0 + 100 + 150 = 250
            const changed = AlignmentHelper.distributeVertical(shapes);

            expect(changed).toBe(true);
            expect(shapes[0].y).toBe(0);
            expect(shapes[1].y).toBe(250);
            expect(shapes[2].y).toBe(500);
        });

        it('ノードが2個以下の場合は等間隔配置を実行しないこと', () => {
            const shapes = [
                { id: '1', x: 0, y: 0, width: 100, height: 50 },
                { id: '2', x: 200, y: 0, width: 100, height: 50 },
            ];
            expect(AlignmentHelper.distributeHorizontal(shapes)).toBe(false);
            expect(AlignmentHelper.distributeVertical(shapes)).toBe(false);
        });
    });

    describe('applyAlignment 統合適用処理', () => {
        it('applyAlignment 実行時に FlowchartApp の DOM更新・接続線再描画・変更通知が呼ばれること', () => {
            const shapes = createSampleShapes();
            const mockApp = {
                shapeManager: {
                    updateShapePosition: vi.fn(),
                    updateShapeSize: vi.fn(),
                },
                drawConnections: vi.fn(),
                notifyChange: vi.fn(),
            };

            const result = AlignmentHelper.applyAlignment('align-left', shapes, null, mockApp);

            expect(result).toBe(true);
            expect(mockApp.shapeManager.updateShapePosition).toHaveBeenCalledTimes(3);
            expect(mockApp.shapeManager.updateShapeSize).toHaveBeenCalledTimes(3);
            expect(mockApp.drawConnections).toHaveBeenCalledTimes(1);
            expect(mockApp.notifyChange).toHaveBeenCalledTimes(1);
        });
    });
});
