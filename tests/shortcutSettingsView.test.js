import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ShortcutManager } from '../src/managers/ShortcutManager.js';
import { ShortcutSettingsView } from '../src/ui/ShortcutSettingsView.js';
import { SettingsManager } from '../src/ui/SettingsManager.js';

describe('ShortcutSettingsView & SettingsManager 統合テスト', () => {
    let shortcutManager;
    let shortcutView;
    let container;

    beforeEach(() => {
        localStorage.clear();
        vi.restoreAllMocks();

        // コンテナのモック
        container = document.createElement('div');
        container.id = 'tab-shortcuts';
        document.body.appendChild(container);

        shortcutManager = new ShortcutManager();
        shortcutView = new ShortcutSettingsView(shortcutManager);
        shortcutView.init(container);
    });

    afterEach(() => {
        if (shortcutView) {
            shortcutView.cancelRecording();
        }
        if (shortcutManager) {
            shortcutManager.destroy();
        }
        if (container && container.parentNode) {
            container.parentNode.removeChild(container);
        }
    });

    it('ショートカット設定一覧がカテゴリ別にレンダリングされること', () => {
        const rows = container.querySelectorAll('.shortcut-row');
        expect(rows.length).toBeGreaterThan(15);

        // 基本操作のカテゴリタイトルが存在すること
        const titles = Array.from(container.querySelectorAll('.shortcut-category-title')).map(el => el.textContent);
        expect(titles).toContain('基本操作');
        expect(titles).toContain('エディタ書式');
        expect(titles).toContain('見出し');
    });

    it('キー入力受付（録音モード）でキーを変更できること', () => {
        const boldButton = container.querySelector('[data-action="record"][data-id="editor:bold"]');
        expect(boldButton).not.toBeNull();

        // 録音開始
        boldButton.click();
        expect(shortcutView.recordingId).toBe('editor:bold');

        // Ctrl+Alt+B のキーダウンイベントを発火
        const event = new KeyboardEvent('keydown', {
            key: 'b',
            ctrlKey: true,
            altKey: true,
            shiftKey: false,
            bubbles: true,
            cancelable: true
        });
        window.dispatchEvent(event);

        // 録音モードが終了し、ドラフトが更新されていること
        expect(shortcutView.recordingId).toBeNull();
        expect(shortcutView.draftShortcuts['editor:bold'].altKey).toBe(true);
    });

    it('個別の「デフォルトに戻す」ボタンで初期値に復元されること', () => {
        // 太字を変更
        shortcutView.draftShortcuts['editor:bold'] = { key: 'k', ctrlKey: true, shiftKey: false, altKey: false };
        shortcutView.render();

        const resetBtn = container.querySelector('[data-action="reset"][data-id="editor:bold"]');
        expect(resetBtn.disabled).toBe(false);

        // リセット実行
        resetBtn.click();

        expect(shortcutView.draftShortcuts['editor:bold'].key).toBe('b');
    });

    it('競合（重複）がある場合、save() は false を返し、保存をブロックすること', () => {
        const alertMock = vi.spyOn(window, 'alert').mockImplementation(() => {});

        // 保存と検索を同一キー (Ctrl+S) に設定して競合を発生させる
        shortcutView.draftShortcuts['app:save'] = { key: 's', ctrlKey: true, shiftKey: false, altKey: false };
        shortcutView.draftShortcuts['app:search'] = { key: 's', ctrlKey: true, shiftKey: false, altKey: false };

        const saveResult = shortcutView.save();

        expect(saveResult).toBe(false);
        expect(alertMock).toHaveBeenCalled();
        expect(shortcutView.hasConflict).toBe(true);

        // 競合バナーが表示されていること
        const banner = container.querySelector('#shortcut-conflict-banner');
        expect(banner.classList.contains('hidden')).toBe(false);
    });

    it('競合がない場合、save() は true を返し、設定が保存されること', () => {
        const saveResult = shortcutView.save();
        expect(saveResult).toBe(true);
        expect(shortcutView.hasConflict).toBe(false);
    });

    it('SettingsManager.saveSettings() でショートカット競合時にモーダルが閉じずブロックされること', () => {
        vi.spyOn(window, 'alert').mockImplementation(() => {});

        // SettingsManagerを初期化（DOMスキップ）
        const settingsManager = new SettingsManager({ skipDomInit: true });
        settingsManager.settingsModal = document.createElement('div');
        settingsManager.setShortcutSettingsView(shortcutView);

        // 競合状態を作る
        shortcutView.draftShortcuts['app:save'] = { key: 's', ctrlKey: true, shiftKey: false, altKey: false };
        shortcutView.draftShortcuts['app:search'] = { key: 's', ctrlKey: true, shiftKey: false, altKey: false };

        const closeSpy = vi.spyOn(settingsManager, 'close');

        // 保存実行
        settingsManager.saveSettings();

        // 競合のため close が呼ばれていないこと（ブロック成功）
        expect(closeSpy).not.toHaveBeenCalled();
    });

    it('フローチャート範囲選択の固定ラベルが表示され、複数キー（Ctrl+Shift等）を変更できること', () => {
        const row = container.querySelector('[data-id="flowchart:boxSelect"]');
        expect(row).not.toBeNull();

        // 初期表示で "Ctrl" が表示されていること
        const keyLabel = row.querySelector('.key-label');
        expect(keyLabel.textContent).toBe('Ctrl');

        // 固定サフィックスの存在確認
        const suffix = row.querySelector('.shortcut-fixed-suffix');
        expect(suffix).not.toBeNull();
        expect(suffix.textContent).toContain('ドラッグ / クリック');

        // 修飾キー変更ボタンをクリック
        const btn = row.querySelector('[data-action="record"]');
        btn.click();
        expect(shortcutView.recordingId).toBe('flowchart:boxSelect');

        // Ctrl+Shift の同時押下イベントを発火
        const downEvent = new KeyboardEvent('keydown', {
            key: 'Shift',
            ctrlKey: true,
            shiftKey: true,
            bubbles: true,
            cancelable: true
        });
        window.dispatchEvent(downEvent);

        // キーを離して決定 (keyup)
        const upEvent = new KeyboardEvent('keyup', {
            key: 'Shift',
            bubbles: true,
            cancelable: true
        });
        window.dispatchEvent(upEvent);

        // 録音モードが終了し、ドラフトが Ctrl+Shift に更新されていること
        expect(shortcutView.recordingId).toBeNull();
        expect(shortcutView.draftShortcuts['flowchart:boxSelect'].ctrlKey).toBe(true);
        expect(shortcutView.draftShortcuts['flowchart:boxSelect'].shiftKey).toBe(true);
        expect(shortcutView.draftShortcuts['flowchart:boxSelect'].altKey).toBe(false);
    });

    it('通常ショートカットの録音中、修飾キー押下時にリアルタイムプレビューが表示され、メインキー押下で確定すること', () => {
        const boldButton = container.querySelector('[data-action="record"][data-id="editor:bold"]');
        expect(boldButton).not.toBeNull();

        // 録音開始
        boldButton.click();
        expect(shortcutView.recordingId).toBe('editor:bold');

        const pulseEl = container.querySelector('[data-action="record"][data-id="editor:bold"] .recording-pulse');
        expect(pulseEl.textContent).toBe('● 入力待ち... (Escで取消)');

        // Ctrl 単体押下
        window.dispatchEvent(new KeyboardEvent('keydown', {
            key: 'Control',
            ctrlKey: true,
            shiftKey: false,
            altKey: false,
            bubbles: true,
            cancelable: true
        }));

        // 録音継続 & プレビュー表示更新
        expect(shortcutView.recordingId).toBe('editor:bold');
        expect(pulseEl.textContent).toBe('● Ctrl+... (キーを押してください)');

        // Ctrl+Shift 押下
        window.dispatchEvent(new KeyboardEvent('keydown', {
            key: 'Shift',
            ctrlKey: true,
            shiftKey: true,
            altKey: false,
            bubbles: true,
            cancelable: true
        }));

        // 録音継続 & プレビュー表示更新 (Ctrl+Shift)
        expect(shortcutView.recordingId).toBe('editor:bold');
        expect(pulseEl.textContent).toBe('● Ctrl+Shift+... (キーを押してください)');

        // メインキー B 押下
        window.dispatchEvent(new KeyboardEvent('keydown', {
            key: 'b',
            ctrlKey: true,
            shiftKey: true,
            altKey: false,
            bubbles: true,
            cancelable: true
        }));

        // 録音終了しドラフトに反映
        expect(shortcutView.recordingId).toBeNull();
        expect(shortcutView.draftShortcuts['editor:bold']).toEqual({
            key: 'b',
            ctrlKey: true,
            shiftKey: true,
            altKey: false
        });
    });
});

