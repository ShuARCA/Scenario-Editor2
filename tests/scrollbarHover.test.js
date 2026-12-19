import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { UIManager } from '../src/ui/UIManager.js';

describe('スクロールバーホバー連動 (UIManager)', () => {
    let sidebar;
    let sidebarSection;
    let editorContainer;
    let toggleSidebarBtn;
    let resizer;
    let uiManager;

    beforeEach(() => {
        vi.useFakeTimers();
        document.body.innerHTML = `
            <button id="toggleSidebar"></button>
            <aside id="sidebar">
                <div id="resizer"></div>
                <div class="sidebar-section">
                    <div id="outline-list"></div>
                </div>
            </aside>
            <div id="editor-container">
                <div id="editor"></div>
            </div>
            <div id="header"></div>
        `;

        sidebar = document.getElementById('sidebar');
        sidebarSection = document.querySelector('.sidebar-section');
        editorContainer = document.getElementById('editor-container');
        toggleSidebarBtn = document.getElementById('toggleSidebar');
        resizer = document.getElementById('resizer');

        uiManager = new UIManager();
    });

    afterEach(() => {
        vi.clearAllTimers();
        vi.useRealTimers();
        document.body.innerHTML = '';
    });

    it('サイドバーにマウスが乗った時に is-scrollbar-visible が付与されること', () => {
        const event = new MouseEvent('pointerover', { bubbles: true });
        sidebarSection.dispatchEvent(event);

        expect(sidebar.classList.contains('is-scrollbar-visible') || sidebarSection.classList.contains('is-scrollbar-visible')).toBe(true);
    });

    it('サイドバーからエディタへ移動した時、サイドバーの is-scrollbar-visible が削除されエディタに付与されること', () => {
        // 1. サイドバーに乗る
        sidebarSection.dispatchEvent(new MouseEvent('pointerover', { bubbles: true }));
        expect(sidebarSection.classList.contains('is-scrollbar-visible')).toBe(true);

        // 2. エディタに移動する
        editorContainer.dispatchEvent(new MouseEvent('pointerover', { bubbles: true }));
        expect(sidebarSection.classList.contains('is-scrollbar-visible')).toBe(false);
        expect(editorContainer.classList.contains('is-scrollbar-visible')).toBe(true);
    });

    it('スクロール可能エリア外（ヘッダー等）へ移動した時、is-scrollbar-visible が削除されること', () => {
        sidebarSection.dispatchEvent(new MouseEvent('pointerover', { bubbles: true }));
        expect(sidebarSection.classList.contains('is-scrollbar-visible')).toBe(true);

        const header = document.getElementById('header');
        header.dispatchEvent(new MouseEvent('pointerover', { bubbles: true }));

        expect(sidebarSection.classList.contains('is-scrollbar-visible')).toBe(false);
        expect(header.classList.contains('is-scrollbar-visible')).toBe(false);
    });

    it('スクロール時に is-scrollbar-visible が付与され、マウスが外にある場合はタイマー後に解除されること', () => {
        // マウスはヘッダー（外）にある
        document.getElementById('header').dispatchEvent(new MouseEvent('pointerover', { bubbles: true }));

        // サイドバーでスクロールイベント発生
        sidebarSection.dispatchEvent(new Event('scroll', { bubbles: true }));
        expect(sidebarSection.classList.contains('is-scrollbar-visible')).toBe(true);

        // 400ms経過後
        vi.advanceTimersByTime(400);
        expect(sidebarSection.classList.contains('is-scrollbar-visible')).toBe(false);
    });
});
