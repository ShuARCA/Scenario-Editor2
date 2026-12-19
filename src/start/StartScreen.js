/**
 * スタートモーダルコントローラー (StartScreen)
 * 
 * 責務:
 * - スタートモーダルの開閉およびイベント管理
 * - 5つのタブ（ホーム、Googleドライブ、ヘルプ、利用規約、バージョン情報）の切替
 * - 新規作成、ファイルオープン、最近のファイル再オープン処理のオーケストレーション
 * - 設定モーダルのUIと統一感を持たせつつ、クラス名空間の完全分離を実現
 */

import { HELP_SECTIONS, EXTERNAL_LINKS, TERMS_OF_SERVICE_TEXT, CHANGELOG_DATA } from './HelpContent.js';
import { DrivePanel } from './DrivePanel.js';
import { CONFIG } from '../core/Config.js';

/** タブIDと表示用タイトルのマッピング */
const TAB_TITLES = {
    'start-tab-home': 'ホーム',
    'start-tab-drive': 'Google ドライブ',
    'start-tab-help': 'ヘルプ',
    'start-tab-terms': '利用規約',
    'start-tab-version': 'バージョン情報'
};

export class StartScreen {
    /**
     * @param {Object} options
     * @param {import('./RecentFilesManager.js').RecentFilesManager} options.recentFilesManager
     * @param {Function} options.onNewFile - 新規作成コールバック
     * @param {Function} options.onOpenFile - ファイルを開くコールバック
     * @param {Function} options.onOpenRecent - 最近のファイルを開くコールバック (entry, handle)
     * @param {Function} [options.checkDirty] - 未保存状態の判定コールバック (() => boolean)
     * @param {import('../storage/GoogleDriveProvider.js').GoogleDriveProvider} [options.googleDriveProvider]
     */
    constructor(options = {}) {
        this.recentFilesManager = options.recentFilesManager;
        this.onNewFile = options.onNewFile || (() => { });
        this.onOpenFile = options.onOpenFile || (() => { });
        this.onOpenRecent = options.onOpenRecent || (() => { });
        this.checkDirty = options.checkDirty || (() => false);
        this.googleDriveProvider = options.googleDriveProvider || null;

        // DOM参照
        this.modal = document.getElementById('start-modal');
        this.closeBtn = document.getElementById('close-start-btn');
        this.backBtn = document.getElementById('start-back-btn');
        this.headerTitle = document.getElementById('start-header-text');
        this.homeBtn = document.getElementById('homeBtn');
        this.recentListContainer = document.getElementById('start-recent-list');
        this.clearRecentBtn = document.getElementById('start-clear-recent-btn');
        this.newFileBtn = document.getElementById('start-action-new');
        this.openFileBtn = document.getElementById('start-action-open');

        // サブパネル
        this.drivePanel = new DrivePanel({ googleDriveProvider: this.googleDriveProvider });

        this._isInitialized = false;
        this.init();
    }

    /**
     * モバイル画面幅かどうか（640px以下）
     * @returns {boolean}
     */
    isMobile() {
        return typeof window !== 'undefined' ? window.innerWidth <= 640 : false;
    }

    /**
     * 初期化処理
     */
    init() {
        if (this._isInitialized) return;
        this._isInitialized = true;

        this._setupTabSwitching();
        this._setupHomeActions();
        this._setupStaticTabs();
        this._setupGlobalEvents();
    }

    // ========================================
    // モーダル開閉・ドリルダウン
    // ========================================

    /**
     * スタートモーダルを開く
     * @param {string} [initialTab='start-tab-home']
     */
    open(initialTab = 'start-tab-home') {
        if (!this.modal) return;

        // 最近のファイル一覧を更新
        this.refreshRecentFiles();

        if (this.isMobile()) {
            // モバイル画面ではメニュー一覧から開始
            this.showMenu();
            this.activateTab(initialTab, false);
        } else {
            // PC画面では従来の2ペイン構成でタブを表示
            this.activateTab(initialTab, true);
        }

        this.modal.classList.remove('hidden');
    }

    /**
     * モバイル用: メニュー一覧画面を表示（詳細表示を解除）
     */
    showMenu() {
        if (!this.modal) return;
        this.modal.classList.remove('start-in-detail');
        if (this.headerTitle) {
            this.headerTitle.textContent = CONFIG.APP.NAME || 'Tsumugi';
        }
    }

    /**
     * スタートモーダルを閉じる
     */
    close() {
        if (!this.modal) return;
        this.modal.classList.add('hidden');
        // 次回開いた時のために詳細表示状態をリセット
        this.modal.classList.remove('start-in-detail');
    }

    /**
     * モーダルが表示中かどうか
     * @returns {boolean}
     */
    isOpen() {
        return this.modal ? !this.modal.classList.contains('hidden') : false;
    }

    // ========================================
    // タブ切り替えロジック
    // ========================================

    /**
     * タブ切り替えのセットアップ
     * ※SettingsManagerのタブと干渉しないよう、#start-modal 内に厳密にスコープ
     * @private
     */
    _setupTabSwitching() {
        if (!this.modal) return;

        const tabBtns = this.modal.querySelectorAll('.start-tab-btn');
        tabBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const targetTab = btn.getAttribute('data-tab');
                if (targetTab) {
                    this.activateTab(targetTab, true);
                }
            });
        });
    }

    /**
     * 指定タブをアクティブにする
     * @param {string} tabId 
     * @param {boolean} [entersDetail=true] モバイル表示時に詳細画面に入るか
     */
    activateTab(tabId, entersDetail = true) {
        if (!this.modal) return;

        // タブボタンのアクティブ切り替え
        this.modal.querySelectorAll('.start-tab-btn').forEach(btn => {
            if (btn.getAttribute('data-tab') === tabId) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });

        // タブコンテンツの表示切り替え
        this.modal.querySelectorAll('.start-tab-content').forEach(content => {
            if (content.id === tabId) {
                content.classList.remove('hidden');
            } else {
                content.classList.add('hidden');
            }
        });

        // モバイル表示で詳細画面へ遷移する場合
        if (entersDetail) {
            this.modal.classList.add('start-in-detail');
            if (this.headerTitle) {
                this.headerTitle.textContent = TAB_TITLES[tabId] || 'Tsumugi';
            }
        }

        // タブごとの固有初期化
        if (tabId === 'start-tab-drive') {
            this.drivePanel.mount('start-drive-mount');
        }
    }

    // ========================================
    // ホームタブのアクション設定
    // ========================================

    /**
     * ホームタブ内の操作イベント設定
     * @private
     */
    _setupHomeActions() {
        // 新規作成
        if (this.newFileBtn) {
            this.newFileBtn.addEventListener('click', () => {
                this.onNewFile();
            });
        }

        // ファイルを開く
        if (this.openFileBtn) {
            this.openFileBtn.addEventListener('click', () => {
                this.onOpenFile();
            });
        }

        // 履歴をクリア
        if (this.clearRecentBtn) {
            this.clearRecentBtn.addEventListener('click', async () => {
                if (confirm('最近使ったファイルの履歴をすべて消去しますか？\n（※実際のファイルは削除されません）')) {
                    if (this.recentFilesManager) {
                        await this.recentFilesManager.clearAll();
                        this.refreshRecentFiles();
                    }
                }
            });
        }
    }

    /**
     * 最近のファイル一覧を再描画
     */
    refreshRecentFiles() {
        if (!this.recentListContainer || !this.recentFilesManager) return;

        this.recentFilesManager.renderList(
            this.recentListContainer,
            (entry, handle) => {
                this.onOpenRecent(entry, handle);
            },
            () => {
                // 削除後の再確認（必要に応じて追加）
            }
        );
    }

    // ========================================
    // 静的タブ（ヘルプ・利用規約・バージョン情報）
    // ========================================

    /**
     * ヘルプ、利用規約、バージョン情報コンテンツの初期展開
     * @private
     */
    _setupStaticTabs() {
        this._renderHelpTab();
        this._renderTermsTab();
        this._renderVersionTab();
    }

    /**
     * ヘルプタブを描画（アコーディオン）
     * @private
     */
    _renderHelpTab() {
        const mount = document.getElementById('start-help-mount');
        if (!mount) return;

        const sectionsHtml = HELP_SECTIONS.map((sec, index) => {
            const isOpen = index === 0 ? ' open' : '';
            return `
                <div class="start-accordion-item${isOpen}">
                    <button class="start-accordion-header" type="button">
                        <span>${sec.title}</span>
                        <svg class="start-accordion-icon" viewBox="0 0 24 24" width="18" height="18">
                            <path d="M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z" fill="currentColor"/>
                        </svg>
                    </button>
                    <div class="start-accordion-body">
                        ${sec.content}
                    </div>
                </div>
            `;
        }).join('');

        const linksHtml = EXTERNAL_LINKS.length > 0 ? `
            <div class="start-external-links-section">
                <h4 style="font-size: 14px; margin: 12px 0 6px 0; color: var(--text-color);">外部リンク・チュートリアル</h4>
                ${EXTERNAL_LINKS.map(l => `
                    <a href="${l.url}" target="_blank" rel="noopener noreferrer" style="color: var(--primary-color); font-size: 13px; text-decoration: none;">
                        ${l.title} ↗
                    </a>
                `).join('')}
            </div>
        ` : '';

        mount.innerHTML = `
            <h3>ヘルプ &amp; ガイド（仮）</h3>
            <div class="start-help-accordion">
                ${sectionsHtml}
            </div>
            ${linksHtml}
        `;

        // アコーディオン開閉イベント
        mount.querySelectorAll('.start-accordion-header').forEach(header => {
            header.addEventListener('click', () => {
                const item = header.closest('.start-accordion-item');
                if (item) {
                    item.classList.toggle('open');
                }
            });
        });
    }

    /**
     * 利用規約タブを描画
     * @private
     */
    _renderTermsTab() {
        const container = document.getElementById('start-terms-container');
        if (container) {
            container.innerHTML = TERMS_OF_SERVICE_TEXT;
        }
    }

    /**
     * バージョン情報タブを描画
     * @private
     */
    _renderVersionTab() {
        const mount = document.getElementById('start-version-mount');
        if (!mount) return;

        const changelogHtml = CHANGELOG_DATA.map(log => `
            <div class="start-changelog-item">
                <div class="start-changelog-header">
                    <span class="start-changelog-version">v${log.version}</span>
                    <span class="start-changelog-date">${log.date}</span>
                </div>
                <ul class="start-changelog-list">
                    ${log.changes.map(c => `<li>${c}</li>`).join('')}
                </ul>
            </div>
        `).join('');

        mount.innerHTML = `
            <h3>バージョン情報（仮）</h3>
            <div style="display: flex; flex-direction: column; gap: 16px;">
                <div class="start-version-card">
                    <div class="start-version-logo">
                        <svg viewBox="0 0 24 24" width="28" height="28">
                            <path d="M10,20V14H14V20H19V12H22L12,3L2,12H5V20H10Z" fill="currentColor"/>
                        </svg>
                    </div>
                    <div class="start-version-details">
                        <h4>${CONFIG.APP.NAME || 'Tsumugi'}</h4>
                        <p>テキスト×フローチャート×アウトラインエディタ</p>
                        <span class="start-version-tag">Version ${CONFIG.APP.VERSION || '1.0.0'}</span>
                    </div>
                </div>

                <div>
                    <h4 style="font-size: 14px; margin: 0 0 10px 0; color: var(--text-color);">更新履歴</h4>
                    <div class="start-changelog">
                        ${changelogHtml}
                    </div>
                </div>
            </div>
        `;
    }

    // ========================================
    // グローバルイベント (開閉・Esc等)
    // ========================================

    /**
     * モーダル開閉関連のイベントリスナーを設定
     * @private
     */
    _setupGlobalEvents() {
        // 戻るボタンでメニュー一覧へ戻る（モバイル用）
        if (this.backBtn) {
            this.backBtn.addEventListener('click', () => {
                this.showMenu();
            });
        }

        // ×ボタンで閉じる
        if (this.closeBtn) {
            this.closeBtn.addEventListener('click', () => {
                this.close();
            });
        }

        // ヘッダーのホームボタンで開く
        if (this.homeBtn) {
            this.homeBtn.addEventListener('click', () => {
                this.open();
            });
        }

        // オーバーレイクリックで閉じる
        if (this.modal) {
            this.modal.addEventListener('click', (e) => {
                if (e.target === this.modal) {
                    this.close();
                }
            });
        }

        // Escapeキーで閉じる（またはメニューに戻る）
        window.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.isOpen()) {
                // 設定モーダルが開いている場合は設定モーダルが優先されるため、
                // 最前面にあるか確認
                const settingsModal = document.getElementById('settings-modal');
                const isSettingsOpen = settingsModal && !settingsModal.classList.contains('hidden');
                if (!isSettingsOpen) {
                    // モバイル幅かつ詳細画面表示中の場合は、メニュー画面に戻る
                    if (this.isMobile() && this.modal.classList.contains('start-in-detail')) {
                        this.showMenu();
                    } else {
                        this.close();
                    }
                }
            }
        });
    }
}

