import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { UIManager } from '../src/ui/UIManager.js';

describe('UIManager サイドバーリサイズ制御テスト', () => {
    let sidebar;
    let resizer;
    let uiManager;
    const originalInnerWidth = window.innerWidth;

    beforeEach(() => {
        document.body.innerHTML = `
            <button id="toggleSidebar"></button>
            <aside id="sidebar">
                <div id="resizer"></div>
                <div class="sidebar-section">
                    <div id="outline-list"></div>
                </div>
            </aside>
            <div id="editor-container"></div>
            <div id="flowchart-container"></div>
        `;

        sidebar = document.getElementById('sidebar');
        resizer = document.getElementById('resizer');
        uiManager = new UIManager();
    });

    afterEach(() => {
        window.innerWidth = originalInnerWidth;
        document.body.innerHTML = '';
    });

    it('通常時は resizer の mousedown でリサイズが開始されること', () => {
        window.innerWidth = 1024;
        expect(uiManager.isResizing).toBe(false);

        const mousedownEvent = new MouseEvent('mousedown', { button: 0, bubbles: true });
        resizer.dispatchEvent(mousedownEvent);

        expect(uiManager.isResizing).toBe(true);
        expect(resizer.classList.contains('resizing')).toBe(true);
    });

    it('狭小画面（640px以下）かつレイヤー管理モード時は resizer のリサイズが抑止されること', () => {
        window.innerWidth = 500;
        sidebar.classList.add('sidebar-layer-mode');

        const mousedownEvent = new MouseEvent('mousedown', { button: 0, bubbles: true });
        resizer.dispatchEvent(mousedownEvent);

        expect(uiManager.isResizing).toBe(false);
        expect(resizer.classList.contains('resizing')).toBe(false);
    });

    it('狭小画面でもレイヤー管理モードでなければ通常リサイズが動作すること', () => {
        window.innerWidth = 500;
        sidebar.classList.remove('sidebar-layer-mode');

        const mousedownEvent = new MouseEvent('mousedown', { button: 0, bubbles: true });
        resizer.dispatchEvent(mousedownEvent);

        expect(uiManager.isResizing).toBe(true);
    });

    it('リサイズ中の最大幅が window.innerWidth を超えないこと', () => {
        window.innerWidth = 350;
        const mousedownEvent = new MouseEvent('mousedown', { button: 0, bubbles: true });
        resizer.dispatchEvent(mousedownEvent);

        // クライアントXが 450px の位置までドラッグ
        const mousemoveEvent = new MouseEvent('mousemove', { clientX: 450, bubbles: true });
        document.dispatchEvent(mousemoveEvent);

        // 最大幅は window.innerWidth (350px) に制限される
        expect(uiManager.sidebarWidth).toBe(350);
        expect(sidebar.style.getPropertyValue('--sidebar-width')).toBe('350px');
    });
});
