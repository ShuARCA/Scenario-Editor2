/**
 * ノードの整列・サイズ調整支援ヘルパー
 * 
 * 複数選択されたシェイプの位置（整列・等間隔）およびサイズ（等幅・等高さ）の
 * 幾何学計算と状態反映を担当します。
 * 
 * @module flowchart/AlignmentHelper
 */

export class AlignmentHelper {
    /**
     * 左揃え: 全シェイプの最小Xに揃えます。
     * 
     * @param {Array<Object>} shapes - 対象シェイプの配列
     * @returns {boolean} 座標が変更されたかどうか
     */
    static alignLeft(shapes) {
        if (!shapes || shapes.length < 2) return false;
        const minX = Math.min(...shapes.map(s => s.x));
        let changed = false;
        shapes.forEach(s => {
            if (s.x !== minX) {
                s.x = minX;
                changed = true;
            }
        });
        return changed;
    }

    /**
     * 水平中央揃え: 選択シェイプ群の水平中心に各ノードの中心を揃えます。
     * 
     * @param {Array<Object>} shapes - 対象シェイプの配列
     * @returns {boolean} 座標が変更されたかどうか
     */
    static alignCenterHorizontal(shapes) {
        if (!shapes || shapes.length < 2) return false;
        const minX = Math.min(...shapes.map(s => s.x));
        const maxX = Math.max(...shapes.map(s => s.x + s.width));
        const centerX = (minX + maxX) / 2;
        let changed = false;
        shapes.forEach(s => {
            const newX = Math.round(centerX - s.width / 2);
            if (s.x !== newX) {
                s.x = newX;
                changed = true;
            }
        });
        return changed;
    }

    /**
     * 右揃え: 全シェイプの最大右端 (X + width) に各ノードの右端を揃えます。
     * 
     * @param {Array<Object>} shapes - 対象シェイプの配列
     * @returns {boolean} 座標が変更されたかどうか
     */
    static alignRight(shapes) {
        if (!shapes || shapes.length < 2) return false;
        const maxRight = Math.max(...shapes.map(s => s.x + s.width));
        let changed = false;
        shapes.forEach(s => {
            const newX = maxRight - s.width;
            if (s.x !== newX) {
                s.x = newX;
                changed = true;
            }
        });
        return changed;
    }

    /**
     * 上揃え: 全シェイプの最小Yに揃えます。
     * 
     * @param {Array<Object>} shapes - 対象シェイプの配列
     * @returns {boolean} 座標が変更されたかどうか
     */
    static alignTop(shapes) {
        if (!shapes || shapes.length < 2) return false;
        const minY = Math.min(...shapes.map(s => s.y));
        let changed = false;
        shapes.forEach(s => {
            if (s.y !== minY) {
                s.y = minY;
                changed = true;
            }
        });
        return changed;
    }

    /**
     * 垂直中央揃え: 選択シェイプ群の垂直中心に各ノードの中心を揃えます。
     * 
     * @param {Array<Object>} shapes - 対象シェイプの配列
     * @returns {boolean} 座標が変更されたかどうか
     */
    static alignCenterVertical(shapes) {
        if (!shapes || shapes.length < 2) return false;
        const minY = Math.min(...shapes.map(s => s.y));
        const maxY = Math.max(...shapes.map(s => s.y + s.height));
        const centerY = (minY + maxY) / 2;
        let changed = false;
        shapes.forEach(s => {
            const newY = Math.round(centerY - s.height / 2);
            if (s.y !== newY) {
                s.y = newY;
                changed = true;
            }
        });
        return changed;
    }

    /**
     * 下揃え: 全シェイプの最大下端 (Y + height) に各ノードの下端を揃えます。
     * 
     * @param {Array<Object>} shapes - 対象シェイプの配列
     * @returns {boolean} 座標が変更されたかどうか
     */
    static alignBottom(shapes) {
        if (!shapes || shapes.length < 2) return false;
        const maxBottom = Math.max(...shapes.map(s => s.y + s.height));
        let changed = false;
        shapes.forEach(s => {
            const newY = maxBottom - s.height;
            if (s.y !== newY) {
                s.y = newY;
                changed = true;
            }
        });
        return changed;
    }

    /**
     * 等幅: 基準シェイプ（右クリックしたノード）の幅に全シェイプを揃えます。
     * 基準シェイプが指定されていない場合は選択シェイプ群の最大幅に合わせます。
     * 
     * @param {Array<Object>} shapes - 対象シェイプの配列
     * @param {Object} [referenceShape=null] - 基準シェイプ
     * @returns {boolean} サイズが変更されたかどうか
     */
    static matchWidth(shapes, referenceShape = null) {
        if (!shapes || shapes.length < 2) return false;
        const targetWidth = referenceShape ? referenceShape.width : Math.max(...shapes.map(s => s.width));
        let changed = false;
        shapes.forEach(s => {
            if (s.width !== targetWidth) {
                s.width = targetWidth;
                changed = true;
            }
        });
        return changed;
    }

    /**
     * 等高さ: 基準シェイプ（右クリックしたノード）の高さに全シェイプを揃えます。
     * 基準シェイプが指定されていない場合は選択シェイプ群の最大高さに合わせます。
     * 
     * @param {Array<Object>} shapes - 対象シェイプの配列
     * @param {Object} [referenceShape=null] - 基準シェイプ
     * @returns {boolean} サイズが変更されたかどうか
     */
    static matchHeight(shapes, referenceShape = null) {
        if (!shapes || shapes.length < 2) return false;
        const targetHeight = referenceShape ? referenceShape.height : Math.max(...shapes.map(s => s.height));
        let changed = false;
        shapes.forEach(s => {
            if (s.height !== targetHeight) {
                s.height = targetHeight;
                changed = true;
            }
        });
        return changed;
    }

    /**
     * 水平方向等間隔整列: X軸順にソートし、両端の間を均等な間隔で配置します。（3ノード以上）
     * 
     * @param {Array<Object>} shapes - 対象シェイプの配列
     * @returns {boolean} 座標が変更されたかどうか
     */
    static distributeHorizontal(shapes) {
        if (!shapes || shapes.length < 3) return false;
        // X座標の昇順にソート
        const sorted = [...shapes].sort((a, b) => a.x - b.x);
        const first = sorted[0];
        const last = sorted[sorted.length - 1];

        // 両端の間にあるシェイプの幅合計
        const middleWidthSum = sorted.slice(1, -1).reduce((sum, s) => sum + s.width, 0);
        // 空白領域の総量 = (last.x) - (first.x + first.width) - middleWidthSum
        const totalSpan = last.x - (first.x + first.width);
        const totalGap = totalSpan - middleWidthSum;
        const gap = totalGap / (sorted.length - 1);

        let changed = false;
        let currentX = first.x + first.width + gap;
        for (let i = 1; i < sorted.length - 1; i++) {
            const s = sorted[i];
            const newX = Math.round(currentX);
            if (s.x !== newX) {
                s.x = newX;
                changed = true;
            }
            currentX += s.width + gap;
        }
        return changed;
    }

    /**
     * 垂直方向等間隔整列: Y軸順にソートし、両端の間を均等な間隔で配置します。（3ノード以上）
     * 
     * @param {Array<Object>} shapes - 対象シェイプの配列
     * @returns {boolean} 座標が変更されたかどうか
     */
    static distributeVertical(shapes) {
        if (!shapes || shapes.length < 3) return false;
        // Y座標の昇順にソート
        const sorted = [...shapes].sort((a, b) => a.y - b.y);
        const first = sorted[0];
        const last = sorted[sorted.length - 1];

        // 両端の間にあるシェイプの高さ合計
        const middleHeightSum = sorted.slice(1, -1).reduce((sum, s) => sum + s.height, 0);
        const totalSpan = last.y - (first.y + first.height);
        const totalGap = totalSpan - middleHeightSum;
        const gap = totalGap / (sorted.length - 1);

        let changed = false;
        let currentY = first.y + first.height + gap;
        for (let i = 1; i < sorted.length - 1; i++) {
            const s = sorted[i];
            const newY = Math.round(currentY);
            if (s.y !== newY) {
                s.y = newY;
                changed = true;
            }
            currentY += s.height + gap;
        }
        return changed;
    }

    /**
     * 指定された整列・サイズ調整アクションを実行し、FlowchartAppに反映します。
     * 
     * @param {string} action - 'align-left' | 'align-center-h' | 'align-right' | 'align-top' | 'align-center-v' | 'align-bottom' | 'match-width' | 'match-height' | 'distribute-h' | 'distribute-v'
     * @param {Array<Object>} shapes - 選択されているシェイプの配列
     * @param {Object} [referenceShape=null] - 基準シェイプ（右クリックされたノード）
     * @param {Object} [flowchartApp=null] - FlowchartAppインスタンス
     * @returns {boolean} 変更が適用されたかどうか
     */
    static applyAlignment(action, shapes, referenceShape = null, flowchartApp = null) {
        if (!shapes || shapes.length < 2) return false;

        let changed = false;
        switch (action) {
            case 'align-left':
                changed = this.alignLeft(shapes);
                break;
            case 'align-center-h':
                changed = this.alignCenterHorizontal(shapes);
                break;
            case 'align-right':
                changed = this.alignRight(shapes);
                break;
            case 'align-top':
                changed = this.alignTop(shapes);
                break;
            case 'align-center-v':
                changed = this.alignCenterVertical(shapes);
                break;
            case 'align-bottom':
                changed = this.alignBottom(shapes);
                break;
            case 'match-width':
                changed = this.matchWidth(shapes, referenceShape);
                break;
            case 'match-height':
                changed = this.matchHeight(shapes, referenceShape);
                break;
            case 'distribute-h':
                changed = this.distributeHorizontal(shapes);
                break;
            case 'distribute-v':
                changed = this.distributeVertical(shapes);
                break;
            default:
                return false;
        }

        if (changed && flowchartApp) {
            shapes.forEach(shape => {
                if (flowchartApp.shapeManager) {
                    flowchartApp.shapeManager.updateShapePosition(shape);
                    flowchartApp.shapeManager.updateShapeSize(shape);
                } else if (shape.element) {
                    shape.element.style.left = `${shape.x}px`;
                    shape.element.style.top = `${shape.y}px`;
                    shape.element.style.width = `${shape.width}px`;
                    shape.element.style.height = `${shape.height}px`;
                }

                // オーバーレイモードの親ノードの場合はoverlaySizeも最新サイズに同期
                if (shape.groupMode === 'overlay') {
                    shape.overlaySize = {
                        width: shape.width,
                        height: shape.height
                    };
                }

                // 親オーバーレイ枠があれば自動拡張
                if (shape.parent && flowchartApp.groupManager?.overlayStrategy) {
                    const overlay = flowchartApp.groupManager.overlayStrategy.openOverlays.get(shape.parent);
                    if (overlay) overlay.updateAreaBounds('expand');
                }
            });

            if (typeof flowchartApp.drawConnections === 'function') {
                flowchartApp.drawConnections();
            }
            if (typeof flowchartApp.notifyChange === 'function') {
                flowchartApp.notifyChange();
            }
        }

        return changed;
    }
}
