import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { EventBus } from '../src/core/EventBus.js';
import { HeadingVisibilityPopup } from '../src/ui/HeadingVisibilityPopup.js';
import { HeadingVisibilityManager } from '../src/managers/HeadingVisibilityManager.js';
import { TOGGLE_ICONS } from '../src/assets/icons/OutlineIcons.js';

function setupDOM() {
    document.body.innerHTML = `
        <div id="sidebar">
            <button id="outline-layer-mgr-btn"></button>
            <div id="layer-columns-header" class="layer-columns-header hidden">
                <span class="col-title">項目</span>
                <div class="col-action-headers">
                    <span class="col-action-header">目次</span>
                    <span class="col-action-header">ノード</span>
                </div>
            </div>
            <div class="sidebar-section">
                <div id="outline-layer-toolbar" class="outline-layer-toolbar hidden">
                    <div id="layer-batch-section" class="layer-batch-section">
                        <div id="layer-batch-header" class="layer-batch-header-item">
                            <span class="col-title">一括操作</span>
                            <div id="layer-batch-toggle" class="outline-toggle"></div>
                        </div>
                        <div id="layer-batch-list" class="layer-batch-list outline-item-row collapsed"></div>
                    </div>
                </div>
                <div id="outline-list"></div>
            </div>
        </div>
    `;
}

describe('HeadingVisibilityPopup (一括操作の初期状態およびトグル動作テスト)', () => {
    let eventBus;
    let visibilityManager;
    let mockOutlineManager;
    let popup;

    beforeEach(() => {
        setupDOM();
        eventBus = new EventBus();
        visibilityManager = new HeadingVisibilityManager(eventBus);

        mockOutlineManager = {
            getHeadings: () => [
                { id: 'h1-1', level: 1, text: '見出し1' },
                { id: 'h2-1', level: 2, text: '見出し2' }
            ],
            setLayerMode: () => {},
            updateOutline: () => {}
        };

        popup = new HeadingVisibilityPopup({
            visibilityManager,
            outlineManager: mockOutlineManager,
            eventBus
        });
    });

    it('一括操作セクションの初期値が折りたたみ状態（isBatchCollapsed === true）であること', () => {
        expect(popup.isBatchCollapsed).toBe(true);

        const batchList = document.getElementById('layer-batch-list');
        expect(batchList.classList.contains('collapsed')).toBe(true);

        const batchToggle = document.getElementById('layer-batch-toggle');
        const path = batchToggle.querySelector('path');
        expect(path).not.toBeNull();
        expect(path.getAttribute('d')).toContain('M504-480'); // 折りたたみ（右矢印）
        expect(batchToggle.title).toBe('一括操作を展開');
    });

    it('ヘッダーまたはトグルをクリックした際、展開状態に切り替わること', () => {
        const batchHeader = document.getElementById('layer-batch-header');
        const batchList = document.getElementById('layer-batch-list');
        const batchToggle = document.getElementById('layer-batch-toggle');

        // クリックで展開
        batchHeader.click();

        expect(popup.isBatchCollapsed).toBe(false);
        expect(batchList.classList.contains('collapsed')).toBe(false);
        let path = batchToggle.querySelector('path');
        expect(path.getAttribute('d')).toContain('M480-344'); // 展開（下矢印）
        expect(batchToggle.title).toBe('一括操作を折りたたむ');

        // 再度クリックで折りたたみ
        batchToggle.click();

        expect(popup.isBatchCollapsed).toBe(true);
        expect(batchList.classList.contains('collapsed')).toBe(true);
        path = batchToggle.querySelector('path');
        expect(path.getAttribute('d')).toContain('M504-480'); // 再度折りたたみ
        expect(batchToggle.title).toBe('一括操作を展開');
    });

    it('レイヤー管理モードを開いた時 (_renderLevelToolbar 呼び出し後) も初期の折りたたみ状態が維持されること', () => {
        popup.open();

        expect(popup.isOpen).toBe(true);
        expect(popup.isBatchCollapsed).toBe(true);

        const batchList = document.getElementById('layer-batch-list');
        expect(batchList.classList.contains('collapsed')).toBe(true);

        const batchToggle = document.getElementById('layer-batch-toggle');
        const path = batchToggle.querySelector('path');
        expect(path).not.toBeNull();
        expect(path.getAttribute('d')).toContain('M504-480');
        expect(batchToggle.title).toBe('一括操作を展開');
    });

    it('open() で列ヘッダーが表示され、close() で非表示になること', () => {
        const columnsHeader = document.getElementById('layer-columns-header');
        expect(columnsHeader.classList.contains('hidden')).toBe(true);

        popup.open();
        expect(columnsHeader.classList.contains('hidden')).toBe(false);

        popup.close();
        expect(columnsHeader.classList.contains('hidden')).toBe(true);
    });

    describe('レスポンシブ幅制御（640px境界およびウィンドウリサイズ連動）', () => {
        const originalInnerWidth = window.innerWidth;

        afterEach(() => {
            window.innerWidth = originalInnerWidth;
            if (popup.isOpen) {
                popup.close();
            }
        });

        it('ウィンドウ幅が640px超（PC表示: 1024px）の場合、open() で幅400pxに拡張されること', () => {
            window.innerWidth = 1024;
            const sidebar = document.getElementById('sidebar');
            sidebar.style.setProperty('--sidebar-width', '250px');

            popup.open();
            expect(sidebar.classList.contains('sidebar-layer-mode')).toBe(true);
            expect(sidebar.style.getPropertyValue('--sidebar-width')).toBe('400px');
        });

        it('ウィンドウ幅が640px以下（狭小表示: 500px）の場合、open() で幅100%に揃えられること', () => {
            window.innerWidth = 500;
            const sidebar = document.getElementById('sidebar');
            sidebar.style.setProperty('--sidebar-width', '250px');

            popup.open();
            expect(sidebar.classList.contains('sidebar-layer-mode')).toBe(true);
            expect(sidebar.style.getPropertyValue('--sidebar-width')).toBe('100%');
        });

        it('レイヤー管理モード開いた状態でウィンドウリサイズされた際、動的に幅が切り替わること', () => {
            window.innerWidth = 1024;
            const sidebar = document.getElementById('sidebar');

            popup.open();
            expect(sidebar.style.getPropertyValue('--sidebar-width')).toBe('400px');

            // 640px以下へリサイズ
            window.innerWidth = 600;
            window.dispatchEvent(new Event('resize'));
            expect(sidebar.style.getPropertyValue('--sidebar-width')).toBe('100%');

            // 再度640px超へリサイズ
            window.innerWidth = 800;
            window.dispatchEvent(new Event('resize'));
            expect(sidebar.style.getPropertyValue('--sidebar-width')).toBe('400px');
        });

        it('狭小画面（幅500px）でレイヤー管理モードに入った後、close() で通常幅に復元されること', () => {
            window.innerWidth = 500;
            const sidebar = document.getElementById('sidebar');
            sidebar.style.setProperty('--sidebar-width', '260px');

            popup.open();
            expect(sidebar.style.getPropertyValue('--sidebar-width')).toBe('100%');

            popup.close();
            expect(sidebar.classList.contains('sidebar-layer-mode')).toBe(false);
            expect(sidebar.style.getPropertyValue('--sidebar-width')).toBe('260px');
        });
    });
});
