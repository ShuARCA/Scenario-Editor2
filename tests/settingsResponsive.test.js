import { describe, it, expect, beforeEach, vi } from 'vitest';
import { SettingsManager } from '../src/ui/SettingsManager.js';

describe('SettingsManager レスポンシブ・ドリルダウンテスト', () => {
    let settingsManager;

    beforeEach(() => {
        // DOM環境のセットアップ（index.htmlの設定モーダル構造を再現）
        document.body.innerHTML = `
            <button id="settingsBtn"></button>
            <div id="settings-modal" class="hidden">
                <div class="settings-content settings-2pane">
                    <div class="settings-header">
                        <button id="settings-back-btn" class="settings-back-btn" title="メニューに戻る">
                            <svg viewBox="0 0 24 24" width="20" height="20">
                                <path d="M20,11V13H8L13.5,18.5L12.08,19.92L4.16,12L12.08,4.08L13.5,5.5L8,11H20Z" fill="currentColor" />
                            </svg>
                        </button>
                        <div class="settings-header-title">
                            <h2 id="settings-header-text">設定</h2>
                        </div>
                        <button id="close-settings-btn" class="close-btn">×</button>
                    </div>
                    <div class="settings-body-container">
                        <!-- Sidebar -->
                        <div class="settings-sidebar">
                            <div class="settings-sidebar-group">
                                <button class="settings-tab-btn active" data-tab="tab-user-settings">
                                    <div class="settings-tab-btn-content"><span>ユーザー設定</span></div>
                                    <svg class="settings-tab-arrow" viewBox="0 0 24 24"><path d="M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z" /></svg>
                                </button>
                                <button class="settings-tab-btn" data-tab="tab-file-settings">
                                    <div class="settings-tab-btn-content"><span>ファイル設定</span></div>
                                    <svg class="settings-tab-arrow" viewBox="0 0 24 24"><path d="M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z" /></svg>
                                </button>
                                <button class="settings-tab-btn" data-tab="tab-custom-css">
                                    <div class="settings-tab-btn-content"><span>カスタムCSS</span></div>
                                    <svg class="settings-tab-arrow" viewBox="0 0 24 24"><path d="M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z" /></svg>
                                </button>
                                <button class="settings-tab-btn" data-tab="tab-shortcuts">
                                    <div class="settings-tab-btn-content"><span>ショートカット</span></div>
                                    <svg class="settings-tab-arrow" viewBox="0 0 24 24"><path d="M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z" /></svg>
                                </button>
                            </div>
                        </div>

                        <!-- Main Area -->
                        <div class="settings-main-area">
                            <div class="settings-tab-content active" id="tab-user-settings">
                                <h3>ユーザー設定</h3>
                                <select id="theme-select"><option value="light">ライト</option></select>
                                <input type="number" id="font-size-input" value="12">
                                <select id="comment-display-select"><option value="hover">ホバー</option></select>
                            </div>
                            <div class="settings-tab-content hidden" id="tab-file-settings">
                                <h3>ファイル設定</h3>
                                <span id="primary-color-picker" class="color-swatch"></span>
                                <select id="font-select"><option value="sans-serif">ゴシック体</option></select>
                                <select id="scrollbar-color-type"><option value="default">デフォルト</option></select>
                                <span id="scrollbar-custom-color" class="color-swatch hidden"></span>
                                <input type="checkbox" id="use-file-colors-toggle">
                                <div id="file-colors-group" class="hidden">
                                    <span id="editor-text-color" class="color-swatch"></span>
                                    <span id="editor-bg-color" class="color-swatch"></span>
                                </div>
                                <div id="bg-image-preview" class="hidden"></div>
                                <input type="file" id="bg-image-input">
                                <button id="delete-bg-image-btn" class="hidden"></button>
                            </div>
                            <div class="settings-tab-content hidden" id="tab-custom-css">
                                <h3>カスタムCSS</h3>
                                <div id="custom-css-editor-mount"></div>
                            </div>
                            <div class="settings-tab-content hidden" id="tab-shortcuts">
                                <h3>ショートカット</h3>
                            </div>
                        </div>
                    </div>
                    <div class="settings-footer">
                        <div id="settings-footer-left"></div>
                        <div class="settings-footer-right">
                            <button id="save-settings-btn">保存して適用</button>
                        </div>
                    </div>
                </div>
            </div>
            <div id="global-color-picker-container"></div>
        `;

        localStorage.clear();
    });

    it('PC画面（幅1024px）で open した場合、指定タブがアクティブになり詳細表示されること', () => {
        window.innerWidth = 1024;
        settingsManager = new SettingsManager();

        settingsManager.open('tab-user-settings');

        expect(settingsManager.isOpen()).toBe(true);
        expect(document.getElementById('settings-modal').classList.contains('settings-in-detail')).toBe(true);
        expect(document.getElementById('settings-header-text').textContent).toBe('ユーザー設定');
    });

    it('モバイル画面（幅480px）で open した場合、メニュー一覧（settings-in-detail なし）から開始されること', () => {
        window.innerWidth = 480;
        settingsManager = new SettingsManager();

        settingsManager.open('tab-user-settings');

        expect(settingsManager.isOpen()).toBe(true);
        // モバイルではトップメニュー状態（settings-in-detail が付いていない）
        expect(document.getElementById('settings-modal').classList.contains('settings-in-detail')).toBe(false);
        expect(document.getElementById('settings-header-text').textContent).toBe('設定');
    });

    it('モバイル画面でタブを選択すると、詳細画面へ遷移し戻るボタン用タイトルが設定されること', () => {
        window.innerWidth = 480;
        settingsManager = new SettingsManager();
        settingsManager.open();

        // ショートカット設定タブをクリック
        const shortcutBtn = document.querySelector('.settings-tab-btn[data-tab="tab-shortcuts"]');
        shortcutBtn.click();

        expect(document.getElementById('settings-modal').classList.contains('settings-in-detail')).toBe(true);
        expect(document.getElementById('settings-header-text').textContent).toBe('ショートカット');
        expect(document.getElementById('tab-shortcuts').classList.contains('hidden')).toBe(false);
    });

    it('詳細画面で「戻るボタン」をクリックすると、メニュー一覧画面に戻ること', () => {
        window.innerWidth = 480;
        settingsManager = new SettingsManager();
        settingsManager.open();

        // ファイル設定タブへ移動
        settingsManager.activateTab('tab-file-settings', true);
        expect(document.getElementById('settings-modal').classList.contains('settings-in-detail')).toBe(true);
        expect(document.getElementById('settings-header-text').textContent).toBe('ファイル設定');

        // 戻るボタンをクリック
        document.getElementById('settings-back-btn').click();

        expect(document.getElementById('settings-modal').classList.contains('settings-in-detail')).toBe(false);
        expect(document.getElementById('settings-header-text').textContent).toBe('設定');
        expect(settingsManager.isOpen()).toBe(true);
    });

    it('モバイル詳細画面で Escape キーを押すと、モーダルを閉じずにメニュー一覧へ戻ること', () => {
        window.innerWidth = 480;
        settingsManager = new SettingsManager();
        settingsManager.open();

        // 詳細画面へ入る
        settingsManager.activateTab('tab-custom-css', true);
        expect(settingsManager.isOpen()).toBe(true);
        expect(document.getElementById('settings-modal').classList.contains('settings-in-detail')).toBe(true);

        // Escape キーを発火
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

        // モーダルは開いたままで、メニューに戻っていること
        expect(settingsManager.isOpen()).toBe(true);
        expect(document.getElementById('settings-modal').classList.contains('settings-in-detail')).toBe(false);
        expect(document.getElementById('settings-header-text').textContent).toBe('設定');
    });

    it('モバイルメニュー画面で Escape キーを押すと、モーダルが閉じること', () => {
        window.innerWidth = 480;
        settingsManager = new SettingsManager();
        settingsManager.open();

        expect(settingsManager.isOpen()).toBe(true);
        expect(document.getElementById('settings-modal').classList.contains('settings-in-detail')).toBe(false);

        // Escape キーを発火
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

        // モーダルが閉じていること
        expect(settingsManager.isOpen()).toBe(false);
    });

    it('close() 実行時に settings-in-detail クラスがリセットされること', () => {
        window.innerWidth = 480;
        settingsManager = new SettingsManager();
        settingsManager.open();
        settingsManager.activateTab('tab-user-settings', true);
        expect(document.getElementById('settings-modal').classList.contains('settings-in-detail')).toBe(true);

        settingsManager.close();
        expect(settingsManager.isOpen()).toBe(false);
        expect(document.getElementById('settings-modal').classList.contains('settings-in-detail')).toBe(false);
    });
});
