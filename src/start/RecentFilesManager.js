/**
 * 最近使ったファイル管理 (RecentFilesManager)
 * 
 * 責務:
 * - 過去に編集・保存したファイルのメタデータ管理 (localStorage)
 * - File System Access API の FileSystemFileHandle 永続化 (IndexedDB)
 * - ファイル一覧の描画と相対時刻表示
 * - ワンクリックでのファイル再オープン (権限要求・フォールバック対応)
 */

export class RecentFilesManager {
    /** @type {string} localStorageのキー */
    static STORAGE_KEY = 'tsumugi-recent-files';

    /** @type {number} 最大保持件数 */
    static MAX_RECENT_FILES = 20;

    /** @type {string} IndexedDB データベース名 */
    static DB_NAME = 'tsumugi-file-handles';

    /** @type {string} IndexedDB オブジェクトストア名 */
    static STORE_NAME = 'handles';

    constructor() {
        this._dbPromise = this._initIndexedDB();
    }

    // ========================================
    // IndexedDB 初期化・ヘルパー
    // ========================================

    /**
     * FileHandle 保存用の IndexedDB を初期化
     * @private
     * @returns {Promise<IDBDatabase|null>}
     */
    async _initIndexedDB() {
        if (!('indexedDB' in window)) return null;

        return new Promise((resolve) => {
            const request = indexedDB.open(RecentFilesManager.DB_NAME, 1);
            request.onupgradeneeded = (e) => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains(RecentFilesManager.STORE_NAME)) {
                    db.createObjectStore(RecentFilesManager.STORE_NAME);
                }
            };
            request.onsuccess = () => resolve(request.result);
            request.onerror = (err) => {
                console.warn('RecentFilesManager: IndexedDB の初期化に失敗しました:', err);
                resolve(null);
            };
        });
    }

    /**
     * IndexedDB に FileHandle を保存
     * @private
     * @param {string} id 
     * @param {FileSystemFileHandle} fileHandle 
     */
    async _saveFileHandle(id, fileHandle) {
        try {
            const db = await this._dbPromise;
            if (!db || !fileHandle) return;

            return new Promise((resolve) => {
                const tx = db.transaction(RecentFilesManager.STORE_NAME, 'readwrite');
                const store = tx.objectStore(RecentFilesManager.STORE_NAME);
                store.put(fileHandle, id);
                tx.oncomplete = () => resolve(true);
                tx.onerror = () => resolve(false);
            });
        } catch (err) {
            console.warn('RecentFilesManager: FileHandle の保存に失敗:', err);
        }
    }

    /**
     * IndexedDB から FileHandle を取得
     * @param {string} id 
     * @returns {Promise<FileSystemFileHandle|null>}
     */
    async getFileHandle(id) {
        try {
            const db = await this._dbPromise;
            if (!db) return null;

            return new Promise((resolve) => {
                const tx = db.transaction(RecentFilesManager.STORE_NAME, 'readonly');
                const store = tx.objectStore(RecentFilesManager.STORE_NAME);
                const req = store.get(id);
                req.onsuccess = () => resolve(req.result || null);
                req.onerror = () => resolve(null);
            });
        } catch (err) {
            console.warn('RecentFilesManager: FileHandle の取得に失敗:', err);
            return null;
        }
    }

    /**
     * IndexedDB から FileHandle を削除
     * @private
     * @param {string} id 
     */
    async _removeFileHandle(id) {
        try {
            const db = await this._dbPromise;
            if (!db) return;

            return new Promise((resolve) => {
                const tx = db.transaction(RecentFilesManager.STORE_NAME, 'readwrite');
                const store = tx.objectStore(RecentFilesManager.STORE_NAME);
                store.delete(id);
                tx.oncomplete = () => resolve(true);
                tx.onerror = () => resolve(false);
            });
        } catch (err) {
            console.warn('RecentFilesManager: FileHandle の削除に失敗:', err);
        }
    }

    // ========================================
    // エントリ管理 (CRUD)
    // ========================================

    /**
     * 最近使ったファイル一覧を取得（新しい順）
     * @returns {Array<Object>}
     */
    getEntries() {
        try {
            const json = localStorage.getItem(RecentFilesManager.STORAGE_KEY);
            if (!json) return [];
            const list = JSON.parse(json);
            return Array.isArray(list) ? list : [];
        } catch (err) {
            console.warn('RecentFilesManager: エントリ取得に失敗:', err);
            return [];
        }
    }

    /**
     * ファイルを最近の一覧に追加・更新
     * @param {Object} fileInfo
     * @param {string} fileInfo.filename
     * @param {string} [fileInfo.title]
     * @param {string} [fileInfo.source] 'local' | 'gdrive'
     * @param {FileSystemFileHandle} [fileHandle]
     * @returns {Promise<string>} エントリのID
     */
    async addEntry(fileInfo, fileHandle = null) {
        const entries = this.getEntries();
        const filename = fileInfo.filename || 'document.zip';
        const title = fileInfo.title || filename.replace(/\.zip$/i, '');
        const source = fileInfo.source || 'local';

        // 既存エントリ（同一ファイル名）を検索
        const existingIndex = entries.findIndex(e => e.filename === filename && e.source === source);
        let id;

        if (existingIndex !== -1) {
            // 既存エントリを更新
            id = entries[existingIndex].id;
            entries.splice(existingIndex, 1);
        } else {
            // 新規ID生成
            id = (typeof crypto !== 'undefined' && crypto.randomUUID)
                ? crypto.randomUUID()
                : 'file_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        }

        const newEntry = {
            id,
            filename,
            title,
            lastOpened: Date.now(),
            source,
            hasFileHandle: !!fileHandle
        };

        // 先頭に追加
        entries.unshift(newEntry);

        // 20件上限チェック（あふれた古いエントリを削除）
        if (entries.length > RecentFilesManager.MAX_RECENT_FILES) {
            const removed = entries.splice(RecentFilesManager.MAX_RECENT_FILES);
            for (const item of removed) {
                await this._removeFileHandle(item.id);
            }
        }

        // localStorage に保存
        try {
            localStorage.setItem(RecentFilesManager.STORAGE_KEY, JSON.stringify(entries));
        } catch (err) {
            console.warn('RecentFilesManager: localStorage 保存失敗:', err);
        }

        // FileHandle があれば IndexedDB に保存
        if (fileHandle) {
            await this._saveFileHandle(id, fileHandle);
        }

        return id;
    }

    /**
     * 1件削除
     * @param {string} id 
     */
    async removeEntry(id) {
        const entries = this.getEntries().filter(e => e.id !== id);
        try {
            localStorage.setItem(RecentFilesManager.STORAGE_KEY, JSON.stringify(entries));
        } catch (err) {
            console.warn('RecentFilesManager: localStorage 更新失敗:', err);
        }
        await this._removeFileHandle(id);
    }

    /**
     * 全件削除
     */
    async clearAll() {
        try {
            localStorage.removeItem(RecentFilesManager.STORAGE_KEY);
        } catch (err) {
            console.warn('RecentFilesManager: localStorage クリア失敗:', err);
        }

        try {
            const db = await this._dbPromise;
            if (db) {
                const tx = db.transaction(RecentFilesManager.STORE_NAME, 'readwrite');
                tx.objectStore(RecentFilesManager.STORE_NAME).clear();
            }
        } catch (err) {
            console.warn('RecentFilesManager: IndexedDB クリア失敗:', err);
        }
    }

    // ========================================
    // 相対時刻・UI描画
    // ========================================

    /**
     * 相対時刻フォーマット
     * @param {number} timestamp 
     * @returns {string}
     */
    formatRelativeTime(timestamp) {
        if (!timestamp) return '';
        const now = Date.now();
        const diff = now - timestamp;
        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(diff / 3600000);
        const days = Math.floor(diff / 86400000);

        if (minutes < 1) return 'たった今';
        if (minutes < 60) return `${minutes}分前`;
        if (hours < 24) return `${hours}時間前`;
        if (days === 1) return '昨日';
        if (days < 7) return `${days}日前`;
        return new Date(timestamp).toLocaleDateString('ja-JP', {
            year: 'numeric',
            month: 'numeric',
            day: 'numeric'
        });
    }

    /**
     * HTMLエスケープヘルパー
     * @param {string} str 
     * @returns {string}
     */
    _escapeHtml(str) {
        if (!str) return '';
        return str
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    /**
     * 最近使ったファイル一覧を描画
     * @param {HTMLElement|string} containerElement
     * @param {Function} onSelectEntry - エントリ選択時コールバック (entry, fileHandle)
     * @param {Function} [onEntryRemoved] - エントリ削除時コールバック
     */
    renderList(containerElement, onSelectEntry, onEntryRemoved = null) {
        const container = typeof containerElement === 'string'
            ? document.getElementById(containerElement)
            : containerElement;

        if (!container) return;

        const entries = this.getEntries();

        if (entries.length === 0) {
            container.innerHTML = `
                <div class="start-recent-empty">
                    <svg viewBox="0 0 24 24" width="36" height="36" style="opacity: 0.5;">
                        <path d="M14,2H6A2,2 0 0,0 4,4V20A2,2 0 0,0 6,22H18A2,2 0 0,0 20,20V8L14,2M18,20H6V4H13V9H18V20Z" fill="currentColor"/>
                    </svg>
                    <p style="font-weight: 500;">最近開いたファイルはありません</p>
                </div>
            `;
            return;
        }

        container.innerHTML = entries.map(entry => {
            const timeStr = this.formatRelativeTime(entry.lastOpened);
            const safeFilename = this._escapeHtml(entry.filename);
            const safeTitle = this._escapeHtml(entry.title || entry.filename);

            return `
                <div class="start-recent-item" data-id="${entry.id}" role="button" tabindex="0">
                    <div class="start-recent-info">
                        <div class="start-recent-icon">
                            <svg viewBox="0 0 24 24" width="20" height="20">
                                <path d="M14,2H6A2,2 0 0,0 4,4V20A2,2 0 0,0 6,22H18A2,2 0 0,0 20,20V8L14,2M18,20H6V4H13V9H18V20Z" fill="currentColor"/>
                            </svg>
                        </div>
                        <div class="start-recent-meta">
                            <div class="start-recent-filename">${safeFilename}</div>
                            <div class="start-recent-subtext">${safeTitle}</div>
                        </div>
                    </div>
                    <div class="start-recent-actions">
                        <span class="start-recent-time">${timeStr}</span>
                        <button class="start-recent-remove-btn" title="履歴から削除" data-remove-id="${entry.id}">
                            <svg viewBox="0 0 24 24" width="14" height="14">
                                <path d="M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z" fill="currentColor"/>
                            </svg>
                        </button>
                    </div>
                </div>
            `;
        }).join('');

        // イベント設定
        container.querySelectorAll('.start-recent-item').forEach(itemEl => {
            const id = itemEl.getAttribute('data-id');
            const entry = entries.find(e => e.id === id);

            itemEl.addEventListener('click', async (e) => {
                // 削除ボタンのクリックは除外
                if (e.target.closest('.start-recent-remove-btn')) return;

                if (entry && onSelectEntry) {
                    const handle = entry.hasFileHandle ? await this.getFileHandle(entry.id) : null;
                    onSelectEntry(entry, handle);
                }
            });
        });

        // 削除ボタンイベント
        container.querySelectorAll('.start-recent-remove-btn').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                e.stopPropagation();
                const removeId = btn.getAttribute('data-remove-id');
                if (removeId) {
                    await this.removeEntry(removeId);
                    this.renderList(container, onSelectEntry, onEntryRemoved);
                    if (onEntryRemoved) onEntryRemoved(removeId);
                }
            });
        });
    }
}

