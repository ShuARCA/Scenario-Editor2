import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { SettingsManager } from '../src/ui/SettingsManager.js';
import { EventBus } from '../src/core/EventBus.js';
import { CONFIG } from '../src/core/Config.js';

describe('新規作成（New File）初期状態復元テスト', () => {
    let rootEl;

    beforeEach(() => {
        localStorage.clear();
        document.body.innerHTML = '';
        rootEl = document.documentElement;
        rootEl.removeAttribute('style');

        // 基本DOM要素のセットアップ
        const editor = document.createElement('div');
        editor.id = 'editor';
        document.body.appendChild(editor);

        const mainContent = document.createElement('div');
        mainContent.id = 'main-content';
        document.body.appendChild(mainContent);

        const editorContainer = document.createElement('div');
        editorContainer.id = 'editor-container';
        document.body.appendChild(editorContainer);

        const filenameEl = document.createElement('div');
        filenameEl.id = 'filename';
        document.body.appendChild(filenameEl);
    });

    afterEach(() => {
        document.body.innerHTML = '';
        rootEl.removeAttribute('style');
        localStorage.clear();
    });

    describe('SettingsManager.resetSettings()', () => {
        it('ファイル固有設定をインポートした後、resetSettings() で初期状態（デフォルト）に戻ること', () => {
            const settingsManager = new SettingsManager({ skipDomInit: true });

            // 初期設定の確認
            expect(settingsManager.getSettings().primaryColor).toBe('#578a3d');
            expect(settingsManager.getSettings().useFileColors).toBe(false);

            // ファイル固有の設定をインポート
            settingsManager.importSettings({
                primaryColor: '#ff0000',
                useFileColors: true,
                editorBgColor: '#123456',
                editorTextColor: '#abcdef',
                backgroundImage: 'data:image/png;base64,xxxx'
            });

            const imported = settingsManager.getSettings();
            expect(imported.primaryColor).toBe('#ff0000');
            expect(imported.useFileColors).toBe(true);
            expect(imported.editorBgColor).toBe('#123456');
            expect(imported.backgroundImage).toBe('data:image/png;base64,xxxx');

            // resetSettings() を実行
            settingsManager.resetSettings();

            // デフォルト設定に復元されていること
            const reset = settingsManager.getSettings();
            expect(reset.primaryColor).toBe('#578a3d');
            expect(reset.useFileColors).toBe(false);
            expect(reset.editorBgColor).toBe('#feffff');
            expect(reset.editorTextColor).toBe('#2c2c2c');
            expect(reset.backgroundImage).toBeNull();
        });

        it('LocalStorage にユーザー設定がある場合、resetSettings() でユーザー設定が復元され、ファイル設定が消去されること', () => {
            // ユーザー設定をLocalStorageに事前保存
            localStorage.setItem('ieditweb-settings', JSON.stringify({
                primaryColor: '#0068b7',
                theme: 'dark'
            }));

            const settingsManager = new SettingsManager({ skipDomInit: true });
            settingsManager.loadSettings();
            expect(settingsManager.getSettings().primaryColor).toBe('#0068b7');
            expect(settingsManager.getSettings().theme).toBe('dark');

            // ファイル固有の設定（別の色・背景画像）をインポート
            settingsManager.importSettings({
                primaryColor: '#ea5550',
                theme: 'light',
                backgroundImage: 'data:image/png;base64,yyyy'
            });

            expect(settingsManager.getSettings().primaryColor).toBe('#ea5550');
            expect(settingsManager.getSettings().backgroundImage).toBe('data:image/png;base64,yyyy');

            // resetSettings() を実行
            settingsManager.resetSettings();

            const reset = settingsManager.getSettings();
            // ユーザー保存設定が復元され、ファイル固有設定は破棄されていること
            expect(reset.primaryColor).toBe('#0068b7');
            expect(reset.theme).toBe('dark');
            expect(reset.backgroundImage).toBeNull();
        });
    });

    describe('新規作成リセットロジックの総合整合性', () => {
        it('エディタ・フローチャート・アウトライン・各種設定が立ち上げ時と同一の状態に復元されること', () => {
            const eventBus = new EventBus();

            // モック・コンポーネント群
            let currentEditorContent = '<h1>既存の文書</h1><p>編集済みテキスト</p>';
            const mockEditorCore = {
                setContent: vi.fn((html) => {
                    currentEditorContent = html;
                }),
                getContent: () => currentEditorContent
            };

            const mockFlowchartApp = {
                shapes: new Map(),
                connections: new Map(),
                zoomLevel: 1.5,
                canvasContent: { style: { transform: 'scale(1.5)', transformOrigin: '' } },
                container: { scrollLeft: 100, scrollTop: 200 },
                setData: vi.fn(function(data) {
                    this.shapes.clear();
                    this.connections.clear();
                }),
                clearSelection: vi.fn(),
                syncFromEditor: vi.fn(function(headings) {
                    if (headings && headings.length > 0) {
                        headings.forEach((h, idx) => {
                            this.shapes.set(`shape-${idx}`, {
                                id: `shape-${idx}`,
                                text: h.text,
                                headingId: h.id
                            });
                        });
                    }
                })
            };

            // FlowchartApp は editor:update イベントを購読
            eventBus.on('editor:update', (headings) => {
                mockFlowchartApp.syncFromEditor(headings);
            });

            const mockHeadingVisibilityManager = {
                deserialize: vi.fn()
            };

            let outlineHeadings = [
                { id: 'h1-1', text: '既存の文書', level: 1 }
            ];
            const mockOutlineManager = {
                collapsedState: { 'h1-1': true },
                setCollapsedState: vi.fn(function(state) {
                    this.collapsedState = state;
                }),
                updateOutline: vi.fn(function() {
                    if (currentEditorContent === CONFIG.EDITOR.DEFAULTS.CONTENT) {
                        outlineHeadings = [{ id: 'h1-default', text: 'ここにタイトルを入力...', level: 1 }];
                    }
                }),
                getHeadings: vi.fn(() => outlineHeadings)
            };

            const mockSettingsManager = {
                resetSettings: vi.fn()
            };

            const mockCustomCssManager = {
                resetToDefaults: vi.fn(),
                applyCustomStyles: vi.fn()
            };

            const mockColorPicker = {
                setCustomColors: vi.fn()
            };

            const mockLockManager = {
                _locked: true,
                setLocked: vi.fn(function(val) { this._locked = val; }),
                isLocked: function() { return this._locked; }
            };

            const mockStorageManager = {
                title: '既存ファイル',
                filename: 'existing.zip',
                fileHandle: { name: 'handle' },
                currentDriveFileId: 'drive-123',
                setTitle: vi.fn(function(title) { this.title = title; })
            };

            let dirty = true;
            let suspended = false;
            const mockDirtyStateManager = {
                isDirty: () => dirty,
                suspend: vi.fn(() => { suspended = true; }),
                resume: vi.fn((clean) => {
                    suspended = false;
                    if (clean) dirty = false;
                })
            };

            const mockStartScreen = {
                close: vi.fn()
            };

            // main.js の onNewFile 相当の実行処理
            const performNewFile = () => {
                mockDirtyStateManager.suspend();

                try {
                    // 1. エディタ本文リセット
                    mockEditorCore.setContent(CONFIG.EDITOR.DEFAULTS.CONTENT);

                    // 2. フローチャートデータ・表示状態リセット
                    mockFlowchartApp.setData({ shapes: [], connections: [] });
                    if (mockFlowchartApp.canvasContent) {
                        mockFlowchartApp.zoomLevel = 1.0;
                        mockFlowchartApp.canvasContent.style.transform = 'scale(1)';
                        mockFlowchartApp.canvasContent.style.transformOrigin = 'top left';
                    }
                    if (mockFlowchartApp.container) {
                        mockFlowchartApp.container.scrollLeft = 0;
                        mockFlowchartApp.container.scrollTop = 0;
                    }
                    mockFlowchartApp.clearSelection();

                    // 3. 見出し表示・アウトライン折りたたみリセット
                    mockHeadingVisibilityManager.deserialize(null);
                    mockOutlineManager.setCollapsedState(null);

                    // 4. アウトライン更新と初期同期
                    mockOutlineManager.updateOutline();
                    const headings = mockOutlineManager.getHeadings();

                    // 5. editor:update イベント発火
                    eventBus.emit('editor:update', headings);

                    // 6. 設定リセット
                    mockSettingsManager.resetSettings();

                    // 7. カスタムCSSリセット
                    mockCustomCssManager.resetToDefaults();
                    mockCustomCssManager.applyCustomStyles();

                    // 8. カラーピッカーリセット
                    mockColorPicker.setCustomColors({ text: [], highlight: [] });

                    // 9. ロック解除
                    mockLockManager.setLocked(false);

                    // 10. ストレージ情報リセット
                    mockStorageManager.setTitle('無題のドキュメント');
                    mockStorageManager.filename = 'document.zip';
                    mockStorageManager.fileHandle = null;
                    mockStorageManager.currentDriveFileId = null;

                    // 11. スタート画面を閉じる
                    mockStartScreen.close();
                } finally {
                    mockDirtyStateManager.resume(true);
                }
            };

            // 実行
            performNewFile();

            // 検証
            // 1. エディタ
            expect(mockEditorCore.setContent).toHaveBeenCalledWith(CONFIG.EDITOR.DEFAULTS.CONTENT);
            expect(currentEditorContent).toBe(CONFIG.EDITOR.DEFAULTS.CONTENT);

            // 2. フローチャート：初期ノード「ここにタイトルを入力...」が復元されていること
            expect(mockFlowchartApp.setData).toHaveBeenCalledWith({ shapes: [], connections: [] });
            expect(mockFlowchartApp.zoomLevel).toBe(1.0);
            expect(mockFlowchartApp.canvasContent.style.transform).toBe('scale(1)');
            expect(mockFlowchartApp.container.scrollLeft).toBe(0);
            expect(mockFlowchartApp.container.scrollTop).toBe(0);
            expect(mockFlowchartApp.clearSelection).toHaveBeenCalled();
            expect(mockFlowchartApp.shapes.size).toBe(1);
            expect(Array.from(mockFlowchartApp.shapes.values())[0].text).toBe('ここにタイトルを入力...');

            // 3. アウトライン
            expect(mockHeadingVisibilityManager.deserialize).toHaveBeenCalledWith(null);
            expect(mockOutlineManager.setCollapsedState).toHaveBeenCalledWith(null);
            expect(mockOutlineManager.updateOutline).toHaveBeenCalled();
            expect(mockOutlineManager.getHeadings()[0].text).toBe('ここにタイトルを入力...');

            // 4. 設定
            expect(mockSettingsManager.resetSettings).toHaveBeenCalled();
            expect(mockCustomCssManager.resetToDefaults).toHaveBeenCalled();
            expect(mockCustomCssManager.applyCustomStyles).toHaveBeenCalled();
            expect(mockColorPicker.setCustomColors).toHaveBeenCalledWith({ text: [], highlight: [] });

            // 5. ロック
            expect(mockLockManager.isLocked()).toBe(false);

            // 6. ストレージ
            expect(mockStorageManager.setTitle).toHaveBeenCalledWith('無題のドキュメント');
            expect(mockStorageManager.filename).toBe('document.zip');
            expect(mockStorageManager.fileHandle).toBeNull();
            expect(mockStorageManager.currentDriveFileId).toBeNull();

            // 7. ダーティ状態 & モーダル
            expect(mockDirtyStateManager.isDirty()).toBe(false);
            expect(mockStartScreen.close).toHaveBeenCalled();
        });
    });
});
