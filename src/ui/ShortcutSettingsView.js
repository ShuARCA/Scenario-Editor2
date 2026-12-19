/**
 * ショートカット設定ビューコンポーネント
 * 
 * ショートカット一覧の描画、キー入力キャプチャ（レコーダー）、
 * 競合警告の表示、個別デフォルトリセット、保存・キャンセルを管理します。
 * 
 * @module ui/ShortcutSettingsView
 */

export class ShortcutSettingsView {
    /**
     * @param {import('../managers/ShortcutManager.js').ShortcutManager} shortcutManager
     */
    constructor(shortcutManager) {
        /** @type {import('../managers/ShortcutManager.js').ShortcutManager} */
        this.shortcutManager = shortcutManager;

        /** @type {HTMLElement|null} コンテナ要素 */
        this.container = null;

        /** @type {Object<string, Object>} 編集中のキー設定ドラフト (id -> keyConfig) */
        this.draftShortcuts = {};

        /** @type {string|null} 現在キー入力待ち（録音中）のショートカットID */
        this.recordingId = null;

        /** @type {Function|null} キー入力監視用リスナー */
        this._keyRecordListener = null;

        /** @type {Function|null} 外側クリック監視用リスナー */
        this._outsideClickListener = null;

        /** @type {boolean} 現在競合エラーが存在するか */
        this.hasConflict = false;
    }

    /**
     * ビューを初期化してマウントします。
     * @param {HTMLElement|string} container - コンテナ要素またはそのID
     */
    init(container) {
        this.container = typeof container === 'string'
            ? document.getElementById(container)
            : container;

        if (!this.container) return;

        this.resetDraft();
        this.render();
    }

    /**
     * ドラフト設定を現在保存されている設定に同期・初期化します。
     */
    resetDraft() {
        this.cancelRecording();
        const settings = this.shortcutManager.getShortcutSettings();
        this.draftShortcuts = {};
        for (const item of settings) {
            this.draftShortcuts[item.id] = { ...item.currentKey };
        }
        this._updateConflictState();
    }

    /**
     * UI全体を描画します。
     */
    render() {
        if (!this.container) return;

        const settings = this.shortcutManager.getShortcutSettings();
        const validation = this.shortcutManager.validateConflicts(this.draftShortcuts);
        this.hasConflict = validation.hasConflict;

        // カテゴリ別にグループ化
        const categories = [];
        const categoryMap = new Map();

        for (const item of settings) {
            if (!categoryMap.has(item.category)) {
                categoryMap.set(item.category, {
                    id: item.category,
                    label: item.categoryLabel,
                    items: []
                });
                categories.push(categoryMap.get(item.category));
            }
            categoryMap.get(item.category).items.push(item);
        }

        // HTML構築
        let html = `
            <div class="shortcut-settings-header">
                <h3>ショートカットキー設定</h3>
                <p class="shortcut-settings-desc">
                    各操作のキー割り当てを変更できます。キーバッジをクリックして、キーボードで新しいキーの組み合わせを押してください。
                </p>
                <div class="shortcut-conflict-banner ${this.hasConflict ? '' : 'hidden'}" id="shortcut-conflict-banner">
                    <span class="warning-icon">⚠️</span>
                    <span class="warning-text">キー設定に競合（重複）があります。競合を解消するまで保存できません。</span>
                </div>
            </div>
            <div class="shortcut-categories-container">
        `;

        for (const category of categories) {
            html += `
                <div class="shortcut-category-card">
                    <h4 class="shortcut-category-title">${this._escapeHtml(category.label)}</h4>
                    <div class="shortcut-table">
            `;

            for (const item of category.items) {
                const currentDraftKey = this.draftShortcuts[item.id] || item.currentKey;
                const isRecording = this.recordingId === item.id;
                const conflicts = validation.conflictMap.get(item.id) || [];
                const hasItemConflict = conflicts.length > 0;
                const isCustom = !this.shortcutManager._areKeysEqual(currentDraftKey, item.defaultKey);

                // 競合相手の機能名リスト
                const conflictNames = conflicts
                    .map(confId => {
                        const target = settings.find(s => s.id === confId);
                        return target ? target.label : confId;
                    })
                    .join(', ');

                html += `
                    <div class="shortcut-row ${hasItemConflict ? 'has-conflict' : ''} ${isRecording ? 'is-recording' : ''}" data-id="${item.id}">
                        <div class="shortcut-col-info">
                            <span class="shortcut-label">${this._escapeHtml(item.label)}</span>
                            ${hasItemConflict ? `<span class="shortcut-conflict-msg">⚠️「${this._escapeHtml(conflictNames)}」と重複しています</span>` : ''}
                        </div>
                        <div class="shortcut-col-actions">
                            <button type="button" class="shortcut-key-btn ${isRecording ? 'recording' : ''}" data-action="record" data-id="${item.id}" title="${item.isMouseModifier ? 'クリックして修飾キーを変更' : 'クリックしてキーを変更'}">
                                ${isRecording ? `<span class="recording-pulse">${item.isMouseModifier ? '● 修飾キーを押してください (Escで取消)' : '● 入力待ち... (Escで取消)'}</span>` : `<span class="key-label">${this._escapeHtml(this.shortcutManager.formatShortcutLabel(currentDraftKey))}</span>`}
                            </button>
                            ${item.fixedSuffix ? `<span class="shortcut-fixed-suffix">+ ${this._escapeHtml(item.fixedSuffix)}</span>` : ''}
                            <button type="button" class="shortcut-reset-btn ${isCustom ? 'active' : 'disabled'}" data-action="reset" data-id="${item.id}" title="デフォルト（${this._escapeHtml(this.shortcutManager.formatShortcutLabel(item.defaultKey))}）に戻す" ${isCustom ? '' : 'disabled'}>
                                ↺
                            </button>
                        </div>
                    </div>
                `;
            }

            html += `
                    </div>
                </div>
            `;
        }

        html += `</div>`;

        this.container.innerHTML = html;
        this._bindEvents();
    }

    /**
     * DOMイベントをバインドします。
     * @private
     */
    _bindEvents() {
        if (!this.container) return;

        // キーバッジクリック（録音開始）
        const recordButtons = this.container.querySelectorAll('[data-action="record"]');
        recordButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const id = btn.getAttribute('data-id');
                if (id) {
                    this.startRecording(id);
                }
            });
        });

        // リセットボタンクリック
        const resetButtons = this.container.querySelectorAll('[data-action="reset"]');
        resetButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const id = btn.getAttribute('data-id');
                if (id) {
                    this.resetItemToDefault(id);
                }
            });
        });
    }

    /**
     * 指定されたショートカットのキー入力受付（録音）を開始します。
     * @param {string} id
     */
    startRecording(id) {
        if (this.recordingId === id) {
            this.cancelRecording();
            return;
        }

        this.cancelRecording();
        this.recordingId = id;
        const targetDef = (this.shortcutManager.getShortcutSettings() || []).find(s => s.id === id);
        const isMouseModifier = Boolean(targetDef?.isMouseModifier);
        this.render();

        // キーダウンリスナー（キャプチャフェーズで最優先捕捉）
        this._keyRecordListener = (e) => {
            e.preventDefault();
            e.stopPropagation();

            // Escapeはキャンセル
            if (e.key === 'Escape') {
                this.cancelRecording();
                return;
            }

            // マウス修飾キー設定の場合：複数キーの組み合わせをキャプチャ
            if (isMouseModifier) {
                const ctrlKey = Boolean(e.ctrlKey || e.metaKey);
                const shiftKey = Boolean(e.shiftKey);
                const altKey = Boolean(e.altKey);
                if (ctrlKey || shiftKey || altKey) {
                    this._recordedModifiers = { ctrlKey, shiftKey, altKey };
                    const label = this.shortcutManager.formatShortcutLabel({ key: '', ctrlKey, shiftKey, altKey });
                    const pulseEl = this.container?.querySelector(`[data-action="record"][data-id="${id}"] .recording-pulse`);
                    if (pulseEl) {
                        pulseEl.textContent = `● ${label} (キーを離して決定)`;
                    }
                }
                return;
            }

            // 修飾キー単体の場合：リアルタイムプレビューを更新して待機
            if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) {
                const ctrlKey = Boolean(e.ctrlKey || e.metaKey);
                const shiftKey = Boolean(e.shiftKey);
                const altKey = Boolean(e.altKey);
                const previewLabel = this.shortcutManager.formatShortcutLabel({ key: '', ctrlKey, shiftKey, altKey });
                const pulseEl = this.container?.querySelector(`[data-action="record"][data-id="${id}"] .recording-pulse`);
                if (pulseEl) {
                    pulseEl.textContent = previewLabel
                        ? `● ${previewLabel}+... (キーを押してください)`
                        : '● 入力待ち... (Escで取消)';
                }
                return;
            }

            // キー設定オブジェクトを生成
            const newKey = {
                key: e.key,
                ctrlKey: Boolean(e.ctrlKey || e.metaKey),
                shiftKey: Boolean(e.shiftKey),
                altKey: Boolean(e.altKey)
            };

            this.draftShortcuts[this.recordingId] = newKey;
            this.cancelRecording();
        };

        // 外側クリックでキャンセル
        this._outsideClickListener = (e) => {
            if (!e.target.closest(`[data-id="${id}"]`)) {
                this.cancelRecording();
            }
        };

        if (isMouseModifier) {
            this._recordedModifiers = null;
            this._keyUpListener = (e) => {
                e.preventDefault();
                e.stopPropagation();
                if (this._recordedModifiers && (this._recordedModifiers.ctrlKey || this._recordedModifiers.shiftKey || this._recordedModifiers.altKey)) {
                    this.draftShortcuts[this.recordingId] = {
                        key: '',
                        ctrlKey: this._recordedModifiers.ctrlKey,
                        shiftKey: this._recordedModifiers.shiftKey,
                        altKey: this._recordedModifiers.altKey
                    };
                    this.cancelRecording();
                }
            };
            window.addEventListener('keyup', this._keyUpListener, true);
        }

        window.addEventListener('keydown', this._keyRecordListener, true);
        window.addEventListener('click', this._outsideClickListener, true);
    }

    /**
     * キー入力待ちを解除します。
     */
    cancelRecording() {
        if (this._keyRecordListener) {
            window.removeEventListener('keydown', this._keyRecordListener, true);
            this._keyRecordListener = null;
        }
        if (this._keyUpListener) {
            window.removeEventListener('keyup', this._keyUpListener, true);
            this._keyUpListener = null;
        }
        if (this._outsideClickListener) {
            window.removeEventListener('click', this._outsideClickListener, true);
            this._outsideClickListener = null;
        }
        if (this.recordingId) {
            this.recordingId = null;
            this.render();
        }
    }

    /**
     * 指定された項目のキーをデフォルト値に戻します。
     * @param {string} id
     */
    resetItemToDefault(id) {
        const item = (this.shortcutManager.getShortcutSettings() || []).find(s => s.id === id);
        if (item) {
            this.draftShortcuts[id] = { ...item.defaultKey };
            this.render();
        }
    }

    /**
     * 競合状態を再計算します。
     * @private
     */
    _updateConflictState() {
        const validation = this.shortcutManager.validateConflicts(this.draftShortcuts);
        this.hasConflict = validation.hasConflict;
    }

    /**
     * 現在のドラフト設定を保存可能か確認し、可能であれば保存します。
     * @returns {boolean} 保存に成功した場合は true、競合などによりブロックされた場合は false
     */
    save() {
        this.cancelRecording();
        this._updateConflictState();

        if (this.hasConflict) {
            this.render();
            alert('ショートカットキーに競合（重複）があります。競合を解消してから保存してください。');
            return false;
        }

        // 保存を実行
        this.shortcutManager.saveCustomShortcuts(this.draftShortcuts);
        this.render();
        return true;
    }

    /**
     * HTMLエスケープヘルパー
     * @private
     */
    _escapeHtml(str) {
        if (!str) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }
}

