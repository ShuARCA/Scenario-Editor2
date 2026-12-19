import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ShortcutManager } from '../src/managers/ShortcutManager.js';
import { CONFIG } from '../src/core/Config.js';

describe('ShortcutManager (ショートカット管理・カスタマイズ)', () => {
    let shortcutManager;

    beforeEach(() => {
        // localStorageのモックリセット
        localStorage.clear();
        vi.restoreAllMocks();
        shortcutManager = new ShortcutManager();
    });

    afterEach(() => {
        if (shortcutManager) {
            shortcutManager.destroy();
        }
    });

    it('マスターリストから全ショートカット定義を取得できること', () => {
        const shortcuts = shortcutManager.getShortcutSettings();
        expect(shortcuts.length).toBe(CONFIG.SHORTCUTS.length);

        const saveShortcut = shortcuts.find(s => s.id === 'app:save');
        expect(saveShortcut).toBeDefined();
        expect(saveShortcut.label).toBe('保存');
        expect(saveShortcut.currentKey.key.toLowerCase()).toBe('s');
        expect(saveShortcut.currentKey.ctrlKey).toBe(true);
        expect(saveShortcut.isCustomized).toBe(false);
    });

    it('formatShortcutLabel で表示用ラベルを正確に生成できること', () => {
        expect(shortcutManager.formatShortcutLabel({ key: 's', ctrlKey: true, shiftKey: false, altKey: false })).toBe('Ctrl+S');
        expect(shortcutManager.formatShortcutLabel({ key: 'x', ctrlKey: true, shiftKey: true, altKey: false })).toBe('Ctrl+Shift+X');
        expect(shortcutManager.formatShortcutLabel({ key: 'c', ctrlKey: true, shiftKey: false, altKey: true })).toBe('Ctrl+Alt+C');
        expect(shortcutManager.formatShortcutLabel({ key: 'ArrowLeft', ctrlKey: true, shiftKey: false, altKey: false })).toBe('Ctrl+←');
        expect(shortcutManager.formatShortcutLabel({ key: 'Tab', ctrlKey: false, shiftKey: false, altKey: false })).toBe('Tab');
        expect(shortcutManager.formatShortcutLabel({ key: 'Tab', ctrlKey: false, shiftKey: true, altKey: false })).toBe('Shift+Tab');
    });

    it('カスタムショートカットの保存と読み込み（localStorage永続化）が機能すること', () => {
        const custom = {
            'app:save': { key: 'w', ctrlKey: true, shiftKey: true, altKey: false },
            'editor:bold': { key: 'b', ctrlKey: true, shiftKey: false, altKey: true }
        };

        shortcutManager.saveCustomShortcuts(custom);

        // 新しいインスタンスでも保存された設定が読み込まれること
        const newManager = new ShortcutManager();
        const settings = newManager.getShortcutSettings();

        const saveSetting = settings.find(s => s.id === 'app:save');
        expect(saveSetting.currentKey.key).toBe('w');
        expect(saveSetting.currentKey.shiftKey).toBe(true);
        expect(saveSetting.isCustomized).toBe(true);

        const boldSetting = settings.find(s => s.id === 'editor:bold');
        expect(boldSetting.currentKey.altKey).toBe(true);
        expect(boldSetting.isCustomized).toBe(true);

        // 変更していない項目はカスタマイズフラグが false
        const searchSetting = settings.find(s => s.id === 'app:search');
        expect(searchSetting.isCustomized).toBe(false);

        newManager.destroy();
    });

    it('個別のショートカットをデフォルト値にリセットできること', () => {
        shortcutManager.saveCustomShortcuts({
            'app:save': { key: 'w', ctrlKey: true, shiftKey: false, altKey: false },
            'editor:bold': { key: 'g', ctrlKey: true, shiftKey: false, altKey: false }
        });

        // 'app:save' のみリセット
        shortcutManager.resetShortcut('app:save');

        const settings = shortcutManager.getShortcutSettings();
        const saveSetting = settings.find(s => s.id === 'app:save');
        expect(saveSetting.currentKey.key).toBe('s');
        expect(saveSetting.isCustomized).toBe(false);

        // 'editor:bold' はカスタマイズが維持されていること
        const boldSetting = settings.find(s => s.id === 'editor:bold');
        expect(boldSetting.currentKey.key).toBe('g');
        expect(boldSetting.isCustomized).toBe(true);
    });

    it('競合検知（重複チェック）が正確に動作すること', () => {
        // 重複がない初期状態
        const initialValidation = shortcutManager.validateConflicts();
        expect(initialValidation.hasConflict).toBe(false);
        expect(initialValidation.conflictMap.size).toBe(0);

        // 保存と検索に同じ Ctrl+S を割り当てた場合
        const conflictingSettings = {
            'app:save': { key: 's', ctrlKey: true, shiftKey: false, altKey: false },
            'app:search': { key: 's', ctrlKey: true, shiftKey: false, altKey: false }
        };

        const result = shortcutManager.validateConflicts(conflictingSettings);
        expect(result.hasConflict).toBe(true);
        expect(result.conflictMap.has('app:save')).toBe(true);
        expect(result.conflictMap.has('app:search')).toBe(true);
        expect(result.conflictMap.get('app:save')).toContain('app:search');
        expect(result.conflictMap.get('app:search')).toContain('app:save');
    });

    it('大文字と小文字が異なっていても同じキーとして重複を検知すること', () => {
        const conflictingSettings = {
            'editor:bold': { key: 'B', ctrlKey: true, shiftKey: false, altKey: false },
            'editor:italic': { key: 'b', ctrlKey: true, shiftKey: false, altKey: false }
        };

        const result = shortcutManager.validateConflicts(conflictingSettings);
        expect(result.hasConflict).toBe(true);
        expect(result.conflictMap.has('editor:bold')).toBe(true);
        expect(result.conflictMap.has('editor:italic')).toBe(true);
    });

    it('キー押下時に登録されたアクションハンドラーが呼び出されること', () => {
        const handlerMock = vi.fn();
        shortcutManager.registerAction('app:save', handlerMock);

        // Ctrl+S の KeyboardEvent をシミュレート
        const event = new KeyboardEvent('keydown', {
            key: 's',
            ctrlKey: true,
            shiftKey: false,
            altKey: false,
            bubbles: true,
            cancelable: true
        });

        document.dispatchEvent(event);

        expect(handlerMock).toHaveBeenCalledTimes(1);
    });

    it('ロック中はアウトラインやエディタ操作のアクションが抑制されること', () => {
        const outlineHandler = vi.fn();
        const saveHandler = vi.fn();

        shortcutManager.registerAction('outline:promote', outlineHandler);
        shortcutManager.registerAction('app:save', saveHandler);
        shortcutManager.setActiveContext('outline');

        shortcutManager.setLocked(true);

        // アウトラインキー押下 (Ctrl+ArrowLeft)
        const outlineEvent = new KeyboardEvent('keydown', {
            key: 'ArrowLeft',
            ctrlKey: true,
            bubbles: true,
            cancelable: true
        });
        document.dispatchEvent(outlineEvent);

        expect(outlineHandler).not.toHaveBeenCalled();

        // ロック中であってもグローバルの保存は実行可能
        const saveEvent = new KeyboardEvent('keydown', {
            key: 's',
            ctrlKey: true,
            bubbles: true,
            cancelable: true
        });
        document.dispatchEvent(saveEvent);

        expect(saveHandler).toHaveBeenCalledTimes(1);
    });

    it('アウトラインコンテキストがアクティブな時、アウトライン操作ショートカットが実行されること', () => {
        const promoteHandler = vi.fn();
        shortcutManager.registerAction('outline:promote', promoteHandler);

        // アウトライン非アクティブ時
        shortcutManager.setActiveContext(null);
        const inactiveEvent = new KeyboardEvent('keydown', {
            key: 'ArrowLeft',
            ctrlKey: true,
            bubbles: true,
            cancelable: true
        });
        document.dispatchEvent(inactiveEvent);
        expect(promoteHandler).not.toHaveBeenCalled();

        // アウトラインアクティブ時
        shortcutManager.setActiveContext('outline');
        const activeEvent = new KeyboardEvent('keydown', {
            key: 'ArrowLeft',
            ctrlKey: true,
            bubbles: true,
            cancelable: true
        });
        document.dispatchEvent(activeEvent);
        expect(promoteHandler).toHaveBeenCalledTimes(1);
    });

    it('フローチャート範囲選択のマウス修飾キー判定（isModifierMatch）が正確に動作すること', () => {
        const boxSelect = shortcutManager.getShortcutSettings().find(s => s.id === 'flowchart:boxSelect');
        expect(boxSelect).toBeDefined();
        expect(boxSelect.isMouseModifier).toBe(true);
        expect(boxSelect.fixedSuffix).toBe('ドラッグ / クリック');

        // デフォルト (Ctrl) の判定
        expect(shortcutManager.isModifierMatch('flowchart:boxSelect', { ctrlKey: true })).toBe(true);
        expect(shortcutManager.isModifierMatch('flowchart:boxSelect', { metaKey: true })).toBe(true);
        expect(shortcutManager.isModifierMatch('flowchart:boxSelect', { altKey: true })).toBe(false);
        expect(shortcutManager.isModifierMatch('flowchart:boxSelect', { ctrlKey: true, shiftKey: true })).toBe(false);

        // カスタム設定 (Alt) に変更した場合
        shortcutManager.saveCustomShortcuts({
            'flowchart:boxSelect': { key: '', ctrlKey: false, shiftKey: false, altKey: true }
        });
        expect(shortcutManager.isModifierMatch('flowchart:boxSelect', { altKey: true })).toBe(true);
        expect(shortcutManager.isModifierMatch('flowchart:boxSelect', { ctrlKey: true })).toBe(false);
    });

    it('全マスター定義（51項目）のデフォルトキーにおいて競合が一切存在しないこと', () => {
        const settings = shortcutManager.getShortcutSettings();
        expect(settings.length).toBe(51);

        const validation = shortcutManager.validateConflicts();
        expect(validation.hasConflict).toBe(false);
        expect(validation.conflictMap.size).toBe(0);
    });

    it('エディタ入力中およびフォーム入力中にフローチャート専用ショートカットがスキップされること', () => {
        const deleteHandler = vi.fn();
        shortcutManager.registerAction('flowchart:deleteSelected', deleteHandler);

        // 1. エディタ要素（contenteditable）を作成
        const editorEl = document.createElement('div');
        editorEl.setAttribute('contenteditable', 'true');
        editorEl.id = 'editor';
        document.body.appendChild(editorEl);
        editorEl.focus();

        const editorDeleteEvent = new KeyboardEvent('keydown', {
            key: 'Delete',
            bubbles: true,
            cancelable: true
        });
        editorEl.dispatchEvent(editorDeleteEvent);

        expect(deleteHandler).not.toHaveBeenCalled();

        // 2. 通常のキャンバス・ボディフォーカス時
        const canvasDeleteEvent = new KeyboardEvent('keydown', {
            key: 'Delete',
            bubbles: true,
            cancelable: true
        });
        document.body.dispatchEvent(canvasDeleteEvent);

        expect(deleteHandler).toHaveBeenCalledTimes(1);

        document.body.removeChild(editorEl);
    });

    it('ロック中にフローチャートの編集操作ショートカットが抑制されること', () => {
        const modeHandler = vi.fn();
        const zoomHandler = vi.fn();

        shortcutManager.registerAction('flowchart:modeSelect', modeHandler);
        shortcutManager.registerAction('flowchart:zoomIn', zoomHandler);

        shortcutManager.setLocked(true);

        // 編集系（モード切替）はブロック
        const modeEvent = new KeyboardEvent('keydown', {
            key: '1',
            altKey: true,
            bubbles: true,
            cancelable: true
        });
        document.dispatchEvent(modeEvent);
        expect(modeHandler).not.toHaveBeenCalled();

        // 閲覧系（ズームイン）は実行される
        const zoomEvent = new KeyboardEvent('keydown', {
            key: '=',
            ctrlKey: true,
            bubbles: true,
            cancelable: true
        });
        document.dispatchEvent(zoomEvent);
        expect(zoomHandler).toHaveBeenCalledTimes(1);
    });
});
