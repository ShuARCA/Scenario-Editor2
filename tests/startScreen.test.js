import { describe, it, expect, beforeEach, vi } from 'vitest';
import { StartScreen } from '../src/start/StartScreen.js';
import { RecentFilesManager } from '../src/start/RecentFilesManager.js';

describe('StartScreen レスポンシブ・ドリルダウンテスト', () => {
    let startScreen;
    let recentFilesManager;

    beforeEach(() => {
        document.body.innerHTML = `
            <div id="homeBtn"></div>
            <div id="start-modal" class="hidden">
                <div class="start-header">
                    <button id="start-back-btn" class="start-back-btn"></button>
                    <div class="start-header-title">
                        <h2 id="start-header-text">Tsumugi</h2>
                    </div>
                    <button id="close-start-btn" class="close-btn"></button>
                </div>
                <div class="start-body-container">
                    <div class="start-sidebar">
                        <button class="start-tab-btn active" data-tab="start-tab-home">ホーム</button>
                        <button class="start-tab-btn" data-tab="start-tab-help">ヘルプ</button>
                    </div>
                    <div class="start-main-area">
                        <div class="start-tab-content" id="start-tab-home">
                            <div id="start-action-new"></div>
                            <div id="start-action-open"></div>
                            <button id="start-clear-recent-btn"></button>
                            <div id="start-recent-list"></div>
                        </div>
                        <div class="start-tab-content hidden" id="start-tab-help">
                            <div id="start-help-mount"></div>
                        </div>
                        <div class="start-tab-content hidden" id="start-tab-drive">
                            <div id="start-drive-mount"></div>
                        </div>
                        <div class="start-tab-content hidden" id="start-tab-terms">
                            <div id="start-terms-container"></div>
                        </div>
                        <div class="start-tab-content hidden" id="start-tab-version">
                            <div id="start-version-mount"></div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        recentFilesManager = new RecentFilesManager();
    });

    it('PC画面（幅1024px）で open した場合、指定タブがアクティブになり詳細表示されること', () => {
        window.innerWidth = 1024;
        startScreen = new StartScreen({ recentFilesManager });

        startScreen.open('start-tab-home');

        expect(startScreen.isOpen()).toBe(true);
        expect(document.getElementById('start-modal').classList.contains('start-in-detail')).toBe(true);
        expect(document.getElementById('start-header-text').textContent).toBe('ホーム');
    });

    it('モバイル画面（幅480px）で open した場合、メニュー一覧（start-in-detail なし）から開始されること', () => {
        window.innerWidth = 480;
        startScreen = new StartScreen({ recentFilesManager });

        startScreen.open('start-tab-home');

        expect(startScreen.isOpen()).toBe(true);
        // モバイルではトップメニュー状態（start-in-detail が付いていない）
        expect(document.getElementById('start-modal').classList.contains('start-in-detail')).toBe(false);
        expect(document.getElementById('start-header-text').textContent).toBe('Tsumugi');
    });

    it('モバイル画面でタブを選択すると、詳細画面へ遷移し戻るボタン用タイトルが設定されること', () => {
        window.innerWidth = 480;
        startScreen = new StartScreen({ recentFilesManager });
        startScreen.open();

        // ヘルプタブをクリック
        const helpBtn = document.querySelector('.start-tab-btn[data-tab="start-tab-help"]');
        helpBtn.click();

        expect(document.getElementById('start-modal').classList.contains('start-in-detail')).toBe(true);
        expect(document.getElementById('start-header-text').textContent).toBe('ヘルプ');
        expect(document.getElementById('start-tab-help').classList.contains('hidden')).toBe(false);
    });

    it('詳細画面で「戻るボタン」をクリックすると、メニュー一覧画面に戻ること', () => {
        window.innerWidth = 480;
        startScreen = new StartScreen({ recentFilesManager });
        startScreen.open();

        // ヘルプタブへ移動
        startScreen.activateTab('start-tab-help', true);
        expect(document.getElementById('start-modal').classList.contains('start-in-detail')).toBe(true);

        // 戻るボタンをクリック
        document.getElementById('start-back-btn').click();

        expect(document.getElementById('start-modal').classList.contains('start-in-detail')).toBe(false);
        expect(document.getElementById('start-header-text').textContent).toBe('Tsumugi');
    });

    it('モバイル詳細画面で Escape キーを押すと、モーダルを閉じずにメニュー一覧へ戻ること', () => {
        window.innerWidth = 480;
        startScreen = new StartScreen({ recentFilesManager });
        startScreen.open();

        // 詳細画面へ入る
        startScreen.activateTab('start-tab-help', true);
        expect(startScreen.isOpen()).toBe(true);
        expect(document.getElementById('start-modal').classList.contains('start-in-detail')).toBe(true);

        // Escape キーを発火
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

        // モーダルは開いたままで、メニューに戻っていること
        expect(startScreen.isOpen()).toBe(true);
        expect(document.getElementById('start-modal').classList.contains('start-in-detail')).toBe(false);
    });
});

