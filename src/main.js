/**
 * メインエントリーポイント
 * アプリケーションの各モジュールを初期化し、連携させます。
 * 
 * モジュール構造:
 * - core/: EventBus, Config, EditorCore, FlowchartCore
 * - managers/: エディタ機能マネージャー
 * - flowchart/: フローチャートマネージャー
 * - ui/: UIマネージャー, PanelPositioner
 * - utils/: ヘルパー関数, DOM操作, Sanitizer
 */

// コアモジュール
import { EventBus } from './core/EventBus.js';
import { EditorCore } from './core/EditorCore.js';
import { CONFIG } from './core/Config.js';
import { debounce } from './utils/helpers.js';

// エディタ機能マネージャー
import {
    OutlineManager,
    RubyManager,
    CommentManager,
    LinkManager,
    ImageManager,
    ColorPickerManager,
    ToolbarManager,
    BlockCopyManager,
    LockManager,
    DirtyStateManager
} from './managers/index.js';
import { ShortcutManager } from './managers/ShortcutManager.js';

// フローチャートコントローラー
import { FlowchartApp } from './flowchart/index.js'; // FlowchartAppはindexからエクスポート済み

// UI・ストレージ・検索マネージャー
import { UIManager, SearchManager, SettingsManager, CustomCssManager, CustomCssEditor, ShortcutSettingsView, ToastNotification } from './ui/index.js';
import { StorageManager } from './storage/index.js';

// PDF/HTMLエクスポートモーダル
import { PdfExportModal } from './ui/PdfExportModal.js';
import { HtmlExportModal } from './ui/HtmlExportModal.js';

// 見出し表示・レイヤー管理
import { HeadingVisibilityManager } from './managers/HeadingVisibilityManager.js';
import { HeadingVisibilityPopup } from './ui/HeadingVisibilityPopup.js';

// スタート画面
import { StartScreen, RecentFilesManager } from './start/index.js';

document.addEventListener('DOMContentLoaded', () => {
    // 1. コアモジュールの初期化
    const eventBus = new EventBus();
    const editorCore = new EditorCore(eventBus);

    // 2. UIマネージャーの初期化
    const uiManager = new UIManager();
    const settingsManager = new SettingsManager();

    // 2.5 ロックマネージャーの初期化
    const lockManager = new LockManager(eventBus);
    const dirtyStateManager = new DirtyStateManager(eventBus);

    // 2.6 カスタムCSSマネージャーの初期化
    const customCssManager = new CustomCssManager();

    const customCssEditor = new CustomCssEditor(customCssManager);
    customCssEditor.init(settingsManager);
    settingsManager.setCustomCssEditor(customCssEditor);

    // SettingsManagerとの連携: カスタムCSSのタブが開かれた時の処理などを追加設定できるが、
    // 現在は SettingsManager 内部のタブ切り替えにて処理されるため削除。


    // 3. エディタ機能マネージャーの初期化
    // 各マネージャーの作成（依存関係注入）
    const editorManagers = {
        outline: new OutlineManager(editorCore), // EditorCoreを渡す（ファサードではない）
        ruby: new RubyManager(editorCore),       // これ以降も同様にEditorCoreを渡す必要があるが...
        comment: new CommentManager(editorCore), // 既存マネージャーはEditorManager(ファサード)を期待している可能性がある
        link: new LinkManager(editorCore),       // EditorCoreはファサードとAPI互換性がない部分があるため注意
        image: new ImageManager(editorCore),     // 特に `init` で `setup...` メソッドを呼んでいる部分など
        colorPicker: new ColorPickerManager(editorCore),
        toolbar: new ToolbarManager(editorCore),
        blockCopy: new BlockCopyManager(editorCore)
    };

    /**
     * 【重要】マネージャーの互換性対応
     * 各マネージャーはこれまで `EditorManager` (ファサード) をコンストラクタで受け取り、
     * `this.editor.insertRuby()` のように呼び出していた可能性がある。
     * しかし現在 `this.editor` は `EditorCore` であり、`insertRuby` は存在しない。
     * マネージャー同士の連携が必要な場合（ToolbarからRuby呼び出しなど）、
     * ここで相互参照を設定するか、イベントバス経由にする必要がある。
     * 
     * 現状の実装では `ToolbarManager` が `document.getElementById('rubyBtn')` のイベントを設定しており、
     * そこで `this.editor.insertRuby()` を呼んでいる可能性が高い。
     * EditorCoreには `insertRuby` がないのでエラーになる。
     * 
     * 解決策: プロキシオブジェクトを作成して、EditorCore + 各マネージャーへのアクセスを提供する
     * ＝ 実質的に main.js 内でファサードを動的に生成する。
     */

    // 動的ファサード（マネージャー間の連携用）
    const editorFacade = new Proxy(editorCore, {
        get: (target, prop) => {
            // Coreにあるプロパティはそのまま返す
            if (prop in target) return target[prop];
            // マネージャーへの委譲
            if (prop === 'insertRuby') return () => editorManagers.ruby.insertRuby();
            if (prop === 'insertComment') return () => editorManagers.comment.insertComment();
            if (prop === 'insertLink') return () => editorManagers.link.insertLink();
            if (prop === 'insertImage') return (src) => editorManagers.image.insertImage(src);
            if (prop === 'resizeImage') return (id, width) => editorManagers.image.resizeImage(id, width);
            if (prop === 'getHeadings') return () => editorManagers.outline.getHeadings();
            if (prop === 'updateOutline') return () => editorManagers.outline.updateOutline();
            if (prop === 'scrollToHeading') return (id, options) => editorManagers.outline.scrollToHeading(id, options);
            if (prop === 'setCustomColors') return (c) => editorManagers.colorPicker.setCustomColors(c);
            if (prop === 'setCustomColors') return (c) => editorManagers.colorPicker.setCustomColors(c);
            if (prop === 'getCustomColors') return () => editorManagers.colorPicker.getCustomColors();
            // Managerへの直接アクセス
            if (prop === 'colorPickerManager') return editorManagers.colorPicker;
            if (prop === 'toolbarManager') return editorManagers.toolbar;
            if (prop === 'customCssManager') return customCssManager;
            // 後方互換プロパティ
            if (prop === 'editorContainer') return target.editorContainer;

            return undefined;
        }
    });

    // マネージャーの `editor` プロパティをファサードに差し替える（強引だが互換性確保のため）
    Object.values(editorManagers).forEach(manager => {
        manager.editor = editorFacade;
    });

    // 4. エディタ初期化 (DOM操作を含むマネージャーセットアップの前に実行)
    editorCore.init('editor'); // ID指定

    // 5. マネージャーのセットアップ
    editorManagers.outline.setupIconPicker();
    editorManagers.ruby.setupRubyPanel();
    editorManagers.comment.setupCommentPanel();
    editorManagers.comment.setupCommentHover();
    editorManagers.link.setupLinkPanel();
    editorManagers.link.setupLinkHover();
    editorManagers.image.setupImageToolbar();
    editorManagers.toolbar.setupToolbarActions();
    editorManagers.colorPicker.setupColorPicker('textColorBtn', 'textColorPicker', 'foreColor');
    editorManagers.colorPicker.setupColorPicker('highlightBtn', 'highlightPicker', 'hiliteColor');
    editorManagers.blockCopy.init();

    // 5.5 ショートカットマネージャーのセットアップ
    const shortcutManager = new ShortcutManager();
    // OutlineManagerにショートカットマネージャーへの参照を渡す
    editorManagers.outline.shortcutManager = shortcutManager;

    // 6. コールバック設定（EditorManagerファサードがやっていた役割）
    // 見出しの作成・削除・レベル変更を即座に検知するためのシグネチャキャッシュ
    let lastHeadingSignature = editorManagers.outline.getHeadings().map(h => `${h.id}:${h.level}`).join('|');

    const debouncedUpdate = debounce(() => {
        editorManagers.outline.updateOutline();
        eventBus.emit('editor:update', editorManagers.outline.getHeadings());
        editorManagers.link.checkBrokenHeadingLinks();
    }, CONFIG.EDITOR.DEBOUNCE_WAIT);

    // 未保存変更の検知リスナー
    eventBus.on('editor:rawUpdate', () => dirtyStateManager.markDirty());
    eventBus.on('flowchart:change', () => dirtyStateManager.markDirty());

    editorCore.onUpdate(() => {
        // 見出しの構造変化（作成・削除・レベル変動）をリアルタイム判定
        const currentHeadings = editorManagers.outline.getHeadings();
        const currentSignature = currentHeadings.map(h => `${h.id}:${h.level}`).join('|');

        if (currentSignature !== lastHeadingSignature) {
            lastHeadingSignature = currentSignature;
            // 見出しの増減時はdebounceを待たずに即時反映（一括操作のグレーアウトを瞬時に更新）
            editorManagers.outline.updateOutline();
            eventBus.emit('editor:update', currentHeadings);
            editorManagers.link.checkBrokenHeadingLinks();
        } else {
            // 通常の本文入力はdebounceで更新
            debouncedUpdate();
        }
    });

    editorCore.onSelectionUpdate(() => {
        const selection = editorCore.getSelection();
        if (!selection) return;

        const { from, to, empty } = selection;
        const isImageSelected = editorManagers.image.isImageSelected();

        // ロック中はフローティングツールバー・画像ツールバーを表示しない
        if (lockManager.isLocked()) {
            editorManagers.toolbar.hideFloatToolbar();
            editorManagers.image.hideImageToolbar();
            editorManagers.outline.updateOutlineHighlightByPosition();
            return;
        }

        if (isImageSelected) {
            editorManagers.toolbar.hideFloatToolbar();
            editorManagers.image.showImageToolbar();
        } else {
            editorManagers.image.hideImageToolbar();

            if (empty || from === to) {
                editorManagers.toolbar.hideFloatToolbar();
            } else {
                editorManagers.toolbar.showFloatToolbar();
                editorManagers.toolbar.updateToolbarState();
                editorManagers.comment.updateCommentButtonState();
                editorManagers.link.updateLinkButtonState();
            }
        }
        editorManagers.outline.updateOutlineHighlightByPosition();
    });

    // EventBusリスナー（スクロール処理）
    eventBus.on('editor:scrollToHeading', (headingId, options) => {
        editorManagers.outline.scrollToHeading(headingId, options);
    });


    // 6.5 見出し表示マネージャーとレイヤー管理ポップアップの初期化
    const headingVisibilityManager = new HeadingVisibilityManager(eventBus);
    editorManagers.outline.setVisibilityManager(headingVisibilityManager);

    const headingVisibilityPopup = new HeadingVisibilityPopup({
        visibilityManager: headingVisibilityManager,
        outlineManager: editorManagers.outline,
        eventBus
    });

    // 7. フローチャートの初期化
    const flowchartApp = new FlowchartApp(eventBus);
    flowchartApp.setEditorManager(editorFacade); // フローチャートにもファサードを渡す（syncFromEditorなどで使用）
    flowchartApp.setHeadingVisibilityManager(headingVisibilityManager);
    flowchartApp.setShortcutManager(shortcutManager);
    flowchartApp.init(); // 明示的に初期化
    headingVisibilityPopup.setFlowchartApp(flowchartApp);
    headingVisibilityPopup.setLocked(lockManager.isLocked());

    // 8. 検索・ストレージの初期化
    // SearchManagerにはEditorCoreを渡す（先ほどSearchManagerをEditorCore依存に修正したため）
    const searchManager = new SearchManager(editorCore);

    // トースト通知マネージャーの初期化
    const toastNotification = new ToastNotification({ eventBus });

    // StorageManagerには依存関係をフルセットで渡す（CustomCssManagerの追加）
    const storageManager = new StorageManager(editorCore, editorManagers.colorPicker, flowchartApp, settingsManager, lockManager, customCssManager, dirtyStateManager);
    storageManager.outlineManager = editorManagers.outline;
    storageManager.setHeadingVisibilityManager(headingVisibilityManager);
    storageManager.setToastNotification(toastNotification);
    storageManager.setViewerExporterDeps({
        customCssManager,
        outlineManager: editorManagers.outline,
        toastNotification,
    });

    // PdfExportModal(PDFエクスポート設定UI) の初期化と依存注入
    const pdfExportModal = new PdfExportModal(
        editorCore,
        settingsManager,
        editorManagers.comment,
        editorManagers.outline
    );
    pdfExportModal.setToastNotification(toastNotification);
    storageManager.setPdfExportModal(pdfExportModal);

    // HtmlExportModal(HTMLエクスポート設定UI) の初期化と依存注入
    const htmlExportModal = new HtmlExportModal(storageManager.viewerExporter);
    storageManager.setHtmlExportModal(htmlExportModal);

    // 8.5 全ショートカットアクションの登録とショートカット設定UIの初期化
    shortcutManager.registerActions({
        // 基本操作
        'app:save': () => storageManager.save(),
        'app:search': () => {
            searchManager.toggleSearchPanel();
            searchManager.searchInput?.focus();
        },
        'app:replace': () => {
            searchManager.toggleSearchPanel();
            searchManager.replaceInput?.focus();
        },
        'app:findNext': () => searchManager.nextMatch(),
        'app:findPrev': () => searchManager.prevMatch(),
        'app:openSettings': () => settingsManager.open(),
        'app:toggleLock': () => lockManager.toggleLock(),
        'app:openFile': () => storageManager.triggerLoad(),
        'app:exportHtml': () => storageManager.exportAsHtml(),
        'app:exportPdf': () => storageManager.openPdfExportModal(),

        // アウトライン操作
        'outline:promote': () => {
            const targetId = editorManagers.outline.contextMenuTargetId;
            if (targetId) {
                editorManagers.outline.executeAction('promote', targetId);
                editorManagers.outline._refreshContextMenuState();
            }
        },
        'outline:demote': () => {
            const targetId = editorManagers.outline.contextMenuTargetId;
            if (targetId) {
                editorManagers.outline.executeAction('demote', targetId);
                editorManagers.outline._refreshContextMenuState();
            }
        },
        'outline:moveUp': () => {
            const targetId = editorManagers.outline.contextMenuTargetId;
            if (targetId) {
                editorManagers.outline.executeAction('moveUp', targetId);
                editorManagers.outline._refreshContextMenuState();
            }
        },
        'outline:moveDown': () => {
            const targetId = editorManagers.outline.contextMenuTargetId;
            if (targetId) {
                editorManagers.outline.executeAction('moveDown', targetId);
                editorManagers.outline._refreshContextMenuState();
            }
        },
        'outline:toggleSidebar': () => {
            uiManager.sidebar?.classList.toggle('collapsed');
        },
        'outline:toggleLayerMode': () => {
            editorManagers.outline.toggleLayerMode();
        },

        // エディタ書式
        'editor:bold': () => editorCore.tiptap?.chain().focus().toggleBold().run(),
        'editor:italic': () => editorCore.tiptap?.chain().focus().toggleItalic().run(),
        'editor:underline': () => editorCore.tiptap?.chain().focus().toggleUnderline().run(),
        'editor:strike': () => editorCore.tiptap?.chain().focus().toggleStrike().run(),
        'editor:code': () => editorCore.tiptap?.chain().focus().toggleCode().run(),
        'editor:box': () => editorCore.tiptap?.chain().focus().toggleBox().run(),
        'editor:blockquote': () => editorCore.tiptap?.chain().focus().toggleBlockquote().run(),
        'editor:clearFormatting': () => editorCore.tiptap?.chain().focus().unsetAllMarks().clearNodes().run(),
        'editor:horizontalRule': () => editorCore.tiptap?.chain().focus().setHorizontalRule().run(),
        'editor:ruby': () => editorManagers.ruby.insertRuby(),
        'editor:link': () => editorManagers.link.insertLink(),
        'editor:comment': () => editorManagers.comment.insertComment(),

        // 見出し
        'editor:heading1': () => editorCore.tiptap?.chain().focus().toggleHeading({ level: 1 }).run(),
        'editor:heading2': () => editorCore.tiptap?.chain().focus().toggleHeading({ level: 2 }).run(),
        'editor:heading3': () => editorCore.tiptap?.chain().focus().toggleHeading({ level: 3 }).run(),
        'editor:heading4': () => editorCore.tiptap?.chain().focus().toggleHeading({ level: 4 }).run(),
        'editor:paragraph': () => editorCore.tiptap?.chain().focus().setParagraph().run(),

        // リスト・インデント
        'editor:bulletList': () => editorCore.tiptap?.chain().focus().toggleBulletList().run(),
        'editor:orderedList': () => editorCore.tiptap?.chain().focus().toggleOrderedList().run(),
        'editor:taskList': () => editorCore.tiptap?.chain().focus().toggleTaskList().run(),
        'editor:indent': () => {
            if (!editorCore.tiptap) return;
            if (editorCore.tiptap.isActive('bulletList') || editorCore.tiptap.isActive('orderedList') || editorCore.tiptap.isActive('taskList')) {
                editorCore.tiptap.commands.sinkListItem('listItem') || editorCore.tiptap.commands.sinkListItem('taskItem');
            } else {
                editorCore.tiptap.commands.indent();
            }
        },
        'editor:outdent': () => {
            if (!editorCore.tiptap) return;
            if (editorCore.tiptap.isActive('bulletList') || editorCore.tiptap.isActive('orderedList') || editorCore.tiptap.isActive('taskList')) {
                editorCore.tiptap.commands.liftListItem('listItem') || editorCore.tiptap.commands.liftListItem('taskItem');
            } else {
                editorCore.tiptap.commands.outdent();
            }
        },
        'editor:alignLeft': () => editorCore.tiptap?.chain().focus().setTextAlign('left').run(),
        'editor:alignCenter': () => editorCore.tiptap?.chain().focus().setTextAlign('center').run(),
        'editor:alignRight': () => editorCore.tiptap?.chain().focus().setTextAlign('right').run(),

        // 履歴操作
        'editor:undo': () => editorCore.tiptap?.chain().focus().undo().run(),
        'editor:redo': () => editorCore.tiptap?.chain().focus().redo().run(),

        // フローチャート
        'flowchart:toggle': () => flowchartApp.toggleToolbar(),
        'flowchart:zoomIn': () => flowchartApp.zoomIn(),
        'flowchart:zoomOut': () => flowchartApp.zoomOut(),
        'flowchart:fitView': () => flowchartApp.fitView(),
        'flowchart:modeSelect': () => {
            if (!lockManager.isLocked()) flowchartApp.setMode('select');
        },
        'flowchart:modeConnect': () => {
            if (!lockManager.isLocked()) flowchartApp.setMode('connect');
        },
        'flowchart:deleteSelected': () => {
            if (lockManager.isLocked()) return;
            const targetShapes = flowchartApp.shapeManager?.getSelectedShapes?.() || [];
            const targetConnections = flowchartApp.connectionManager?.getSelectedInterConnectingConnections?.() || [];
            targetShapes.forEach(shape => flowchartApp.removeShape(shape.id));
            targetConnections.forEach(conn => flowchartApp.removeConnection(conn.id));
        }
    });

    // ショートカット設定画面の初期化と連携
    const shortcutSettingsView = new ShortcutSettingsView(shortcutManager);
    shortcutSettingsView.init('tab-shortcuts');
    settingsManager.setShortcutSettingsView(shortcutSettingsView);

    // 9. 初期同期
    editorManagers.outline.updateOutline();
    eventBus.emit('editor:update', editorManagers.outline.getHeadings());

    // 表示変更時にアウトライン再描画
    eventBus.on('heading:visibility:changed', () => {
        editorManagers.outline.updateOutline();
    });

    // 10. ロック変更イベントリスナー
    eventBus.on('lock:changed', (isLocked) => {
        editorCore.setLocked(isLocked);
        editorManagers.outline.setLocked(isLocked);
        editorManagers.toolbar.setLocked(isLocked);
        editorManagers.image.setLocked(isLocked);
        editorManagers.link.setLocked(isLocked);
        editorManagers.comment.setLocked(isLocked);
        searchManager.setLocked(isLocked);
        shortcutManager.setLocked(isLocked);
        flowchartApp.setLocked(isLocked);
        headingVisibilityPopup.setLocked(isLocked);
    });

    // 11. スタート画面の初期化
    const recentFilesManager = new RecentFilesManager();
    storageManager.setRecentFilesManager(recentFilesManager);

    const startScreen = new StartScreen({
        recentFilesManager,
        googleDriveProvider: storageManager.googleDriveProvider,
        checkDirty: () => dirtyStateManager.isDirty(),
        onNewFile: () => {
            if (dirtyStateManager.isDirty()) {
                if (!confirm('未保存の変更があります。新規作成しますか？')) return;
            }

            // 変更監視を一時停止（初期化中の不要なダーティ検知を防止）
            dirtyStateManager.suspend();

            try {
                // 1. エディタ本文を初期デフォルトコンテンツにリセット
                editorCore.setContent(CONFIG.EDITOR.DEFAULTS.CONTENT);

                // 2. フローチャートの全データとキャンバス表示状態を初期化
                flowchartApp.setData({ shapes: [], connections: [] });
                if (flowchartApp.canvasContent) {
                    flowchartApp.zoomLevel = 1.0;
                    flowchartApp.canvasContent.style.transform = 'scale(1)';
                    flowchartApp.canvasContent.style.transformOrigin = 'top left';
                }
                if (flowchartApp.container) {
                    flowchartApp.container.scrollLeft = 0;
                    flowchartApp.container.scrollTop = 0;
                }
                flowchartApp.clearSelection();

                // 3. 見出し表示設定・アウトラインの折りたたみ状態をリセット
                headingVisibilityManager.deserialize(null);
                editorManagers.outline.setCollapsedState(null);

                // 4. アウトライン更新と見出しシグネチャの同期
                editorManagers.outline.updateOutline();
                const headings = editorManagers.outline.getHeadings();
                lastHeadingSignature = headings.map(h => `${h.id}:${h.level}`).join('|');

                // 5. エディタ更新イベントを発火してフローチャートに初期ノード（「ここにタイトルを入力...」）を同期生成
                eventBus.emit('editor:update', headings);

                // 6. 設定（テーマ・フォント・カラー等）をユーザー設定/デフォルト値にリセット
                settingsManager.resetSettings();

                // 7. カスタムCSSのリセット
                customCssManager.resetToDefaults();
                customCssManager.applyCustomStyles();

                // 8. カラーピッカーのカスタムカラーをリセット
                editorManagers.colorPicker.setCustomColors({ text: [], highlight: [] });

                // 9. 編集ロックの解除
                lockManager.setLocked(false);

                // 10. ストレージ情報の初期化
                storageManager.setTitle('無題のドキュメント');
                storageManager.filename = 'document.zip';
                storageManager.fileHandle = null;
                storageManager.currentDriveFileId = null;

                // 11. エディタのスクロール位置を先頭にリセット
                const editorContainer = document.getElementById('editor-container');
                if (editorContainer) {
                    editorContainer.scrollTop = 0;
                }

                // 12. スタート画面を閉じる
                startScreen.close();
            } finally {
                dirtyStateManager.resume(true);
            }
        },
        onOpenFile: async () => {
            startScreen.close();
            await storageManager.triggerLoad();
        },
        onOpenRecent: async (entry, handle) => {
            if (dirtyStateManager.isDirty()) {
                if (!confirm('未保存の変更があります。別のファイルを開きますか？')) return;
            }

            if (handle) {
                try {
                    // 権限確認・要求
                    const permission = await handle.queryPermission({ mode: 'read' });
                    let granted = permission === 'granted';
                    if (!granted) {
                        const requested = await handle.requestPermission({ mode: 'read' });
                        granted = requested === 'granted';
                    }

                    if (granted) {
                        const file = await handle.getFile();
                        await storageManager.loadFromFile(file, handle);
                        startScreen.close();
                        return;
                    }
                } catch (err) {
                    console.warn('FileHandle からのオープンに失敗:', err);
                }
            }

            // FileHandleがない、または権限拒否/ファイル消失時のフォールバック
            startScreen.close();
            await storageManager.triggerLoad();
        }
    });

    // 起動時にスタート画面を表示
    startScreen.open();

    console.log('iEditWeb Initialized (Full Modular Structure)');

    // Service Worker Registration
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('./service-worker.js')
            .then(reg => console.log('Service Worker Registered', reg))
            .catch(err => console.error('Service Worker Registration Failed', err));
    }
});
