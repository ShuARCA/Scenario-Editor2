/**
 * ショートカットキー管理
 * 
 * アプリケーション全体のキーボードショートカットを一元管理し、
 * ユーザーごとのカスタム設定（localStorage保存）、重複（競合）チェック、
 * 個別リセット機能を提供します。
 * 
 * @module managers/ShortcutManager
 */

import { CONFIG } from '../core/Config.js';

/** localStorageのキー */
const STORAGE_KEY = 'tsumugi_custom_shortcuts';

/**
 * ショートカットマネージャークラス
 */
export class ShortcutManager {
    /**
     * ShortcutManagerのコンストラクタ
     */
    constructor() {
        /** @type {Map<string, Function>} アクションIDごとのハンドラー */
        this.actionHandlers = new Map();

        /** @type {string|null} 現在アクティブなコンテキスト */
        this.activeContext = null;

        /** @type {boolean} 編集ロック状態 */
        this._locked = false;

        /** @type {Object} ユーザーカスタマイズ設定マップ (id -> keyConfig) */
        this.customShortcuts = {};

        /** @type {Function} イベントリスナーの参照（解除用） */
        this._boundKeyDown = (e) => this._handleKeyDown(e);

        // 設定の読み込み
        this.loadCustomShortcuts();

        // グローバルリスナー（キャプチャフェーズ）の初期化
        this._setupGlobalListener();
    }

    /**
     * リソースを解放し、イベントリスナーを解除します。
     */
    destroy() {
        document.removeEventListener('keydown', this._boundKeyDown, true);
        this.actionHandlers.clear();
    }

    // =====================================================
    // 設定の読み込み・保存・リセット
    // =====================================================

    /**
     * localStorageからカスタムショートカットを読み込みます。
     */
    loadCustomShortcuts() {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved) {
                this.customShortcuts = JSON.parse(saved) || {};
            } else {
                this.customShortcuts = {};
            }
        } catch (error) {
            console.error('カスタムショートカットの読み込みに失敗しました:', error);
            this.customShortcuts = {};
        }
    }

    /**
     * カスタムショートカットを保存します。
     * @param {Object} customShortcuts - idをキーとするキー設定マップ
     */
    saveCustomShortcuts(customShortcuts) {
        try {
            this.customShortcuts = { ...customShortcuts };
            localStorage.setItem(STORAGE_KEY, JSON.stringify(this.customShortcuts));
        } catch (error) {
            console.error('カスタムショートカットの保存に失敗しました:', error);
        }
    }

    /**
     * 指定されたIDのショートカットをデフォルト値にリセットします。
     * @param {string} id - ショートカットID
     */
    resetShortcut(id) {
        if (this.customShortcuts[id]) {
            delete this.customShortcuts[id];
            this.saveCustomShortcuts(this.customShortcuts);
        }
    }

    /**
     * すべてのショートカットをデフォルト値にリセットします。
     */
    resetAllShortcuts() {
        this.customShortcuts = {};
        try {
            localStorage.removeItem(STORAGE_KEY);
        } catch (error) {
            console.error('ショートカット設定のリセットに失敗しました:', error);
        }
    }

    /**
     * 現在のショートカット設定一覧を取得します（マスター定義 + 現在値 + デフォルト値 + 変更フラグ）。
     * @returns {Array<Object>}
     */
    getShortcutSettings() {
        const shortcuts = CONFIG.SHORTCUTS || [];
        return shortcuts.map(def => {
            const custom = this.customShortcuts[def.id];
            const currentKey = custom ? { ...custom } : { ...def.defaultKey };
            const isCustomized = Boolean(custom && !this._areKeysEqual(custom, def.defaultKey));

            return {
                id: def.id,
                label: def.label,
                category: def.category,
                categoryLabel: def.categoryLabel,
                scope: def.scope,
                isMouseModifier: Boolean(def.isMouseModifier),
                fixedSuffix: def.fixedSuffix || null,
                defaultKey: { ...def.defaultKey },
                currentKey,
                isCustomized
            };
        });
    }

    /**
     * 指定されたIDの現在のキー設定を取得します。
     * @param {string} id - ショートカットID
     * @returns {Object|null}
     */
    getKeyConfig(id) {
        if (this.customShortcuts[id]) {
            return this.customShortcuts[id];
        }
        const def = (CONFIG.SHORTCUTS || []).find(item => item.id === id);
        return def ? { ...def.defaultKey } : null;
    }

    // =====================================================
    // 競合検知（重複チェック）
    // =====================================================

    /**
     * キー設定マップの競合（重複）を検証します。
     * @param {Object} [overrideMap=null] - 検証対象のマップ（省略時は現在の設定）
     * @returns {{ hasConflict: boolean, conflictMap: Map<string, Array<string>> }}
     */
    validateConflicts(overrideMap = null) {
        const settings = this.getShortcutSettings();
        const conflictMap = new Map();

        // 各項目のキー設定を決定
        const currentList = settings.map(item => {
            const keyConfig = overrideMap && (overrideMap[item.id] !== undefined)
                ? overrideMap[item.id]
                : item.currentKey;
            return {
                id: item.id,
                label: item.label,
                scope: item.scope,
                keyConfig
            };
        });

        // ペアごとに重複をチェック
        for (let i = 0; i < currentList.length; i++) {
            for (let j = i + 1; j < currentList.length; j++) {
                const itemA = currentList[i];
                const itemB = currentList[j];

                if (!itemA.keyConfig || !itemB.keyConfig) continue;
                if (Boolean(itemA.isMouseModifier) !== Boolean(itemB.isMouseModifier)) continue;

                if (this._areKeysEqual(itemA.keyConfig, itemB.keyConfig)) {
                    // 重複を記録
                    if (!conflictMap.has(itemA.id)) conflictMap.set(itemA.id, []);
                    if (!conflictMap.has(itemB.id)) conflictMap.set(itemB.id, []);

                    conflictMap.get(itemA.id).push(itemB.id);
                    conflictMap.get(itemB.id).push(itemA.id);
                }
            }
        }

        return {
            hasConflict: conflictMap.size > 0,
            conflictMap
        };
    }

    /**
     * 2つのキー設定が一致しているか判定します。
     * @private
     */
    _areKeysEqual(keyA, keyB) {
        if (!keyA || !keyB) return false;
        const keyNameA = (keyA.key || '').toLowerCase();
        const keyNameB = (keyB.key || '').toLowerCase();

        return (
            keyNameA === keyNameB &&
            Boolean(keyA.ctrlKey) === Boolean(keyB.ctrlKey) &&
            Boolean(keyA.shiftKey) === Boolean(keyB.shiftKey) &&
            Boolean(keyA.altKey) === Boolean(keyB.altKey)
        );
    }

    // =====================================================
    // 表示用ラベル整形
    // =====================================================

    /**
     * ショートカットの表示用文字列（例: "Ctrl+B", "Shift+Tab"）を生成します。
     * @param {Object} shortcutKey - キー設定
     * @returns {string} 表示文字列
     */
    formatShortcutLabel(shortcutKey) {
        if (!shortcutKey) return '';

        const parts = [];
        if (shortcutKey.ctrlKey) parts.push('Ctrl');
        if (shortcutKey.shiftKey) parts.push('Shift');
        if (shortcutKey.altKey) parts.push('Alt');

        // キー文字がない（修飾キーのみ）の場合
        if (!shortcutKey.key) {
            return parts.length > 0 ? parts.join('+') : '(なし)';
        }

        // 特殊キーの表示置換マップ
        const keyMap = {
            'ArrowLeft': '←',
            'ArrowRight': '→',
            'ArrowUp': '↑',
            'ArrowDown': '↓',
            'Escape': 'Esc',
            'Delete': 'Del',
            'Backspace': 'BS',
            ' ': 'Space'
        };

        const rawKey = shortcutKey.key;
        let displayKey = keyMap[rawKey] || rawKey;

        // 1文字のアルファベットは視認性のため大文字に
        if (displayKey.length === 1 && /[a-z]/i.test(displayKey)) {
            displayKey = displayKey.toUpperCase();
        }

        parts.push(displayKey);
        return parts.join('+');
    }

    // =====================================================
    // イベントリスナーとディスパッチ
    // =====================================================

    /**
     * キャプチャフェーズのグローバルキーダウンリスナーを登録します。
     * @private
     */
    _setupGlobalListener() {
        document.addEventListener('keydown', this._boundKeyDown, true);
    }

    /**
     * キーダウンイベントを処理します。
     * @param {KeyboardEvent} e
     * @private
     */
    _handleKeyDown(e) {
        // 修飾キー単体の押下（Shiftだけ、Ctrlだけ等）は処理しない
        if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) {
            return;
        }

        const settings = this.getShortcutSettings();

        for (const item of settings) {
            const keyConfig = item.currentKey;
            if (this._matchesEvent(e, keyConfig)) {
                // アウトラインスコープの場合、アウトラインがアクティブでない時はスキップ
                if (item.scope === 'outline' && this.activeContext !== 'outline') {
                    continue;
                }

                const target = e.target;
                const targetTag = target?.tagName?.toLowerCase();
                const isFormInput = targetTag === 'input' || targetTag === 'textarea' || targetTag === 'select';
                const isContentEditable = Boolean(target?.isContentEditable || target?.getAttribute?.('contenteditable') === 'true' || target?.closest?.('[contenteditable="true"], .tiptap, #editor'));

                // フォーム入力中またはエディタ入力中は、フローチャート専用ショートカットをスキップ（文字入力・Delete等を優先）
                if ((isFormInput || isContentEditable) && item.scope === 'flowchart') {
                    continue;
                }

                // フォーム入力中のグローバル以外の誤発火防止
                if (isFormInput && item.scope !== 'global') {
                    continue;
                }

                const actionHandler = this.actionHandlers.get(item.id);
                if (actionHandler) {
                    // ロック中は編集系（エディタ、アウトライン、フローチャート編集系）ショートカットをブロック
                    const isEditingAction = item.scope === 'editor' || item.scope === 'outline' ||
                        ['flowchart:modeSelect', 'flowchart:modeConnect', 'flowchart:deleteSelected'].includes(item.id);
                    if (this._locked && isEditingAction) {
                        e.preventDefault();
                        e.stopImmediatePropagation();
                        return;
                    }

                    e.preventDefault();
                    e.stopImmediatePropagation();
                    actionHandler(item.id);
                    return;
                }
            }
        }
    }

    /**
     * イベントが指定されたキー設定にマッチするか判定します。
     * @param {KeyboardEvent} e
     * @param {Object} keyConfig
     * @returns {boolean}
     * @private
     */
    _matchesEvent(e, keyConfig) {
        if (!keyConfig || !keyConfig.key) return false;

        const eventKey = e.key.toLowerCase();
        const targetKey = keyConfig.key.toLowerCase();

        // MacのCmdキーとWindowsのCtrlキーの双方を考慮
        const isCtrl = Boolean(e.ctrlKey || e.metaKey);
        const targetCtrl = Boolean(keyConfig.ctrlKey);

        const isShift = Boolean(e.shiftKey);
        const targetShift = Boolean(keyConfig.shiftKey);

        const isAlt = Boolean(e.altKey);
        const targetAlt = Boolean(keyConfig.altKey);

        return (
            eventKey === targetKey &&
            isCtrl === targetCtrl &&
            isShift === targetShift &&
            isAlt === targetAlt
        );
    }

    // =====================================================
    // アクションの登録API
    // =====================================================

    /**
     * アクションハンドラーを登録します。
     * @param {string} id - アクションID（例: 'app:save', 'editor:bold'）
     * @param {Function} handler - 実行関数
     */
    /**
     * マウスイベント等の修飾キーが指定されたショートカット設定と一致するか判定します。
     * @param {string} id - ショートカットID（例: 'flowchart:boxSelect'）
     * @param {MouseEvent|PointerEvent} e - マウス/ポインターイベント
     * @returns {boolean}
     */
    isModifierMatch(id, e) {
        if (!e) return false;
        const config = this.getKeyConfig(id);
        if (!config) return false;

        const isCtrl = Boolean(e.ctrlKey || e.metaKey);
        const targetCtrl = Boolean(config.ctrlKey);

        const isShift = Boolean(e.shiftKey);
        const targetShift = Boolean(config.shiftKey);

        const isAlt = Boolean(e.altKey);
        const targetAlt = Boolean(config.altKey);

        return isCtrl === targetCtrl && isShift === targetShift && isAlt === targetAlt;
    }

    registerAction(id, handler) {
        this.actionHandlers.set(id, handler);
    }

    /**
     * 複数のアクションハンドラーを一括登録します。
     * @param {Object<string, Function>} actionMap - { [id]: handler }
     */
    registerActions(actionMap) {
        for (const [id, handler] of Object.entries(actionMap)) {
            this.registerAction(id, handler);
        }
    }

    /**
     * アクティブなコンテキストを設定します。
     * @param {string|null} context - コンテキスト名、またはnull
     */
    setActiveContext(context) {
        this.activeContext = context;
    }

    /**
     * 編集ロック状態を設定します。
     * @param {boolean} locked - trueでロック、falseで解除
     */
    setLocked(locked) {
        this._locked = locked;
    }
}
