/**
 * コンテキストメニュー管理
 * 
 * フローチャートの右クリックメニューを担当します。
 * 
 * @module flowchart/ContextMenuManager
 */

import { ColorPicker } from '../ui/ColorPicker.js';
import { AlignmentHelper } from './AlignmentHelper.js';


/**
 * コンテキストメニュー管理クラス
 */
export class ContextMenuManager {
    /**
     * ContextMenuManagerのコンストラクタ
     * 
     * @param {Object} flowchartApp - FlowchartAppへの参照
     */
    constructor(flowchartApp) {
        /** @type {Object} FlowchartAppへの参照 */
        this.app = flowchartApp;

        /** @type {string|null} シェイプ編集対象のID */
        this.selectedShapeForContext = null;

        /** @type {string|null} 接続線編集対象のID */
        this.selectedConnectionForContext = null;

        /** @type {import('../flowchart/OverlayCanvas.js').OverlayCanvas|null} オーバーレイ編集対象 */
        this.selectedOverlayForContext = null;

        // DOM参照 (setupContextMenuで初期化)
        this.contextMenu = null;
        this.ctxShapeSection = null;
        this.ctxShapeAlignSection = null;
        this.ctxShapeAlignSeparator = null;
        this.ctxDistributeHBtn = null;
        this.ctxDistributeVBtn = null;
        this.ctxConnectionSection = null;
        this.ctxOverlaySection = null;
        this.ctxShapeBg = null;
        this.ctxShapeBorder = null;
        this.ctxShapeText = null;
        this.ctxConnectionStyle = null;
        this.ctxConnectionArrow = null;
        this.ctxConnectionColor = null;
        this.ctxConnectionLabel = null;
        this.ctxOverlayBg = null;
        this.ctxOverlayBorder = null;
        this.ctxOverlayText = null;

        // カラーピッカー関連
        this.activeColorPicker = null;
        this.activePickerElement = null; // 現在アクティブなピッカーのトリガー要素
        this.globalPickerContainer = null;

        this.pickerOutsideClickHandler = (e) => {
            if (this.activeColorPicker && this.globalPickerContainer) {
                // ピッカー内なら何もしない
                if (this.globalPickerContainer.contains(e.target)) {
                    return;
                }
                this._closeColorPicker();
            }
        };
    }

    // =====================================================
    // 初期化
    // =====================================================

    /**
     * コンテキストメニューをセットアップします。
     */
    setupContextMenu() {
        // DOM要素の取得
        this.contextMenu = document.getElementById('flowchart-context-menu');
        this.ctxShapeSection = document.getElementById('shape-edit-section');
        this.ctxShapeAlignSection = document.getElementById('shape-align-section');
        this.ctxShapeAlignSeparator = document.getElementById('shape-align-separator');
        this.ctxDistributeHBtn = document.getElementById('ctx-distribute-h-btn');
        this.ctxDistributeVBtn = document.getElementById('ctx-distribute-v-btn');
        this.ctxConnectionSection = document.getElementById('connection-edit-section');
        this.ctxOverlaySection = document.getElementById('overlay-edit-section');
        this.ctxShapeBg = document.getElementById('ctx-shape-bg');
        this.ctxShapeBorder = document.getElementById('ctx-shape-border');
        this.ctxShapeText = document.getElementById('ctx-shape-text');
        this.ctxShapeType = document.getElementById('ctx-shape-type');
        this.ctxGroupModeRow = document.getElementById('ctx-group-mode-row');
        this.ctxGroupMode = document.getElementById('ctx-group-mode');
        this.ctxConnectionStyle = document.getElementById('ctx-connection-style');
        this.ctxConnectionArrow = document.getElementById('ctx-connection-arrow');
        this.ctxConnectionColor = document.getElementById('ctx-connection-color');
        this.ctxConnectionLabel = document.getElementById('ctx-connection-label');
        this.ctxOverlayBg = document.getElementById('ctx-overlay-bg');
        this.ctxOverlayBorder = document.getElementById('ctx-overlay-border');
        this.ctxOverlayText = document.getElementById('ctx-overlay-text');

        this.globalPickerContainer = document.getElementById('global-color-picker-container');

        //シェイプメニュー
        const shapemenu = (e) => {
            // グループボタン（オーバーレイ+ボタンやトグルボタン）のクリックは親ノードのメニュー対象外
            if (e.target.closest('.group-overlay-btn, .group-toggle')) {
                return;
            }
            e.preventDefault();
            const shapeEl = e.target.closest('.shape');
            if (shapeEl) {
                this.selectedShapeForContext = shapeEl.id;
                this.selectedConnectionForContext = null;
                // 右クリックされたノードが既に選択中の複数ノードに含まれている場合は複数選択を維持する。
                // 未選択のノードの場合は単一選択にする。
                if (!this.app.isShapeSelected(shapeEl.id)) {
                    this.app.selectShape(shapeEl.id, false);
                }
                this.showContextMenu(e.clientX, e.clientY, 'shape');
            }
        };
        // 右クリックイベント（ロック中はブロック）
        this.app.canvas.addEventListener('contextmenu', (e) => {
            if (this.app._locked) {
                e.preventDefault();
                return;
            }
            this.app.shapeManager?._clearSingleSelectTimer?.();
            shapemenu(e);
        });
        // ダブルクリックイベント（ロック中はブロック）
        this.app.canvas.addEventListener('dblclick', (e) => {
            if (this.app._locked) return;
            this.app.shapeManager?._clearSingleSelectTimer?.();
            shapemenu(e);
        });

        // メニュークリック
        this.contextMenu.addEventListener('click', (e) => {
            const actionBtn = e.target.closest('[data-action]');
            if (actionBtn && !actionBtn.disabled) {
                const action = actionBtn.dataset.action;
                const isAlignmentAction = /^(align-|match-|distribute-)/.test(action);
                if (isAlignmentAction) {
                    this.handleAlignmentAction(action);
                    return;
                } else {
                    this.handleContextMenuAction(action);
                    this.hideContextMenu();
                    return;
                }
            }
        });

        // 外側クリック/タップで閉じる (ピッカーが開いている場合はピッカーの挙動に任せるか、ここで閉じる)
        const closeMenuOnOutside = (e) => {
            // コンテキストメニュー外かつカラーピッカー外なら閉じる
            const inMenu = this.contextMenu && this.contextMenu.contains(e.target);
            const inPicker = this.globalPickerContainer && this.globalPickerContainer.contains(e.target);
            const inShape = e.target.closest('.shape');
            const inOverlay = e.target.closest('.overlay-group-area');

            if (!inMenu && !inPicker && !inShape && !inOverlay) {
                this.hideContextMenu(); // これでピッカーも閉じる（hideContextMenu内で処理）
            }
        };
        document.addEventListener('pointerdown', closeMenuOnOutside);
        document.addEventListener('mousedown', closeMenuOnOutside);

        // カスタムドロップダウン (形状、線種、矢印、グループ表示モード)
        this._setupCustomDropdowns();

        // シェイプスタイル入力 (スウォッチクリックイベント)
        this._setupShapeStyleInputs();

        // 接続線スタイル入力
        this._setupConnectionStyleInputs();

        // オーバーレイスタイル入力
        this._setupOverlayStyleInputs();
    }

    // =====================================================
    // 表示/非表示
    // =====================================================

    /**
     * コンテキストメニューを表示します。
     * 
     * @param {number} x - X座標
     * @param {number} y - Y座標
     * @param {string} type - 'shape' | 'connection' | 'overlay'
     */
    showContextMenu(x, y, type) {
        if (!this.contextMenu) return;

        // ピッカーが開いていたら閉じる
        this._closeColorPicker();

        // すべてのセクションを一旦非表示にリセット
        this._hideAllSections();

        const separator = this.contextMenu.querySelector('#ctx-bottom-separator') || this.contextMenu.querySelector('.context-menu-separator:not(#shape-align-separator)');
        const deleteItem = this.contextMenu.querySelector('.context-menu-item.delete');
        const hideItem = this.contextMenu.querySelector('#ctx-shape-hide-item');

        // セクションの表示切り替え
        if (type === 'shape') {
            this._showShapeSection();
            if (separator) separator.classList.remove('hidden');
            if (deleteItem) deleteItem.classList.add('hidden'); // ノードの削除機能はなくし、非表示機能に統一
            if (hideItem) hideItem.classList.remove('hidden');
        } else if (type === 'connection') {
            this._showConnectionSection();
            if (separator) separator.classList.remove('hidden');
            if (deleteItem) deleteItem.classList.remove('hidden');
            if (hideItem) hideItem.classList.add('hidden');
        } else if (type === 'overlay') {
            this._showOverlaySection();
            // オーバーレイキャンバスのメニューでは削除ボタンは不要
            if (separator) separator.classList.add('hidden');
            if (deleteItem) deleteItem.classList.add('hidden');
            if (hideItem) hideItem.classList.add('hidden');
        }

        // 画面はみ出し防止のための簡単な調整（必要に応じて実装）
        this.contextMenu.style.left = `${x}px`;
        this.contextMenu.style.top = `${y}px`;
        this.contextMenu.classList.remove('hidden');

        // ビューポート端へのはみ出し防止
        if (typeof window !== 'undefined' && this.contextMenu.getBoundingClientRect) {
            const rect = this.contextMenu.getBoundingClientRect();
            if (rect.right > window.innerWidth) {
                const adjustedLeft = Math.max(10, window.innerWidth - rect.width - 10);
                this.contextMenu.style.left = `${adjustedLeft}px`;
            }
            if (rect.bottom > window.innerHeight) {
                const adjustedTop = Math.max(10, window.innerHeight - rect.height - 10);
                this.contextMenu.style.top = `${adjustedTop}px`;
            }
        }
    }

    /**
     * コンテキストメニューを非表示にします。
     */
    hideContextMenu() {
        if (this.contextMenu) {
            this.contextMenu.classList.add('hidden');
            this.contextMenu.querySelectorAll('.dropdown-menu.show').forEach(m => m.classList.remove('show'));
        }
        this._hideAllSections();
        this._closeColorPicker();
        this.selectedShapeForContext = null;
        this.selectedConnectionForContext = null;
        this.selectedOverlayForContext = null;
    }

    // =====================================================
    // アクション処理
    // =====================================================

    /**
     * コンテキストメニュー操作の対象となるシェイプ群を取得します。
     * 複数選択されている場合は選択中の全シェイプ、それ以外は右クリック対象のシェイプを返します。
     * 
     * @returns {Array<Object>}
     * @private
     */
    _getTargetShapes() {
        const selectedShapes = (this.app.getSelectedShapes ? this.app.getSelectedShapes() : []) || [];
        if (selectedShapes.length > 0 && selectedShapes.some(s => s.id === this.selectedShapeForContext)) {
            return selectedShapes;
        }
        if (this.selectedShapeForContext && this.app.shapes) {
            const single = this.app.shapes.get(this.selectedShapeForContext);
            return single ? [single] : [];
        }
        return [];
    }

    /**
     * コンテキストメニュー操作の対象となる接続線群を取得します。
     * 範囲選択中のノードを繋ぐ接続線の一括編集モードの場合はその全接続線、
     * それ以外は右クリック対象の接続線を返します。
     * 
     * @returns {Array<Object>}
     * @private
     */
    _getTargetConnections() {
        const interConns = (this.app.connectionManager?.getSelectedInterConnectingConnections?.() || []) || [];
        if (interConns.length > 0 && interConns.some(c => c.id === this.selectedConnectionForContext)) {
            return interConns;
        }
        if (this.selectedConnectionForContext) {
            const single = (this.app.connections || []).find(c => c.id === this.selectedConnectionForContext);
            return single ? [single] : [];
        }
        return [];
    }

    /**
     * 整列・サイズ調整アクションを処理します。
     * 
     * @param {string} action - 'align-left' | 'align-center-h' | 'align-right' | 'align-top' | 'align-center-v' | 'align-bottom' | 'match-width' | 'match-height' | 'distribute-h' | 'distribute-v'
     */
    handleAlignmentAction(action) {
        const targetShapes = this._getTargetShapes();
        if (!targetShapes || targetShapes.length < 2) return;
        const refShape = this.selectedShapeForContext ? this.app.shapes.get(this.selectedShapeForContext) : null;
        AlignmentHelper.applyAlignment(action, targetShapes, refShape, this.app);
    }

    /**
     * コンテキストメニューのアクションを処理します。
     * 
     * @param {string} action - アクション名
     */
    handleContextMenuAction(action) {
        if (action === 'delete') {
            const targetShapes = this._getTargetShapes();
            const targetConnections = this._getTargetConnections();

            if (targetShapes.length > 0) {
                targetShapes.forEach(shape => {
                    this.app.removeShape(shape.id);
                });
            } else if (this.selectedShapeForContext) {
                this.app.removeShape(this.selectedShapeForContext);
            } else if (targetConnections.length > 0) {
                targetConnections.forEach(conn => {
                    this.app.removeConnection(conn.id);
                });
            } else if (this.selectedConnectionForContext) {
                this.app.removeConnection(this.selectedConnectionForContext);
            }
        } else if (action === 'hideNode') {
            const targetShapes = this._getTargetShapes();
            const shapes = targetShapes.length > 0 ? targetShapes : (this.selectedShapeForContext ? [this.app.shapes.get(this.selectedShapeForContext)] : []);
            shapes.forEach(shape => {
                if (shape && this.app.headingVisibilityManager) {
                    const id = shape.headingId || shape.id;
                    this.app.headingVisibilityManager.setFlowchartVisible(id, false);
                }
            });
            this.app.applyVisibility();
        }
    }

    /**
     * 接続線の右クリックを処理します。
     * 
     * @param {string} connectionId - 接続線ID
     * @param {number} x - X座標
     * @param {number} y - Y座標
     */
    showConnectionContextMenu(connectionId, x, y) {
        this.selectedConnectionForContext = connectionId;
        this.selectedShapeForContext = null;
        this.selectedOverlayForContext = null;
        this.showContextMenu(x, y, 'connection');
    }

    /**
     * オーバーレイキャンバスの右クリックを処理します。
     *
     * @param {import('../flowchart/OverlayCanvas.js').OverlayCanvas} overlayCanvas - 対象OverlayCanvas
     * @param {number} x - X座標
     * @param {number} y - Y座標
     */
    showOverlayContextMenu(overlayCanvas, x, y) {
        this.selectedOverlayForContext = overlayCanvas;
        this.selectedShapeForContext = null;
        this.selectedConnectionForContext = null;
        this.showContextMenu(x, y, 'overlay');
    }

    // =====================================================
    // カラーピッカー制御
    // =====================================================

    /**
     * カラーピッカーを表示します。
     * @param {HTMLElement} targetEl - スウォッチ要素
     * @param {string} initialColor - 初期色
     * @param {Function} onChange - 変更時コールバック
     * @param {boolean} [hasAlpha=true] - アルファチャンネル有効フラグ
     * @private
     */
    _openColorPicker(targetEl, initialColor, onChange, hasAlpha = true) {
        // 既存のピッカーがあれば閉じる
        this._closeColorPicker();

        if (!this.globalPickerContainer) return;

        // アンカー設定
        targetEl.style.anchorName = '--color-picker-anchor';
        this.activePickerElement = targetEl;

        this.globalPickerContainer.style.display = 'block';

        // ピッカー生成
        this.activeColorPicker = new ColorPicker(this.globalPickerContainer, {
            color: initialColor,
            hasAlpha: hasAlpha,
            onChange: (hex) => {
                // スウォッチ自体の色およびSVGへの反映を更新
                this._updateSwatch(targetEl, hex);
                onChange(hex);
            }
        });

        // 外側クリック監視を追加
        requestAnimationFrame(() => {
            document.addEventListener('pointerdown', this.pickerOutsideClickHandler, true);
            document.addEventListener('mousedown', this.pickerOutsideClickHandler, true);
        });
    }

    /**
     * カラーピッカーを閉じます。
     * @private
     */
    _closeColorPicker() {
        // イベント解除
        document.removeEventListener('pointerdown', this.pickerOutsideClickHandler, true);
        document.removeEventListener('mousedown', this.pickerOutsideClickHandler, true);

        if (this.globalPickerContainer) {
            this.globalPickerContainer.innerHTML = '';
            this.globalPickerContainer.style.display = 'none';
        }
        // アンカー解除
        if (this.activePickerElement) {
            this.activePickerElement.style.anchorName = '';
            this.activePickerElement = null;
        }
        this.activeColorPicker = null;
    }

    // =====================================================
    // プライベートメソッド
    // =====================================================

    /**
     * すべてのコンテキストメニューセクションを非表示にします。
     * @private
     */
    _hideAllSections() {
        if (this.ctxShapeAlignSection) this.ctxShapeAlignSection.classList.add('hidden');
        if (this.ctxShapeAlignSeparator) this.ctxShapeAlignSeparator.classList.add('hidden');
        if (this.ctxShapeSection) this.ctxShapeSection.classList.add('hidden');
        if (this.ctxConnectionSection) this.ctxConnectionSection.classList.add('hidden');
        if (this.ctxOverlaySection) this.ctxOverlaySection.classList.add('hidden');
    }

    /**
     * RGB/RGBAなどの色文字列をHEX(#RRGGBBまたは#RRGGBBAA)に変換します。
     * @param {string} colorStr
     * @returns {string}
     * @private
     */
    _colorToHex(colorStr) {
        if (!colorStr) return '';
        colorStr = colorStr.trim();
        if (colorStr.startsWith('#')) return colorStr;
        const match = colorStr.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d\.]+))?\s*\)$/);
        if (match) {
            const r = parseInt(match[1]).toString(16).padStart(2, '0');
            const g = parseInt(match[2]).toString(16).padStart(2, '0');
            const b = parseInt(match[3]).toString(16).padStart(2, '0');
            if (match[4] !== undefined) {
                const a = Math.round(parseFloat(match[4]) * 255).toString(16).padStart(2, '0');
                return `#${r}${g}${b}${a}`;
            }
            return `#${r}${g}${b}`;
        }
        return colorStr;
    }

    /**
     * シェイプセクションを表示します。
     * 
     * @private
     */
    _showShapeSection() {
        if (this.ctxShapeSection) this.ctxShapeSection.classList.remove('hidden');

        // 複数選択時は整列・サイズ調整セクションを表示
        const targetShapes = this._getTargetShapes();
        const isMulti = targetShapes.length >= 2;
        if (this.ctxShapeAlignSection) {
            this.ctxShapeAlignSection.classList.toggle('hidden', !isMulti);
        }
        if (this.ctxShapeAlignSeparator) {
            this.ctxShapeAlignSeparator.classList.toggle('hidden', !isMulti);
        }
        if (isMulti) {
            // 3ノード以上で等間隔配置ボタンを活性化
            const canDistribute = targetShapes.length >= 3;
            if (this.ctxDistributeHBtn) this.ctxDistributeHBtn.disabled = !canDistribute;
            if (this.ctxDistributeVBtn) this.ctxDistributeVBtn.disabled = !canDistribute;
        }

        const shape = this.app.shapes.get(this.selectedShapeForContext);
        if (shape) {
            // カスタム色が指定されていればその色、未指定（デフォルト）時はnullを渡してCSS変数フォールバック
            this._updateSwatch(this.ctxShapeBg, shape.backgroundColor || null);
            this._updateSwatch(this.ctxShapeBorder, shape.borderColor || null);
            this._updateSwatch(this.ctxShapeText, shape.color || null);
            if (this.ctxShapeType) {
                const shapeTypeVal = shape.type || 'rounded';
                this.ctxShapeType.value = shapeTypeVal;
                const shapeContainer = this.contextMenu.querySelector('#ctx-shape-type-container');
                if (shapeContainer) {
                    this._updateDropdownTriggerIcon(shapeContainer, shapeTypeVal);
                }
            }

            // グループ親ノードの場合のみグループモード切替を表示（複数選択時は選択対象のいずれかが親なら表示）
            const targetShapes = this._getTargetShapes();
            const isGroupParent = targetShapes.some(s => s.children && s.children.length > 0);
            if (this.ctxGroupModeRow) {
                this.ctxGroupModeRow.classList.toggle('hidden', !isGroupParent);
            }
            if (this.ctxGroupMode) {
                const groupModeVal = shape.groupMode || 'inline';
                this.ctxGroupMode.value = groupModeVal;
                if (this.ctxGroupModeRow) {
                    this._updateDropdownTriggerIcon(this.ctxGroupModeRow, groupModeVal);
                }
            }
        }
    }

    /**
     * 接続線セクションを表示します。
     * 
     * @private
     */
    _showConnectionSection() {
        if (this.ctxConnectionSection) this.ctxConnectionSection.classList.remove('hidden');

        const conn = this.app.connections.find(c => c.id === this.selectedConnectionForContext);
        if (this.ctxConnectionStyle) {
            const styleVal = conn?.style?.type || 'solid';
            this.ctxConnectionStyle.value = styleVal;
            const styleContainer = this.contextMenu.querySelector('#ctx-conn-style-container');
            if (styleContainer) {
                this._updateDropdownTriggerIcon(styleContainer, styleVal);
            }
        }
        if (this.ctxConnectionArrow) {
            const arrowVal = conn?.style?.arrow || 'end';
            this.ctxConnectionArrow.value = arrowVal;
            const arrowContainer = this.contextMenu.querySelector('#ctx-conn-arrow-container');
            if (arrowContainer) {
                this._updateDropdownTriggerIcon(arrowContainer, arrowVal);
            }
        }
        if (this.ctxConnectionColor) {
            this._updateSwatch(this.ctxConnectionColor, conn?.style?.color || null);
        }
        if (this.ctxConnectionLabel) {
            this.ctxConnectionLabel.value = conn?.style?.label || '';
        }
    }

    /**
     * オーバーレイセクションを表示します。
     * 未編集時はオーバーレイキャンバス要素のデフォルト（計算スタイルまたは既定色）を反映します。
     *
     * @private
     */
    _showOverlaySection() {
        if (this.ctxOverlaySection) this.ctxOverlaySection.classList.remove('hidden');

        const overlay = this.selectedOverlayForContext;
        const style = overlay?.shape?.overlayStyle;

        let bgColor = style?.backgroundColor;
        let borderColor = style?.borderColor;
        let textColor = style?.textColor;

        // 一度も編集されていない場合、オーバーレイキャンバス要素の計算スタイルまたはデフォルト色を反映
        if (!bgColor || !borderColor || !textColor) {
            let defaultBg = '#f8f8fad9';
            let defaultBorder = '#0d9488';
            let defaultText = '#1e293b';

            if (overlay?.areaElement) {
                const computed = window.getComputedStyle(overlay.areaElement);
                if (computed.backgroundColor && computed.backgroundColor !== 'transparent' && computed.backgroundColor !== 'rgba(0, 0, 0, 0)') {
                    defaultBg = this._colorToHex(computed.backgroundColor) || defaultBg;
                }
                if (computed.borderColor && computed.borderColor !== 'transparent' && computed.borderColor !== 'rgba(0, 0, 0, 0)') {
                    defaultBorder = this._colorToHex(computed.borderColor) || defaultBorder;
                }
                const titleEl = overlay.areaElement.querySelector('.overlay-area-title');
                if (titleEl) {
                    const titleComputed = window.getComputedStyle(titleEl);
                    if (titleComputed.color && titleComputed.color !== 'transparent') {
                        defaultText = this._colorToHex(titleComputed.color) || defaultText;
                    }
                }
            }

            if (!bgColor) bgColor = defaultBg;
            if (!borderColor) borderColor = defaultBorder;
            if (!textColor) textColor = defaultText;
        }

        this._updateSwatch(this.ctxOverlayBg, bgColor);
        this._updateSwatch(this.ctxOverlayBorder, borderColor);
        this._updateSwatch(this.ctxOverlayText, textColor);
    }

    /**
     * スウォッチの見た目とデータを更新
     */
    _updateSwatch(el, color) {
        if (!el) return;

        if (color) {
            el.style.setProperty('--swatch-color', color);
            el.dataset.color = color;
        } else {
            el.style.removeProperty('--swatch-color');
            delete el.dataset.color;
        }

        // SVGそのものは変更せず、ボタン要素にスタイルを適用（未指定時はインラインスタイルを消してCSS変数に委ねる）
        const id = el.id;
        if (id === 'ctx-shape-bg' || id === 'ctx-overlay-bg') {
            el.style.backgroundColor = color || '';
        } else if (id === 'ctx-shape-border' || id === 'ctx-overlay-border') {
            el.style.borderColor = color || '';
        } else if (id === 'ctx-shape-text' || id === 'ctx-overlay-text' || id === 'ctx-connection-color') {
            el.style.color = color || '';
        }
    }

    /**
     * カラーピッカー表示時の初期色を解決します。
     * 未指定の場合は、対象ノード要素の計算スタイルまたはルートのCSS変数から現在のテーマの実色を取得します。
     * @private
     */
    _resolvePickerColor(el, prop, fallbackHex) {
        if (el && el.dataset.color) {
            return el.dataset.color;
        }
        const shape = this.selectedShapeForContext ? this.app.shapes.get(this.selectedShapeForContext) : null;
        if (shape && shape[prop]) {
            return shape[prop];
        }
        if (shape && shape.element) {
            const computed = window.getComputedStyle(shape.element);
            if (prop === 'backgroundColor') {
                const bg = computed.backgroundColor;
                if (bg && bg !== 'transparent' && bg !== 'rgba(0, 0, 0, 0)') {
                    const hex = this._colorToHex(bg);
                    if (hex) return hex;
                }
            } else if (prop === 'borderColor') {
                const border = computed.borderColor;
                if (border && border !== 'transparent' && border !== 'rgba(0, 0, 0, 0)') {
                    const hex = this._colorToHex(border);
                    if (hex) return hex;
                }
            } else if (prop === 'color') {
                const text = computed.color;
                if (text && text !== 'transparent') {
                    const hex = this._colorToHex(text);
                    if (hex) return hex;
                }
            }
        }
        if (typeof window !== 'undefined' && document.documentElement) {
            const rootComputed = window.getComputedStyle(document.documentElement);
            if (prop === 'backgroundColor') {
                const val = rootComputed.getPropertyValue('--surface-color').trim();
                const hex = this._colorToHex(val);
                if (hex) return hex;
            } else if (prop === 'borderColor') {
                const val = rootComputed.getPropertyValue('--border-color').trim();
                const hex = this._colorToHex(val);
                if (hex) return hex;
            } else if (prop === 'color') {
                const val = rootComputed.getPropertyValue('--text-color').trim();
                const hex = this._colorToHex(val);
                if (hex) return hex;
            }
        }
        return fallbackHex;
    }

    /**
     * カスタムドロップダウンメニューをセットアップします。
     * @private
     */
    _setupCustomDropdowns() {
        if (!this.contextMenu) return;

        // トリガークリックで開閉
        const triggers = this.contextMenu.querySelectorAll('.dropdown-trigger');
        triggers.forEach(trigger => {
            trigger.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();

                const container = trigger.closest('.dropdown-container');
                const menu = container ? container.querySelector('.dropdown-menu') : null;

                if (menu) {
                    // 他の開いているドロップダウンを閉じる
                    this.contextMenu.querySelectorAll('.dropdown-menu.show').forEach(m => {
                        if (m !== menu) m.classList.remove('show');
                    });
                    menu.classList.toggle('show');
                }
            });
        });

        // 項目クリックで値選択と同期
        const items = this.contextMenu.querySelectorAll('.dropdown-item');
        items.forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();

                const container = item.closest('.dropdown-container');
                const val = item.dataset.value;
                if (!container || !val) return;

                const select = container.querySelector('select');
                if (select) {
                    select.value = val;
                    // changeイベントを発火して既存リスナーを実行
                    select.dispatchEvent(new Event('change', { bubbles: true }));
                }

                // トリガーのアイコン表示を更新
                this._updateDropdownTriggerIcon(container, item);

                // ドロップダウンを閉じる
                const menu = container.querySelector('.dropdown-menu');
                if (menu) menu.classList.remove('show');
            });
        });

        // ドロップダウン外クリックで閉じる処理
        const closeDropdowns = (e) => {
            if (!this.contextMenu) return;
            const openMenus = this.contextMenu.querySelectorAll('.dropdown-menu.show');
            openMenus.forEach(menu => {
                const container = menu.closest('.dropdown-container');
                if (container && !container.contains(e.target)) {
                    menu.classList.remove('show');
                }
            });
        };
        document.addEventListener('pointerdown', closeDropdowns);
        document.addEventListener('mousedown', closeDropdowns);
    }

    /**
     * ドロップダウントリガーのアイコン表示を現在の選択値に合わせて更新します。
     * @param {HTMLElement} container - .dropdown-container
     * @param {HTMLElement|string} targetItemOrValue - .dropdown-item または 選択値文字列
     * @private
     */
    _updateDropdownTriggerIcon(container, targetItemOrValue) {
        if (!container) return;
        const triggerIcon = container.querySelector('.trigger-icon');
        if (!triggerIcon) return;

        let item = null;
        if (typeof targetItemOrValue === 'string') {
            item = container.querySelector(`.dropdown-item[data-value="${targetItemOrValue}"]`);
        } else if (targetItemOrValue && targetItemOrValue.querySelector) {
            item = targetItemOrValue;
        }

        if (item) {
            const svg = item.querySelector('svg');
            if (svg) {
                triggerIcon.innerHTML = svg.outerHTML;
            }
            container.querySelectorAll('.dropdown-item').forEach(i => {
                i.classList.toggle('active', i === item);
            });
        }
    }

    /**
     * シェイプスタイル入力をセットアップします。
     * 
     * @private
     */
    _setupShapeStyleInputs() {
        // 背景色
        if (this.ctxShapeBg) {
            this.ctxShapeBg.addEventListener('click', (e) => {
                const targetBtn = e.target.closest('.ctx-color-btn') || this.ctxShapeBg;
                const currentColor = this._resolvePickerColor(targetBtn, 'backgroundColor', '#ffffff');
                this._openColorPicker(targetBtn, currentColor, (hex) => {
                    this._updateShapeStyle('backgroundColor', hex);
                });
            });
        }

        // 枠線色
        if (this.ctxShapeBorder) {
            this.ctxShapeBorder.addEventListener('click', (e) => {
                const targetBtn = e.target.closest('.ctx-color-btn') || this.ctxShapeBorder;
                const currentColor = this._resolvePickerColor(targetBtn, 'borderColor', '#cbd5e1');
                this._openColorPicker(targetBtn, currentColor, (hex) => {
                    this._updateShapeStyle('borderColor', hex);
                });
            });
        }

        // 文字色
        if (this.ctxShapeText) {
            this.ctxShapeText.addEventListener('click', (e) => {
                const targetBtn = e.target.closest('.ctx-color-btn') || this.ctxShapeText;
                const currentColor = this._resolvePickerColor(targetBtn, 'color', '#334155');
                this._openColorPicker(targetBtn, currentColor, (hex) => {
                    this._updateShapeStyle('color', hex);
                }, false); // hasAlpha: false
            });
        }

        // 形状タイプ
        if (this.ctxShapeType) {
            this.ctxShapeType.addEventListener('change', (e) => {
                this._updateShapeStyle('type', e.target.value);
            });
        }

        // グループ表示モード（inline / overlay）
        if (this.ctxGroupMode) {
            this.ctxGroupMode.addEventListener('change', (e) => {
                const targetShapes = this._getTargetShapes();
                targetShapes.forEach(shape => {
                    if (shape && shape.children && shape.children.length > 0 && this.app.groupManager) {
                        this.app.groupManager.setGroupMode(shape, e.target.value);
                    }
                });
            });
        }
    }

    /**
     * オーバーレイスタイル入力をセットアップします。
     *
     * @private
     */
    _setupOverlayStyleInputs() {
        // 背景色
        if (this.ctxOverlayBg) {
            this.ctxOverlayBg.addEventListener('click', (e) => {
                const currentColor = e.target.dataset.color || '#f8f8fad9';
                this._openColorPicker(e.target, currentColor, (hex) => {
                    this._updateOverlayStyle('backgroundColor', hex);
                });
            });
        }

        // 枠線色
        if (this.ctxOverlayBorder) {
            this.ctxOverlayBorder.addEventListener('click', (e) => {
                const currentColor = e.target.dataset.color || '#0d9488';
                this._openColorPicker(e.target, currentColor, (hex) => {
                    this._updateOverlayStyle('borderColor', hex);
                }, true); // hasAlpha: true
            });
        }

        // 文字色
        if (this.ctxOverlayText) {
            this.ctxOverlayText.addEventListener('click', (e) => {
                const currentColor = e.target.dataset.color || '#1e293b';
                this._openColorPicker(e.target, currentColor, (hex) => {
                    this._updateOverlayStyle('textColor', hex);
                }, false);
            });
        }
    }

    /**
     * 接続線スタイル入力をセットアップします。
     * 
     * @private
     */
    _setupConnectionStyleInputs() {
        if (this.ctxConnectionStyle) {
            this.ctxConnectionStyle.addEventListener('change', (e) => {
                this._updateConnectionStyle('type', e.target.value);
            });
        }

        if (this.ctxConnectionArrow) {
            this.ctxConnectionArrow.addEventListener('change', (e) => {
                this._updateConnectionStyle('arrow', e.target.value);
            });
        }

        if (this.ctxConnectionColor) {
            this.ctxConnectionColor.addEventListener('click', (e) => {
                const targetBtn = e.target.closest('.ctx-color-btn') || this.ctxConnectionColor;
                const currentColor = targetBtn.dataset.color || '#94a3b8';
                this._openColorPicker(targetBtn, currentColor, (hex) => {
                    this._updateConnectionStyle('color', hex);
                });
            });
        }

        if (this.ctxConnectionLabel) {
            this.ctxConnectionLabel.addEventListener('input', (e) => {
                this._updateConnectionStyle('label', e.target.value);
            });
        }
    }

    /**
     * シェイプスタイルを更新します。
     * 複数選択されている場合は選択中の全シェイプに適用されます。
     * 共通プロパティ（backgroundColor / borderColor / color）は表示中の選択オーバーレイにも適用します。
     * 
     * @param {string} prop - プロパティ名
     * @param {string} value - 値
     * @private
     */
    _updateShapeStyle(prop, value) {
        const targetShapes = this._getTargetShapes();
        if (targetShapes.length === 0) return;

        targetShapes.forEach(shape => {
            if (shape && shape.element) {
                shape[prop] = value;
                // ShapeManagerに更新処理を委譲（CSS変数対応など）
                this.app.updateShapeElement(shape);
            }
        });

        // 共通プロパティは表示中の選択オーバーレイにも適用（ふたつのプロパティのマッピング）
        const OVERLAY_PROP_MAP = {
            backgroundColor: 'backgroundColor',
            borderColor: 'borderColor',
            color: 'textColor',
        };
        const overlayProp = OVERLAY_PROP_MAP[prop];
        if (overlayProp) {
            // 選択中のオーバーレイかつ非表示ノードのオーバーレイには適用しない
            const selectedOverlays = this.app.getSelectedOverlays?.() || [];
            // 選択ノードが親のオーバーレイが選択中の場合（オーバーレイが表示中ない）は適用しない
            const selectedParentIds = new Set(
                targetShapes
                    .filter(s => s.groupMode === 'overlay' && !this.app.groupManager?.overlayStrategy?.isOverlayOpen(s.id))
                    .map(s => s.id)
            );
            // 表示中オーバーレイのうち、選択中の非表示オーバーレイ親ノードのオーバーレイは除外する
            const overlaysToApply = selectedOverlays.filter(ov => !selectedParentIds.has(ov.shape.id));
            overlaysToApply.forEach(overlay => {
                const currentStyle = overlay.shape?.overlayStyle || {};
                overlay.applyStyle({ ...currentStyle, [overlayProp]: value });
            });
        }

        // 形状変更等に伴う接続線の再描画
        this.app.drawConnections?.();
    }

    /**
     * オーバーレイスタイルを更新します。
     * 複数選択中の場合は選択中の全オーバーレイに適用されます。
     *
     * @param {string} prop - プロパティ名
     * @param {string} value - 値
     * @private
     */
    _updateOverlayStyle(prop, value) {
        if (!this.selectedOverlayForContext) return;

        // 選択中の全オーバーレイに適用
        const selectedOverlays = this.app.getSelectedOverlays?.() || [];
        const targets = selectedOverlays.length > 0 ? selectedOverlays : [this.selectedOverlayForContext];

        targets.forEach(overlay => {
            const currentStyle = overlay.shape?.overlayStyle || {};
            overlay.applyStyle({ ...currentStyle, [prop]: value });
        });

        // 共通プロパティは選択中の通常シェイプにも適用
        const SHAPE_PROP_MAP = {
            backgroundColor: 'backgroundColor',
            borderColor: 'borderColor',
            textColor: 'color',
        };
        const shapeProp = SHAPE_PROP_MAP[prop];
        if (shapeProp) {
            const selectedShapes = this.app.getSelectedShapes ? this.app.getSelectedShapes() : [];
            selectedShapes.forEach(shape => {
                if (shape && shape.element) {
                    shape[shapeProp] = value;
                    this.app.updateShapeElement(shape);
                }
            });
            this.app.drawConnections?.();
        }
    }

    /**
     * 接続線スタイルを更新します。
     * 範囲選択中のノードを繋ぐ接続線の一括編集モードの場合は全対象接続線に適用されます。
     * 
     * @param {string} prop - プロパティ名
     * @param {string} value - 値
     * @private
     */
    _updateConnectionStyle(prop, value) {
        const targetConnections = this._getTargetConnections();
        if (targetConnections.length === 0) return;

        targetConnections.forEach(conn => {
            if (!conn.style) conn.style = {};
            conn.style[prop] = value;
        });

        this.app.drawConnections?.();
    }
}
