import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ContextMenuManager } from '../src/flowchart/ContextMenuManager.js';
import { AlignmentHelper } from '../src/flowchart/AlignmentHelper.js';

describe('ContextMenuManager - 整列・サイズ調整フローティングメニュー統合テスト', () => {
    let flowchartApp;
    let manager;

    beforeEach(() => {
        // DOMのモック構築
        document.body.innerHTML = `
            <div id="flowchart-canvas"></div>
            <div id="flowchart-context-menu" class="context-menu hidden">
                <div id="shape-align-section" class="context-menu-section hidden">
                    <button type="button" class="ctx-icon-btn" data-action="align-left" title="左揃え"></button>
                    <button type="button" class="ctx-icon-btn" data-action="match-width" title="等幅"></button>
                    <button type="button" class="ctx-icon-btn" id="ctx-distribute-h-btn" data-action="distribute-h" title="水平等間隔"></button>
                    <button type="button" class="ctx-icon-btn" id="ctx-distribute-v-btn" data-action="distribute-v" title="垂直等間隔"></button>
                </div>
                <div id="shape-align-separator" class="context-menu-separator hidden"></div>
                <div id="shape-edit-section" class="context-menu-section hidden">
                    <button type="button" class="ctx-icon-btn ctx-color-btn" id="ctx-shape-bg" title="背景色">
                        <svg class="icon"><path/></svg>
                    </button>
                    <button type="button" class="ctx-icon-btn ctx-color-btn" id="ctx-shape-border" title="枠線色">
                        <svg class="icon"><rect/></svg>
                    </button>
                    <button type="button" class="ctx-icon-btn ctx-color-btn" id="ctx-shape-text" title="文字色">
                        <svg class="icon"><path/></svg>
                    </button>
                    <div class="dropdown-container" id="ctx-shape-type-container">
                        <button type="button" class="ctx-icon-btn dropdown-trigger" id="ctx-shape-type-trigger">
                            <span class="trigger-icon"><svg class="icon-rounded"><rect/></svg></span>
                        </button>
                        <div class="dropdown-menu">
                            <button type="button" class="dropdown-item" data-value="rounded">
                                <svg class="icon-rounded"><rect/></svg>
                                <span>角丸</span>
                            </button>
                            <button type="button" class="dropdown-item" data-value="circle">
                                <svg class="icon-circle"><circle/></svg>
                                <span>円</span>
                            </button>
                        </div>
                        <select id="ctx-shape-type" style="display: none;">
                            <option value="rounded">角丸</option>
                            <option value="circle">円</option>
                        </select>
                    </div>
                    <div class="dropdown-container hidden" id="ctx-group-mode-row">
                        <button type="button" class="ctx-icon-btn dropdown-trigger" id="ctx-group-mode-trigger">
                            <span class="trigger-icon"><svg><rect/></svg></span>
                        </button>
                        <div class="dropdown-menu">
                            <button type="button" class="dropdown-item" data-value="inline"><span>常に表示</span></button>
                            <button type="button" class="dropdown-item" data-value="overlay"><span>オーバーレイ</span></button>
                        </div>
                        <select id="ctx-group-mode" style="display: none;">
                            <option value="inline">常に表示</option>
                            <option value="overlay">オーバーレイ</option>
                        </select>
                    </div>
                </div>
                <div id="connection-edit-section" class="context-menu-section hidden">
                    <div class="dropdown-container" id="ctx-conn-style-container">
                        <button type="button" class="ctx-icon-btn dropdown-trigger" id="ctx-conn-style-trigger">
                            <span class="trigger-icon"><svg><line/></svg></span>
                        </button>
                        <div class="dropdown-menu">
                            <button type="button" class="dropdown-item" data-value="solid"><span>実線</span></button>
                            <button type="button" class="dropdown-item" data-value="dashed"><span>点線</span></button>
                        </div>
                        <select id="ctx-connection-style" style="display: none;">
                            <option value="solid">実線</option>
                            <option value="dashed">点線</option>
                        </select>
                    </div>
                    <div class="dropdown-container" id="ctx-conn-arrow-container">
                        <button type="button" class="ctx-icon-btn dropdown-trigger" id="ctx-conn-arrow-trigger">
                            <span class="trigger-icon"><svg><path/></svg></span>
                        </button>
                        <div class="dropdown-menu">
                            <button type="button" class="dropdown-item" data-value="end"><span>片側矢印</span></button>
                            <button type="button" class="dropdown-item" data-value="none"><span>矢印なし</span></button>
                        </div>
                        <select id="ctx-connection-arrow" style="display: none;">
                            <option value="end">片側矢印</option>
                            <option value="none">矢印なし</option>
                        </select>
                    </div>
                    <button type="button" class="ctx-icon-btn ctx-color-btn" id="ctx-connection-color">
                        <svg class="icon"><path/></svg>
                    </button>
                    <input type="text" id="ctx-connection-label" class="context-menu-input" placeholder="ラベル">
                </div>
                <div id="overlay-edit-section" class="context-menu-section hidden">
                    <button type="button" class="ctx-icon-btn ctx-color-btn" id="ctx-overlay-bg"><svg class="icon"><path/></svg></button>
                    <button type="button" class="ctx-icon-btn ctx-color-btn" id="ctx-overlay-border"><svg class="icon"><rect/></svg></button>
                    <button type="button" class="ctx-icon-btn ctx-color-btn" id="ctx-overlay-text"><svg class="icon"><path/></svg></button>
                </div>
                <div class="context-menu-separator"></div>
                <button type="button" id="ctx-shape-hide-item" class="ctx-icon-btn context-menu-item" data-action="hideNode">非表示</button>
                <button type="button" class="ctx-icon-btn context-menu-item delete" data-action="delete">削除</button>
            </div>
            <div id="global-color-picker-container"></div>
        `;

        flowchartApp = {
            canvas: document.getElementById('flowchart-canvas'),
            shapes: new Map(),
            connections: [],
            getSelectedShapes: vi.fn(),
            isShapeSelected: vi.fn(),
            shapeManager: {
                updateShapePosition: vi.fn(),
                updateShapeSize: vi.fn(),
            },
            drawConnections: vi.fn(),
            notifyChange: vi.fn(),
        };

        manager = new ContextMenuManager(flowchartApp);
        manager.setupContextMenu();
    });

    it('setupContextMenu で整列・サイズ調整セクションやボタン要素が正しく初期化されること', () => {
        expect(manager.ctxShapeAlignSection).not.toBeNull();
        expect(manager.ctxShapeAlignSeparator).not.toBeNull();
        expect(manager.ctxDistributeHBtn).not.toBeNull();
        expect(manager.ctxDistributeVBtn).not.toBeNull();
    });

    it('単一ノード選択時は整列・サイズ調整セクションが非表示（hidden）であること', () => {
        const shape1 = { id: 's1', x: 10, y: 10, width: 100, height: 50 };
        flowchartApp.shapes.set('s1', shape1);
        flowchartApp.getSelectedShapes.mockReturnValue([shape1]);
        manager.selectedShapeForContext = 's1';

        manager.showContextMenu(100, 100, 'shape');

        expect(manager.ctxShapeAlignSection.classList.contains('hidden')).toBe(true);
        expect(manager.ctxShapeAlignSeparator.classList.contains('hidden')).toBe(true);
    });

    it('2ノード選択時は整列セクションが表示され、等間隔ボタンが無効（disabled）であること', () => {
        const shape1 = { id: 's1', x: 10, y: 10, width: 100, height: 50 };
        const shape2 = { id: 's2', x: 200, y: 50, width: 80, height: 40 };
        flowchartApp.shapes.set('s1', shape1);
        flowchartApp.shapes.set('s2', shape2);
        flowchartApp.getSelectedShapes.mockReturnValue([shape1, shape2]);
        manager.selectedShapeForContext = 's1';

        manager.showContextMenu(100, 100, 'shape');

        expect(manager.ctxShapeAlignSection.classList.contains('hidden')).toBe(false);
        expect(manager.ctxShapeAlignSeparator.classList.contains('hidden')).toBe(false);
        expect(manager.ctxDistributeHBtn.disabled).toBe(true);
        expect(manager.ctxDistributeVBtn.disabled).toBe(true);
    });

    it('3ノード以上選択時は等間隔ボタンが有効（enabled）になること', () => {
        const shape1 = { id: 's1', x: 10, y: 10, width: 100, height: 50 };
        const shape2 = { id: 's2', x: 200, y: 50, width: 80, height: 40 };
        const shape3 = { id: 's3', x: 400, y: 100, width: 120, height: 60 };
        flowchartApp.shapes.set('s1', shape1);
        flowchartApp.shapes.set('s2', shape2);
        flowchartApp.shapes.set('s3', shape3);
        flowchartApp.getSelectedShapes.mockReturnValue([shape1, shape2, shape3]);
        manager.selectedShapeForContext = 's2';

        manager.showContextMenu(100, 100, 'shape');

        expect(manager.ctxShapeAlignSection.classList.contains('hidden')).toBe(false);
        expect(manager.ctxDistributeHBtn.disabled).toBe(false);
        expect(manager.ctxDistributeVBtn.disabled).toBe(false);
    });

    it('整列アイコンボタンをクリックした際に handleAlignmentAction が実行され、メニューが自動で閉じないこと', () => {
        const shape1 = { id: 's1', x: 10, y: 10, width: 100, height: 50 };
        const shape2 = { id: 's2', x: 200, y: 50, width: 80, height: 40 };
        flowchartApp.shapes.set('s1', shape1);
        flowchartApp.shapes.set('s2', shape2);
        flowchartApp.getSelectedShapes.mockReturnValue([shape1, shape2]);
        manager.selectedShapeForContext = 's2';

        manager.showContextMenu(100, 100, 'shape');
        expect(manager.contextMenu.classList.contains('hidden')).toBe(false);

        const spy = vi.spyOn(AlignmentHelper, 'applyAlignment');
        const alignLeftBtn = manager.contextMenu.querySelector('[data-action="align-left"]');
        alignLeftBtn.click();

        expect(spy).toHaveBeenCalledWith('align-left', [shape1, shape2], shape2, flowchartApp);
        // 調整後もメニューが自動で閉じず、開いたままであること
        expect(manager.contextMenu.classList.contains('hidden')).toBe(false);

        // 続けて等幅ボタンをクリックして連続操作できること
        const matchWidthBtn = manager.contextMenu.querySelector('[data-action="match-width"]');
        matchWidthBtn.click();
        expect(spy).toHaveBeenCalledWith('match-width', [shape1, shape2], shape2, flowchartApp);
        expect(manager.contextMenu.classList.contains('hidden')).toBe(false);

        spy.mockRestore();
    });

    it('等幅ボタンクリック時に右クリックされたノード（基準ノード）が referenceShape として渡されること', () => {
        const shape1 = { id: 's1', x: 10, y: 10, width: 100, height: 50 };
        const shape2 = { id: 's2', x: 200, y: 50, width: 80, height: 40 };
        flowchartApp.shapes.set('s1', shape1);
        flowchartApp.shapes.set('s2', shape2);
        flowchartApp.getSelectedShapes.mockReturnValue([shape1, shape2]);
        manager.selectedShapeForContext = 's2'; // s2を右クリック

        manager.showContextMenu(100, 100, 'shape');

        const spy = vi.spyOn(AlignmentHelper, 'applyAlignment');
        const matchWidthBtn = manager.contextMenu.querySelector('[data-action="match-width"]');
        matchWidthBtn.click();

        expect(spy).toHaveBeenCalledWith('match-width', [shape1, shape2], shape2, flowchartApp);
        spy.mockRestore();
    });

    it('カスタムドロップダウントリガーをクリックするとメニューの開閉（showクラス）がトグルすること', () => {
        const trigger = manager.contextMenu.querySelector('#ctx-shape-type-trigger');
        const dropdownMenu = trigger.closest('.dropdown-container').querySelector('.dropdown-menu');

        expect(dropdownMenu.classList.contains('show')).toBe(false);
        trigger.click();
        expect(dropdownMenu.classList.contains('show')).toBe(true);
        trigger.click();
        expect(dropdownMenu.classList.contains('show')).toBe(false);
    });

    it('カスタムドロップダウン項目をクリックすると対応するselectが更新されトリガーアイコンが更新されること', () => {
        const container = manager.contextMenu.querySelector('#ctx-shape-type-container');
        const trigger = container.querySelector('.dropdown-trigger');
        trigger.click();

        const circleItem = container.querySelector('.dropdown-item[data-value="circle"]');
        const select = container.querySelector('select');

        circleItem.click();

        expect(select.value).toBe('circle');
        const triggerIcon = container.querySelector('.trigger-icon');
        expect(triggerIcon.innerHTML).toContain('icon-circle');
        expect(container.querySelector('.dropdown-menu').classList.contains('show')).toBe(false);
    });

    it('ノード表示時に既存スタイル（背景色、枠線色、文字色、形状）が反映され、ボタン要素にスタイルが適用されること（SVG自体は変更されない）', () => {
        const shape = {
            id: 's1',
            backgroundColor: '#ff0000',
            borderColor: '#00ff00',
            color: '#0000ff',
            type: 'circle'
        };
        flowchartApp.shapes.set('s1', shape);
        flowchartApp.getSelectedShapes.mockReturnValue([shape]);
        manager.selectedShapeForContext = 's1';

        manager.showContextMenu(100, 100, 'shape');

        expect(manager.ctxShapeBg.style.getPropertyValue('--swatch-color')).toBe('#ff0000');
        expect(manager.ctxShapeBorder.style.getPropertyValue('--swatch-color')).toBe('#00ff00');
        expect(manager.ctxShapeText.style.getPropertyValue('--swatch-color')).toBe('#0000ff');

        // 背景色はテキストエディタのハイライト同様にボタン自体の背景色に適用
        expect(['#ff0000', 'rgb(255, 0, 0)']).toContain(manager.ctxShapeBg.style.backgroundColor);
        // 枠線色はアイコン色を変更せず枠線（borderColor）のみに適用
        expect(['#00ff00', 'rgb(0, 255, 0)']).toContain(manager.ctxShapeBorder.style.borderColor);
        // 文字色はボタンのcolorに適用
        expect(['#0000ff', 'rgb(0, 0, 255)']).toContain(manager.ctxShapeText.style.color);

        // SVG要素自体には直接インラインスタイルが適用されていない（SVGそのものは変更しない）
        const bgSvg = manager.ctxShapeBg.querySelector('svg');
        const borderSvg = manager.ctxShapeBorder.querySelector('svg');
        const borderRect = borderSvg.querySelector('rect');
        expect(bgSvg.style.backgroundColor).toBe('');
        expect(borderRect.style.stroke).toBe('');

        expect(manager.ctxShapeType.value).toBe('circle');
        const shapeContainer = manager.contextMenu.querySelector('#ctx-shape-type-container');
        expect(shapeContainer.querySelector('.trigger-icon').innerHTML).toContain('icon-circle');
    });

    it('接続線表示時に接続線色がボタン要素に適用されること', () => {
        flowchartApp.connections = [{ id: 'c1', style: { color: '#e11d48' } }];
        manager.selectedConnectionForContext = 'c1';

        manager.showContextMenu(100, 100, 'connection');

        expect(manager.ctxConnectionColor.style.getPropertyValue('--swatch-color')).toBe('#e11d48');
        expect(['#e11d48', 'rgb(225, 29, 72)']).toContain(manager.ctxConnectionColor.style.color);
    });

    it('オーバーレイコンテキストメニュー表示時に各ボタン要素に色が適用されること', () => {
        manager.selectedOverlayForContext = {
            shape: {
                overlayStyle: {
                    backgroundColor: '#112233',
                    borderColor: '#445566',
                    textColor: '#778899'
                }
            }
        };

        manager.showContextMenu(100, 100, 'overlay');

        expect(['#112233', 'rgb(17, 34, 51)']).toContain(manager.ctxOverlayBg.style.backgroundColor);
        expect(['#445566', 'rgb(68, 85, 102)']).toContain(manager.ctxOverlayBorder.style.borderColor);
        expect(['#778899', 'rgb(119, 136, 153)']).toContain(manager.ctxOverlayText.style.color);
        // SVGそのものは変更されていないこと
        expect(manager.ctxOverlayBorder.querySelector('svg rect').style.stroke).toBe('');
    });

    it('ノードがデフォルト色（未指定）の場合、インラインスタイルが設定されずCSS変数フォールバックとなること', () => {
        const shape = {
            id: 's2',
            type: 'rounded'
            // backgroundColor, borderColor, color は未設定
        };
        flowchartApp.shapes.set('s2', shape);
        flowchartApp.getSelectedShapes.mockReturnValue([shape]);
        manager.selectedShapeForContext = 's2';

        manager.showContextMenu(100, 100, 'shape');

        // --swatch-color やインラインスタイルが設定されず空文字であること（CSSのvar(--surface-color)等に任せる）
        expect(manager.ctxShapeBg.style.getPropertyValue('--swatch-color')).toBe('');
        expect(manager.ctxShapeBg.style.backgroundColor).toBe('');
        expect(manager.ctxShapeBorder.style.borderColor).toBe('');
        expect(manager.ctxShapeText.style.color).toBe('');
        expect(manager.ctxShapeBg.dataset.color).toBeUndefined();
    });

    it('ノード非表示ボタンをクリックすると hideNode アクションが実行されメニューが閉じること', () => {
        const shape = { id: 's1', headingId: 'h1' };
        flowchartApp.shapes.set('s1', shape);
        flowchartApp.getSelectedShapes.mockReturnValue([shape]);
        flowchartApp.headingVisibilityManager = {
            setFlowchartVisible: vi.fn(),
        };
        flowchartApp.applyVisibility = vi.fn();
        manager.selectedShapeForContext = 's1';

        manager.showContextMenu(100, 100, 'shape');
        expect(manager.contextMenu.classList.contains('hidden')).toBe(false);

        const hideBtn = manager.contextMenu.querySelector('#ctx-shape-hide-item');
        hideBtn.click();

        expect(flowchartApp.headingVisibilityManager.setFlowchartVisible).toHaveBeenCalledWith('h1', false);
        expect(flowchartApp.applyVisibility).toHaveBeenCalled();
        expect(manager.contextMenu.classList.contains('hidden')).toBe(true);
    });

    it('接続線削除ボタンをクリックすると delete アクションが実行されメニューが閉じること', () => {
        flowchartApp.removeConnection = vi.fn();
        flowchartApp.connections = [{ id: 'c1' }];
        manager.selectedConnectionForContext = 'c1';

        manager.showContextMenu(100, 100, 'connection');
        expect(manager.contextMenu.classList.contains('hidden')).toBe(false);

        const deleteBtn = manager.contextMenu.querySelector('.context-menu-item.delete');
        deleteBtn.click();

        expect(flowchartApp.removeConnection).toHaveBeenCalledWith('c1');
        expect(manager.contextMenu.classList.contains('hidden')).toBe(true);
    });
});
